import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "@/lib/env";
import * as schema from "@/lib/db/schema";

const isSupabase =
  env.DATABASE_URL.includes("supabase.co") ||
  env.DATABASE_URL.includes("supabase.com");

const isTransactionPooler = env.DATABASE_URL.includes(":6543");

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.postgresClient ??
  postgres(env.DATABASE_URL, {
    max: isTransactionPooler ? 5 : 10,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: !isTransactionPooler,
    ...(isSupabase ? { ssl: "require" as const } : {}),
  });

if (env.NODE_ENV !== "production") {
  globalForDb.postgresClient = client;
}

export const db = drizzle(client, { schema });
export const sqlClient = client;
export type Database = typeof db;
