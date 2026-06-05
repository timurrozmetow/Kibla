import type { FastifyInstance } from "fastify";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { toUser } from "../lib/mappers.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post("/auth/login", async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Некорректные данные", details: parsed.error.flatten() });
    }

    const { email, password } = parsed.data;

    const found = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    const user = found[0];
    // Сравниваем хэш даже при отсутствии пользователя — против тайминг-атак.
    const dummyHash = "$2a$10$ZZZZZZZZZZZZZZZZZZZZZ.ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ";
    const ok = bcrypt.compareSync(password, user?.passwordHash ?? dummyHash);

    if (!user || !ok) {
      return reply.code(401).send({ error: "Неверный email или пароль" });
    }

    const token = fastify.jwt.sign({ sub: user.id, email: user.email });
    return reply.send({ token, user: toUser(user) });
  });

  // Текущий пользователь (проверка валидности токена с фронта)
  fastify.get(
    "/auth/me",
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const found = await db
        .select()
        .from(users)
        .where(eq(users.id, request.user.sub))
        .limit(1);
      if (!found[0]) return reply.code(404).send({ error: "Пользователь не найден" });
      return reply.send(toUser(found[0]));
    }
  );
}
