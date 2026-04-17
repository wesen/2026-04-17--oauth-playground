---
Title: Diary
Ticket: OAP-0001
Status: active
Topics:
    - backend
    - frontend
    - oauth
    - textbook
DocType: reference
Intent: long-term
Owners: [manuel]
RelatedFiles: []
ExternalSources: []
Summary: "Chronological implementation diary for the OAuth/OIDC interactive textbook playground."
LastUpdated: 2026-04-17T00:00:00-04:00
WhatFor: "Capture step-by-step what was built, why, what worked, what broke, and how to validate."
WhenToUse: "Append a new Step N entry any time a meaningful implementation step completes."
---

# Diary

## Goal

Record the implementation journey of OAP-0001 (OAuth/OIDC interactive textbook playground): every non-trivial step, what was tried, what worked, what failed, and what future readers should know to validate the work.

## Step 1: Ticket setup, exploration, and planning

Set up the OAP-0001 ticket, explored the two reference codebases, and wrote the architecture + implementation plan. Before writing any code we needed to pin down the shape of the final artifact (single-binary playground with embedded OIDC server + React/RTK-Query textbook) because that choice drives everything downstream — module name, deps, dev loop, chapter-by-chapter widget API.

### Prompt Context

**User prompt (verbatim):** "look at ../corporate-headquarters/go-go-mcp/pkg/auth/oidc/ and make a go backend + react frontend (rtk-query) to make a detailed interactive textbook that teaches mes everything about OAUTH / PKCE because I am new to it and I want to build the attached system in ../2026-04-17--client-side-chat . It should be a detailed textbook with real interactive widgets against a real oauth/oidc server so that I can get real information and see how things work for real. Create a new docmgr ticket and keep a diary as you work (see skills). Add an implementation plan and tasks to the ticket, then work on the tasks one by one."

**Assistant interpretation:** Build a single-binary learning tool: Go backend embeds a real OIDC server (adapted from go-go-mcp) and serves a React + RTK Query SPA organized as an interactive textbook. Every chapter has widgets that exercise real OAuth/OIDC/PKCE flows against the embedded server. Track everything in a docmgr ticket with a running diary.

**Inferred user intent:** The user wants to (a) understand OAuth well enough to confidently add auth to `../2026-04-17--client-side-chat`, (b) learn by doing, not by reading — hence "real widgets against a real server" — and (c) end up with a reference implementation they can port.

**Commit (code):** N/A (planning step, no code yet)

### What I did

- Read `/home/manuel/code/wesen/corporate-headquarters/go-go-mcp/pkg/auth/oidc/server.go` and `exports.go` end-to-end (1023 + 12 lines).
- Ran an Explore agent on `2026-04-17--client-side-chat` to map its backend/frontend architecture.
- Ran an Explore agent on `go-go-mcp/pkg/auth/oidc` to find call sites, the example main, and the full dep list.
- Created docmgr ticket `OAP-0001` with topics `backend,chat`; added vocabulary topics `oauth`, `frontend`, `textbook`, `pkce`.
- Created two docs: `design-doc/01-architecture-and-implementation-plan.md` and `reference/01-diary.md`.
- Populated the plan with: exec summary, problem statement, architecture diagram, two-kinds-of-widgets split, 11-chapter textbook outline, backend/frontend design, build+dev loop, design decisions, alternatives, 11-phase implementation plan, open questions.
- Created TaskCreate tasks mirroring the 11 implementation phases.

### Why

- The user is new to OAuth, so the textbook has to be *dense with real HTTP traces* (not screenshots). The plan encodes that as a trace-carrying lab API.
- Single binary + single port chosen because redirect URIs and issuer coherence is a common failure mode for learners, and we want to eliminate that variable.
- Copying (not importing) the oidc package keeps this repo standalone and lets us add pedagogical hooks (verbose traces) without poisoning the upstream.

### What worked

- Both Explore agents returned actionable, file-level summaries fast.
- docmgr ticket creation + doc add + vocab add all worked first try.

### What didn't work

- The initial parallel `ls` probe cancelled because the memory directory for this project didn't exist yet (expected — fresh repo). No user-facing impact; we just proceeded without prior memory.

### What I learned

- `go-go-mcp/pkg/auth/oidc` is self-contained: only fosite, sqlite, x/crypto, pkg/errors, zerolog, bcrypt. We can vendor `server.go` + `exports.go` verbatim.
- The dev client is hardcoded as `dev-client` with redirect `{issuer}/dev/callback`, PKCE S256 enforced for public clients. That gives us a known-good config to demo on chapter 3 without requiring dynamic registration first.
- The sibling `client-side-chat` project has **no auth today** and serves its SPA via plain TypeScript (no bundler). That tells me the textbook should also include a "port this to client-side-chat" chapter that walks through adding Vite or sticking with plain TS.

