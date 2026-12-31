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
};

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
    const next = exists ? current.filter((i) => i.id !== item.id) : [item, ...current].slice(0, 24);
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
  writeList(RECENT_KEY, [item, ...current].slice(0, 12), RECENT_EVENT);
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
