import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { QUESTION_STATUSES } from "@kibla/shared";
import { db } from "../db/index.js";
import { questions, tasks } from "../db/schema.js";
import { toQuestion } from "../lib/mappers.js";

const taskIdParam = z.object({ id: z.coerce.number().int().positive() });
const bothParams = z.object({
  id: z.coerce.number().int().positive(),
  qid: z.coerce.number().int().positive(),
});

const createSchema = z.object({ text: z.string().min(1) });
const updateSchema = z.object({
  text: z.string().min(1).optional(),
  status: z.enum(QUESTION_STATUSES).optional(),
});

async function ensureTask(taskId: number): Promise<boolean> {
  const [row] = await db.select({ id: tasks.id }).from(tasks).where(eq(tasks.id, taskId));
  return Boolean(row);
}

export async function questionRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get("/tasks/:id/questions", async (request, reply) => {
    const params = taskIdParam.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    const rows = await db
      .select()
      .from(questions)
      .where(eq(questions.taskId, params.data.id))
      .orderBy(questions.createdAt);
    return rows.map(toQuestion);
  });

  fastify.post("/tasks/:id/questions", async (request, reply) => {
    const params = taskIdParam.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    if (!(await ensureTask(params.data.id))) {
      return reply.code(404).send({ error: "Задача не найдена" });
    }
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Некорректные данные", details: parsed.error.flatten() });
    }
    const [res] = await db
      .insert(questions)
      .values({ taskId: params.data.id, text: parsed.data.text })
      .$returningId();
    const [row] = await db.select().from(questions).where(eq(questions.id, res.id));
    return reply.code(201).send(toQuestion(row));
  });

  fastify.patch("/tasks/:id/questions/:qid", async (request, reply) => {
    const params = bothParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    const parsed = updateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Некорректные данные", details: parsed.error.flatten() });
    }
    if (Object.keys(parsed.data).length === 0) {
      return reply.code(400).send({ error: "Нет полей для обновления" });
    }

    // resolvedAt выставляем/сбрасываем в зависимости от статуса.
    const patch: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status === "resolved") patch.resolvedAt = new Date();
    if (parsed.data.status === "open") patch.resolvedAt = null;

    await db
      .update(questions)
      .set(patch)
      .where(and(eq(questions.id, params.data.qid), eq(questions.taskId, params.data.id)));
    const [row] = await db.select().from(questions).where(eq(questions.id, params.data.qid));
    if (!row) return reply.code(404).send({ error: "Вопрос не найден" });
    return reply.send(toQuestion(row));
  });

  fastify.delete("/tasks/:id/questions/:qid", async (request, reply) => {
    const params = bothParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Некорректный id" });
    await db
      .delete(questions)
      .where(and(eq(questions.id, params.data.qid), eq(questions.taskId, params.data.id)));
    return reply.code(204).send();
  });
}
