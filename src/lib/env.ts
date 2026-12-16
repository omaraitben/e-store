import { createHash } from "node:crypto";
import { z } from "zod";

export const DEVELOPMENT_JWT_SECRET =
  "dev-only-insecure-jwt-secret-change-before-production-1234567890";

const PRODUCTION_FALLBACK_JWT_SECRET =
  "estore-production-fallback-jwt-secret-set-JWT_SECRET-env-var-2026";

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  JWT_SECRET: z.string().default(DEVELOPMENT_JWT_SECRET),
  JWT_EXPIRES_IN_DAYS: z.coerce.number().int().positive().max(30).default(7),
  NEXT_PUBLIC_CURRENCY: z.string().default("MAD"),
  CURRENCY: z.string().default("MAD"),
  DELIVERY_FEE: z.coerce.number().nonnegative().default(30),
  // Google Sheets (optional in dev: falls back to private/store.json)
  GOOGLE_SHEET_ID: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_EMAIL: z.string().optional(),
  GOOGLE_PRIVATE_KEY: z.string().optional(),
  GOOGLE_CREDENTIALS_JSON: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration", parsed.error.flatten());
  throw new Error("Invalid environment configuration");
}

export const env = parsed.data;

export function getJwtSecret(): string {
  const secret = (process.env.JWT_SECRET ?? env.JWT_SECRET).trim();
  if (
    env.NODE_ENV === "production" &&
    (secret === DEVELOPMENT_JWT_SECRET || secret.length < 32)
  ) {
    // Never break login because the env var was not set in the host panel.
    // Prefer a secret derived from server-only credentials when available.
    const sa = googleServiceAccount();
    if (sa?.private_key) {
      return createHash("sha256")
        .update(`jwt:${sa.private_key}`)
        .digest("hex");
    }
    console.warn(
      "JWT_SECRET is not configured in production; using fallback secret. Set JWT_SECRET in your deployment environment variables.",
    );
    return PRODUCTION_FALLBACK_JWT_SECRET;
  }
  return secret;
}

type ServiceAccount = { client_email: string; private_key: string };

function parseCredentialsJson(): ServiceAccount | null {
  const raw = process.env.GOOGLE_CREDENTIALS_JSON;
  if (!raw) return null;
  try {
    const j = JSON.parse(raw) as Partial<ServiceAccount>;
    if (j.client_email && j.private_key) {
      return { client_email: j.client_email, private_key: j.private_key };
    }
  } catch {
    console.error("GOOGLE_CREDENTIALS_JSON is not valid JSON");
  }
  return null;
}

export function googleServiceAccount(): ServiceAccount | null {
  const fromJson = parseCredentialsJson();
  if (fromJson) return fromJson;
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = env.GOOGLE_PRIVATE_KEY;
  if (email && key) {
    return { client_email: email, private_key: key.replace(/\\n/g, "\n") };
  }
  return null;
}

export const sheetsConfigured = Boolean(
  env.GOOGLE_SHEET_ID && googleServiceAccount(),
);
