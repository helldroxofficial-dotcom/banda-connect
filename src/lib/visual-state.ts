import { useCallback, useEffect, useState } from "react";

const WISHLIST_KEY = "bandago.wishlist.v1";
const RECENT_KEY = "bandago.recent.v1";
const WISHLIST_EVENT = "bandago:wishlist";
const RECENT_EVENT = "bandago:recent";

export type SavedVisualItem = {
  id: string;
  name: string;
  hindi?: string | null;
  price: number;
  mrp?: number | null;
  unit: string;
  imageKey: string;
  perKg?: number;
  section?: "market" | "food";
  kind?: "grocery" | "street" | "restaurant";
  viewedAt?: number;
  subLabel?: string;
};

export function formatViewedAgo(viewedAt: number | undefined, lang: "en" | "hi" = "en"): string {
  if (!viewedAt) return lang === "hi" ? "हाल में देखा" : "Viewed recently";
  const diffMs = Math.max(0, Date.now() - viewedAt);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return lang === "hi" ? "अभी देखा" : "Just now";
  if (mins < 60) return lang === "hi" ? `${mins} मि. पहले` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === "hi" ? `${hrs} घंटे पहले` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return lang === "hi" ? "1 दिन पहले" : "1 day ago";
  return lang === "hi" ? `${days} दिन पहले` : `${days} days ago`;
}

function readList<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, items: T[], eventName: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(eventName));
  } catch {
    /* ignore storage quota errors */
  }
}

export function useWishlist() {
  const [items, setItems] = useState<SavedVisualItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(readList<SavedVisualItem>(WISHLIST_KEY));
    sync();
    window.addEventListener(WISHLIST_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const isSaved = useCallback((id: string) => items.some((i) => i.id === id), [items]);

  const toggle = useCallback((item: SavedVisualItem) => {
    const current = readList<SavedVisualItem>(WISHLIST_KEY);
    const exists = current.some((i) => i.id === item.id);
    const next = exists
      ? current.filter((i) => i.id !== item.id)
      : [{ ...item, viewedAt: Date.now() }, ...current].slice(0, 24);
    writeList(WISHLIST_KEY, next, WISHLIST_EVENT);
    setItems(next);
    return !exists;
  }, []);

  const remove = useCallback((id: string) => {
    const next = readList<SavedVisualItem>(WISHLIST_KEY).filter((i) => i.id !== id);
    writeList(WISHLIST_KEY, next, WISHLIST_EVENT);
    setItems(next);
  }, []);

  return { items, isSaved, toggle, remove };
}

export function recordRecentlyViewed(item: SavedVisualItem) {
  const current = readList<SavedVisualItem>(RECENT_KEY).filter((i) => i.id !== item.id);
  const stamped: SavedVisualItem = { ...item, viewedAt: Date.now() };
  writeList(RECENT_KEY, [stamped, ...current].slice(0, 12), RECENT_EVENT);
}

export function useRecentlyViewed() {
  const [items, setItems] = useState<SavedVisualItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(readList<SavedVisualItem>(RECENT_KEY));
    sync();
    window.addEventListener(RECENT_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECENT_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const dismiss = useCallback((id: string) => {
    const next = readList<SavedVisualItem>(RECENT_KEY).filter((i) => i.id !== id);
    writeList(RECENT_KEY, next, RECENT_EVENT);
    setItems(next);
  }, []);

  const clear = useCallback(() => {
    writeList(RECENT_KEY, [], RECENT_EVENT);
    setItems([]);
  }, []);

  return { items, dismiss, clear };
}
