import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { TaskWithMeta } from "@kibla/shared";
import { TASK_STATUSES, TASK_PRIORITIES } from "@kibla/shared";
import { db } from "../db/index.js";
import { companies, questions, tasks } from "../db/schema.js";
import { toCompany, toTask } from "../lib/mappers.js";

const createSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().nullish(),
  companyId: z.number().int().positive().nullish(),
  currentStep: z.string().nullish(),
  progress: z.number().int().min(0).max(100).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
});

const updateSchema = createSchema.partial();

const progressSchema = z.object({
  progress: z.number().int().min(0).max(100),
});

const filterSchema = z.object({
  companyId: z.coerce.number().int().positive().optional(),
  status: z.enum(TASK_STATUSES).optional(),
});

const idParam = z.object({ id: z.coerce.number().int().positive() });

/** Подсчитывает открытые вопросы для набора задач и приклеивает компанию. */
async function withMeta(taskIds: number[]): Promise<Map<number, { open: number }>> {
  const map = new Map<number, { open: number }>();
  if (taskIds.length === 0) return map;
  const rows = await db
    .select({
      taskId: questions.taskId,
      open: sql<number>`count(*)`,
    })
    .from(questions)
    .where(and(inArray(questions.taskId, taskIds), eq(questions.status, "open")))
    .groupBy(questions.taskId);
  for (const r of rows) map.set(r.taskId, { open: Number(r.open) });
  return map;
}

export async function taskRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", fastify.authenticate);

  // Список с фильтрами + метаданными
  fastify.get("/tasks", async (request, reply) => {
    const filters = filterSchema.safeParse(request.query);
    if (!filters.success) return reply.code(400).send({ error: "Некорректные фильтры" });

    const conditions = [];
    if (filters.data.companyId) conditions.push(eq(tasks.companyId, filters.data.companyId));
    if (filters.data.status) conditions.push(eq(tasks.status, filters.data.status));

    const rows = await db
      .select()
      .from(tasks)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(sql`${tasks.updatedAt} desc`);

    const meta = await withMeta(rows.map((r) => r.id));
    const companyRows = await db.select().from(companies);
    const companyMap = new Map(companyRows.map((c) => [c.id, toCompany(c)]));

    const result: TaskWithMeta[] = rows.map((r) => ({
      ...toTask(r),
      openQuestions: meta.get(r.id)?.open ?? 0,
      company: r.companyId ? companyMap.get(r.companyId) ?? null : null,
    }));
    return result;
  });

  // Одна задача
  fastify.get("/tasks/:id", async (request, reply) => {
    const params = idParam.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    const [row] = await db.select().from(tasks).where(eq(tasks.id, params.data.id));
    if (!row) return reply.code(404).send({ error: "Задача не найдена" });
    const meta = await withMeta([row.id]);
    let company = null;
    if (row.companyId) {
      const [c] = await db.select().from(companies).where(eq(companies.id, row.companyId));
      company = c ? toCompany(c) : null;
    }
    const result: TaskWithMeta = {
      ...toTask(row),
      openQuestions: meta.get(row.id)?.open ?? 0,
      company,
    };
    return result;
  });

  fastify.post("/tasks", async (request, reply) => {
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Некорректные данные", details: parsed.error.flatten() });
    }
    const [res] = await db.insert(tasks).values(parsed.data).$returningId();
    const [row] = await db.select().from(tasks).where(eq(tasks.id, res.id));
    return reply.code(201).send(toTask(row));
  });

  fastify.patch("/tasks/:id", async (request, reply) => {
    const params = idParam.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    const parsed = updateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Некорректные данные", details: parsed.error.flatten() });
    }
    if (Object.keys(parsed.data).length === 0) {
      return reply.code(400).send({ error: "Нет полей для обновления" });
    }
    await db.update(tasks).set(parsed.data).where(eq(tasks.id, params.data.id));
    const [row] = await db.select().from(tasks).where(eq(tasks.id, params.data.id));
    if (!row) return reply.code(404).send({ error: "Задача не найдена" });
    return reply.send(toTask(row));
  });

  fastify.patch("/tasks/:id/progress", async (request, reply) => {
    const params = idParam.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    const parsed = progressSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Некорректные данные", details: parsed.error.flatten() });
    }
    await db.update(tasks).set({ progress: parsed.data.progress }).where(eq(tasks.id, params.data.id));
    const [row] = await db.select().from(tasks).where(eq(tasks.id, params.data.id));
    if (!row) return reply.code(404).send({ error: "Задача не найдена" });
    return reply.send(toTask(row));
  });

  fastify.delete("/tasks/:id", async (request, reply) => {
    const params = idParam.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    // Сначала удаляем связанные вопросы.
    await db.delete(questions).where(eq(questions.taskId, params.data.id));
    await db.delete(tasks).where(eq(tasks.id, params.data.id));
    return reply.code(204).send();
  });
}
