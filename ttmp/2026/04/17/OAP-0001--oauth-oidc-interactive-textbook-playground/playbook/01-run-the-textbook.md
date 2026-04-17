---
Title: Run the Textbook
Ticket: OAP-0001
Status: active
Topics:
    - backend
    - frontend
    - oauth
    - textbook
DocType: playbook
Intent: long-term
Owners: [manuel]
RelatedFiles: []
ExternalSources: []
Summary: "Step-by-step instructions for running the OAuth/OIDC playground in dev and single-binary modes."
LastUpdated: 2026-04-17T00:00:00-04:00
WhatFor: "Get a reader to a working, interactive textbook in under 60 seconds, and show how to debug each piece when something goes wrong."
WhenToUse: "First-time setup, onboarding, or when the end-to-end flow breaks."
---

# Run the Textbook

## Purpose

Boot the OAuth/OIDC interactive textbook playground, either against a
live Vite dev server (fast iteration on the frontend) or as a single
compiled Go binary with the SPA embedded.

## Environment Assumptions

- Go 1.22+ (`go version`).
- Node 22+ (`node --version`), pnpm 10+ (`pnpm --version`).
- Nothing listening on `:8080` (change with `-addr=:9999` if needed).
- Linux / macOS. Windows untested.

## Single-binary mode (no Vite)

```bash
cd frontend && pnpm install --store-dir="$PWD/.pnpm-store"
pnpm build                  # emits frontend/dist
cd ..
go build -o oauth-playground ./cmd/oauth-playground
./oauth-playground          # serves :8080
open http://localhost:8080/
```

Log in as `admin / password123`.

## Dev mode (two processes, faster iteration)

Terminal 1 — backend:

```bash
go run ./cmd/oauth-playground
# or on a different port:
# go run ./cmd/oauth-playground -addr=:8090 -issuer=http://localhost:8090
```

Terminal 2 — Vite dev server:

```bash
cd frontend
OAP_BACKEND=http://localhost:8080 pnpm dev
# Vite serves on http://localhost:5173 with /api, /oauth2, /.well-known,
# /login, /register, /dev, /jwks.json, /healthz all proxied to OAP_BACKEND.
```

Open <http://localhost:5173>. HMR is active on the frontend; backend
needs `go run` restart for changes.

## Smoke test (curl, no browser)

```bash
# 1) discovery
curl -sS http://localhost:8080/.well-known/openid-configuration | jq .

# 2) PKCE pair via lab
curl -sS -X POST -H 'Content-Type: application/json' \
  -d '{"method":"S256"}' http://localhost:8080/api/lab/pkce | jq .

# 3) log in and capture session cookie
curl -sS -c /tmp/oap.cookies -X POST \
  -d 'username=admin&password=password123&return_to=/' \
  -o /dev/null http://localhost:8080/login

# 4) authorize (replace CHALLENGE with the challenge from step 2)
curl -sS -b /tmp/oap.cookies -o /dev/null -w '%{redirect_url}\n' \
  "http://localhost:8080/oauth2/auth?client_id=dev-client&redirect_uri=http%3A%2F%2Flocalhost%3A8080%2Fdev%2Fcallback&response_type=code&scope=openid+offline_access&state=smoke-state-1234&code_challenge=CHALLENGE&code_challenge_method=S256"
# extract code from the redirect_url ?code=...

# 5) exchange (replace CODE and VERIFIER from steps 4 + 2)
curl -sS -X POST -H 'Content-Type: application/json' \
  -d '{"code":"CODE","code_verifier":"VERIFIER"}' \
  http://localhost:8080/api/lab/exchange-code | jq .
```

## Exit Criteria

- <http://localhost:8080/ch/why-oauth> loads and the Discovery
  Inspector widget's "Result" panel shows the parsed discovery
  document.
- Chapter 3's "Build URL & Start Flow" redirects to `/login`, accepts
  `admin / password123`, and returns to `/labs/callback?code=...`.
- Chapter 6's token exchange returns a JSON object with
  `access_token`, `id_token`, and `refresh_token` all populated.
- Chapter 7's JWT decoder reports `verified: true` (green) on the
  id_token issued by Chapter 6.

## Notes / Debugging

- **"address already in use"**: some other process is bound to `:8080`.
  Run `lsof -i :8080` or pass `-addr=:9999` and open the matching
  port.
- **Frontend build fails with EROFS on pnpm store**: pass
  `--store-dir="$PWD/.pnpm-store"` to pnpm install, as in the single
  binary recipe above. The default `~/.local/share/pnpm/store` may
  be read-only in sandboxed environments.
- **State validation rejects the authorize request**: fosite requires
  `state` ≥ 8 chars. The lab builder generates a 16-byte base64url
  nonce by default.
- **id_token is missing from the token response**: the auth request
  must include the `openid` scope. The vendored
  `internal/oidc/server.go` was patched to auto-grant every requested
  scope at the authorize step; without that patch, fosite returns an
  access_token with empty scope and no id_token.
- **whoami returns subject empty**: ensure you are using the patched
  `IntrospectAccessToken` that reads `ar.GetSession().(*openid.DefaultSession).Subject`;
  the upstream version reads the caller-provided `sess` which is not
  always populated.
