import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

// flowSlice holds the cross-chapter state that the textbook passes between
// widgets: the PKCE pair generated in chapter 4, the state/nonce and auth
// URL built in chapter 5, the code captured from the redirect, and the
// tokens returned from the exchange. Persisting this in Redux means the
// reader can navigate between chapters without losing their place.

export interface PKCEPair {
  verifier: string;
  challenge: string;
  method: string;
}

export interface TokenBundle {
  access_token?: string;
  id_token?: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
  scope?: string;
}

interface FlowState {
  pkce?: PKCEPair;
  state?: string;
  authUrl?: string;
  code?: string;
  receivedState?: string;
  tokens?: TokenBundle;
}

const initialState: FlowState = {};

export const flowSlice = createSlice({
  name: "flow",
  initialState,
  reducers: {
    setPKCE(s, a: PayloadAction<PKCEPair>) {
      s.pkce = a.payload;
    },
    setAuthURL(s, a: PayloadAction<{ url: string; state: string }>) {
      s.authUrl = a.payload.url;
      s.state = a.payload.state;
    },
    setCallback(s, a: PayloadAction<{ code: string; state: string }>) {
      s.code = a.payload.code;
      s.receivedState = a.payload.state;
    },
    setTokens(s, a: PayloadAction<TokenBundle>) {
      s.tokens = a.payload;
    },
    reset() {
      return initialState;
    },
  },
});

export const flowActions = flowSlice.actions;
