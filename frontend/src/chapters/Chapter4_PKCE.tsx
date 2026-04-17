import { useState } from "react";

import { useGeneratePKCEMutation } from "@/api/labApi";
import { useAppDispatch } from "@/app/hooks";
import { flowActions } from "@/app/flowSlice";
import {
  ConceptCallout,
  CopyButton,
  RequestResponsePane,
} from "@/widgets";

// Chapter 4 — PKCE, the thing that makes the Authorization Code flow safe
// for public clients. The widget shows both the verifier/challenge pair and
// the raw hex of each so the reader can see *why* the transform is
// one-way.
export function Chapter4_PKCE() {
  const [method, setMethod] = useState<"S256" | "plain">("S256");
  const [bytes, setBytes] = useState(32);
  const [gen, state] = useGeneratePKCEMutation();
  const dispatch = useAppDispatch();

  const run = async () => {
    const env = await gen({ method, verifier_bytes: bytes }).unwrap();
    dispatch(flowActions.setPKCE({
      verifier: env.result.verifier,
      challenge: env.result.challenge,
      method: env.result.method,
    }));
  };

  const result = state.data?.result;

  return (
    <article className="page">
      <h2>Chapter 4 — PKCE</h2>

      <p>
        PKCE (Proof Key for Code Exchange, RFC 7636, pronounced "pixie") is a
        tiny extension to the Authorization Code flow that closes an attack
        window in public clients. It adds two parameters:{" "}
        <code>code_challenge</code> at the authorization step, and{" "}
        <code>code_verifier</code> at the token exchange step.
      </p>

      <h3>The threat PKCE closes</h3>
      <p>
        Without PKCE, an attacker who can see the authorization response (for
        example, through a malicious browser extension, a rogue URL scheme
        handler on mobile, or a leaky HTTP proxy) can replay the{" "}
        <code>code</code> from the redirect URL against the token endpoint
        and get tokens. The authorization code is not a secret after it
        lands in the browser.
      </p>

      <ConceptCallout kind="gotcha" title="Why client_secret does not help">
        <p>
          Public clients (SPAs, mobile apps) cannot store a client_secret:
          the secret lives in the bundle, visible to everyone. So
          traditional secret-based client auth offers nothing here. PKCE is
          the replacement: instead of a pre-shared secret, the client proves
          it holds a secret <em>it invented for this one flow</em>.
        </p>
      </ConceptCallout>

      <h3>The mechanism</h3>
      <ol>
        <li>
          The client generates a high-entropy{" "}
          <code>code_verifier</code> (43–128 base64url characters of random).
        </li>
        <li>
          The client derives a <code>code_challenge</code>:
          <pre>code_challenge = base64url(SHA-256(code_verifier))</pre>
          This is called method <code>S256</code>. There is a method{" "}
          <code>plain</code> where challenge == verifier — it exists for
          clients that cannot do SHA-256 and should never be used otherwise.
        </li>
        <li>
          The authorization request sends <code>code_challenge</code> and{" "}
          <code>code_challenge_method</code>. The server remembers them,
          bound to the code it is about to issue.
        </li>
        <li>
          The token request sends <code>code_verifier</code>. The server
          recomputes the transform (SHA-256 + base64url) and compares. If
          they don't match, the exchange fails with <code>invalid_grant</code>.
        </li>
      </ol>

      <p>
        An attacker replaying the authorization response has the challenge —
        which is useless without the verifier — and cannot invert SHA-256 to
        produce a valid verifier.
      </p>

      <RequestResponsePane
        title="Widget: PKCE generator (S256 vs plain)"
        controls={
          <div>
            <label>
              method
              <select value={method} onChange={(e) => setMethod(e.target.value as "S256" | "plain")}>
                <option value="S256">S256</option>
                <option value="plain">plain</option>
              </select>
            </label>
            <label>
              verifier bytes of entropy
              <input
                type="number"
                min={32}
                max={96}
                value={bytes}
                onChange={(e) => setBytes(Number(e.target.value))}
              />
            </label>
            <button onClick={run} disabled={state.isLoading}>
              {state.isLoading ? "Generating…" : "Generate"}
            </button>
          </div>
        }
        result={
          result ? (
            <div style={{ fontFamily: "var(--mono)", fontSize: "0.88em" }}>
              <div><strong>method:</strong> {result.method} ({result.hash_alg})</div>
              <div style={{ marginTop: 10 }}>
                <strong>verifier</strong>{" "}
                <span style={{ color: "var(--fg-mute)" }}>({result.verifier_length} chars)</span>
                <CopyButton value={result.verifier} />
                <pre style={{ margin: "4px 0" }}>{result.verifier}</pre>
                <div style={{ color: "var(--fg-mute)", fontSize: "0.82em" }}>
                  raw hex: {result.verifier_raw_hex}
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <strong>challenge</strong>
                <CopyButton value={result.challenge} />
                <pre style={{ margin: "4px 0" }}>{result.challenge}</pre>
                <div style={{ color: "var(--fg-mute)", fontSize: "0.82em" }}>
                  raw hex: {result.challenge_raw_hex}
                </div>
              </div>
              <div style={{ marginTop: 10, color: "var(--fg-dim)" }}>
                {result.explanation}
              </div>
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Press Generate.</div>
          )
        }
        interpretation={
          <div>
            <p>
              Toggle to <code>plain</code> and generate again: you will see
              that the challenge equals the verifier, which means anyone who
              sees the authorization request already has what they need to
              complete the token exchange. That is exactly the attack S256
              defeats.
            </p>
            <p>
              The generated pair is stored in Redux (<code>flow.pkce</code>),
              so you can carry it across chapters — Chapter 3 uses it for
              the redirect, Chapter 6 uses it at the token endpoint.
            </p>
          </div>
        }
        trace={state.data?.trace}
        notes={state.data?.notes}
        errors={state.data?.errors}
      />

      <ConceptCallout kind="tip" title="Always use PKCE">
        <p>
          The 2020 IETF "OAuth 2.0 for Browser-Based Apps" BCP, the 2025
          OAuth 2.1 draft, and every modern provider's docs all say the same
          thing: use PKCE for every interactive client, public or
          confidential. The overhead is negligible and it closes a whole
          class of replay attacks.
        </p>
      </ConceptCallout>
    </article>
  );
}
