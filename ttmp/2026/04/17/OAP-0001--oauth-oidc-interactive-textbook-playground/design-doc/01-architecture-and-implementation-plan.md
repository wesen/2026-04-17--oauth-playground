---
Title: Architecture and Implementation Plan
Ticket: OAP-0001
Status: active
Topics:
    - backend
    - frontend
    - oauth
    - pkce
    - textbook
DocType: design-doc
Intent: long-term
Owners: [manuel]
RelatedFiles: []
ExternalSources: []
Summary: "Go backend + React/RTK-Query frontend that teaches OAuth 2.0 / OIDC / PKCE via an interactive textbook backed by a real embedded OIDC server."
LastUpdated: 2026-04-17T00:00:00-04:00
WhatFor: "Give the user (new to OAuth) a hands-on learning tool where every concept can be poked at against a real, local OIDC provider."
WhenToUse: "Use as the canonical plan for building the oauth-playground application, then as the reference when the user builds the client-side-chat auth layer."
---

# Architecture and Implementation Plan

## Executive Summary

Build a single-binary Go application that (1) embeds a real OIDC authorization server (from go-go-mcp/pkg/auth/oidc), (2) serves a React/RTK-Query frontend that is structured as an **interactive textbook** about OAuth 2.0, OIDC, and PKCE. Every chapter in the textbook has one or more live widgets that talk to the **same local provider**, so the user sees real authorization URLs, real codes, real tokens, real JWKS, real introspection — not canned screenshots. The eventual output is both a learning artifact and a reference implementation for wiring the exact same flow into the sibling `2026-04-17--client-side-chat` project.

## Problem Statement

The user is new to OAuth 2.0 / OIDC / PKCE and wants to build an auth layer for `../2026-04-17--client-side-chat` (a chat backend + browser frontend that today has no authentication). Reading the RFCs cold is painful. What the user needs is a **scaffolded, interactive textbook** where:

- Each concept (authorization endpoint, code challenge, token endpoint, JWKS, id_token, refresh token, etc.) is paired with a widget that *performs* the step against a real server.
- The widget shows the **exact HTTP request** being sent and the **exact response** coming back — including headers — so the mapping from text to wire bytes is never hidden.
- The state of a flow can be **inspected mid-flight** (e.g., show the `code_verifier` before exchange, the raw `code`, the signed `id_token` with its header/payload/signature, and the JWK used to verify it).
- All widgets run against the **same in-process OIDC server**, so the user controls the issuer, can register clients dynamically, and can reset/seed/replay the flow.

## Proposed Solution

### High-level architecture

```
+------------------------------------------------------------+
| oauth-playground (single Go binary)                         |
|                                                             |
|  +--- net/http mux ----------------------------+            |
|  |                                              |            |
|  |  /oauth/*  (embedded OIDC server)           |            |
|  |    - /.well-known/openid-configuration      |            |
|  |    - /.well-known/oauth-authorization-server|            |
|  |    - /oauth2/auth, /oauth2/token            |            |
|  |    - /login, /register, /jwks.json          |            |
|  |    - /dev/callback                          |            |
|  |                                              |            |
|  |  /api/*    (textbook lab API, RTK-Query)    |            |
|  |    - GET /api/lab/discovery                 |            |
|  |    - POST /api/lab/pkce                     |            |
|  |    - POST /api/lab/authorize-url            |            |
|  |    - POST /api/lab/exchange-code            |            |
|  |    - POST /api/lab/introspect               |            |
|  |    - POST /api/lab/jwt/decode               |            |
|  |    - POST /api/lab/refresh                  |            |
|  |    - GET  /api/lab/jwks                     |            |
|  |                                              |            |
|  |  /  (embedded React SPA via go:embed)       |            |
|  +----------------------------------------------+            |
+------------------------------------------------------------+
                    ^
                    | localhost:8080
                    v
              +-----------+
              | Browser    |
              | React SPA  |
              | RTK Query  |
              +-----------+
```

The SPA is **an MDX-like textbook** (markdown chapters with React widgets). All widgets call `/api/lab/*` via RTK Query, which in turn either (a) hits the embedded OIDC server internally, (b) performs pure-crypto helpers in Go (PKCE, JWT decode, JWKS fetch), or (c) returns a step-by-step trace of what the standards say should happen. The OIDC server is also **directly reachable from the browser** for real redirect flows (`/oauth2/auth` → `/login` → `/dev/callback`).

### Two kinds of widgets

1. **Server-assisted widgets** (RTK Query → Go `/api/lab/*`). Used when we want a controlled, instrumented trace: e.g., building the PKCE `code_verifier`+`code_challenge`, or doing the token exchange with a raw HTTP trace attached to the response.
2. **Full-redirect widgets** (browser → `/oauth2/auth`). Used for the Authorization Code flow end-to-end, because redirect-based UX can only be taught by actually redirecting. The dev callback page captures `code`+`state` and hands them back to the tutorial.

