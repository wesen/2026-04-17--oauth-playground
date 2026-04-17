# oauth-playground

A hands-on interactive textbook for learning OAuth 2.0, OIDC, and PKCE.

Single Go binary that:

1. Embeds a real OIDC authorization server (adapted from `go-go-mcp/pkg/auth/oidc`).
2. Serves a React + Vite + Redux Toolkit + RTK Query SPA, organized as a
   chapter-by-chapter textbook with live widgets.

Every widget performs a real HTTP round-trip against the embedded provider and
renders the full request / response trace, so the mapping from concept to wire
bytes is never hidden.

## Status

Work in progress. See ticket [OAP-0001](ttmp/2026/04/17/OAP-0001--oauth-oidc-interactive-textbook-playground/index.md).

## Quick start

    make frontend-install
    make build
    ./oauth-playground

Then open <http://localhost:8080/>.

For iteration, run the backend and Vite dev server in parallel:

    # terminal 1
    go run ./cmd/oauth-playground
    # terminal 2
    cd frontend && pnpm dev

The Vite dev server proxies `/api`, `/oauth2`, `/.well-known`, `/login`,
`/dev`, `/register`, and `/jwks.json` to the backend on `:8080`.

## Layout

    cmd/oauth-playground    single-binary entry point
    internal/oidc           vendored OIDC server (fosite-backed)
    internal/lab            /api/lab/* handlers — the textbook's "live cells"
    internal/httpx          small HTTP helpers (JSON writer, trace-wrapped client)
    frontend                Vite + React 18 + TS + RTK Query SPA
    ttmp                    docmgr workspace (tickets, design docs, diary)
