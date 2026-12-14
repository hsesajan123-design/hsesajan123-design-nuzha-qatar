import type { StayQuery } from "./links";

export type MealPlan = "room_only" | "breakfast" | "half_board" | "full_board" | "all_inclusive";
export type Cancellation = "free" | "partial" | "non_refundable" | "unknown";
export type RoomCode = "standard" | "deluxe" | "suite" | "family" | "villa";

/** Normalised property record from any provider. Undefined / empty fields never overwrite stored data. */
export interface ProviderProperty {
  externalId: string;
  name?: string;
  nameAr?: string;
  description?: string;
  area?: string;
  address?: string;
  lat?: number;
  lng?: number;
  stars?: number;
  guestRating?: number; // 0–10
  reviewCount?: number;
  images?: { url: string; alt?: string; credit?: string }[];
  amenities?: string[];
  rooms?: { code: RoomCode; name: string; description?: string; maxOccupancy?: number; bedType?: string }[];
  checkInFrom?: string;
  checkOutUntil?: string;
  childPolicy?: string;
  extraBedPolicy?: string;
  phone?: string;
  email?: string;
  website?: string;
  providerUrl?: string;
}

export interface ProviderOffer {
  /** Provider that sells the offer (defaults to the adapter id). */
  providerId?: string;
  externalId: string; // property id at the provider
  roomCode: RoomCode;
  roomName: string;
  mealPlan: MealPlan;
  cancellation: Cancellation;
  cancellationText?: string;
  freeCancelUntil?: string;
  basePrice: number;
  taxesFees: number | null;
  totalPrice: number;
  currency: string;
  bookingUrl: string;
  promotion?: string;
  availability: "available" | "limited" | "sold_out" | "unknown";
  expiresAt?: string;
}

export interface ProviderContext {
  env: Record<string, string | undefined>;
  fetch: typeof fetch;
  /** Area slugs to cover (e.g. doha, lusail). */
  areas: string[];
}

export interface HotelProviderAdapter {
  id: string;
  name: string;
  kind: "api" | "affiliate_link" | "demo";
  /** Minimum hours between full refreshes that the provider's terms allow. */
  minRefreshHours: number;
  isConfigured(env: Record<string, string | undefined>): boolean;
  /** Which env vars must be set (shown in the admin dashboard). */
  requiredEnv: string[];
  fetchProperties(ctx: ProviderContext): Promise<ProviderProperty[]>;
  fetchOffers(ctx: ProviderContext, externalIds: string[], q: StayQuery): Promise<ProviderOffer[]>;
  /** Re-check a single offer right before redirecting a visitor (optional). */
  recheckOffer?(ctx: ProviderContext, externalId: string, q: StayQuery, offer: ProviderOffer): Promise<ProviderOffer | null>;
}

export class ProviderError extends Error {
  constructor(message: string, public readonly retryable = true, public readonly status?: number) {
    super(message);
  }
}
