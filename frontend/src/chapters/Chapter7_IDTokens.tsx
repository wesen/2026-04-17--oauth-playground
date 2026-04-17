import { useState, useEffect } from "react";

import { useDecodeJWTMutation, useGetJWKSQuery } from "@/api/labApi";
import { useAppSelector } from "@/app/hooks";
import { ConceptCallout, JsonView, RequestResponsePane } from "@/widgets";

// Chapter 7 — ID Tokens. The widget decodes a JWT into header/payload/
// signature, fetches the JWKS, and verifies the RS256 signature.
export function Chapter7_IDTokens() {
  const flow = useAppSelector((s) => s.flow);
  const [token, setToken] = useState(flow.tokens?.id_token ?? "");
  const [decode, state] = useDecodeJWTMutation();
  const jwks = useGetJWKSQuery();

  useEffect(() => {
    if (flow.tokens?.id_token && !token) setToken(flow.tokens.id_token);
  }, [flow.tokens?.id_token]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = () => {
    decode({ token });
  };

  const r = state.data?.result;

  return (
    <article className="page">
      <h2>Chapter 7 — ID Tokens (OIDC)</h2>

      <p>
        An <strong>id_token</strong> is a signed JWT whose purpose is to tell
        the <em>client</em> who the user is. OAuth 2.0 alone did not have
        this — the access_token is for the resource server; the id_token is
        what OIDC added on top, purely for the client.
      </p>

      <ConceptCallout kind="concept" title="JWT in 40 seconds">
        <p>
          Three base64url parts joined by <code>.</code>:{" "}
          <code>header.payload.signature</code>. Header says how the signature
          was computed (usually <code>{`{"alg":"RS256","kid":"1","typ":"JWT"}`}</code>).
          Payload holds the claims (<code>iss</code>, <code>sub</code>,{" "}
          <code>aud</code>, <code>exp</code>, <code>iat</code>, etc.).
          Signature is computed over the literal bytes of{" "}
          <code>header.payload</code>, so you verify against the on-wire
          string, not a re-encoded copy.
        </p>
      </ConceptCallout>

      <h3>What you must check on every id_token</h3>
      <ol>
        <li><strong>Signature</strong>: verify with the provider's JWKS (the key picked by <code>kid</code>).</li>
        <li><strong><code>iss</code></strong>: matches the discovery document's <code>issuer</code>.</li>
        <li><strong><code>aud</code></strong>: contains your <code>client_id</code>.</li>
        <li><strong><code>exp</code></strong>: token not expired.</li>
        <li><strong><code>iat</code></strong>: not wildly in the future (clock skew).</li>
        <li><strong><code>nonce</code></strong>: if you included one in the auth request, verify it matches here (defeats replay).</li>
      </ol>

      <RequestResponsePane
        title="Widget: JWT decoder + JWKS verifier"
        controls={
          <div>
            <label>
              id_token (or any JWT)
              <textarea
                rows={6}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                style={{ width: "100%" }}
              />
            </label>
            <button onClick={run} disabled={!token || state.isLoading}>
              {state.isLoading ? "Decoding…" : "Decode & verify"}
            </button>
          </div>
        }
        result={
          r ? (
            <div>
              <div style={{ marginBottom: 8 }}>
                <strong>Signature check:</strong>{" "}
                {r.verified === true ? (
                  <span style={{ color: "var(--ok)" }}>
                    ✓ verified (key kid={r.key_used}, alg={r.key_alg})
                  </span>
                ) : r.verified === false ? (
                  <span style={{ color: "var(--err)" }}>✗ signature invalid</span>
                ) : (
                  <span style={{ color: "var(--accent-warm)" }}>— not attempted</span>
                )}
              </div>
              <div style={{ marginBottom: 6 }}>
                <strong>header:</strong> <JsonView value={r.header} />
              </div>
              <div style={{ marginBottom: 6 }}>
                <strong>payload:</strong> <JsonView value={r.payload} />
              </div>
              <div style={{ marginBottom: 6, fontFamily: "var(--mono)", fontSize: "0.82em", color: "var(--fg-mute)" }}>
                signature = {r.signature?.slice(0, 60)}…
              </div>
              <div style={{ color: "var(--fg-dim)", fontSize: "0.88em", marginTop: 6 }}>
                {r.explanation}
              </div>
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Decode a JWT.</div>
          )
        }
        interpretation={
          <div>
            <p>
              Open the browser network tab before clicking Decode: you will
              see two requests — one to <code>/api/lab/jwt/decode</code>,
              which itself calls <code>/jwks.json</code> to fetch the
              verification key. The trace below shows the inner call.
            </p>
            <p>
              Try tampering: change one character in the payload and decode
              again — the signature check flips to <code style={{ color: "var(--err)" }}>✗ signature invalid</code>.
            </p>
          </div>
        }
        trace={state.data?.trace}
        errors={state.data?.errors}
      />

      <h3>JWKS: the verification key set</h3>
      <p>
        The provider publishes its public signing keys at{" "}
        <code>/jwks.json</code>. Clients fetch this once, cache, and rotate
        when the <code>kid</code> on an incoming JWT does not match anything
        cached.
      </p>
      {jwks.data?.result.jwks && (
        <pre style={{ fontSize: "0.82em" }}>{JSON.stringify(jwks.data.result.jwks, null, 2)}</pre>
      )}

      <ConceptCallout kind="warn" title="Never trust alg=none">
        <p>
          A classic JWT bug is accepting <code>{`{"alg":"none"}`}</code>{" "}
          tokens, which have no signature. Pin the algorithms you accept
          (e.g. only RS256 + ES256), and reject anything else up front.
        </p>
      </ConceptCallout>
    </article>
  );
}
