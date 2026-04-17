package lab

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"net/http"

	"github.com/wesen/oauth-playground/internal/httpx"
)

// PKCERequest controls PKCE material generation. All fields optional; defaults
// produce a 32-byte verifier and S256 challenge.
type PKCERequest struct {
	VerifierBytes int    `json:"verifier_bytes"` // 32..96 allowed; default 32
	Method        string `json:"method"`         // "S256" (default) or "plain"
}

// PKCEResult contains everything a chapter-4 widget needs to show the PKCE
// transform end-to-end, including raw byte views so the reader can see why
// base64url(sha256(verifier)) is the thing the server gets to compare.
type PKCEResult struct {
	Verifier        string `json:"verifier"`
	VerifierLength  int    `json:"verifier_length"`
	VerifierRawHex  string `json:"verifier_raw_hex"`
	Method          string `json:"method"`
	Challenge       string `json:"challenge"`
	ChallengeRawHex string `json:"challenge_raw_hex"`
	HashAlg         string `json:"hash_alg"`
	Explanation     string `json:"explanation"`
}

// handlePKCE generates a fresh PKCE pair using the requested method. The
// authorization request sends the challenge; the token request sends the
// verifier. The server hashes the verifier and compares against the stored
// challenge — a passive attacker who only sniffs the authorization request
// cannot reverse sha256 to produce a valid verifier.
func (h *Handler) handlePKCE(w http.ResponseWriter, r *http.Request) {
	var req PKCERequest
	if !parseOrBadRequest(w, r, &req) {
		return
	}
	rec := &httpx.Recorder{}

	n := req.VerifierBytes
	if n < 32 {
		n = 32
	}
	if n > 96 {
		n = 96
	}
	method := req.Method
	if method == "" {
		method = "S256"
	}

	raw := make([]byte, n)
	if _, err := rand.Read(raw); err != nil {
		writeEnvelope(w, nil, rec, nil, []string{"random source failed: " + err.Error()})
		return
	}
	verifier := base64.RawURLEncoding.EncodeToString(raw)

	var challenge string
	var challengeHex string
	var hashAlg string
	switch method {
	case "plain":
		challenge = verifier
		challengeHex = hex.EncodeToString([]byte(verifier))
		hashAlg = "none (challenge == verifier)"
	default:
		method = "S256"
		sum := sha256.Sum256([]byte(verifier))
		challenge = base64.RawURLEncoding.EncodeToString(sum[:])
		challengeHex = hex.EncodeToString(sum[:])
		hashAlg = "SHA-256"
	}

	result := PKCEResult{
		Verifier:        verifier,
		VerifierLength:  len(verifier),
		VerifierRawHex:  hex.EncodeToString(raw),
		Method:          method,
		Challenge:       challenge,
		ChallengeRawHex: challengeHex,
		HashAlg:         hashAlg,
		Explanation:     "The verifier is sent ONLY at the token endpoint. The challenge (derived from the verifier via the chosen method) is sent at the authorization endpoint. The server recomputes the transform and compares. `plain` is strongly discouraged because an attacker with the authorization request can replay the code without the verifier.",
	}
	notes := []string{
		"Send the challenge in the browser redirect (authorization request).",
		"Send the verifier in the code exchange (token request).",
		"Use S256 in production; `plain` exists only for clients that cannot do SHA-256.",
	}
	writeEnvelope(w, result, rec, notes, nil)
}
