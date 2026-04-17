// Package lab implements the /api/lab/* handlers. Every endpoint returns a
// JSON envelope of the form {"result": <endpoint-specific>, "trace":
// [TraceEntry, ...]}. The trace is the single most important pedagogical
// affordance: it lets the textbook widget render the exact HTTP round-trips
// the endpoint performed against the embedded OIDC server.
package lab

import (
	"net/http"
	"strings"

	"github.com/rs/zerolog/log"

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

// --- stubs (filled in by task 4) ---

func (h *Handler) handleDiscovery(w http.ResponseWriter, r *http.Request) {
	log.Debug().Str("endpoint", "/api/lab/discovery").Msg("stub")
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}

func (h *Handler) handlePKCE(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}

func (h *Handler) handleAuthorizeURL(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}

func (h *Handler) handleExchangeCode(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}

func (h *Handler) handleJWTDecode(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}

func (h *Handler) handleJWKS(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}

func (h *Handler) handleIntrospect(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}

func (h *Handler) handleRefresh(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}

// handleWhoami is a protected-resource example used by chapter 8. It reads
// the Authorization: Bearer <token> header and introspects the token using
// the embedded OIDC server's IntrospectAccessToken method.
func (h *Handler) handleWhoami(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	writeEnvelope(w, map[string]string{"status": "stub"}, rec, []string{"Task 4 will implement this."}, nil)
}
