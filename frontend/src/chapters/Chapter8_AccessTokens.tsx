import { useEffect, useState } from "react";

import { useIntrospectMutation } from "@/api/labApi";
import { useAppSelector } from "@/app/hooks";
import type { TraceEntry } from "@/api/labApi";
import { ConceptCallout, JsonView, RequestResponsePane } from "@/widgets";

// Chapter 8 — Access Tokens & Introspection.
// Two widgets: (1) call /api/lab/introspect against the fosite provider;
// (2) hit /api/lab/whoami as a real resource server, with the access_token
// carried in the Authorization header.
export function Chapter8_AccessTokens() {
  const tokens = useAppSelector((s) => s.flow.tokens);
  const [token, setToken] = useState(tokens?.access_token ?? "");
  const [introspect, intro] = useIntrospectMutation();

  const [whoamiRes, setWhoamiRes] = useState<Record<string, unknown> | null>(null);
  const [whoamiTrace, setWhoamiTrace] = useState<TraceEntry[] | undefined>();
  const [whoamiLoading, setWhoamiLoading] = useState(false);
  const [whoamiErr, setWhoamiErr] = useState<string | undefined>();

  useEffect(() => {
    if (tokens?.access_token && !token) setToken(tokens.access_token);
  }, [tokens?.access_token]); // eslint-disable-line react-hooks/exhaustive-deps

  const whoami = async () => {
    setWhoamiLoading(true);
    setWhoamiErr(undefined);
    const start = Date.now();
    try {
      const res = await fetch("/api/lab/whoami", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.text();
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = JSON.parse(body);
      } catch { /* ignore */ }
      setWhoamiRes(parsed);
      setWhoamiTrace([
        {
          label: "whoami",
          method: "GET",
          url: "/api/lab/whoami",
          request_headers: { Authorization: [`Bearer ${token.slice(0, 30)}…`] },
          response_status: res.status,
          response_headers: Object.fromEntries(
            Array.from(res.headers.entries()).map(([k, v]) => [k, [v]]),
          ),
          response_body: body,
          elapsed_ms: Date.now() - start,
        },
      ]);
    } catch (e) {
      setWhoamiErr(String(e));
    } finally {
      setWhoamiLoading(false);
    }
  };

  return (
    <article className="page">
      <h2>Chapter 8 — Access Tokens & Introspection</h2>

      <p>
        An <strong>access token</strong> is what the client sends to the
        resource server (the API). Unlike an id_token, whose shape matters,
        an access token is opaque to the client — it might be a JWT, or a
        random string, or anything else. The client's job is just to pass
        it through in the <code>Authorization: Bearer …</code> header.
      </p>

      <ConceptCallout kind="concept" title="How a resource server validates">
        <p>
          Two common patterns:
        </p>
        <ul>
          <li>
            <strong>Introspection (RFC 7662)</strong>: call back to the
            authorization server's <code>/oauth2/introspect</code>. Simple,
            always up-to-date (handles revocation), but adds a round-trip.
          </li>
          <li>
            <strong>JWT-shaped access tokens</strong>: if the token is a
            signed JWT, verify locally the same way you verify id_tokens
            (chapter 7). No round-trip, but revocation is delayed until
            expiry. Modern best practice.
          </li>
        </ul>
        <p>
          This playground's resource server demo uses introspection because
          fosite's opaque tokens are not JWTs.
        </p>
      </ConceptCallout>

      <RequestResponsePane
        title="Widget 1: Introspection (RFC 7662)"
        controls={
          <div>
            <label>
              access_token
              <input value={token} onChange={(e) => setToken(e.target.value)} />
            </label>
            <button
              onClick={() => introspect({ token })}
              disabled={!token || intro.isLoading}
            >
              {intro.isLoading ? "Introspecting…" : "Introspect"}
            </button>
          </div>
        }
        result={
          intro.data?.result ? (
            <div>
              <div style={{ marginBottom: 6 }}>
                <strong>active:</strong>{" "}
                {intro.data.result.active ? (
                  <span style={{ color: "var(--ok)" }}>true</span>
                ) : (
                  <span style={{ color: "var(--err)" }}>false</span>
                )}
              </div>
              <JsonView value={intro.data.result} />
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Introspect a token.</div>
          )
        }
        interpretation={
          <p>
            Try introspecting an obviously-bogus string: the server returns{" "}
            <code>active: false</code> and a reason
            (<code>request_unauthorized</code>). That's the only indicator a
            resource server can rely on — do not leak further detail to the
            client.
          </p>
        }
        trace={intro.data?.trace}
        notes={intro.data?.notes}
      />

      <RequestResponsePane
        title="Widget 2: Use the access_token against a protected resource"
        controls={
          <div>
            <label>
              access_token
              <input value={token} onChange={(e) => setToken(e.target.value)} />
            </label>
            <button onClick={whoami} disabled={whoamiLoading || !token}>
              {whoamiLoading ? "Calling /api/lab/whoami…" : "GET /api/lab/whoami"}
            </button>
          </div>
        }
        result={
          whoamiRes ? (
            <div>
              <JsonView value={whoamiRes} />
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>
              Hit the button. <code>/api/lab/whoami</code> is this
              playground's protected resource — it parses the Bearer header,
              introspects, and returns the principal.
            </div>
          )
        }
        interpretation={
          <p>
            This is exactly what any resource-server middleware does: read
            the Authorization header, resolve it to a principal (subject +
            client), and attach the result to the request context. Drop one
            character from the token and re-run — you will see 401 plus an
            error envelope.
          </p>
        }
        trace={whoamiTrace}
        errors={whoamiErr ? [whoamiErr] : undefined}
      />
    </article>
  );
}
