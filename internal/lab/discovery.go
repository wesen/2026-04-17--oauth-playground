package lab

import (
	"encoding/json"
	"net/http"

	"github.com/wesen/oauth-playground/internal/httpx"
)

// DiscoveryResult holds the parsed OIDC discovery document plus a small
// field-by-field annotation to help the reader map each key back to its
// RFC8414 / OpenID Connect Discovery meaning.
type DiscoveryResult struct {
	Issuer       string         `json:"issuer"`
	DiscoveryURL string         `json:"discovery_url"`
	Document     map[string]any `json:"document"`
	Annotations  []Annotation   `json:"annotations"`
}

// Annotation pairs a field name with a short human explanation. Shown
// alongside the raw JSON in the Discovery widget.
type Annotation struct {
	Field string `json:"field"`
	Note  string `json:"note"`
}

var discoveryAnnotations = []Annotation{
	{Field: "issuer", Note: "Absolute URL that identifies this authorization server; must match the `iss` claim of issued id_tokens."},
	{Field: "authorization_endpoint", Note: "Where the browser is redirected to start the Authorization Code flow."},
	{Field: "token_endpoint", Note: "Where the client POSTs the authorization code (and code_verifier for PKCE) to exchange it for tokens."},
	{Field: "jwks_uri", Note: "JSON Web Key Set endpoint; public keys used to verify id_token signatures live here."},
	{Field: "response_types_supported", Note: "Which response_type values this server accepts at the authorization endpoint. `code` means Authorization Code flow."},
	{Field: "grant_types_supported", Note: "Which grant_type values the token endpoint accepts."},
	{Field: "scopes_supported", Note: "Which scope strings are understood by this server."},
	{Field: "code_challenge_methods_supported", Note: "Which PKCE transforms are accepted. `S256` is the only one you should use; `plain` exists only for constrained legacy clients."},
	{Field: "token_endpoint_auth_methods_supported", Note: "How the client authenticates to the token endpoint. `none` means public-client (no secret) — PKCE is required in that case."},
	{Field: "id_token_signing_alg_values_supported", Note: "Algorithms used to sign id_tokens. RS256 (RSA-SHA256) is the default."},
	{Field: "registration_endpoint", Note: "Dynamic Client Registration endpoint (RFC7591); POST a JSON body to mint a new client_id."},
}

// handleDiscovery fetches /.well-known/openid-configuration from the embedded
// OIDC server, returns the parsed body, and attaches the raw HTTP trace so
// the widget can show headers + status + timing.
func (h *Handler) handleDiscovery(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	client := httpx.NewTracingClient(rec, "discovery")
	url := h.Issuer + "/.well-known/openid-configuration"
	req, _ := http.NewRequestWithContext(r.Context(), http.MethodGet, url, nil)
	req.Header.Set("Accept", "application/json")

	resp, err := client.Do(req)
	if err != nil {
		writeEnvelope(w, nil, rec, nil, []string{"discovery fetch failed: " + err.Error()})
		return
	}
	doc := map[string]any{}
	if entries := rec.Entries(); len(entries) > 0 {
		body := entries[len(entries)-1].ResponseBody
		_ = json.Unmarshal([]byte(body), &doc)
	}
	_ = resp

	result := DiscoveryResult{
		Issuer:       h.Issuer,
		DiscoveryURL: url,
		Document:     doc,
		Annotations:  discoveryAnnotations,
	}
	notes := []string{
		"Discovery is the entry point for every OAuth 2.0 / OIDC client. Read it first.",
		"Any URL this document names is what the client should hit — do not hard-code endpoints.",
	}
	writeEnvelope(w, result, rec, notes, nil)
}
