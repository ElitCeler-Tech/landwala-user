import { create } from "zustand";

interface AuthGateState {
  isOpen: boolean;
  redirectPath: string;
  /** Short note shown in the modal, for example "Please log in to submit". */
  message: string | null;
  open: (redirectPath?: string, message?: string) => void;
  close: () => void;
}

// UI-only state for the "sign in to continue" modal, deliberately not
// persisted (unlike useAuthStore) -- it should always start closed.
export const useAuthGateStore = create<AuthGateState>()((set) => ({
  isOpen: false,
  redirectPath: "/",
  message: null,

  open: (redirectPath, message) =>
    set({
      isOpen: true,
      message: message ?? null,
      redirectPath:
        redirectPath ??
        (typeof window !== "undefined"
          ? window.location.pathname + window.location.search
          : "/"),
    }),

  close: () => set({ isOpen: false }),
}));
