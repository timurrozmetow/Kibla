import { eq } from "drizzle-orm";
import { db } from "./index.js";
import { users } from "./schema.js";
import { env } from "../config/env.js";

/**
 * Сидирует единственного администратора из .env, если его ещё нет.
 * Вызывается на старте сервера.
 */
export async function seedAdmin(): Promise<void> {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, env.ADMIN_EMAIL))
    .limit(1);

  if (existing.length > 0) return;

  await db.insert(users).values({
    email: env.ADMIN_EMAIL,
    passwordHash: env.ADMIN_PASSWORD_HASH,
  });

  console.log(`👤 Создан администратор: ${env.ADMIN_EMAIL}`);
}
