import { useState } from "react";

import { useBuildAuthorizeURLMutation } from "@/api/labApi";
import { useAppSelector } from "@/app/hooks";
import { ConceptCallout, CopyButton, RequestResponsePane } from "@/widgets";

// Chapter 5 — dissect the Authorization Request parameter by parameter.
// The widget builds a URL via /api/lab/authorize-url and renders each
// query parameter as a card with its value, its RFC6749/OIDC meaning, and
// any warnings the server-side validator noticed (missing PKCE, plain
// method, etc.).
export function Chapter5_AuthRequest() {
  const pkce = useAppSelector((s) => s.flow.pkce);
  const [clientID, setClientID] = useState("dev-client");
  const [scopes, setScopes] = useState("openid profile offline_access");
  const [state, setState] = useState("");
  const [includePKCE, setIncludePKCE] = useState(true);
  const [build, buildState] = useBuildAuthorizeURLMutation();

  const run = () => {
    build({
      client_id: clientID,
      scopes: scopes.split(/\s+/).filter(Boolean),
      state: state || undefined,
      code_challenge: includePKCE ? pkce?.challenge : undefined,
      code_challenge_method: includePKCE ? "S256" : undefined,
    });
  };

  const result = buildState.data?.result;

  return (
    <article className="page">
      <h2>Chapter 5 — The Authorization Request</h2>
      <p>
        The authorization request is a single HTTP GET against{" "}
        <code>/oauth2/auth</code> with five to seven query parameters. Every
        one is load-bearing. This widget lets you build requests, see the
        exact URL the browser would receive, and hover each parameter to
        read what it does.
      </p>

      <RequestResponsePane
        title="Widget: Annotated Authorization URL Builder"
        controls={
          <div>
            <label>
              client_id
              <input value={clientID} onChange={(e) => setClientID(e.target.value)} />
            </label>
            <label>
              scopes (space-separated)
              <input value={scopes} onChange={(e) => setScopes(e.target.value)} />
            </label>
            <label>
              state (blank = server generates)
              <input value={state} onChange={(e) => setState(e.target.value)} placeholder="(auto)" />
            </label>
            <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={includePKCE}
                onChange={(e) => setIncludePKCE(e.target.checked)}
              />{" "}
              include code_challenge{" "}
              {pkce ? `(using flow.pkce.challenge)` : "(generate one in Chapter 4 first)"}
            </label>
            <button onClick={run} disabled={buildState.isLoading}>Build</button>
          </div>
        }
        result={
          result ? (
            <div>
              <div style={{ marginBottom: 10 }}>
                <strong>URL</strong>
                <CopyButton value={result.url} />
                <pre style={{ margin: "4px 0", whiteSpace: "pre-wrap" }}>{result.url}</pre>
              </div>
              <div>
                <strong>Parameters</strong>
                <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
                  {result.parameters.map((p) => (
                    <div
                      key={p.name}
                      style={{
                        border: "1px solid var(--line)",
                        borderRadius: 4,
                        padding: "6px 10px",
                        background: "var(--bg-elev-2)",
                      }}
                    >
                      <div>
                        <code style={{ color: "var(--accent)" }}>{p.name}</code>
                        <span style={{ color: "var(--fg-dim)", marginLeft: 10, fontFamily: "var(--mono)" }}>
                          = {p.value}
                        </span>
                      </div>
                      <div style={{ color: "var(--fg-mute)", fontSize: "0.88em", marginTop: 3 }}>
                        {p.note}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Build a URL.</div>
          )
        }
        interpretation={
          <div>
            {result?.warnings?.length ? (
              <div style={{ color: "var(--accent-warm)", marginBottom: 8 }}>
                <strong>Warnings from the lab:</strong>
                <ul>
                  {result.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p>
              Uncheck "include code_challenge" and build. The warning panel
              tells you the server will reject this request because public
              clients require PKCE.
            </p>
            {result?.next_steps && (
              <div>
                <strong>What happens next:</strong>
                <ol style={{ paddingLeft: 18 }}>
                  {result.next_steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        }
        trace={buildState.data?.trace}
        errors={buildState.data?.errors}
      />

      <ConceptCallout kind="warn" title="About redirect_uri matching">
        <p>
          The server compares the <code>redirect_uri</code> you send against
          the ones it registered for this client <strong>byte for byte</strong>.
          Trailing slashes, query params, host case, http vs https — all
          matter. Every "works in dev, fails in prod" auth bug traces back
          to this rule.
        </p>
      </ConceptCallout>
    </article>
  );
}
