import { useState, useEffect } from "react";

import { useExchangeCodeMutation } from "@/api/labApi";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { flowActions } from "@/app/flowSlice";
import { ConceptCallout, CopyButton, JsonView, RequestResponsePane } from "@/widgets";

// Chapter 6 — the token endpoint. Widget takes (code, code_verifier) and
// POSTs form-encoded to /oauth2/token. Defaults pull from Redux (flow.code
// from the redirect and flow.pkce.verifier from chapter 4) so a reader who
// just did chapter 3 + 4 can exchange without touching the inputs.
export function Chapter6_TokenEndpoint() {
  const flow = useAppSelector((s) => s.flow);
  const dispatch = useAppDispatch();
  const [code, setCode] = useState(flow.code ?? "");
  const [verifier, setVerifier] = useState(flow.pkce?.verifier ?? "");
  const [exchange, state] = useExchangeCodeMutation();

  useEffect(() => {
    if (flow.code && !code) setCode(flow.code);
    if (flow.pkce?.verifier && !verifier) setVerifier(flow.pkce.verifier);
  }, [flow.code, flow.pkce?.verifier]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async () => {
    const env = await exchange({ code, code_verifier: verifier }).unwrap();
    if (env.result?.token_response) {
      dispatch(flowActions.setTokens(env.result.token_response));
    }
  };

  const tok = state.data?.result?.token_response;

  return (
    <article className="page">
      <h2>Chapter 6 — The Token Endpoint</h2>

      <p>
        The token endpoint takes the one-shot <code>code</code> you got from
        the redirect and swaps it for tokens. The request is always a{" "}
        <code>POST /oauth2/token</code> with an{" "}
        <code>application/x-www-form-urlencoded</code> body:
      </p>
      <pre>{`POST /oauth2/token HTTP/1.1
Host: localhost:8080
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&code=<from redirect>
&redirect_uri=<same value you sent to /oauth2/auth>
&client_id=<your client>
&code_verifier=<your PKCE verifier>`}</pre>

      <ConceptCallout kind="gotcha" title="redirect_uri AGAIN?">
        <p>
          Yes. At the token endpoint you must send the same{" "}
          <code>redirect_uri</code> you sent at the authorization endpoint.
          The server uses it as part of the code-binding check. Omit it, or
          send a different one, and fosite will reject with{" "}
          <code>invalid_grant</code>.
        </p>
      </ConceptCallout>

      <RequestResponsePane
        title="Widget: Exchange code for tokens"
        controls={
          <div>
            <label>
              code
              <input value={code} onChange={(e) => setCode(e.target.value)} />
            </label>
            <label>
              code_verifier
              <input value={verifier} onChange={(e) => setVerifier(e.target.value)} />
            </label>
            <button onClick={run} disabled={state.isLoading || !code}>
              {state.isLoading ? "Exchanging…" : "POST /oauth2/token"}
            </button>
            <p style={{ color: "var(--fg-mute)", fontSize: "0.88em", marginTop: 8 }}>
              Code is single-use: if you click twice, the second call fails
              with <code>invalid_grant</code>. The HTTP trace will show it.
            </p>
          </div>
        }
        result={
          tok ? (
            <div>
              <div style={{ marginBottom: 8, color: "var(--ok)" }}>✓ Exchange succeeded.</div>
              {tok.access_token && (
                <div style={{ marginBottom: 6 }}>
                  <strong>access_token:</strong>
                  <CopyButton value={tok.access_token} />
                  <pre style={{ margin: "4px 0", fontSize: "0.85em", whiteSpace: "pre-wrap" }}>
                    {tok.access_token}
                  </pre>
                </div>
              )}
              {tok.id_token && (
                <div style={{ marginBottom: 6 }}>
                  <strong>id_token (JWT):</strong>
                  <CopyButton value={tok.id_token} />
                  <pre style={{ margin: "4px 0", fontSize: "0.85em", whiteSpace: "pre-wrap" }}>
                    {tok.id_token}
                  </pre>
                  <div style={{ color: "var(--fg-dim)" }}>
                    Head to <a href="/ch/id-tokens">Chapter 7</a> to decode and verify it.
                  </div>
                </div>
              )}
              {tok.refresh_token && (
                <div style={{ marginBottom: 6 }}>
                  <strong>refresh_token:</strong>
                  <CopyButton value={tok.refresh_token} />
                  <pre style={{ margin: "4px 0", fontSize: "0.85em" }}>{tok.refresh_token}</pre>
                </div>
              )}
              <JsonView value={tok} initiallyExpanded={false} />
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Exchange to see tokens.</div>
          )
        }
        interpretation={
          <div>
            <p>
              The trace below shows the <em>exact</em> form-encoded body the
              exchange POSTs. Watch the <code>Content-Type</code> header and
              the grant_type / code / code_verifier fields — those are the
              keys a conformant client must get right.
            </p>
            <p>
              A successful response has <code>access_token</code> and
              (because we asked for the <code>openid</code> scope){" "}
              <code>id_token</code>, and (because we asked for{" "}
              <code>offline_access</code>) <code>refresh_token</code>.
            </p>
          </div>
        }
        trace={state.data?.trace}
        notes={state.data?.notes}
        errors={state.data?.errors}
      />
    </article>
  );
}
