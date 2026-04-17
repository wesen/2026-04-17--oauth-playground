import { useEffect, useState } from "react";

import { useRefreshTokensMutation } from "@/api/labApi";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { flowActions } from "@/app/flowSlice";
import { ConceptCallout, CopyButton, JsonView, RequestResponsePane } from "@/widgets";

// Chapter 9 — Refresh tokens. Widget calls /api/lab/refresh and compares
// the issued-tokens before-and-after to make rotation visible.
export function Chapter9_Refresh() {
  const tokens = useAppSelector((s) => s.flow.tokens);
  const dispatch = useAppDispatch();
  const [rt, setRT] = useState(tokens?.refresh_token ?? "");
  const [run, state] = useRefreshTokensMutation();
  const [prev, setPrev] = useState<typeof tokens>(undefined);

  useEffect(() => {
    if (tokens?.refresh_token && !rt) setRT(tokens.refresh_token);
  }, [tokens?.refresh_token]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = async () => {
    setPrev(tokens);
    const env = await run({ refresh_token: rt }).unwrap();
    if (env.result?.token_response) {
      dispatch(flowActions.setTokens(env.result.token_response));
    }
  };

  const tok = state.data?.result?.token_response;

  return (
    <article className="page">
      <h2>Chapter 9 — Refresh Tokens</h2>

      <p>
        Access tokens are intentionally short-lived (minutes). A{" "}
        <strong>refresh_token</strong> is a long-lived credential that lets
        the client mint a fresh access_token (and usually id_token) without
        prompting the user again. Request one by including the{" "}
        <code>offline_access</code> scope at the authorization step.
      </p>

      <ConceptCallout kind="warn" title="Rotate and store securely">
        <p>
          A refresh_token is bearer authority to impersonate the user for
          weeks. Treat it like a password: store in a secure server-side
          session, never in LocalStorage. Modern servers <strong>rotate</strong>{" "}
          refresh_tokens on each use — if you see a new one in the
          response, replace the old and discard it immediately.
        </p>
      </ConceptCallout>

      <RequestResponsePane
        title="Widget: Refresh tokens"
        controls={
          <div>
            <label>
              refresh_token
              <input value={rt} onChange={(e) => setRT(e.target.value)} />
            </label>
            <button onClick={go} disabled={!rt || state.isLoading}>
              {state.isLoading ? "Refreshing…" : "POST /oauth2/token (grant_type=refresh_token)"}
            </button>
          </div>
        }
        result={
          tok ? (
            <div>
              <div style={{ color: "var(--ok)", marginBottom: 8 }}>
                ✓ New tokens issued. Rotation visible:
              </div>
              <table style={{ width: "100%", fontSize: "0.85em", fontFamily: "var(--mono)" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", color: "var(--fg-mute)" }}></th>
                    <th style={{ textAlign: "left", color: "var(--fg-mute)" }}>Before</th>
                    <th style={{ textAlign: "left", color: "var(--fg-mute)" }}>After</th>
                  </tr>
                </thead>
                <tbody>
                  <Row label="access_token" prev={prev?.access_token} cur={tok.access_token} />
                  <Row label="id_token" prev={prev?.id_token} cur={tok.id_token} />
                  <Row label="refresh_token" prev={prev?.refresh_token} cur={tok.refresh_token} />
                </tbody>
              </table>
              <div style={{ marginTop: 10 }}>
                <CopyButton value={tok.access_token ?? ""} label="Copy new access_token" />
                {tok.refresh_token && (
                  <CopyButton value={tok.refresh_token} label="Copy new refresh_token" />
                )}
              </div>
              <JsonView value={tok} initiallyExpanded={false} />
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Refresh to see the new tokens.</div>
          )
        }
        interpretation={
          <p>
            If the server's policy rotates refresh_tokens, you will see a
            different value in the "After" column for <code>refresh_token</code>.
            Re-running the widget with the <em>old</em> refresh_token should
            fail with <code>invalid_grant</code> (try it).
          </p>
        }
        trace={state.data?.trace}
        notes={state.data?.notes}
        errors={state.data?.errors}
      />
    </article>
  );
}

function Row({ label, prev, cur }: { label: string; prev?: string; cur?: string }) {
  const changed = prev && cur && prev !== cur;
  return (
    <tr>
      <td style={{ color: "var(--fg-dim)" }}>{label}</td>
      <td style={{ color: "var(--fg-mute)" }}>{prev ? prev.slice(0, 32) + "…" : "—"}</td>
      <td style={{ color: changed ? "var(--ok)" : "var(--fg-mute)" }}>
        {cur ? cur.slice(0, 32) + "…" : "—"}
        {changed && " ✓ rotated"}
      </td>
    </tr>
  );
}