### Textbook chapters (initial outline)

1. **Why OAuth?** — access delegation vs. password sharing. Widget: Discovery Inspector (fetch `/.well-known/openid-configuration` and pretty-print it).
2. **Clients, Scopes, Grants** — Widget: Dynamic Client Registration form (calls `/register`), lists registered clients.
3. **Authorization Code Flow** — Widget: Auth URL Builder (pick client, scopes, state) → big red "Start Flow" button that actually redirects.
4. **PKCE** — Widget: `code_verifier` generator + S256 `code_challenge` with side-by-side byte views; "what happens if I use plain?" toggle.
5. **The Authorization Request** — Widget: Annotated inspector that breaks down a running `/oauth2/auth` URL parameter-by-parameter.
6. **The Token Endpoint** — Widget: Exchange-Code form (pre-filled from the code captured at step 3); shows full request/response, including RFC6749 error codes when you break it.
7. **ID Tokens (OIDC)** — Widget: JWT decoder with header/payload/signature panels; fetches JWKS and shows signature verification.
8. **Access Tokens & Introspection** — Widget: "Use token against a protected resource" button (we'll add a `/api/whoami` endpoint on the playground).
9. **Refresh Tokens** — Widget: Refresh form, shows token rotation.
10. **Threat Model** — Widget: deliberately-broken flows (state mismatch, PKCE missing, open redirect) that show the exact server error.
11. **Wiring into client-side-chat** — reference chapter: how to drop the same flow into `../2026-04-17--client-side-chat` (redirect URIs, frontend lib, backend middleware).

### Backend design

- Module name: `github.com/wesen/oauth-playground`.
- Packages:
  - `internal/oidc/` — vendored/adapted copy of `go-go-mcp/pkg/auth/oidc` (we need to pull in `server.go` + `exports.go` plus the fosite/sqlite deps).
  - `internal/lab/` — textbook lab handlers (`/api/lab/*`) + helpers for PKCE, JWT decode, JWKS fetch, trace capture.
  - `internal/httpx/` — small helpers (JSON writer, CORS if needed, trace-wrapped http.Client).
  - `cmd/oauth-playground/main.go` — wires oidc.Server, lab.Handler, embedded SPA, starts one listener.
- Deps: fosite v0.49.0, mattn/go-sqlite3, x/crypto, pkg/errors, zerolog (already in the oidc package), plus `github.com/gorilla/mux` or just `http.ServeMux` (prefer the latter to minimize deps).
- The whole server runs on one port (default `:8080`). The OIDC issuer is `http://localhost:8080`; all redirect URIs point at `/dev/callback` or `/labs/callback`.

### Frontend design

- Bundler: **Vite** + React 18 + TypeScript.
- State/data: **Redux Toolkit + RTK Query**. One RTK Query API slice (`labApi`) with endpoints mirroring `/api/lab/*`.
- Routing: `react-router-dom` v6, one route per chapter.
- Textbook rendering: keep it as **TSX pages** (not MDX) — each chapter is a component that imports its widgets. Keeps build simple, avoids an MDX toolchain for v1.
- UI: plain CSS or a small CSS framework (open-props or tailwind). Keep the visual density *high*: every widget should show a "request / response / interpretation" column layout so the wire reality is always on-screen.
- Embedded into Go via `go:embed` on the Vite `dist/` output (see sibling skill `go-web-frontend-embed`).

### Build & dev loop

- Dev: run `go run ./cmd/oauth-playground` on `:8080` + `pnpm dev` (Vite) on `:5173` with a `/api` and `/oauth2` and `/.well-known` and `/login` and `/dev` and `/register` and `/jwks.json` proxy to `:8080`.
- Prod: `make build` → `pnpm build` (emits `frontend/dist`) → `go build -o oauth-playground ./cmd/oauth-playground` → single binary serves both SPA and OIDC.
- Makefile: `make dev`, `make build`, `make run`, `make test`, `make clean`.

## Design Decisions

- **Single binary, single port.** Simpler mental model for a learner; redirect URIs and issuer stay coherent across dev/prod. We do not run the OIDC server as a separate service.
- **Copy, don't import, the oidc package.** The `go-go-mcp` package is internal to a sibling repo; we vendor `server.go` + `exports.go` into `internal/oidc/` so this project is standalone and can be modified for pedagogy (e.g., adding verbose traces).
- **RTK Query for the lab API.** The user explicitly asked for it, and caching + auto-refetch + typed hooks map beautifully to "every widget has a lab API endpoint".
- **TSX chapters, not MDX.** MDX adds build complexity with little payoff for v1; plain TSX lets every chapter import its widgets directly.
- **Trace-heavy responses.** Every `/api/lab/*` response includes a `trace` field: list of `{label, method, url, requestHeaders, requestBody, responseHeaders, responseStatus, responseBody, elapsedMs}` entries so widgets can render the raw HTTP. This is the single most important pedagogical lever.
- **Real browser redirects for the auth code step.** We deliberately do the full browser redirect dance for the Auth Code flow widget — not a simulated redirect — because the one thing that confuses newcomers most is the redirect hop itself.

## Alternatives Considered

- **Separate OIDC server + static frontend.** Rejected: more moving parts, more setup friction for a solo learner.
- **MDX textbook.** Rejected for v1: MDX is great for docs-sites but adds toolchain complexity; plain TSX with per-chapter components is lighter and just as readable.
- **Mock the OIDC server in TypeScript.** Rejected: the whole point is *real* HTTP, real JWTs, real JWKS verification.
- **Use Next.js.** Rejected: we need a Go backend as the trunk; Vite + Go embed keeps the story simple.
- **Use a hosted Auth0/Keycloak.** Rejected: offline-friendly, deterministic state, and full control over error conditions matter more than realism-of-provider.

## Implementation Plan

High-level phases (maps 1:1 to TaskCreate tasks):

1. **Scaffold repo.** go.mod, Makefile, directory layout (`cmd/`, `internal/`, `frontend/`), README stub. Set up `go-web-frontend-embed` pattern.
2. **Vendor the OIDC server.** Copy `go-go-mcp/pkg/auth/oidc/{server.go,exports.go}` into `internal/oidc/`, fix imports, make it compile, wire `Routes(mux)` into `cmd/oauth-playground/main.go`. Confirm `/.well-known/openid-configuration` works.
3. **Lab API skeleton.** `internal/lab/handler.go` with all endpoints stubbed and a `trace` helper. JSON contracts for every lab endpoint (zero-arg widgets first, then parameterized).
4. **Lab API implementation.**
   - `GET /api/lab/discovery` — fetch `/.well-known/openid-configuration` via an instrumented `http.Client` and return body + trace.
   - `POST /api/lab/pkce` — generate `code_verifier` + `code_challenge` (S256), return both + base64url breakdown.
   - `POST /api/lab/authorize-url` — build an `/oauth2/auth?...` URL from params; return URL + parameter-by-parameter annotation.
   - `POST /api/lab/exchange-code` — POST to `/oauth2/token`, return full trace + token response.
   - `POST /api/lab/jwt/decode` — parse JWT, return header/payload/signature + RSA verify against JWKS.
   - `GET /api/lab/jwks` — passthrough + pretty-printed.
   - `POST /api/lab/introspect` — call `Server.IntrospectAccessToken` + return subject/client/expiry.
   - `POST /api/lab/refresh` — call token endpoint with refresh_token grant.
5. **Frontend scaffold.** Vite + React 18 + TS + RTK + RTK Query + react-router-dom. One empty `labApi` slice. Shell layout with sidebar nav + content area.
6. **Shared widget primitives.** `<RequestResponsePane>`, `<Trace>`, `<JsonView>`, `<CopyButton>`, `<ConceptCallout>`.
7. **Chapters 1–4.** Why OAuth / Discovery, Clients+Scopes+Grants, Auth Code Flow, PKCE.
8. **Chapters 5–7.** Auth Request annotation, Token Endpoint, ID Tokens.
9. **Chapters 8–10.** Access Tokens + Introspection, Refresh, Threat Model.
10. **Chapter 11 (wiring into client-side-chat).** Reference chapter + a small checklist.
11. **Playbook + polish.** README with `make run`, screenshots, quick-start.

Each phase gets its own commit(s) and updates the diary + changelog.

## Open Questions

- Do we want per-user SQLite persistence, or in-memory-only for v1? **Start in-memory**; add SQLite behind a flag when it comes up naturally.
- Do we need HTTPS for PKCE? Fosite's `EnforcePKCEForPublicClients` works over HTTP for localhost; document this caveat on the Threat Model page.
- Do we want to support implicit flow for historical context? **Yes, but read-only**: show the old URL shape, do not actually implement it.

## References

- `/home/manuel/code/wesen/corporate-headquarters/go-go-mcp/pkg/auth/oidc/server.go` — source of the embedded OIDC server.
- `/home/manuel/code/wesen/corporate-headquarters/go-go-mcp/pkg/embeddable/examples/oidc/main.go` — reference main for wiring.
- `/home/manuel/code/wesen/2026-04-17--client-side-chat/` — downstream consumer of the auth pattern we teach here.
- RFC 6749 (OAuth 2.0), RFC 7636 (PKCE), OpenID Connect Core 1.0.
