"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { timeAgo, type AdminWish } from "@/lib/wishes/types";
import s from "./admin.module.css";

export default function WishesAdmin() {
  const router = useRouter();
  const [wishes, setWishes] = useState<AdminWish[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(method: "GET" | "PATCH" | "DELETE", body?: object) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/wishes", {
        method,
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
      if (res.status === 401) return router.refresh();
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Something went wrong");
      setWishes(j.wishes);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => call("GET"), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section>
      <h2>Blessings from guests{wishes ? ` (${wishes.length})` : ""}</h2>
      <p className={s.sub}>Shown on /1 and /2 as soon as they are sent. Hidden ones stay here, but guests can&apos;t see them.</p>
      <button className={s.ghost} disabled={busy} onClick={() => call("GET")}>
        {busy ? "Working…" : "Refresh"}
      </button>
      {error && <p className={s.toastErr}>{error}</p>}
      {wishes?.length === 0 && <p className={s.empty}>No blessings yet.</p>}
      {!!wishes?.length && (
        <ul className={s.wishes}>
          {wishes.map((w) => (
            <li key={w.id} className={`${s.card} ${w.hidden ? s.wishHidden : ""}`}>
              <strong>{w.name}</strong>
              <small>
                {timeAgo(w.ts)}
                {w.hidden && " · Hidden"}
              </small>
              <p>{w.message}</p>
              <div className={s.row}>
                <button className={s.ghost} disabled={busy} onClick={() => call("PATCH", { id: w.id, hidden: !w.hidden })}>
                  {w.hidden ? "Show" : "Hide"}
                </button>
                <button
                  className={s.danger}
                  disabled={busy}
                  onClick={() => confirm(`Delete the blessing from ${w.name}? This cannot be undone.`) && call("DELETE", { id: w.id })}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
