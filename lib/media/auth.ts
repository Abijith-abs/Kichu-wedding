import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "kw_admin";
const TTL_MS = 1000 * 60 * 60 * 12;

const secret = () => `${process.env.ADMIN_SESSION_SECRET ?? process.env.ADMIN_PASSWORD ?? ""}::kw-admin`;
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("hex");

export const adminConfigured = () => !!process.env.ADMIN_PASSWORD;

export function passwordMatches(input: string) {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected) return false;
  const a = createHmac("sha256", "cmp").update(input).digest();
  const b = createHmac("sha256", "cmp").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function makeSessionValue() {
  const exp = String(Date.now() + TTL_MS);
  return `${exp}.${sign(exp)}`;
}

export function verifySessionValue(v: string | undefined) {
  if (!v || !adminConfigured()) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return sig.length === good.length && timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}

export async function isAdmin() {
  return verifySessionValue((await cookies()).get(COOKIE)?.value);
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: TTL_MS / 1000,
};
