package lab

import (
	"crypto"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"math/big"
	"net/http"
	"strings"

	"github.com/wesen/oauth-playground/internal/httpx"
)

// JWTDecodeRequest is the input to /api/lab/jwt/decode.
type JWTDecodeRequest struct {
	Token string `json:"token"`
	// If non-empty, use this JWKS URL instead of the embedded issuer. Useful
	// for chapter 7 "bring your own JWT" exercises.
	JWKSURL string `json:"jwks_url"`
}

// JWTDecodeResult breaks a compact JWS into its three parts, decodes each
// JSON segment, and records whether the signature verifies against any key
// in the fetched JWKS.
type JWTDecodeResult struct {
	Raw         string         `json:"raw"`
	Parts       []string       `json:"parts"`
	Header      map[string]any `json:"header"`
	Payload     map[string]any `json:"payload"`
	Signature   string         `json:"signature"`
	Verified    *bool          `json:"verified"` // nil = not attempted
	KeyUsed     string         `json:"key_used,omitempty"`
	KeyAlg      string         `json:"key_alg,omitempty"`
	JWKS        map[string]any `json:"jwks,omitempty"`
	Explanation string         `json:"explanation"`
}

// handleJWTDecode parses a JWT, decodes header+payload, and (if alg is RS256)
// verifies the signature against the JWKS exposed by the embedded server.
func (h *Handler) handleJWTDecode(w http.ResponseWriter, r *http.Request) {
	var req JWTDecodeRequest
	if !parseOrBadRequest(w, r, &req) {
		return
	}
	rec := &httpx.Recorder{}
	if req.Token == "" {
		writeEnvelope(w, nil, rec, nil, []string{"missing `token`"})
		return
	}
	parts := strings.Split(req.Token, ".")
	if len(parts) != 3 {
		writeEnvelope(w, nil, rec, nil, []string{"token does not have three `.`-separated parts — not a compact-serialization JWS"})
		return
	}
	header, errH := decodeJSONSegment(parts[0])
	payload, errP := decodeJSONSegment(parts[1])
	var errs []string
	if errH != nil {
		errs = append(errs, "header decode: "+errH.Error())
	}
	if errP != nil {
		errs = append(errs, "payload decode: "+errP.Error())
	}

	result := JWTDecodeResult{
		Raw:         req.Token,
		Parts:       parts,
		Header:      header,
		Payload:     payload,
		Signature:   parts[2],
		Explanation: "A JWT is three base64url-encoded parts joined by `.`: header, payload, signature. The signature is computed over the literal bytes of `<header>.<payload>` — sign twice and you get different signatures if the base64 differs, which is why you must verify against the exact on-wire string.",
	}

	jwksURL := req.JWKSURL
	if jwksURL == "" {
		jwksURL = h.Issuer + "/jwks.json"
	}
	jwks, err := h.fetchJWKS(r, rec, jwksURL)
	if err != nil {
		errs = append(errs, "jwks fetch: "+err.Error())
	} else {
		result.JWKS = jwks
		alg, _ := header["alg"].(string)
		kid, _ := header["kid"].(string)
		result.KeyAlg = alg
		if alg == "RS256" {
			verified, keyUsed, vErr := verifyRS256(parts, jwks, kid)
			if vErr != nil {
				errs = append(errs, "verify: "+vErr.Error())
			} else {
				result.Verified = &verified
				result.KeyUsed = keyUsed
			}
		} else {
			errs = append(errs, "verification skipped: alg="+alg+" not implemented here (only RS256 is wired up).")
		}
	}

	writeEnvelope(w, result, rec, nil, errs)
}

// handleJWKS is a simple passthrough + pretty-print for the JWKS endpoint.
func (h *Handler) handleJWKS(w http.ResponseWriter, r *http.Request) {
	rec := &httpx.Recorder{}
	jwksURL := h.Issuer + "/jwks.json"
	doc, err := h.fetchJWKS(r, rec, jwksURL)
	if err != nil {
		writeEnvelope(w, nil, rec, nil, []string{err.Error()})
		return
	}
	result := map[string]any{
		"url":         jwksURL,
		"jwks":        doc,
		"explanation": "Each key advertises `kty` (key type, e.g., RSA), `alg` (signing algorithm), `use` (sig or enc), and `kid` (key id). A JWT `kid` header tells the verifier which key from this set to pick.",
	}
	writeEnvelope(w, result, rec, nil, nil)
}

func (h *Handler) fetchJWKS(r *http.Request, rec *httpx.Recorder, url string) (map[string]any, error) {
	client := httpx.NewTracingClient(rec, "jwks")
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/json")
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	_ = resp
	entries := rec.Entries()
	if len(entries) == 0 {
		return nil, nil
	}
	body := entries[len(entries)-1].ResponseBody
	var out map[string]any
	if err := json.Unmarshal([]byte(body), &out); err != nil {
		return nil, err
	}
	return out, nil
}

func decodeJSONSegment(s string) (map[string]any, error) {
	raw, err := base64.RawURLEncoding.DecodeString(s)
	if err != nil {
		return nil, err
	}
	out := map[string]any{}
	if err := json.Unmarshal(raw, &out); err != nil {
		return nil, err
	}
	return out, nil
}

// verifyRS256 walks the JWKS, finds the matching kid (or tries each key if no
// kid is specified), reconstructs the RSA public key from n+e, and verifies
// the signature over `<header>.<payload>`.
func verifyRS256(parts []string, jwks map[string]any, kid string) (bool, string, error) {
	keysRaw, _ := jwks["keys"].([]any)
	signedInput := []byte(parts[0] + "." + parts[1])
	sigBytes, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil {
		return false, "", err
	}
	hashed := sha256.Sum256(signedInput)
	for _, kRaw := range keysRaw {
		km, _ := kRaw.(map[string]any)
		if kid != "" {
			if kidVal, _ := km["kid"].(string); kidVal != kid {
				continue
			}
		}
		if kty, _ := km["kty"].(string); kty != "RSA" {
			continue
		}
		nStr, _ := km["n"].(string)
		eStr, _ := km["e"].(string)
		nB, err1 := base64.RawURLEncoding.DecodeString(nStr)
		eB, err2 := base64.RawURLEncoding.DecodeString(eStr)
		if err1 != nil || err2 != nil {
			continue
		}
		pub := &rsa.PublicKey{
			N: new(big.Int).SetBytes(nB),
			E: int(new(big.Int).SetBytes(eB).Int64()),
		}
		if err := rsa.VerifyPKCS1v15(pub, crypto.SHA256, hashed[:], sigBytes); err == nil {
			id, _ := km["kid"].(string)
			return true, id, nil
		}
	}
	return false, "", nil
}
