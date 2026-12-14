import { ProviderError } from "./types";

/** JSON request with timeout; maps HTTP failures to ProviderError (429/5xx are retryable). */
export async function requestJson<T>(
  f: typeof fetch,
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 20000);
  try {
    const res = await f(url, { ...init, signal: ctrl.signal });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      const retryable = res.status === 429 || res.status >= 500;
      throw new ProviderError(`HTTP ${res.status} from ${new URL(url).host}: ${body.slice(0, 200)}`, retryable, res.status);
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ProviderError) throw e;
    throw new ProviderError(`Request to ${new URL(url).host} failed: ${(e as Error).message}`, true);
  } finally {
    clearTimeout(timer);
  }
}
