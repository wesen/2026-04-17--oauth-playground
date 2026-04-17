# oauth-playground

A hands-on interactive textbook for learning **OAuth 2.0**, **OIDC**, and
**PKCE**. Single Go binary that embeds a real OIDC authorization server
plus a React + RTK Query SPA organized as an 11-chapter textbook with
**live widgets against the embedded server** — every request and response
the browser does is captured and rendered, so the mapping from concept to
wire bytes is never hidden.

## Quick start

    cd frontend
    pnpm install --store-dir="$PWD/.pnpm-store"
    pnpm build
    cd ..
    go build -o oauth-playground ./cmd/oauth-playground
    ./oauth-playground

Open <http://localhost:8080/>. Log in as `admin / password123`. Walk the
chapters in order.

For the full runbook (dev mode with Vite HMR + Go hot restart, curl-only
smoke test, debugging tips) see the
[playbook](ttmp/2026/04/17/OAP-0001--oauth-oidc-interactive-textbook-playground/playbook/01-run-the-textbook.md).

## Chapter map

1. **Why OAuth?** — delegated access, vocabulary, Discovery Inspector widget.
2. **Clients, Scopes, Grants** — public vs confidential, scopes the server
   supports, Dynamic Client Registration (RFC 7591) widget.
3. **Authorization Code Flow** — the three hops end-to-end, real browser
   redirect widget that starts and returns.
4. **PKCE** — what it defends, the S256 transform, verifier/challenge
   generator widget.
5. **The Authorization Request** — parameter-by-parameter inspector that
   lets you build URLs and reads their meaning off the server.
6. **The Token Endpoint** — pre-filled exchange widget that POSTs to
   `/oauth2/token` and renders the raw form-encoded body + response.
7. **ID Tokens (OIDC)** — JWT decoder + JWKS RS256 verifier, with live
   tamper-detection.
8. **Access Tokens & Introspection** — RFC 7662 introspection widget and
   a "use it as Bearer" protected-resource widget hitting
   `/api/lab/whoami`.
9. **Refresh Tokens** — `grant_type=refresh_token`, with before/after
   comparison that highlights which tokens rotated.
10. **Threat Model** — eight canonical attacks and their defenses, plus two
    deliberately-broken flows that let you watch the server reject them.
11. **Wiring into client-side-chat** — concrete recipe for porting the
    pattern into the sibling chat project.

## Architecture

```
oauth-playground (single Go binary)
  ├─ internal/oidc           fosite-backed OIDC server (adapted from
  │                          go-go-mcp/pkg/auth/oidc)
  │   routes mounted:
  │     /.well-known/openid-configuration
  │     /.well-known/oauth-authorization-server
  │     /oauth2/auth, /oauth2/token
  │     /login, /register, /jwks.json, /dev/callback
  │
  ├─ internal/lab            /api/lab/* handlers — the textbook's "live
  │                          cells"; every response carries an HTTP trace
  │                          captured by internal/httpx.TracingClient
  │     endpoints:
  │       GET  /api/lab/discovery
  │       POST /api/lab/pkce
  │       POST /api/lab/authorize-url
  │       POST /api/lab/exchange-code
  │       POST /api/lab/refresh
  │       POST /api/lab/jwt/decode
  │       GET  /api/lab/jwks
  │       POST /api/lab/introspect
  │       GET  /api/lab/whoami          (protected resource demo)
  │
  ├─ internal/httpx          TracingClient + Recorder, JSON helpers
  │
  ├─ cmd/oauth-playground    entry point; wires oidc + lab + SPA mux
  │
  └─ frontend                Vite + React 18 + TypeScript + RTK Query
                             11 chapter components consume labApi hooks
                             go:embed all:dist serves the built bundle
```

## Ticket & diary

All design discussion, implementation steps, and reviewer pointers live
in [OAP-0001](ttmp/2026/04/17/OAP-0001--oauth-oidc-interactive-textbook-playground/index.md):

- `design-doc/01-architecture-and-implementation-plan.md`
- `reference/01-diary.md` (step-by-step)
- `playbook/01-run-the-textbook.md`
- `changelog.md`, `tasks.md`

## Build targets

    make frontend-install    # pnpm install in frontend/
    make frontend-build      # pnpm build -> frontend/dist
    make backend-build       # go build; requires frontend/dist to exist
    make build               # both of the above
    make run                 # build then ./oauth-playground
    make test                # go test ./...
    make fmt                 # gofmt -w .
    make tidy                # go mod tidy
    make clean               # remove oauth-playground and frontend/dist
