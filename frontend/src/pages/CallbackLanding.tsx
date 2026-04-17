import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAppDispatch } from "@/app/hooks";
import { flowActions } from "@/app/flowSlice";

// CallbackLanding handles /labs/callback — the redirect URI that OAuth flow
// widgets register with the server. It extracts code + state from the URL,
// stores them in Redux, then forwards the reader to whichever chapter is
// active (default: Chapter 3).
export function CallbackLanding() {
  const [params] = useSearchParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const code = params.get("code");
    const state = params.get("state");
    const returnTo = params.get("return_to") || "/ch/auth-code-flow";
    if (code && state) {
      dispatch(flowActions.setCallback({ code, state }));
    }
    const url = new URL(returnTo, window.location.origin);
    if (code) url.searchParams.set("code", code);
    if (state) url.searchParams.set("state", state);
    navigate(url.pathname + url.search, { replace: true });
  }, [params, dispatch, navigate]);

  return (
    <article className="page">
      <h2>Callback received</h2>
      <p>Redirecting…</p>
    </article>
  );
}
