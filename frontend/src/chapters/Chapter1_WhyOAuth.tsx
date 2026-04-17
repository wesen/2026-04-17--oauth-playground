import { useGetDiscoveryQuery } from "@/api/labApi";
import { ConceptCallout, JsonView, RequestResponsePane } from "@/widgets";

// Chapter 1 — "Why OAuth?" — introduces the problem OAuth solves and walks
// the learner through the single document that underpins every subsequent
// chapter: the OIDC discovery document.
export function Chapter1_WhyOAuth() {
  const disc = useGetDiscoveryQuery();
  const env = disc.data;
  const result = env?.result;
  return (
    <article className="page">
      <h2>Chapter 1 — Why OAuth?</h2>

      <h3>The problem</h3>
      <p>
        Before OAuth, if app <em>Ferris</em> wanted to read your emails from
        service <em>Goose</em>, you had two bad options:
      </p>
      <ol>
        <li>
          Give Ferris your Goose password. Ferris can now read and{" "}
          <em>delete</em> your emails, change your password, or impersonate
          you anywhere Goose recognises that password. And you have no way to
          revoke access short of changing the password — which logs you out
          of every other device.
        </li>
        <li>
          Don't connect Ferris to Goose. Live without integrations.
        </li>
      </ol>
      <p>
        OAuth 2.0 is a third option: <strong>delegated access</strong>. Goose
        issues Ferris a narrow, revocable credential (an{" "}
        <em>access token</em>) that grants specific permissions (<em>scopes</em>
        ) for a specific duration. The user never hands their password to
        Ferris, and Goose can revoke the token at any time without affecting
        anything else.
      </p>

      <ConceptCallout kind="concept" title="Vocabulary you will see forever">
        <ul>
          <li><strong>Resource owner</strong> — the human (you).</li>
          <li><strong>Client</strong> — the app asking for access (Ferris).</li>
          <li><strong>Authorization server</strong> — the thing that issues tokens (Goose's auth service).</li>
          <li><strong>Resource server</strong> — the API the token is used against (Goose's mail API).</li>
          <li><strong>Scope</strong> — a named permission (e.g., <code>mail.read</code>).</li>
          <li><strong>Access token</strong> — short-lived credential the client sends to the resource server.</li>
          <li><strong>ID token</strong> — (OIDC extension) a signed JWT that tells the client <em>who</em> the user is.</li>
          <li><strong>Refresh token</strong> — long-lived credential used to mint new access tokens without re-prompting the user.</li>
        </ul>
      </ConceptCallout>

      <h3>Discovery: the map of the provider</h3>
      <p>
        Every compliant authorization server publishes a{" "}
        <strong>discovery document</strong> at{" "}
        <code>/.well-known/openid-configuration</code>. It is the first thing
        any client fetches: every endpoint, every supported scope, every
        signing algorithm the server advertises is listed there. Do not
        hard-code URLs — read them from this document.
      </p>

      <RequestResponsePane
        title="Widget: Discovery Inspector (live call to /.well-known/openid-configuration)"
        controls={
          <div>
            <button onClick={() => disc.refetch()} disabled={disc.isFetching}>
              {disc.isFetching ? "Fetching…" : "Refetch"}
            </button>
            <p style={{ color: "var(--fg-mute)", marginTop: 10 }}>
              This calls <code>GET /api/lab/discovery</code>, which internally
              fetches <code>{result?.discovery_url ?? "/.well-known/openid-configuration"}</code> from the embedded server and
              attaches the raw HTTP trace.
            </p>
          </div>
        }
        result={
          result ? (
            <div>
              <div style={{ marginBottom: 8 }}>
                <strong>Issuer:</strong>{" "}
                <code>{result.issuer}</code>
              </div>
              <JsonView value={result.document} />
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>Loading…</div>
          )
        }
        interpretation={
          result && (
            <div>
              <p>Every field matters. Highlights:</p>
              <ul style={{ paddingLeft: 18 }}>
                {result.annotations.slice(0, 6).map((a) => (
                  <li key={a.field} style={{ marginBottom: 6 }}>
                    <code>{a.field}</code>
                    <div style={{ color: "var(--fg-dim)", fontSize: "0.88em" }}>
                      {a.note}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )
        }
        trace={env?.trace}
        notes={env?.notes}
        errors={env?.errors}
      />

      <ConceptCallout kind="tip" title="Next">
        <p>
          With the map in hand, the next chapter covers <strong>clients</strong>:
          who is actually allowed to ask for tokens, and how their identity
          gets established. Head to <code>Chapter 2 — Clients, Scopes, Grants</code>.
        </p>
      </ConceptCallout>
    </article>
  );
}
