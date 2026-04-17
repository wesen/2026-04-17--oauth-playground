import { useState } from "react";

import { ConceptCallout, CopyButton, JsonView, RequestResponsePane } from "@/widgets";
import type { TraceEntry } from "@/api/labApi";

interface RegResult {
  client_id?: string;
  redirect_uris?: string[];
  grant_types?: string[];
  response_types?: string[];
  token_endpoint_auth_method?: string;
  code_challenge_methods_supported?: string[];
}

// Chapter 2 covers three concepts: clients (who can request tokens), scopes
// (what permissions can be requested), and grant types (how). The live
// widget registers a new client via RFC7591 Dynamic Client Registration
// directly against the embedded server — the widget deliberately does not
// go through /api/lab because watching the raw registration round-trip is
// the point.
export function Chapter2_Clients() {
  const [redirectURI, setRedirectURI] = useState(
    `${window.location.origin}/labs/callback`,
  );
  const [result, setResult] = useState<RegResult | null>(null);
  const [trace, setTrace] = useState<TraceEntry[] | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    setError(undefined);
    const url = "/register";
    const body = JSON.stringify({ redirect_uris: [redirectURI] });
    const start = Date.now();
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const elapsed = Date.now() - start;
      const text = await res.text();
      let parsed: RegResult | null = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        /* ignore */
      }
      setTrace([
        {
          label: "register",
          method: "POST",
          url,
          request_headers: { "Content-Type": ["application/json"] },
          request_body: body,
          response_status: res.status,
          response_headers: Object.fromEntries(
            Array.from(res.headers.entries()).map(([k, v]) => [k, [v]]),
          ),
          response_body: text,
          elapsed_ms: elapsed,
        },
      ]);
      if (res.ok && parsed) {
        setResult(parsed);
      } else {
        setError(`${res.status} ${res.statusText}`);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="page">
      <h2>Chapter 2 — Clients, Scopes, Grants</h2>

      <h3>What is a "client"?</h3>
      <p>
        A client is a piece of software that wants to act on behalf of a user.
        Every client has a <code>client_id</code>. Some clients also have a{" "}
        <code>client_secret</code> (<em>confidential clients</em>), but a
        single-page app or native app cannot keep a secret, so those are{" "}
        <em>public clients</em> and rely on <strong>PKCE</strong> (chapter 4)
        instead.
      </p>

      <ConceptCallout kind="concept" title="Confidential vs public clients">
        <ul>
          <li>
            <strong>Confidential</strong>: a web backend with access to a
            server-side secret store. Can authenticate to the token endpoint
            with a client_secret (or private_key_jwt).
          </li>
          <li>
            <strong>Public</strong>: SPAs, mobile apps, CLIs. Cannot store
            secrets. Must use PKCE. The token endpoint accepts{" "}
            <code>token_endpoint_auth_method: none</code> for these.
          </li>
        </ul>
      </ConceptCallout>

      <h3>Scopes</h3>
      <p>
        A <strong>scope</strong> is a named permission. The client requests
        scopes at the authorization step; the user (or the server's policy)
        decides whether to grant them; the access token carries only the
        granted subset. The embedded server advertises three scopes:{" "}
        <code>openid</code> (triggers OIDC and mints an id_token),{" "}
        <code>profile</code> (additional claims), and{" "}
        <code>offline_access</code> (issues a refresh_token).
      </p>

      <h3>Grant types</h3>
      <ul>
        <li>
          <code>authorization_code</code> — the primary flow for every
          interactive client. What the rest of this textbook is about.
        </li>
        <li>
          <code>refresh_token</code> — covered in chapter 9.
        </li>
        <li>
          <em>(Legacy)</em> <code>implicit</code> and{" "}
          <code>password</code> — do not use these. They remain in the spec
          for historical reasons. The embedded server does not support them.
        </li>
      </ul>

      <h3>Dynamic client registration (RFC 7591)</h3>
      <p>
        Most real-world providers require you to pre-register clients via a
        dashboard. RFC 7591 specifies a programmatic alternative: POST a JSON
        body describing the client to <code>/register</code>, receive back a{" "}
        <code>client_id</code>. This playground uses that path for the
        textbook's own callback client — so you can watch the registration
        handshake happen live.
      </p>

      <RequestResponsePane
        title="Widget: Dynamic Client Registration"
        controls={
          <div>
            <label>
              redirect_uri
              <input
                value={redirectURI}
                onChange={(e) => setRedirectURI(e.target.value)}
              />
            </label>
            <button onClick={handleRegister} disabled={loading}>
              {loading ? "Registering…" : "Register client"}
            </button>
          </div>
        }
        result={
          result ? (
            <div>
              <div style={{ marginBottom: 8 }}>
                <strong>client_id:</strong>{" "}
                <code>{result.client_id}</code>
                {result.client_id && <CopyButton value={result.client_id} />}
              </div>
              <JsonView value={result} />
            </div>
          ) : (
            <div style={{ color: "var(--fg-mute)" }}>
              Press "Register client" to perform a live{" "}
              <code>POST /register</code> against the embedded server.
            </div>
          )
        }
        interpretation={
          <div>
            <p>
              Every subsequent chapter's widgets use a client registered this
              way. The embedded server always returns{" "}
              <code>token_endpoint_auth_method: none</code> and marks the
              client as public, which means <strong>PKCE will be required</strong>.
            </p>
            <p>
              In production, providers lock down dynamic registration behind
              an <code>initial_access_token</code> or disable it outright;
              check your provider's docs.
            </p>
          </div>
        }
        trace={trace}
        errors={error ? [error] : undefined}
      />
    </article>
  );
}
