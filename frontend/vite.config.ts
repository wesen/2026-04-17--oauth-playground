import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

const backend = process.env.OAP_BACKEND ?? "http://localhost:8080";

// Every path the embedded OIDC server owns must proxy through Vite so the
// browser-origin assumption (same host, no CORS) holds during development.
const proxyPaths = [
  "/api",
  "/oauth2",
  "/.well-known",
  "/login",
  "/register",
  "/dev",
  "/jwks.json",
  "/healthz",
];

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    port: 5173,
    proxy: Object.fromEntries(
      proxyPaths.map((p) => [p, { target: backend, changeOrigin: false }]),
    ),
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
