import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";

export type Role = "owner" | "editor" | "viewer";
export interface AdminUser { id: string; email: string; name: string; role: Role }

const COOKIE = "nuzha_admin";
const TTL_SECONDS = 8 * 3600;
const RANK: Record<Role, number> = { viewer: 0, editor: 1, owner: 2 };

const g = globalThis as typeof globalThis & { __nuzhaDevSecret?: string };
function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("ADMIN_SESSION_SECRET (32+ chars) must be set in production");
  return (g.__nuzhaDevSecret ??= randomBytes(32).toString("hex"));
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export async function createSession(user: AdminUser) {
  const payload = Buffer.from(JSON.stringify({ uid: user.id, exp: Math.floor(Date.now() / 1000) + TTL_SECONDS })).toString("base64url");
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: TTL_SECONDS,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getAdmin(): Promise<AdminUser | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof exp !== "number" || exp < Date.now() / 1000) return null;
    const db = await getDb();
    const rows = await db.query<AdminUser>(`select id, email, name, role from admin_users where id = $1 and active`, [uid]);
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(min: Role = "viewer"): Promise<AdminUser> {
  const u = await getAdmin();
  if (!u) redirect("/en/admin/login");
  if (RANK[u.role] < RANK[min]) throw new Error(`This action needs the ${min} role.`);
  return u;
}

export function can(u: AdminUser, min: Role) {
  return RANK[u.role] >= RANK[min];
}
