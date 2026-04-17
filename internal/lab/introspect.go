package lab

import (
	"net/http"
	"strings"

	"github.com/wesen/oauth-playground/internal/httpx"
)

// IntrospectRequest is the input to /api/lab/introspect.
type IntrospectRequest struct {
	Token string `json:"token"`
}

// IntrospectResult mirrors the RFC7662 introspection response for the fields
// the embedded server exposes via OIDCServer.IntrospectAccessToken.
type IntrospectResult struct {
	Active   bool   `json:"active"`
	Subject  string `json:"sub,omitempty"`
	ClientID string `json:"client_id,omitempty"`
	Reason   string `json:"reason,omitempty"`
}

func (h *Handler) handleIntrospect(w http.ResponseWriter, r *http.Request) {
	var req IntrospectRequest
	if !parseOrBadRequest(w, r, &req) {
		return
	}
	rec := &httpx.Recorder{}
	if req.Token == "" {
		writeEnvelope(w, nil, rec, nil, []string{"missing `token`"})
		return
	}
	subject, clientID, active, err := h.OIDCServer.IntrospectAccessToken(r.Context(), req.Token)
	result := IntrospectResult{
		Active:   active,
		Subject:  subject,
		ClientID: clientID,
	}
	if err != nil && !active {
		result.Reason = err.Error()
	}
	notes := []string{
		"Introspection here runs in-process via fosite's provider.IntrospectToken — the real /oauth2/introspect endpoint would perform the same check.",
	}
	writeEnvelope(w, result, rec, notes, nil)
}

// handleWhoami is a protected-resource example used by chapter 8. It reads
// Authorization: Bearer <token>, calls IntrospectAccessToken, and returns the
// subject + client_id — exactly what a resource server middleware would do.
func (h *Handler) handleWhoami(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	auth := r.Header.Get("Authorization")
	if !strings.HasPrefix(strings.ToLower(auth), "bearer ") {
		httpx.WriteJSON(w, http.StatusUnauthorized, Envelope{
			Result: map[string]any{"authenticated": false},
			Trace:  rec.Entries(),
			Errors: []string{"missing Authorization: Bearer <token> header"},
		})
		return
	}
	token := strings.TrimSpace(auth[len("Bearer "):])
	subject, clientID, active, err := h.OIDCServer.IntrospectAccessToken(r.Context(), token)
	if !active {
		reason := ""
		if err != nil {
			reason = err.Error()
		}
		httpx.WriteJSON(w, http.StatusUnauthorized, Envelope{
			Result: map[string]any{"authenticated": false, "reason": reason},
			Trace:  rec.Entries(),
			Errors: []string{"token not active"},
		})
		return
	}
	result := map[string]any{
		"authenticated": true,
		"subject":       subject,
		"client_id":     clientID,
	}
	writeEnvelope(w, result, rec, []string{"A resource server would do exactly this: parse the Bearer header, introspect, then authorize based on `subject` and `client_id`."}, nil)
}
