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

