import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  useBuildAuthorizeURLMutation,
  useGeneratePKCEMutation,
} from "@/api/labApi";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { flowActions } from "@/app/flowSlice";
import {
  ConceptCallout,
  CopyButton,
  RequestResponsePane,
} from "@/widgets";

// Chapter 3 — the Authorization Code Flow end-to-end. Unlike the other
// chapters, this one requires a real browser redirect (and a real return),
// which is something the textbook cannot simulate without misleading the
// reader. State is parked in Redux so that the post-redirect landing on
// /ch/auth-code-flow can pick up where we left off.
export function Chapter3_AuthCodeFlow() {
  const dispatch = useAppDispatch();
  const flow = useAppSelector((s) => s.flow);
  const [searchParams] = useSearchParams();
  const [genPKCE] = useGeneratePKCEMutation();
  const [buildURL, urlState] = useBuildAuthorizeURLMutation();

  const [clientID, setClientID] = useState("dev-client");
  const [redirectURI, setRedirectURI] = useState(
    `${window.location.origin}/labs/callback`,
  );

  // If we landed here after a callback, the router will have stashed code +
  // state in window.location via the CallbackLanding component. We also
  // accept them directly as query params in case the user pastes a URL.
  useEffect(() => {
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    if (code && state) {
      dispatch(flowActions.setCallback({ code, state }));
    }
  }, [searchParams, dispatch]);

  const buildAndGo = async () => {
    // 1) fresh PKCE pair
    const p = await genPKCE({ method: "S256" }).unwrap();
    dispatch(flowActions.setPKCE({
      verifier: p.result.verifier,
      challenge: p.result.challenge,
      method: p.result.method,
    }));
    // 2) build the URL with the challenge embedded
    const u = await buildURL({
      client_id: clientID,
      redirect_uri: redirectURI,
      code_challenge: p.result.challenge,
      code_challenge_method: "S256",
    }).unwrap();
    dispatch(flowActions.setAuthURL({
      url: u.result.url,
      state: u.result.parameters.find((x) => x.name === "state")?.value ?? "",
    }));
    // 3) actually navigate. THIS IS THE REDIRECT.
    window.location.href = u.result.url;
  };

  return (
    <article className="page">
      <h2>Chapter 3 — Authorization Code Flow</h2>

      <p>
        The Authorization Code flow is the only OAuth 2.0 flow you should use
        for interactive clients. It has three hops:
      </p>

      <ol>
        <li>
          <strong>Authorization request</strong>: the client redirects the
          browser to{" "}
          <code>GET /oauth2/auth?client_id=…&redirect_uri=…&…</code>. The user
          authenticates with the authorization server directly — the client
          never sees the password.
        </li>
        <li>
          <strong>Authorization response</strong>: the server redirects the
          browser back to the client's registered <code>redirect_uri</code>{" "}
          with a short-lived <code>code</code> in the query string.
        </li>
        <li>
          <strong>Token exchange</strong>: the client POSTs the code to{" "}
          <code>/oauth2/token</code> and receives the access_token (+
          optionally id_token + refresh_token).
        </li>
      </ol>

      <ConceptCallout kind="gotcha" title="Why is the code not the token?">
        <p>
          Because step 2 lands in the browser, which is not a secure channel
          for a long-lived credential. The code is single-use and short-lived
          (~60s on this server). Step 3 happens from the client's backend (or
          from a public client armed with PKCE) and transports the actual
          token over a secure POST.
        </p>
      </ConceptCallout>

      <h3>The widget: do it for real</h3>

      <RequestResponsePane
        title="Widget: Start the Authorization Code flow (PKCE S256)"
        controls={
          <div>
            <label>
              client_id
              <input value={clientID} onChange={(e) => setClientID(e.target.value)} />
            </label>
            <label>
              redirect_uri
              <input value={redirectURI} onChange={(e) => setRedirectURI(e.target.value)} />
            </label>
            <button onClick={buildAndGo} disabled={urlState.isLoading}>
              {urlState.isLoading ? "Preparing…" : "Build URL & Start Flow"}
            </button>
            <p style={{ color: "var(--fg-mute)", marginTop: 10, fontSize: "0.88em" }}>
              Clicking this will redirect your browser to{" "}
              <code>/oauth2/auth</code>. Log in as <code>admin / password123</code>,
              and you will come back here with the code in the URL.
            </p>
          </div>
        }
        result={
          <div>
            {flow.pkce && (
              <div style={{ marginBottom: 8 }}>
                <strong>PKCE (generated):</strong>
                <pre style={{ margin: "4px 0" }}>verifier  = {flow.pkce.verifier.slice(0, 50)}…</pre>
                <pre style={{ margin: "4px 0" }}>challenge = {flow.pkce.challenge}</pre>
              </div>
            )}
            {flow.authUrl && (
              <div style={{ marginBottom: 8 }}>
                <strong>Authorization URL:</strong>
                <pre style={{ margin: "4px 0", whiteSpace: "pre-wrap" }}>{flow.authUrl}</pre>
                <CopyButton value={flow.authUrl} />
              </div>
            )}
            {flow.code && (
              <div style={{ marginTop: 14, padding: 10, background: "var(--bg-elev-2)", borderRadius: 4 }}>
                <div><strong>Captured from callback:</strong></div>
                <pre style={{ margin: "4px 0" }}>code  = {flow.code}</pre>
                <pre style={{ margin: "4px 0" }}>state = {flow.receivedState}</pre>
                {flow.state && flow.state !== flow.receivedState && (
                  <div style={{ color: "var(--err)", marginTop: 6 }}>
                    ⚠ state mismatch — the value we generated was{" "}
                    <code>{flow.state}</code>. In a real client this must be a fatal error.
                  </div>
                )}
                <div style={{ marginTop: 8, color: "var(--ok)" }}>
                  Head to <a href="/ch/token-endpoint">Chapter 6 — The Token Endpoint</a> to exchange this code.
                </div>
              </div>
            )}
            {!flow.authUrl && !flow.code && (
              <div style={{ color: "var(--fg-mute)" }}>
                Build a URL and start the flow to see the code return here.
              </div>
            )}
          </div>
        }
        interpretation={
          <div>
            <p>
              Everything this widget does is also demonstrated in isolation
              by later chapters (PKCE in 4, URL construction in 5, token
              exchange in 6). Think of this chapter as the end-to-end map; the
              mechanics are unpacked in the chapters that follow.
            </p>
            <p>
              After the redirect you land back on this page with{" "}
              <code>?code=…&state=…</code>. The component picks those up on
              mount and stores them in Redux, where every subsequent widget
              can read them.
            </p>
          </div>
        }
        trace={urlState.data?.trace}
        errors={urlState.data?.errors}
      />

      <ConceptCallout kind="warn" title="Always verify state">
        <p>
          The <code>state</code> parameter is your CSRF defense: the server
          echoes whatever value you sent, and your client MUST verify the
          echoed value matches what it generated <em>before</em> acting on
          the code. The widget above shows a mismatch warning if the values
          diverge. In production code, a mismatch is a fatal error — abort
          the flow.
        </p>
      </ConceptCallout>
    </article>
  );
}
