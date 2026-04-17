import { NavLink, Route, Routes } from "react-router-dom";
import type { ComponentType } from "react";

import { Home } from "@/pages/Home";
import { ChapterPlaceholder } from "@/pages/ChapterPlaceholder";
import { CallbackLanding } from "@/pages/CallbackLanding";
import { Chapter1_WhyOAuth } from "@/chapters/Chapter1_WhyOAuth";
import { Chapter2_Clients } from "@/chapters/Chapter2_Clients";
import { Chapter3_AuthCodeFlow } from "@/chapters/Chapter3_AuthCodeFlow";
import { Chapter4_PKCE } from "@/chapters/Chapter4_PKCE";
import { Chapter5_AuthRequest } from "@/chapters/Chapter5_AuthRequest";
import { Chapter6_TokenEndpoint } from "@/chapters/Chapter6_TokenEndpoint";
import { Chapter7_IDTokens } from "@/chapters/Chapter7_IDTokens";
import { Chapter8_AccessTokens } from "@/chapters/Chapter8_AccessTokens";
import { Chapter9_Refresh } from "@/chapters/Chapter9_Refresh";
import { Chapter10_ThreatModel } from "@/chapters/Chapter10_ThreatModel";
import { Chapter11_Wiring } from "@/chapters/Chapter11_Wiring";

interface Chapter {
  num: string;
  slug: string;
  title: string;
  Component?: ComponentType;
}

// Chapter list drives both the sidebar nav and the router. The real pages
// land in tasks 7-10; for now everything except Home points at a shared
// placeholder so the frontend is runnable end-to-end today.
const chapters: Chapter[] = [
  { num: "1", slug: "why-oauth", title: "Why OAuth?", Component: Chapter1_WhyOAuth },
  { num: "2", slug: "clients-scopes-grants", title: "Clients, Scopes, Grants", Component: Chapter2_Clients },
  { num: "3", slug: "auth-code-flow", title: "Authorization Code Flow", Component: Chapter3_AuthCodeFlow },
  { num: "4", slug: "pkce", title: "PKCE", Component: Chapter4_PKCE },
  { num: "5", slug: "authorization-request", title: "The Authorization Request", Component: Chapter5_AuthRequest },
  { num: "6", slug: "token-endpoint", title: "The Token Endpoint", Component: Chapter6_TokenEndpoint },
  { num: "7", slug: "id-tokens", title: "ID Tokens (OIDC)", Component: Chapter7_IDTokens },
  { num: "8", slug: "access-tokens", title: "Access Tokens & Introspection", Component: Chapter8_AccessTokens },
  { num: "9", slug: "refresh-tokens", title: "Refresh Tokens", Component: Chapter9_Refresh },
  { num: "10", slug: "threat-model", title: "Threat Model", Component: Chapter10_ThreatModel },
  { num: "11", slug: "wiring", title: "Wiring into client-side-chat", Component: Chapter11_Wiring },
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
          <Route path="/labs/callback" element={<CallbackLanding />} />
          {chapters.map((c) => (
            <Route
              key={c.slug}
              path={`/ch/${c.slug}`}
              element={
                c.Component ? <c.Component /> : <ChapterPlaceholder num={c.num} title={c.title} />
              }
            />
          ))}
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </div>
  );
}
