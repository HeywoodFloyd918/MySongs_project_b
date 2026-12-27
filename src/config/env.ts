import { z } from "zod";
import { DURATION_REGEX } from "../shared/utils/duration";

const durationSchema = (fallback: string) =>
  z.string().regex(DURATION_REGEX, "Duration must look like '15m', '12h', '7d'").default(fallback);

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3222),
    DATABASE_URL: z.string().min(1),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),

    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 chars"),
    JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 chars"),
    JWT_ACCESS_EXPIRES_IN: durationSchema("15m"),
    JWT_REFRESH_EXPIRES_IN: durationSchema("7d"),
    BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),

    CORS_ORIGIN: z.string().default("http://localhost:5173"),

    // Сколько прокси стоит перед приложением (в проде — 1: CloudFront).
    // Нужно, чтобы req.ip был реальным IP клиента (rate limit, сессии), а не IP прокси
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  })
  .refine((data) => data.JWT_SECRET !== data.JWT_REFRESH_SECRET, {
    message: "JWT_SECRET and JWT_REFRESH_SECRET must differ",
    path: ["JWT_REFRESH_SECRET"],
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;