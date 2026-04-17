// Package lab implements the /api/lab/* handlers. Every endpoint returns a
// JSON envelope of the form {"result": <endpoint-specific>, "trace":
// [TraceEntry, ...]}. The trace is the single most important pedagogical
// affordance: it lets the textbook widget render the exact HTTP round-trips
// the endpoint performed against the embedded OIDC server.
package lab

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"

	"github.com/wesen/oauth-playground/internal/httpx"
	"github.com/wesen/oauth-playground/internal/oidc"
)

// Handler serves all /api/lab/* endpoints.
type Handler struct {
	Issuer     string
	OIDCServer *oidc.Server
}

// New constructs a Handler. issuer is the absolute base URL the embedded OIDC
// server is reachable at (e.g. "http://localhost:8080"). oidcServer may be
// used directly for in-process operations like token introspection.
func New(issuer string, oidcServer *oidc.Server) *Handler {
	return &Handler{Issuer: strings.TrimRight(issuer, "/"), OIDCServer: oidcServer}
}

// Register installs all lab routes under the given mux. Routes are mounted at
// /api/lab/... so they are cleanly segregated from OIDC protocol endpoints.
func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("/api/lab/discovery", h.handleDiscovery)
	mux.HandleFunc("/api/lab/pkce", h.handlePKCE)
	mux.HandleFunc("/api/lab/authorize-url", h.handleAuthorizeURL)
	mux.HandleFunc("/api/lab/exchange-code", h.handleExchangeCode)
	mux.HandleFunc("/api/lab/jwt/decode", h.handleJWTDecode)
	mux.HandleFunc("/api/lab/jwks", h.handleJWKS)
	mux.HandleFunc("/api/lab/introspect", h.handleIntrospect)
	mux.HandleFunc("/api/lab/refresh", h.handleRefresh)
	mux.HandleFunc("/api/lab/whoami", h.handleWhoami)
}

// Envelope is the uniform response shape returned by all lab endpoints. The
// textbook widgets read Result to render their main output and Trace to show
// the wire-level HTTP interactions.
type Envelope struct {
	Result any                `json:"result"`
	Trace  []httpx.TraceEntry `json:"trace"`
	Notes  []string           `json:"notes,omitempty"`
	Errors []string           `json:"errors,omitempty"`
}

func writeEnvelope(w http.ResponseWriter, result any, rec *httpx.Recorder, notes []string, errs []string) {
	env := Envelope{
		Result: result,
		Trace:  rec.Entries(),
		Notes:  notes,
		Errors: errs,
	}
	httpx.WriteJSON(w, http.StatusOK, env)
}

// decodeJSONBody deserializes a JSON request body into dst. A nil body yields
// nil, which lets handlers accept both empty POSTs and POSTs with a JSON body.
func decodeJSONBody(r *http.Request, dst any) error {
	if r.Body == nil {
		return nil
	}
	defer func() { _ = r.Body.Close() }()
	raw, err := io.ReadAll(r.Body)
	if err != nil {
		return err
	}
	if len(raw) == 0 {
		return nil
	}
	if err := json.Unmarshal(raw, dst); err != nil {
		return err
	}
	return nil
}

// parseOrBadRequest decodes a JSON request body into dst. On error it writes
// a fully-formed Envelope with an error note and returns false; callers
// should simply return from the handler when this returns false.
func parseOrBadRequest(w http.ResponseWriter, r *http.Request, dst any) bool {
	if err := decodeJSONBody(r, dst); err != nil {
		rec := &httpx.Recorder{}
		writeEnvelope(w, nil, rec, nil, []string{"invalid JSON body: " + err.Error()})
		return false
	}
	return true
}
