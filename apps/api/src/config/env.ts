import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL обязателен"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET слишком короткий"),
  WIDGET_API_KEY: z.string().min(1, "WIDGET_API_KEY обязателен"),
  ADMIN_EMAIL: z.string().email("ADMIN_EMAIL должен быть email"),
  ADMIN_PASSWORD_HASH: z.string().min(1, "ADMIN_PASSWORD_HASH обязателен"),
  PORT: z.coerce.number().default(3001),
  CORS_ORIGIN: z.string().default("*"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Некорректная конфигурация окружения:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
