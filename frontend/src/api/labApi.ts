import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// TraceEntry mirrors httpx.TraceEntry in the Go backend. Every lab endpoint
// returns a list of these so the textbook widget can render request/response
// bodies, headers, status, and elapsed time alongside its semantic result.
export interface TraceEntry {
  label: string;
  method: string;
  url: string;
  request_headers: Record<string, string[]>;
  request_body?: string;
  response_status: number;
  response_headers: Record<string, string[]>;
  response_body?: string;
  elapsed_ms: number;
  error?: string;
}

export interface Envelope<T> {
  result: T;
  trace: TraceEntry[];
  notes?: string[];
  errors?: string[];
}

// Typed shapes for each endpoint's result.

export interface DiscoveryResult {
  issuer: string;
  discovery_url: string;
  document: Record<string, unknown>;
  annotations: { field: string; note: string }[];
}

export interface PKCEResult {
  verifier: string;
  verifier_length: number;
  verifier_raw_hex: string;
  method: string;
  challenge: string;
  challenge_raw_hex: string;
  hash_alg: string;
  explanation: string;
}

export interface PKCERequest {
  verifier_bytes?: number;
  method?: "S256" | "plain";
}

export interface AuthorizeURLRequest {
  client_id?: string;
  redirect_uri?: string;
  response_type?: string;
  scopes?: string[];
  state?: string;
  code_challenge?: string;
  code_challenge_method?: string;
}

export interface AuthorizeURLResult {
  url: string;
  endpoint: string;
  parameters: { name: string; value: string; note: string }[];
  warnings?: string[];
  next_steps: string[];
}

export interface ExchangeCodeRequest {
  client_id?: string;
  code: string;
  redirect_uri?: string;
  code_verifier: string;
}

export interface RefreshRequest {
  client_id?: string;
  refresh_token: string;
  scope?: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  id_token?: string;
  scope?: string;
}

export interface ExchangeCodeResult {
  token_response?: TokenResponse;
  token_response_raw?: string;
}

export interface JWTDecodeRequest {
  token: string;
  jwks_url?: string;
}

export interface JWTDecodeResult {
  raw: string;
  parts: string[];
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  verified: boolean | null;
  key_used?: string;
  key_alg?: string;
  jwks?: Record<string, unknown>;
  explanation: string;
}

export interface IntrospectResult {
  active: boolean;
  sub?: string;
  client_id?: string;
  reason?: string;
}

export const labApi = createApi({
  reducerPath: "labApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api/lab" }),
  endpoints: (b) => ({
    getDiscovery: b.query<Envelope<DiscoveryResult>, void>({
      query: () => ({ url: "/discovery" }),
    }),
    generatePKCE: b.mutation<Envelope<PKCEResult>, PKCERequest>({
      query: (body) => ({ url: "/pkce", method: "POST", body }),
    }),
    buildAuthorizeURL: b.mutation<Envelope<AuthorizeURLResult>, AuthorizeURLRequest>({
      query: (body) => ({ url: "/authorize-url", method: "POST", body }),
    }),
    exchangeCode: b.mutation<Envelope<ExchangeCodeResult>, ExchangeCodeRequest>({
      query: (body) => ({ url: "/exchange-code", method: "POST", body }),
    }),
    refreshTokens: b.mutation<Envelope<ExchangeCodeResult>, RefreshRequest>({
      query: (body) => ({ url: "/refresh", method: "POST", body }),
    }),
    decodeJWT: b.mutation<Envelope<JWTDecodeResult>, JWTDecodeRequest>({
      query: (body) => ({ url: "/jwt/decode", method: "POST", body }),
    }),
    getJWKS: b.query<Envelope<{ url: string; jwks: Record<string, unknown>; explanation: string }>, void>({
      query: () => ({ url: "/jwks" }),
    }),
    introspect: b.mutation<Envelope<IntrospectResult>, { token: string }>({
      query: (body) => ({ url: "/introspect", method: "POST", body }),
    }),
  }),
});

export const {
  useGetDiscoveryQuery,
  useGeneratePKCEMutation,
  useBuildAuthorizeURLMutation,
  useExchangeCodeMutation,
  useRefreshTokensMutation,
  useDecodeJWTMutation,
  useGetJWKSQuery,
  useIntrospectMutation,
} = labApi;
