"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import s from "./admin.module.css";

export default function AdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (res.ok) router.refresh();
    else setErr((await res.json().catch(() => ({}))).error ?? "Could not sign in.");
    setBusy(false);
  }

  return (
    <main className={s.loginWrap}>
      <form className={s.loginCard} onSubmit={submit}>
        <h1>Wedding admin</h1>
        {configured ? (
          <>
            <input
              type="password"
              autoFocus
              placeholder="Admin password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete="current-password"
            />
            <button disabled={busy || !pw}>{busy ? "Checking…" : "Sign in"}</button>
          </>
        ) : (
          <p className={s.warn}>
            Admin is disabled: set the <code>ADMIN_PASSWORD</code> environment variable on the server, then reload.
          </p>
        )}
        {err && <p className={s.err}>{err}</p>}
      </form>
    </main>
  );
}
