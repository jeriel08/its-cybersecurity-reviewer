import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

type GetClaimsOptions = NonNullable<
  Parameters<SupabaseClient<Database>["auth"]["getClaims"]>[1]
>;
type JwksPayload = NonNullable<GetClaimsOptions["jwks"]>;

export interface VerifiedAuthUser {
  id: string;
  email: string | null;
  displayName: string | null;
}

const JWKS_TTL_MS = 10 * 60 * 1000;

let cachedJwks: { payload: JwksPayload; fetchedAt: number } | null = null;
let inFlightJwks: Promise<JwksPayload | null> | null = null;

async function getCachedJwks(): Promise<JwksPayload | null> {
  if (cachedJwks && Date.now() - cachedJwks.fetchedAt < JWKS_TTL_MS) {
    return cachedJwks.payload;
  }

  if (inFlightJwks) {
    return inFlightJwks;
  }

  inFlightJwks = (async () => {
    try {
      const { url, key } = getSupabaseEnv();
      const response = await fetch(`${url}/auth/v1/.well-known/jwks.json`, {
        headers: { apikey: key },
      });
      if (!response.ok) {
        return null;
      }

      const json = (await response.json()) as { keys?: unknown };
      if (!Array.isArray(json.keys) || json.keys.length === 0) {
        return null;
      }

      const payload: JwksPayload = {
        keys: json.keys as JwksPayload["keys"],
      };
      cachedJwks = { payload, fetchedAt: Date.now() };
      return payload;
    } catch {
      return null;
    } finally {
      inFlightJwks = null;
    }
  })();

  return inFlightJwks;
}

/**
 * Verifies the user's Supabase access token locally against cached JWKS via `getClaims()`.
 * Eliminates a dedicated `/auth/v1/user` HTTP round-trip on every request while preserving
 * automatic refresh via `getSession()` and server fallback for symmetric HS256 projects.
 */
export async function getVerifiedAuthUser(
  supabase: SupabaseClient<Database>
): Promise<VerifiedAuthUser | null> {
  const jwks = await getCachedJwks();
  const { data, error } = await supabase.auth.getClaims(
    undefined,
    jwks ? { jwks } : undefined
  );

  if (error || !data?.claims?.sub) {
    return null;
  }

  const claims = data.claims;
  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const rawName = meta.display_name ?? meta.full_name ?? meta.name;
  const displayName =
    typeof rawName === "string" && rawName.trim().length > 0
      ? rawName.trim()
      : null;

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    displayName,
  };
}
