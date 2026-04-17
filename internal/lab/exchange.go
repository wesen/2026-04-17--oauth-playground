package lab

import (
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/url"
	"strings"

	"github.com/wesen/oauth-playground/internal/httpx"
)

// ExchangeCodeRequest is the input to /api/lab/exchange-code. Fields mirror
// the `grant_type=authorization_code` token-endpoint request body.
type ExchangeCodeRequest struct {
	ClientID     string `json:"client_id"`
	Code         string `json:"code"`
	RedirectURI  string `json:"redirect_uri"`
	CodeVerifier string `json:"code_verifier"`
}

// RefreshRequest is the input to /api/lab/refresh.
type RefreshRequest struct {
	ClientID     string `json:"client_id"`
	RefreshToken string `json:"refresh_token"`
	Scope        string `json:"scope,omitempty"`
}

// TokenResponse mirrors the RFC6749 successful token response.
type TokenResponse struct {
	AccessToken  string `json:"access_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
	RefreshToken string `json:"refresh_token,omitempty"`
	IDToken      string `json:"id_token,omitempty"`
	Scope        string `json:"scope,omitempty"`
}

func (h *Handler) handleExchangeCode(w http.ResponseWriter, r *http.Request) {
	var req ExchangeCodeRequest
	if !parseOrBadRequest(w, r, &req) {
		return
	}
	rec := &httpx.Recorder{}

	if req.ClientID == "" {
		req.ClientID = "dev-client"
	}
	if req.RedirectURI == "" {
		req.RedirectURI = h.Issuer + "/dev/callback"
	}
	if req.Code == "" {
		writeEnvelope(w, nil, rec, nil, []string{"missing `code` — complete the authorization step first and paste the `code` query param here."})
		return
	}

	form := url.Values{}
	form.Set("grant_type", "authorization_code")
	form.Set("code", req.Code)
	form.Set("redirect_uri", req.RedirectURI)
	form.Set("client_id", req.ClientID)
	if req.CodeVerifier != "" {
		form.Set("code_verifier", req.CodeVerifier)
	}

	tokenURL := h.Issuer + "/oauth2/token"
	tokens, raw, err := h.postForm(r, rec, "token_exchange", tokenURL, form)
	result := map[string]any{
		"token_response_raw": raw,
		"token_response":     tokens,
	}
	var notes []string
	var errs []string
	if err != nil {
		errs = append(errs, err.Error())
	} else if tokens != nil && tokens.IDToken != "" {
		notes = append(notes, "id_token is a JWT — feed it into /api/lab/jwt/decode to inspect its claims and verify its signature against /jwks.json.")
	}
	if req.CodeVerifier == "" {
		errs = append(errs, "No code_verifier supplied — the server will reject this exchange if PKCE was used at the authorization step (which is always, for public clients).")
	}
	writeEnvelope(w, result, rec, notes, errs)
}

func (h *Handler) handleRefresh(w http.ResponseWriter, r *http.Request) {
	var req RefreshRequest
	if !parseOrBadRequest(w, r, &req) {
		return
	}
	rec := &httpx.Recorder{}
	if req.ClientID == "" {
		req.ClientID = "dev-client"
	}
	if req.RefreshToken == "" {
		writeEnvelope(w, nil, rec, nil, []string{"missing `refresh_token`"})
		return
	}
	form := url.Values{}
	form.Set("grant_type", "refresh_token")
	form.Set("refresh_token", req.RefreshToken)
	form.Set("client_id", req.ClientID)
	if req.Scope != "" {
		form.Set("scope", req.Scope)
	}
	tokens, raw, err := h.postForm(r, rec, "token_refresh", h.Issuer+"/oauth2/token", form)
	result := map[string]any{
		"token_response_raw": raw,
		"token_response":     tokens,
	}
	var errs []string
	if err != nil {
		errs = append(errs, err.Error())
	}
	notes := []string{
		"A successful refresh often rotates the refresh_token — always store the new one (if present) and discard the old.",
	}
	writeEnvelope(w, result, rec, notes, errs)
}

// postForm POSTs an application/x-www-form-urlencoded body and returns the
// parsed TokenResponse plus the raw JSON string. Parse errors are downgraded
// to the raw payload so the widget can still show a 400 / error_description.
func (h *Handler) postForm(r *http.Request, rec *httpx.Recorder, label, target string, form url.Values) (*TokenResponse, string, error) {
	client := httpx.NewTracingClient(rec, label)
	req, err := http.NewRequestWithContext(r.Context(), http.MethodPost, target, strings.NewReader(form.Encode()))
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("Accept", "application/json")
	resp, err := client.Do(req)
	if err != nil {
		return nil, "", err
	}
	_ = resp
	entries := rec.Entries()
	if len(entries) == 0 {
		return nil, "", nil
	}
	body := entries[len(entries)-1].ResponseBody
	if entries[len(entries)-1].ResponseStatus >= 400 {
		return nil, body, nil
	}
	var tokens TokenResponse
	_ = json.Unmarshal([]byte(body), &tokens)
	return &tokens, body, nil
}

// randomState produces a 16-byte base64url nonce suitable for use as the
// `state` parameter in an authorization request.
func randomState() string {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "state-fallback"
	}
	return base64.RawURLEncoding.EncodeToString(b)
}
