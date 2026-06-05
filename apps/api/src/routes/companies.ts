import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { companies, tasks } from "../db/schema.js";
import { toCompany } from "../lib/mappers.js";

const hexColor = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, "Ожидается hex-цвет");

const createSchema = z.object({
  name: z.string().min(1).max(255),
  color: hexColor,
});

const updateSchema = createSchema.partial();

const idParam = z.object({ id: z.coerce.number().int().positive() });

export async function companyRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get("/companies", async () => {
    const rows = await db.select().from(companies).orderBy(companies.name);
    return rows.map(toCompany);
  });

  fastify.post("/companies", async (request, reply) => {
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Некорректные данные", details: parsed.error.flatten() });
    }
    const [res] = await db.insert(companies).values(parsed.data).$returningId();
    const [row] = await db.select().from(companies).where(eq(companies.id, res.id));
    return reply.code(201).send(toCompany(row));
  });

  fastify.patch("/companies/:id", async (request, reply) => {
    const params = idParam.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    const parsed = updateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Некорректные данные", details: parsed.error.flatten() });
    }
    if (Object.keys(parsed.data).length === 0) {
      return reply.code(400).send({ error: "Нет полей для обновления" });
    }
    await db.update(companies).set(parsed.data).where(eq(companies.id, params.data.id));
    const [row] = await db.select().from(companies).where(eq(companies.id, params.data.id));
    if (!row) return reply.code(404).send({ error: "Компания не найдена" });
    return reply.send(toCompany(row));
  });

  fastify.delete("/companies/:id", async (request, reply) => {
    const params = idParam.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    // Открепляем задачи от удаляемой компании, чтобы не остались висячие ссылки.
    await db.update(tasks).set({ companyId: null }).where(eq(tasks.companyId, params.data.id));
    await db.delete(companies).where(eq(companies.id, params.data.id));
    return reply.code(204).send();
  });
}
