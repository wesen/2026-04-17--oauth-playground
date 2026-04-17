import { useState } from "react";

import {
  useBuildAuthorizeURLMutation,
  useExchangeCodeMutation,
} from "@/api/labApi";
import { ConceptCallout, RequestResponsePane } from "@/widgets";

// Chapter 10 — Threat Model. Narrative-heavy chapter with three "break it
// on purpose" widgets that surface the exact server errors so the reader
// builds intuition for what the server is defending against.
export function Chapter10_ThreatModel() {
  const [buildURL, urlState] = useBuildAuthorizeURLMutation();
  const [exchange, exchState] = useExchangeCodeMutation();
  const [redirectURI] = useState(`${window.location.origin}/labs/callback`);

  return (
    <article className="page">
      <h2>Chapter 10 — Threat Model</h2>

      <p>
        OAuth's surface area is small but the mistakes are expensive. This
        chapter enumerates the attacks the spec defends against, and
        provides a pair of widgets that <em>deliberately</em> misuse the
        protocol so you can see what the server returns.
      </p>

      <h3>The threat list</h3>
      <dl>
        <dt><strong>Authorization code interception</strong></dt>
        <dd>
          An attacker reads the <code>code</code> from a redirect URL (rogue
          proxy, mobile URL-scheme hijack, logs). <strong>Defense</strong>:
          PKCE (chapter 4). Without the verifier, the code is useless.
        </dd>

        <dt><strong>CSRF on the callback</strong></dt>
        <dd>
          An attacker starts an auth flow on their own account, tricks you
          into completing your half of it on their redirect. <strong>Defense</strong>:{" "}
          <code>state</code> parameter, verified on return.
        </dd>

        <dt><strong>Open redirect</strong></dt>
        <dd>
          Client registers a permissive <code>redirect_uri</code> pattern
          and an attacker crafts an authorization request that redirects to
          attacker-controlled hosts. <strong>Defense</strong>: server must
          match <code>redirect_uri</code> byte-for-byte against a
          pre-registered list.
        </dd>

        <dt><strong>Token substitution / replay</strong></dt>
        <dd>
          Client accepts an <code>id_token</code> intended for a different
          audience. <strong>Defense</strong>: always verify <code>aud</code>{" "}
          contains your own client_id, verify <code>iss</code>, verify
          signature, verify <code>exp</code>.
        </dd>

        <dt><strong>Mix-up attack</strong></dt>
        <dd>
          Client is configured with multiple providers; attacker tricks the
          client into exchanging a code at the wrong provider's token
          endpoint. <strong>Defense</strong>: bind provider choice to{" "}
          <code>state</code>; verify <code>iss</code> on the callback in
          OIDC (the spec added it as a response parameter for exactly this).
        </dd>

        <dt><strong>Mixed-content and phishing on redirect URIs</strong></dt>
        <dd>
          Unverifiable phishing sites pretend to be the provider's login
          page. <strong>Defense</strong>: trust the user to recognize the
          provider's domain (same-origin), serve login over HTTPS, pin
          certs in native apps.
        </dd>

        <dt><strong>Access token exfiltration</strong></dt>
        <dd>
          Access token leaked (XSS, logs, history). <strong>Defense</strong>:
          short TTL, never put it in URLs, use sender-constrained tokens
          (DPoP / mTLS) where threat model demands it.
        </dd>

        <dt><strong>Refresh token theft</strong></dt>
        <dd>
          Long-lived refresh_token stolen grants attacker persistent
          access. <strong>Defense</strong>: rotate refresh_tokens on each
          use, monitor for reuse of revoked ones (treat as intrusion).
        </dd>
      </dl>

      <ConceptCallout kind="gotcha" title="The one rule you will forget">
        <p>
          <strong>Verify <code>state</code> AND verify the id_token</strong>.
          Most real-world breakages are forgetting one of these at the
          callback. Both are trivial to add; skipping them is how CSRF and
          token-substitution bugs show up in production.
        </p>
      </ConceptCallout>

      <h3>Break it: authorize without PKCE</h3>
      <RequestResponsePane
        title="Widget: Attempt an auth URL without code_challenge"
        controls={
          <div>
            <p style={{ color: "var(--fg-dim)" }}>
              Builds an authorization URL with PKCE omitted. The server will
              reject the request at <code>/oauth2/auth</code> as soon as you
              try to follow it — the lab's warning also fires.
            </p>
            <button
              onClick={() =>
                buildURL({
                  client_id: "dev-client",
                  redirect_uri: redirectURI,
                  scopes: ["openid"],
                  state: "threat-demo-state-abc",
                })
              }
              disabled={urlState.isLoading}
            >
              Build (no PKCE)
            </button>
          </div>
        }
        result={
          urlState.data?.result ? (
            <div>
              <pre style={{ whiteSpace: "pre-wrap" }}>{urlState.data.result.url}</pre>
              {urlState.data.result.warnings?.map((w) => (
                <div key={w} style={{ color: "var(--accent-warm)", marginTop: 6 }}>
                  ⚠ {w}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Build to see the warning.</div>
          )
        }
        interpretation={
          <p>
            In production the lab's warning would be a hard pre-flight check
            in your client code. Always surface PKCE omission before the
            redirect — the redirect is what leaks the problem to users.
          </p>
        }
        trace={urlState.data?.trace}
      />

      <h3>Break it: exchange with a wrong verifier</h3>
      <RequestResponsePane
        title="Widget: Exchange with mismatched code_verifier"
        controls={
          <div>
            <p style={{ color: "var(--fg-dim)" }}>
              Enter a <code>code</code> you recently got from a flow, then
              click. The widget sends a code_verifier that does not match the
              challenge, and the server will respond with{" "}
              <code>invalid_grant</code>.
            </p>
            <label>
              code
              <input id="threat-code" placeholder="paste a fresh code here" />
            </label>
            <button
              onClick={() => {
                const el = document.getElementById("threat-code") as HTMLInputElement | null;
                exchange({
                  code: el?.value ?? "",
                  code_verifier: "this_verifier_will_not_match_the_challenge_42",
                });
              }}
              disabled={exchState.isLoading}
            >
              Exchange with wrong verifier
            </button>
          </div>
        }
        result={
          exchState.data ? (
            <div>
              {exchState.data.errors?.map((e) => (
                <div key={e} style={{ color: "var(--err)" }}>{e}</div>
              ))}
              {exchState.data.result?.token_response_raw && (
                <pre style={{ fontSize: "0.85em", whiteSpace: "pre-wrap" }}>
                  {exchState.data.result.token_response_raw}
                </pre>
              )}
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Paste a code and run.</div>
          )
        }
        interpretation={
          <p>
            The trace shows the 400 response with{" "}
            <code>error: "invalid_grant"</code>. That is the exact response
            an attacker who intercepted your code (but not your verifier)
            would hit — which is the whole point of PKCE.
          </p>
        }
        trace={exchState.data?.trace}
      />
    </article>
  );
}