### What was tricky to build

- Nothing built yet. The tricky part of *planning* was scoping: resisting the urge to add too many chapters. Settled on 11 chapters that cover every concept the user will need for client-side-chat, no more.

### What warrants a second pair of eyes

- The 11-chapter outline (design-doc section "Textbook chapters"). If the user thinks any chapter is redundant or any concept is missing (e.g., DPoP, device flow, resource indicators), we should adjust before we start implementation.
- The decision to do full-browser redirects for the auth code widget (vs. simulating in-SPA). Pedagogically right but means the textbook has to handle "come back from redirect with code+state in the URL".

### What should be done in the future

- N/A for this step (planning). Follow-ups live in the task list.

### Code review instructions

- Start with `ttmp/2026/04/17/OAP-0001--oauth-oidc-interactive-textbook-playground/design-doc/01-architecture-and-implementation-plan.md`.
- Then read this diary.
- Then `docmgr task list --ticket OAP-0001` to see the 11 phases.

### Technical details

- Go module name planned: `github.com/wesen/oauth-playground`.
- Default port: `:8080`. Issuer: `http://localhost:8080`.
- Frontend stack: Vite + React 18 + TypeScript + Redux Toolkit + RTK Query + react-router-dom.
- Backend deps: `github.com/ory/fosite` v0.49.0, `github.com/mattn/go-sqlite3` v1.14.32, `golang.org/x/crypto`, `github.com/pkg/errors`, `github.com/rs/zerolog`.

## Step 2: End-to-end build-out (tasks 1–11)

Shipped the entire 11-task plan in one working session. Net artifacts:

- **Backend (Go)** — Single binary at `cmd/oauth-playground/main.go`. Three internal packages:
  - `internal/oidc` (vendored + patched): auto-grants requested scopes/audiences at authorize; introspection reads subject from the stored request session to work around fosite's session-pointer quirks.
  - `internal/lab`: nine `/api/lab/*` handlers, each returning a uniform `{result, trace, notes, errors}` envelope.
  - `internal/httpx`: `TracingClient` + `Recorder` that buffer request/response bodies and produce `TraceEntry` records.
- **Frontend (React + Vite + RTK Query)** — `frontend/` with 11 chapter components, 5 shared widget primitives (`RequestResponsePane`, `TraceView`, `JsonView`, `CopyButton`, `ConceptCallout`), flowSlice carrying state across chapters, `/labs/callback` landing handler, dense dark-theme CSS.
- **Embed + build** — `frontend/embed.go` via `//go:embed all:dist`; `Makefile` targets; playbook at `playbook/01-run-the-textbook.md`.

### Prompt Context

**User prompt (verbatim):** (see Step 1)

**Assistant interpretation:** Execute the 11-task plan laid out in Step 1, one at a time, committing at natural intervals, smoke-testing each phase.

**Inferred user intent:** Finish the playground to the point where the reader can boot it locally, walk chapter-by-chapter against a real OIDC server, and port the pattern into client-side-chat.

**Commits (code):**
- `9bba553` task 1: scaffold
- `410692a` task 2: vendor OIDC
- `e82f344` task 3: lab skeleton + trace-capturing client
- `d4c0bf3` task 4: implement 9 lab endpoints + two oidc.Server fixes
- `8825687` task 5: React+Vite+RTK-Query + go:embed
- `f4445cd` task 6: widget primitives
- `86f7f2f` task 7: chapters 1–4
- `af38dcc` task 8: chapters 5–7
- `81b1569` task 9: chapters 8–10
- `ce12d30` task 10: chapter 11 (wiring recipe)
- `9827b92` task 11: playbook + README + final smoke

### What worked

- Single binary on a single port is the right call for a learner — no CORS, no mismatched issuer URLs, no "works in dev, breaks in prod" divergence.
- Trace envelope shape `{result, trace, notes, errors}` dropped cleanly into every widget via `RequestResponsePane`, so chapters all look consistent without a framework.
- Auto-granting scopes at the authorize step in the vendored oidc server makes the entire `openid`/`offline_access` path trivially demonstrable. This is exactly the kind of adaptation vendoring (vs importing) is for.
- Using real browser redirects for Chapter 3 (instead of an in-SPA simulation) makes the whole flow legible — the redirect hop is the single thing newcomers find most confusing.
- `tmux new-session -d -s oap-backend "go run ...; tee /tmp/log"` + `lsof -i :PORT` gave a reliable smoke-test loop without stepping on other processes.
- Final end-to-end curl test verified every piece: SPA routes → 200, all 9 lab endpoints → 200, real PKCE auth code flow completes, id_token verifies via JWKS, introspection returns subject, whoami authenticates the Bearer, refresh rotates the refresh_token.

