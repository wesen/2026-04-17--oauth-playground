# Changelog

## 2026-04-17

- Initial workspace created


## 2026-04-17

Step 2: scaffold repo — go.mod, layout, Makefile, main skeleton with /healthz

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/Makefile — dev/build/run targets
- /home/manuel/code/wesen/2026-04-17--oauth-playground/cmd/oauth-playground/main.go — HTTP server entry point with TODOs for OIDC/lab wiring


## 2026-04-17

Step 3: vendor OIDC server into internal/oidc; wire Server.Routes; smoke-test discovery/AS-metadata/JWKS/login/healthz all 200

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/cmd/oauth-playground/main.go — Wires oidc.Server.Routes into the mux
- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/oidc/server.go — Embedded OIDC server (fosite-backed)


## 2026-04-17

Step 4: lab API skeleton + trace-capturing httpx client; 9 stubbed /api/lab/* routes registered

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/httpx/trace.go — TracingClient + Recorder + TraceEntry
- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/lab/handler.go — /api/lab/* route registration and uniform Envelope


## 2026-04-17

Step 5: all 9 lab endpoints implemented; oidc.Server patched to grant scopes and surface subject from stored request session; e2e curl flow verified

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/lab/authorize.go — authorize URL builder with per-param notes
- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/lab/discovery.go — discovery fetch + per-field annotations
- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/lab/exchange.go — code exchange + refresh grant against /oauth2/token
- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/lab/introspect.go — introspection + whoami protected resource
- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/lab/jwt.go — JWT decode + RS256 JWKS verification
- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/lab/pkce.go — code_verifier + S256 challenge generator
- /home/manuel/code/wesen/2026-04-17--oauth-playground/internal/oidc/server.go — auto-grant scopes and fix introspection subject lookup


## 2026-04-17

Step 6: React+Vite+RTK-Query frontend scaffolded with 11-chapter route table; go:embed wires dist into the single binary; SPA fallback handler tested

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/embed.go — go:embed all:dist for single-binary build
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/api/labApi.ts — RTK Query slice typed against all /api/lab/* endpoints
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/app/App.tsx — Sidebar + chapter routes
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/app/flowSlice.ts — Cross-chapter state (PKCE
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/vite.config.ts — Dev-server proxy for all backend paths


## 2026-04-17

Step 7: shared widget primitives (RequestResponsePane, TraceView, JsonView, CopyButton, ConceptCallout) + dark-theme CSS

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/styles/global.css — Widget styles and dark-theme palette
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/widgets/RequestResponsePane.tsx — 3-col widget chrome with trace pane
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/widgets/TraceView.tsx — Per-request trace card rendering


## 2026-04-17

Step 8: chapters 1-4 (Why OAuth, Clients, Auth Code Flow, PKCE) implemented with live widgets + /labs/callback landing

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/chapters/Chapter1_WhyOAuth.tsx — discovery inspector
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/chapters/Chapter3_AuthCodeFlow.tsx — redirect-based auth code flow widget
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/chapters/Chapter4_PKCE.tsx — PKCE S256 vs plain generator
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/pages/CallbackLanding.tsx — OAuth callback landing + redux dispatch


## 2026-04-17

Step 9: chapters 5-7 (Auth Request inspector, Token Endpoint exchange, ID Tokens + JWKS verification)

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/chapters/Chapter6_TokenEndpoint.tsx — token exchange widget
- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/chapters/Chapter7_IDTokens.tsx — JWT decoder + JWKS verifier


## 2026-04-17

Step 10: chapters 8-10 (Access Tokens + Introspection, Refresh rotation, Threat Model)

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/chapters/Chapter10_ThreatModel.tsx — narrative + deliberately-broken flows


## 2026-04-17

Step 11: chapter 11 — reference recipe for wiring auth into ../2026-04-17--client-side-chat

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/frontend/src/chapters/Chapter11_Wiring.tsx — concrete retrofit plan for client-side-chat


## 2026-04-17

Step 12: playbook + polished README; end-to-end smoke all green (SPA, 9 lab endpoints, real auth code flow with PKCE, jwt verify, introspect, whoami, refresh rotation)

### Related Files

- /home/manuel/code/wesen/2026-04-17--oauth-playground/README.md — front page
- /home/manuel/code/wesen/2026-04-17--oauth-playground/ttmp/2026/04/17/OAP-0001--oauth-oidc-interactive-textbook-playground/playbook/01-run-the-textbook.md — runbook + debug notes

