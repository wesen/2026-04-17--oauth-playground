package lab

import (
	"net/http"
	"net/url"
	"strings"

	"github.com/wesen/oauth-playground/internal/httpx"
)

// AuthorizeURLRequest is the input to /api/lab/authorize-url. All fields are
// optional so chapter-5 widgets can build a URL incrementally and show how
// each parameter affects the result. Defaults match the embedded OIDC dev
// client so the "just run the flow" path works with no config.
type AuthorizeURLRequest struct {
	ClientID            string   `json:"client_id"`             // default: "dev-client"
	RedirectURI         string   `json:"redirect_uri"`          // default: "{issuer}/dev/callback"
	ResponseType        string   `json:"response_type"`         // default: "code"
	Scopes              []string `json:"scopes"`                // default: ["openid","profile","offline_access"]
	State               string   `json:"state"`                 // default: random nonce
	CodeChallenge       string   `json:"code_challenge"`        // required for PKCE (public clients)
	CodeChallengeMethod string   `json:"code_challenge_method"` // default: "S256"
}

// AuthorizeURLResult contains the built URL plus a parameter-by-parameter
// annotation so the textbook can render a "click any param to learn about it"
// view without the frontend having to maintain its own RFC quote table.
type AuthorizeURLResult struct {
	URL        string       `json:"url"`
	Endpoint   string       `json:"endpoint"`
	Parameters []ParamEntry `json:"parameters"`
	Warnings   []string     `json:"warnings,omitempty"`
	Next       []string     `json:"next_steps"`
}

// ParamEntry describes a single URL query parameter. Note is kept terse so the
// widget can show it as a tooltip without clipping.
type ParamEntry struct {
	Name  string `json:"name"`
	Value string `json:"value"`
	Note  string `json:"note"`
}

var authorizeParamNotes = map[string]string{
	"client_id":             "Opaque client identifier. For a public SPA, the dev client is `dev-client`.",
	"redirect_uri":          "Exact URL the server will redirect to after login. Must match a registered redirect_uri byte-for-byte.",
	"response_type":         "`code` selects the Authorization Code flow (the only flow you should use).",
	"scope":                 "Space-separated list. `openid` requests an id_token; `offline_access` requests a refresh_token.",
	"state":                 "Opaque value the server echoes back. Client MUST verify it matches to defend against CSRF.",
	"code_challenge":        "PKCE challenge; base64url(sha256(code_verifier)) for S256. Bound to the authorization code.",
	"code_challenge_method": "PKCE transform used to build code_challenge. Always `S256` unless you have a very good reason.",
}

func (h *Handler) handleAuthorizeURL(w http.ResponseWriter, r *http.Request) {
	var req AuthorizeURLRequest
	if !parseOrBadRequest(w, r, &req) {
		return
	}
	rec := &httpx.Recorder{}

	clientID := req.ClientID
	if clientID == "" {
		clientID = "dev-client"
	}
	redirectURI := req.RedirectURI
	if redirectURI == "" {
		redirectURI = h.Issuer + "/dev/callback"
	}
	responseType := req.ResponseType
	if responseType == "" {
		responseType = "code"
	}
	scopes := req.Scopes
	if len(scopes) == 0 {
		scopes = []string{"openid", "profile", "offline_access"}
	}
	state := req.State
	if state == "" {
		state = randomState()
	}
	method := req.CodeChallengeMethod
	if method == "" {
		method = "S256"
	}

	q := url.Values{}
	q.Set("client_id", clientID)
	q.Set("redirect_uri", redirectURI)
	q.Set("response_type", responseType)
	q.Set("scope", strings.Join(scopes, " "))
	q.Set("state", state)
	if req.CodeChallenge != "" {
		q.Set("code_challenge", req.CodeChallenge)
		q.Set("code_challenge_method", method)
	}

	endpoint := h.Issuer + "/oauth2/auth"
	full := endpoint + "?" + q.Encode()

	params := []ParamEntry{
		{Name: "client_id", Value: clientID, Note: authorizeParamNotes["client_id"]},
		{Name: "redirect_uri", Value: redirectURI, Note: authorizeParamNotes["redirect_uri"]},
		{Name: "response_type", Value: responseType, Note: authorizeParamNotes["response_type"]},
		{Name: "scope", Value: strings.Join(scopes, " "), Note: authorizeParamNotes["scope"]},
		{Name: "state", Value: state, Note: authorizeParamNotes["state"]},
	}
	if req.CodeChallenge != "" {
		params = append(params,
			ParamEntry{Name: "code_challenge", Value: req.CodeChallenge, Note: authorizeParamNotes["code_challenge"]},
			ParamEntry{Name: "code_challenge_method", Value: method, Note: authorizeParamNotes["code_challenge_method"]},
		)
	}

	warnings := []string{}
	if req.CodeChallenge == "" {
		warnings = append(warnings, "no code_challenge supplied — this request will fail against a public client because the server enforces PKCE.")
	}
	if method == "plain" {
		warnings = append(warnings, "code_challenge_method=plain is accepted by some servers but should never be used in production.")
	}

	result := AuthorizeURLResult{
		URL:        full,
		Endpoint:   endpoint,
		Parameters: params,
		Warnings:   warnings,
		Next: []string{
			"Redirect the browser to URL.",
			"User authenticates at /login.",
			"Server redirects to redirect_uri with `?code=<opaque>&state=<echoed>`.",
			"Client checks state, then POSTs {grant_type:authorization_code, code, redirect_uri, client_id, code_verifier} to /oauth2/token.",
		},
	}
	writeEnvelope(w, result, rec, nil, nil)
}
