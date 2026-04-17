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
