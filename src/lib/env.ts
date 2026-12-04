import { z } from "zod";

const DEVELOPMENT_JWT_SECRET =
  "dev-only-insecure-jwt-secret-change-before-production-1234567890";

const DEFAULT_DATABASE_URL =
  "postgresql://postgres:postgres@localhost:5432/estore";

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  SUPABASE_DATABASE_URL: z.string().min(1).optional(),
  DATABASE_URL: z.string().min(1).optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(32).default(DEVELOPMENT_JWT_SECRET),
  JWT_EXPIRES_IN_DAYS: z.coerce.number().int().positive().max(30).default(7),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  UPLOAD_DIR: z.string().min(1).default("public/uploads"),
  MAX_UPLOAD_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(5 * 1024 * 1024),
  CURRENCY: z.string().default("MAD"),
  ADMIN_EMAIL: z.string().email().default("admin@example.com"),
  ADMIN_USERNAME: z.string().min(3).default("admin"),
  ADMIN_PASSWORD: z.string().min(8).default("Admin123!"),
  ADMIN_NAME: z.string().min(2).default("Platform Admin"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration", parsed.error.flatten());
  throw new Error("Invalid environment configuration");
}

const data = parsed.data;

export const env = {
  ...data,
  DATABASE_URL:
    data.SUPABASE_DATABASE_URL ?? data.DATABASE_URL ?? DEFAULT_DATABASE_URL,
};

if (
  env.NODE_ENV === "production" &&
  env.JWT_SECRET === DEVELOPMENT_JWT_SECRET
) {
  throw new Error(
    "JWT_SECRET must be configured with a strong secret in production",
  );
}
