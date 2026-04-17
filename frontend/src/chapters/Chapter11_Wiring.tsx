import { ConceptCallout } from "@/widgets";

// Chapter 11 — the payoff chapter. Reference material for porting the
// pattern demonstrated in chapters 1-10 into the sibling
// client-side-chat project. No widgets; pure actionable notes keyed to
// file paths on disk.
export function Chapter11_Wiring() {
  return (
    <article className="page">
      <h2>Chapter 11 — Wiring into client-side-chat</h2>

      <p>
        <code>../2026-04-17--client-side-chat</code> is a Go backend
        (<code>cmd/chatd</code>, <code>internal/chat</code>) serving a
        browser SPA (<code>frontend/src</code>, plain TypeScript, no
        bundler) that exchanges tool-broker messages over WebSocket. Today
        it has <strong>no authentication</strong>. This chapter is a recipe
        for adding it.
      </p>

      <ConceptCallout kind="concept" title="Scope of the retrofit">
        <ul>
          <li>Protect <code>/api/*</code> and the WebSocket upgrade endpoint with Bearer authentication.</li>
          <li>Redirect the SPA to a login flow on first load if it has no valid token.</li>
          <li>Associate each <code>Session</code> (see <code>internal/chat/session.go</code>) with a <code>subject</code>, returned from introspection.</li>
          <li>Require that tool-broker messages a client sends match the session's subject — reject cross-tenant attempts.</li>
        </ul>
      </ConceptCallout>

      <h3>Step 1 — vendor the OIDC server</h3>
      <p>
        Copy <code>internal/oidc/{`{`}server.go,exports.go{`}`}</code> from
        this repo into <code>../2026-04-17--client-side-chat/internal/oidc/</code>.
        Add the Go deps (<code>github.com/ory/fosite</code>,{" "}
        <code>github.com/mattn/go-sqlite3</code>,{" "}
        <code>github.com/rs/zerolog</code>, <code>github.com/pkg/errors</code>,{" "}
        <code>golang.org/x/crypto</code>).
      </p>
      <pre>{`// cmd/chatd/main.go — in bootstrap()
oidcSrv, err := oidc.New(oidc.Config{Issuer: cfg.Issuer})
if err != nil { return nil, err }
oidcSrv.Routes(mux)`}</pre>
      <p>
        Pick an issuer that matches the public origin the browser sees
        (<code>http://localhost:8090</code> for local dev; HTTPS in prod).
      </p>

      <h3>Step 2 — auth middleware on /api/*</h3>
      <p>
        Wrap the existing <code>HTTPServer.Handler</code> in{" "}
        <code>internal/chat/http.go</code>. The middleware parses the
        Bearer header, introspects via <code>oidcSrv.IntrospectAccessToken</code>,
        and stashes subject + client_id in the request context.
      </p>
      <pre>{`func requireAuth(oidcSrv *oidc.Server) func(http.Handler) http.Handler {
  return func(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
      auth := r.Header.Get("Authorization")
      if !strings.HasPrefix(auth, "Bearer ") {
        http.Error(w, "unauthorized", http.StatusUnauthorized); return
      }
      token := strings.TrimPrefix(auth, "Bearer ")
      sub, cid, active, err := oidcSrv.IntrospectAccessToken(r.Context(), token)
      if err != nil || !active {
        http.Error(w, "unauthorized", http.StatusUnauthorized); return
      }
      ctx := context.WithValue(r.Context(), ctxSubjectKey{}, sub)
      ctx = context.WithValue(ctx, ctxClientIDKey{}, cid)
      next.ServeHTTP(w, r.WithContext(ctx))
    })
  }
}`}</pre>
      <p>
        Apply it selectively:{" "}
        <code>/healthz</code> stays public; <code>/api/sessions*</code>{" "}
        and <code>/api/sessions/{`{id}`}/ws</code> require auth. For the
        WebSocket upgrade, read the token from the <code>sec-websocket-protocol</code>{" "}
        header or a query parameter — the browser cannot set{" "}
        <code>Authorization</code> on <code>new WebSocket(…)</code>.
      </p>

      <h3>Step 3 — bind sessions to subject</h3>
      <p>
        In <code>internal/chat/session.go</code>'s <code>Store.CreateSession</code>,
        read the subject from the context and store it on the{" "}
        <code>Session</code> struct. Reject any later{" "}
        <code>GET/POST /api/sessions/{`{id}`}</code> whose context subject
        does not match the session's owning subject.
      </p>

      <h3>Step 4 — frontend: acquire a token</h3>
      <p>
        <code>client-side-chat</code>'s frontend is plain TypeScript with no
        bundler. Two options:
      </p>
      <ol>
        <li>
          Keep it plain: hand-roll the PKCE + redirect dance in{" "}
          <code>frontend/src/session/auth.ts</code>. The code is ~40 lines —
          use <code>crypto.subtle.digest</code> for SHA-256,
          <code>crypto.getRandomValues</code> for the verifier,{" "}
          <code>URLSearchParams</code> to build the URL, and{" "}
          <code>fetch('/oauth2/token', {`{`}...{`}`})</code> for the
          exchange. Store the <code>refresh_token</code> in memory only (no
          LocalStorage).
        </li>
        <li>
          Adopt <code>oidc-client-ts</code> as a dependency. If you want the
          library's token-refresh timer and silent-refresh tricks, it's
          worth the 20 KB.
        </li>
      </ol>
      <p>
        The flow: on bootstrap, check for an in-memory <code>access_token</code>.
        If missing, start the auth flow (Chapter 3). The code+state come back
        in the URL; exchange, stash tokens in a module-scoped object, strip
        the URL and route to the original destination.
      </p>

      <h3>Step 5 — authed fetch and WebSocket wrappers</h3>
      <pre>{`// frontend/src/session/transport.ts
let accessToken: string | null = null;
export function setAccessToken(t: string) { accessToken = t; }
export async function authedFetch(url: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (accessToken) headers.set("Authorization", \`Bearer \${accessToken}\`);
  return fetch(url, { ...init, headers });
}
export function authedWS(url: string) {
  // browser cannot set Authorization on WS; pass via sub-protocol
  return new WebSocket(url, ["bearer", accessToken ?? ""]);
}`}</pre>
      <p>
        On the backend, accept the token from the sub-protocol:
      </p>
      <pre>{`// internal/chat/websocket.go — in the upgrade path
subprotos := r.Header["Sec-Websocket-Protocol"]
var token string
for _, p := range subprotos {
  if strings.HasPrefix(p, "bearer ") { token = strings.TrimPrefix(p, "bearer ") }
}`}</pre>

      <h3>Step 6 — refresh handling</h3>
      <p>
        Access tokens live about an hour on this server. When an{" "}
        <code>authedFetch</code> returns 401, attempt a refresh via{" "}
        <code>/oauth2/token</code> (grant_type=refresh_token), store the
        new pair, retry once. If refresh fails (rotation or revocation),
        go back to step 4 — full redirect flow.
      </p>

      <h3>Step 7 — end-to-end test</h3>
      <ol>
        <li>Start chatd.</li>
        <li>Open the SPA — it should redirect to <code>/oauth2/auth</code>.</li>
        <li>Log in as <code>admin / password123</code>.</li>
        <li>You land back on <code>/</code> with <code>code + state</code>; the SPA exchanges and resumes.</li>
        <li>Open a session — the WebSocket upgrade carries the token via sub-protocol.</li>
        <li>Verify on the backend that every incoming message can be associated with a subject.</li>
      </ol>

      <ConceptCallout kind="tip" title="What to keep from this playground">
        <ul>
          <li>
            The <code>httpx.Recorder</code> pattern (internal/httpx/trace.go)
            is useful for any request-response you want to surface to
            developer tools.
          </li>
          <li>
            The <code>internal/lab</code> handlers are deliberately
            pedagogical — do <em>not</em> copy them into chat. Chat should
            use the minimal set: discovery (once at boot), token endpoint
            (via library or 40 lines of fetch), JWKS verification (if you
            switch to JWT access tokens).
          </li>
          <li>
            Keep the embedded OIDC server for dev/test. For production,
            point at your real provider; the client-side code is unchanged
            because everything is discovery-driven.
          </li>
        </ul>
      </ConceptCallout>

      <ConceptCallout kind="warn" title="Production checklist before shipping">
        <ul>
          <li>HTTPS everywhere (issuer URL, redirect URIs, all endpoints).</li>
          <li>Replace the in-memory fosite store with SQLite or Postgres.</li>
          <li>Use real user records (fosite's <code>Authenticator</code> interface has a <code>SQLiteAuthenticator</code> example).</li>
          <li>Decide token lifetimes based on your threat model; default 1h / 90d refresh is reasonable.</li>
          <li>If your access tokens become JWTs, publish <code>/oauth2/introspect</code> anyway (for revocation).</li>
          <li>Rate-limit <code>/login</code> and <code>/oauth2/token</code>.</li>
          <li>Audit logs: every token issuance, every refresh, every introspection 'inactive'.</li>
        </ul>
      </ConceptCallout>
    </article>
  );
}
