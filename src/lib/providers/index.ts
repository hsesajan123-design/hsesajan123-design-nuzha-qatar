import { demoProvider } from "./demo";
import { agodaProvider, bookingProvider, expediaProvider, hotelscomProvider, tripcomProvider } from "./live";
import type { HotelProviderAdapter } from "./types";

/** All provider adapters, in sync order. Failure in one never stops the others. */
export const PROVIDERS: HotelProviderAdapter[] = [bookingProvider, expediaProvider, agodaProvider, hotelscomProvider, tripcomProvider, demoProvider];
export const PROVIDER_BY_ID = Object.fromEntries(PROVIDERS.map((p) => [p.id, p]));

export function liveProvidersConfigured(env: Record<string, string | undefined> = process.env) {
  return PROVIDERS.some((p) => p.kind === "api" && p.isConfigured(env));
}

/** Demo mode is on unless explicitly disabled. Demo data is always labelled on the site. */
export function isDemoMode(env: Record<string, string | undefined> = process.env) {
  return env.DEMO_MODE !== "false";
}
