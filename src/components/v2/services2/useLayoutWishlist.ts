"use client";

import { useCallback, useEffect, useState } from "react";
import { wishlistApi } from "@/lib/api";
import type { WishlistItem } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import type { ToastState } from "./svcUi";

/* Layout hearts, as in layoutsscreen.dart: the saved layout ids come from GET /wishlist,
   a tap adds (POST /wishlist) or removes (POST /wishlist/remove), and a toast says which.
   A 409 from the add means it was saved already. */
export function useLayoutWishlist() {
  const { requireAuth, isAuthenticated } = useRequireAuth();
  const [favIds, setFavIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<ToastState>(null);
  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let live = true;
    wishlistApi
      .get({ page: 1, limit: 100 })
      .then((res) => {
        if (!live) return;
        const ids = new Set<string>();
        (res.data || []).forEach((it: WishlistItem & { layoutId?: string }) => {
          if (it.type !== "LAYOUT") return;
          const id = it.layoutId || it.layout?.id;
          if (id) ids.add(id);
        });
        setFavIds(ids);
      })
      .catch((err) => console.error("Fetch wishlist error", err));
    return () => {
      live = false;
    };
  }, [isAuthenticated]);

  const mark = (set: Set<string>, id: string, on: boolean) => {
    const n = new Set(set);
    if (on) n.add(id);
    else n.delete(id);
    return n;
  };

  const toggle = async (layoutId: string) => {
    if (!requireAuth()) return;
    if (busy.has(layoutId)) return;
    setBusy((b) => mark(b, layoutId, true));
    const saved = favIds.has(layoutId);
    try {
      if (saved) {
        await wishlistApi.remove({ type: "LAYOUT", layoutId });
        setFavIds((s) => mark(s, layoutId, false));
        setToast({ msg: "Removed from Wishlist", icon: "heart_minus" });
      } else {
        await wishlistApi.add({ type: "LAYOUT", layoutId });
        setFavIds((s) => mark(s, layoutId, true));
        setToast({ msg: "Added to Wishlist", icon: "favorite" });
      }
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (!saved && status === 409) {
        setFavIds((s) => mark(s, layoutId, true));
        setToast({ msg: "Property already in wishlist", icon: "info", bad: true });
      } else {
        console.error("Wishlist error", err);
        setToast({ msg: "Something went wrong", icon: "error", bad: true });
      }
    } finally {
      setBusy((b) => mark(b, layoutId, false));
    }
  };

  return { favIds, busy, toggle, toast, clearToast };
}
