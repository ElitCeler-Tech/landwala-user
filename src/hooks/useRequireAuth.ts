"use client";

import { useAuthStore } from "@/store/authStore";
import { useAuthGateStore } from "@/store/authGateStore";

export const SUBMIT_LOGIN_NOTE = "Please log in to submit";

// Guards an action (wishlist add, submit enquiry, etc.) behind login.
// If already authenticated, runs immediately and returns true. Otherwise
// opens the "sign in to continue" modal (which offers Login/Signup that
// redirect back to the current page, query string included) and returns
// false without acting -- the caller's form/page state is untouched since
// nothing navigates away. Pass a note to show in the modal; forms use
// SUBMIT_LOGIN_NOTE.
export function useRequireAuth() {
  const { isAuthenticated } = useAuthStore();
  const openAuthGate = useAuthGateStore((s) => s.open);

  const requireAuth = (note?: string) => {
    // Read the live store too, so a session that ended in another tab or on
    // a 401 is caught even before this component re-renders.
    const s = useAuthStore.getState();
    if (s.isAuthenticated && s.tokens?.accessToken) return true;
    const here =
      typeof window !== "undefined"
        ? window.location.pathname + window.location.search
        : "/";
    openAuthGate(here, note);
    return false;
  };

  return { requireAuth, isAuthenticated };
}