### What didn't work (and how we fixed it)

- **First e2e curl attempt failed with `invalid_state`**: fosite requires state ≥ 8 chars; I used `state=x`. Fix: use longer state; documented in the playbook.
- **First exchange returned no `id_token`, empty scope string**: the vendored `authorize` handler never called `ar.GrantScope(…)`, so fosite issued access_tokens without granting any scopes. Patched `server.go:authorize` to iterate `ar.GetRequestedScopes()` and `ar.GetRequestedAudience()` and grant all.
- **Introspection returned empty subject**: `IntrospectAccessToken` reads `sess.Subject` from the caller-provided session, but fosite doesn't always populate it. Switched to `ar.GetSession().(*openid.DefaultSession).Subject` as the primary source, with the original `sess` as fallback.
- **`pnpm install` failed with `ERR_PNPM_EROFS`** against the default store at `~/.local/share/pnpm/store`. Fix: `pnpm install --store-dir="$PWD/.pnpm-store"`. Local store is gitignored; documented in playbook.

### What was tricky

- **Introspection subject plumbing**: the session object lives in three places (caller-provided `sess`, `ar.GetSession()`, and `sess.Claims`). Not all paths populate it. We now consult `ar.GetSession()` first then fall back — a real production server should pick one convention (probably `arSess`) and assert it.
- **SPA fallback without regressing asset requests**: `spaFallbackHandler` first tries `fsys.Open(path)`; only on ENOENT rewrites to `/`. Without this, every non-existent asset (e.g., `/favicon.ico` on a fresh clone) would render the SPA, breaking JS/CSS/image fetches.
- **Redux state shared across chapters**: the flowSlice pattern means every chapter "just works" if the user hits them in order, but also means if the reader starts mid-way, they'll see pre-filled inputs. Chapters check for missing state and show a hint.

### What warrants a second pair of eyes

- The two `internal/oidc/server.go` patches. They are pedagogically correct for a dev playground, but a production fork should decide: does auto-granting scopes belong behind a flag, or is this always the desired behavior?
- `Chapter3_AuthCodeFlow` does `window.location.href = authUrl` — a hard navigation. Works, but we lose the React tree. The `CallbackLanding` re-creates it. A softer approach (popup, iframe) could be added later but would change the teaching narrative.
- `labApi.ts` RTK Query slice types mirror the Go structs by hand. In a larger project I'd generate these from the Go types. Given scope, manual is fine — worth a note if the Go shapes change.

### What should be done in the future

- Add a `/oauth2/introspect` HTTP endpoint (currently introspection is in-process only). Would let the playground show the real RFC7662 round-trip.
- JWT access tokens: wire fosite's JWT AT strategy so Chapter 8's introspect widget can also verify locally (the way a real resource server often does).
- Real browser E2E test (Playwright) covering each chapter's happy path. The backend curl smoke is complete; the frontend has only TypeScript + Vite build checks.
- Replace the in-memory fosite store with SQLite so state survives a restart. The vendored oidc package already supports this via `Config.DBPath`.

### Code review instructions

- Start at `README.md`, then `ttmp/.../design-doc/01-architecture-and-implementation-plan.md`.
- Backend: `cmd/oauth-playground/main.go` → `internal/oidc/server.go` (note the two patches, marked with comments) → `internal/lab/{handler,discovery,pkce,authorize,exchange,jwt,introspect}.go` → `internal/httpx/trace.go`.
- Frontend: `frontend/src/app/App.tsx` → `frontend/src/api/labApi.ts` → any one chapter (e.g. `frontend/src/chapters/Chapter3_AuthCodeFlow.tsx`) → `frontend/src/widgets/RequestResponsePane.tsx`.
- Validation: follow `ttmp/.../playbook/01-run-the-textbook.md`. The curl-only smoke sequence at the bottom exercises every path in ~30 seconds.

### Technical details

- Commit hashes listed in the Commits block above; each is pinned to a single task.
- Final e2e smoke output (Step 11 commit message) confirms: PKCE challenge verifies, id_token RS256 signature validates against JWKS kid=1, introspection resolves `sub=admin`, whoami authenticates the Bearer, refresh rotates the refresh_token.

