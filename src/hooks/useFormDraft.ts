"use client";

import { useCallback, useEffect } from "react";

const PREFIX = "lw:draft:";

/**
 * Keeps a form's typed values across the login detour. Call `saveDraft`
 * just before the login prompt opens; when the page mounts again (after
 * login brings the visitor back) `restore` receives the saved values once
 * and the draft is cleared. Files cannot be kept, only plain values.
 * Lives in sessionStorage, so it never outlasts the browser tab.
 */
export function useFormDraft<T>(key: string, restore: (data: T) => void) {
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PREFIX + key);
      if (!raw) return;
      sessionStorage.removeItem(PREFIX + key);
      restore(JSON.parse(raw) as T);
    } catch {
      /* storage blocked or bad JSON: start empty */
    }
    // Runs once per key on mount; restore is read at that moment on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return useCallback(
    (data: T) => {
      try {
        sessionStorage.setItem(PREFIX + key, JSON.stringify(data));
      } catch {
        /* storage full or blocked: nothing to keep */
      }
    },
    [key],
  );
}
