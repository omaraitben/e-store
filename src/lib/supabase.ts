import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";

/**
 * Server-side Supabase client.
 *
 * Prefer `SUPABASE_DATABASE_URL`-backed Postgres (via drizzle/postgres-js in
 * `@/lib/db`) for database queries. This client is for Supabase-specific
 * server capabilities (auth admin, storage, realtime, edge functions).
 *
 * Returns `null` when Supabase is not configured so callers can degrade
 * gracefully in local development against a plain Postgres instance.
 */
export function createSupabaseServerClient() {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
