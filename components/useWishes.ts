"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Wish } from "@/lib/wishes/types";

const POLL_MS = 6000;

/**
 * The shared blessings wall. Loads once, then refreshes every few seconds while the
 * element holding `wallRef` is on screen.
 */
export function useWishes() {
  const wallRef = useRef<HTMLDivElement>(null);
  const [list, setList] = useState<Wish[]>([]);
  const [mine, setMine] = useState<Wish[]>([]); // just sent, not in the shared list yet
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<"sent" | string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/wishes");
      if (!res.ok) throw new Error();
      const { wishes } = (await res.json()) as { wishes: Wish[] };
      setList(wishes);
      setMine((own) => own.filter((w) => !wishes.some((x) => x.id === w.id)));
      setState("ready");
    } catch {
      setState((s) => (s === "ready" ? s : "error"));
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(refresh, 0);
    let onScreen = false;
    const tick = () => {
      if (onScreen && !document.hidden) refresh();
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
    });
    if (wallRef.current) io.observe(wallRef.current);
    const timer = window.setInterval(tick, POLL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      io.disconnect();
    };
  }, [refresh]);

  /** Resolves true only once the blessing is really saved. */
  const send = useCallback(async (name: string, message: string) => {
    setSending(true);
    setNote(null);
    try {
      const res = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, message }),
      });
      const j = (await res.json().catch(() => ({}))) as { wish?: Wish; error?: string };
      const wish = j.wish;
      if (!res.ok || !wish) {
        setNote(j.error ?? "Your blessing wasn't sent. Please try again.");
        return false;
      }
      setMine((own) => [wish, ...own.filter((w) => w.id !== wish.id)]);
      setNote("sent");
      window.setTimeout(() => setNote((n) => (n === "sent" ? null : n)), 5000);
      return true;
    } catch {
      setNote("Your blessing wasn't sent. Please check your connection and try again.");
      return false;
    } finally {
      setSending(false);
    }
  }, []);

  const wishes = [...mine.filter((w) => !list.some((x) => x.id === w.id)), ...list];
  return { wallRef, wishes, state, sending, note, send };
}
