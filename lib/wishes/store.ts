import { createHmac } from "crypto";
import type { AdminWish, Wish } from "./types";

// Server only. Blessings live in the Supabase table `wishes`, which nobody can reach
// without SUPABASE_SECRET_KEY. The project URL itself is not a secret.
const url = () => process.env.SUPABASE_URL ?? "https://qwdotmvpoylmukjjijhb.supabase.co";
const key = () => process.env.SUPABASE_SECRET_KEY?.trim() ?? "";

export const wishesConfigured = () => !!key();

type Row = { id: string; name: string; message: string; created_at: string; hidden?: boolean };
const toWish = (r: Row): Wish => ({ id: r.id, name: r.name, message: r.message, ts: Date.parse(r.created_at) });

async function db(path: string, init: { method?: string; body?: object } = {}) {
  const k = key();
  if (!k) throw new Error("SUPABASE_SECRET_KEY is not set");
  const headers: Record<string, string> = { apikey: k, "Content-Type": "application/json", Prefer: "return=representation" };
  if (k.startsWith("eyJ")) headers.Authorization = `Bearer ${k}`; // older service_role keys
  const res = await fetch(`${url()}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body && JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return (await res.json()) as Row[];
}

export async function listWishes(): Promise<Wish[]> {
  return (await db("wishes?select=id,name,message,created_at&hidden=is.false&order=created_at.desc&limit=100")).map(toWish);
}

export async function listAllWishes(): Promise<AdminWish[]> {
  const rows = await db("wishes?select=id,name,message,created_at,hidden&order=created_at.desc&limit=1000");
  return rows.map((r) => ({ ...toWish(r), hidden: !!r.hidden }));
}

export async function addWish(name: string, message: string, ip: string): Promise<Wish> {
  const p_ip_hash = createHmac("sha256", key()).update(ip).digest("hex");
  const rows = await db("rpc/add_wish", { method: "POST", body: { p_name: name, p_message: message, p_ip_hash } });
  return toWish(rows[0]);
}

export async function setWishHidden(id: string, hidden: boolean) {
  await db(`wishes?id=eq.${id}`, { method: "PATCH", body: { hidden } });
}

export async function deleteWish(id: string) {
  await db(`wishes?id=eq.${id}`, { method: "DELETE" });
}

/** Forgets sender fingerprints after a day; they are only needed for the spam limit. */
export async function forgetOldSenders() {
  const before = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  await db(`wishes?ip_hash=not.is.null&created_at=lt.${before}`, { method: "PATCH", body: { ip_hash: null } });
}
