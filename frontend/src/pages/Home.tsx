import { Link } from "react-router-dom";

export function Home() {
  return (
    <article className="page">
      <h2>OAuth / OIDC / PKCE — Interactive Textbook</h2>
      <p>
        Welcome. This playground is a hands-on textbook. Every concept is paired with a
        widget that performs the step against the <strong>real OIDC server</strong> running
        in this same process. Open the network tab — there is no simulation.
      </p>
      <p>
        Start at <Link to="/ch/why-oauth">Chapter 1: Why OAuth?</Link> and walk through in
        order. Each chapter builds on the last, and state (PKCE pair, authorization code,
        tokens) is carried across chapters in Redux so you do not have to copy-paste.
      </p>

      <h3>What this playground runs on</h3>
      <ul>
        <li>Go backend on <code>:8080</code> with an embedded fosite-based OIDC server.</li>
        <li>Discovery at <a href="/.well-known/openid-configuration">/.well-known/openid-configuration</a>.</li>
        <li>
          Dev client: <code>dev-client</code> / redirect{" "}
          <code>http://localhost:8080/dev/callback</code>.
        </li>
        <li>Default credentials: <code>admin</code> / <code>password123</code>.</li>
      </ul>

      <h3>Chapter map</h3>
      <ol className="chapter-list">
        <li><Link to="/ch/why-oauth">Why OAuth?</Link></li>
        <li><Link to="/ch/clients-scopes-grants">Clients, Scopes, Grants</Link></li>
        <li><Link to="/ch/auth-code-flow">Authorization Code Flow</Link></li>
        <li><Link to="/ch/pkce">PKCE</Link></li>
        <li><Link to="/ch/authorization-request">The Authorization Request</Link></li>
        <li><Link to="/ch/token-endpoint">The Token Endpoint</Link></li>
        <li><Link to="/ch/id-tokens">ID Tokens (OIDC)</Link></li>
        <li><Link to="/ch/access-tokens">Access Tokens & Introspection</Link></li>
        <li><Link to="/ch/refresh-tokens">Refresh Tokens</Link></li>
        <li><Link to="/ch/threat-model">Threat Model</Link></li>
        <li><Link to="/ch/wiring">Wiring into client-side-chat</Link></li>
      </ol>
    </article>
  );
}
