import { NavLink, Route, Routes } from "react-router-dom";

import { Home } from "@/pages/Home";
import { ChapterPlaceholder } from "@/pages/ChapterPlaceholder";

interface Chapter {
  num: string;
  slug: string;
  title: string;
}

// Chapter list drives both the sidebar nav and the router. The real pages
// land in tasks 7-10; for now everything except Home points at a shared
// placeholder so the frontend is runnable end-to-end today.
const chapters: Chapter[] = [
  { num: "1", slug: "why-oauth", title: "Why OAuth?" },
  { num: "2", slug: "clients-scopes-grants", title: "Clients, Scopes, Grants" },
  { num: "3", slug: "auth-code-flow", title: "Authorization Code Flow" },
  { num: "4", slug: "pkce", title: "PKCE" },
  { num: "5", slug: "authorization-request", title: "The Authorization Request" },
  { num: "6", slug: "token-endpoint", title: "The Token Endpoint" },
  { num: "7", slug: "id-tokens", title: "ID Tokens (OIDC)" },
  { num: "8", slug: "access-tokens", title: "Access Tokens & Introspection" },
  { num: "9", slug: "refresh-tokens", title: "Refresh Tokens" },
  { num: "10", slug: "threat-model", title: "Threat Model" },
  { num: "11", slug: "wiring", title: "Wiring into client-side-chat" },
];

export function App() {
  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="brand">OAuth Playground</h1>
        <nav>
          <NavLink to="/" end>
            Home
          </NavLink>
          <div className="section-label">Chapters</div>
          {chapters.map((c) => (
            <NavLink key={c.slug} to={`/ch/${c.slug}`}>
              <span className="chapter-num">{c.num}</span>
              <span>{c.title}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          {chapters.map((c) => (
            <Route
              key={c.slug}
              path={`/ch/${c.slug}`}
              element={<ChapterPlaceholder num={c.num} title={c.title} />}
            />
          ))}
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </div>
  );
}
