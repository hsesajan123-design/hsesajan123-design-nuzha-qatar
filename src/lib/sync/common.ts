import type { Db } from "@/lib/db";

export interface RetryPolicy {
  attempts: number;
  baseDelayMs: number;
}
export const DEFAULT_RETRY: RetryPolicy = { attempts: 3, baseDelayMs: 2000 };

/** Controlled retry: exponential backoff, only for retryable errors. Returns attempts used. */
export async function withRetry<T>(
  fn: () => Promise<T>,
  policy: RetryPolicy = DEFAULT_RETRY,
  isRetryable: (e: unknown) => boolean = (e) => (e as { retryable?: boolean })?.retryable !== false,
): Promise<{ value: T; attempts: number }> {
  let lastErr: unknown;
  for (let i = 1; i <= policy.attempts; i++) {
    try {
      return { value: await fn(), attempts: i };
    } catch (e) {
      lastErr = e;
      if (i === policy.attempts || !isRetryable(e)) {
        (e as { attempts?: number }).attempts = i;
        throw e;
      }
      await new Promise((r) => setTimeout(r, policy.baseDelayMs * 4 ** (i - 1)));
    }
  }
  throw lastErr;
}

export async function logJob(db: Db, job: string, runId: string | null, level: "info" | "warn" | "error", message: string, context: Record<string, unknown> = {}) {
  await db.query(`insert into scheduled_job_logs (job, run_id, level, message, context) values ($1,$2,$3,$4,$5::jsonb)`, [job, runId, level, message, JSON.stringify(context)]);
  if (level === "error") console.error(`[${job}] ${message}`, context);
}

/** Record an admin notification and forward it to an optional webhook (Slack/Teams/Discord compatible). */
export async function notifyAdmin(db: Db, n: { severity: "info" | "warning" | "error"; source: string; title: string; body: string }, env: Record<string, string | undefined> = process.env, f: typeof fetch = fetch) {
  await db.query(`insert into admin_notifications (severity, source, title, body) values ($1,$2,$3,$4)`, [n.severity, n.source, n.title, n.body]);
  const url = env.ADMIN_ALERT_WEBHOOK_URL;
  if (url) {
    try {
      await f(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `NUZHA ${n.severity.toUpperCase()}: ${n.title}\n${n.body}`, content: `NUZHA ${n.severity.toUpperCase()}: ${n.title}\n${n.body}` }),
      });
    } catch (e) {
      console.error("Admin webhook failed", e);
    }
  }
}

export function errMsg(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}

/** Keep only values that carry information – blank/empty responses never overwrite stored data. */
export function nonEmpty<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && v.trim() === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (typeof v === "number" && Number.isNaN(v)) continue;
    (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

export function normaliseName(s: string) {
  return s
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/\b(the|hotel|hotels|resort|and|&|doha|qatar|by|a)\b/g, " ")
    .replace(/[^a-z0-9؀-ۿ]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}
