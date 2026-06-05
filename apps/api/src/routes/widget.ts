import type { FastifyInstance } from "fastify";
import { and, eq, sql } from "drizzle-orm";
import type { WidgetSummary, WidgetTask } from "@kibla/shared";
import { db } from "../db/index.js";
import { companies, questions, tasks } from "../db/schema.js";

const CACHE_TTL_MS = 60_000;

let cache: { data: WidgetSummary; expiresAt: number } | null = null;

async function buildSummary(): Promise<WidgetSummary> {
  // Активные задачи + цвет компании одним left join.
  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      progress: tasks.progress,
      currentStep: tasks.currentStep,
      status: tasks.status,
      companyColor: companies.color,
    })
    .from(tasks)
    .leftJoin(companies, eq(tasks.companyId, companies.id))
    .where(eq(tasks.status, "active"))
    .orderBy(sql`${tasks.priority} desc`, sql`${tasks.updatedAt} desc`);

  // Открытые вопросы по всем активным задачам.
  const openCounts = new Map<number, number>();
  if (rows.length > 0) {
    const counts = await db
      .select({ taskId: questions.taskId, open: sql<number>`count(*)` })
      .from(questions)
      .where(eq(questions.status, "open"))
      .groupBy(questions.taskId);
    for (const c of counts) openCounts.set(c.taskId, Number(c.open));
  }

  const widgetTasks: WidgetTask[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    progress: r.progress,
    openQuestions: openCounts.get(r.id) ?? 0,
    currentStep: r.currentStep,
    companyColor: r.companyColor ?? null,
  }));

  const totalActive = widgetTasks.length;
  const avgProgress =
    totalActive === 0
      ? 0
      : Math.round(widgetTasks.reduce((s, t) => s + t.progress, 0) / totalActive);
  const totalOpenQuestions = widgetTasks.reduce((s, t) => s + t.openQuestions, 0);

  return {
    tasks: widgetTasks,
    totals: { totalActive, avgProgress, totalOpenQuestions },
    generatedAt: new Date().toISOString(),
  };
}

export async function widgetRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/widget/summary",
    { preHandler: [fastify.widgetAuth] },
    async (_request, reply) => {
      const now = Date.now();
      if (!cache || cache.expiresAt < now) {
        cache = { data: await buildSummary(), expiresAt: now + CACHE_TTL_MS };
      }
      const maxAge = Math.max(0, Math.round((cache.expiresAt - now) / 1000));
      reply.header("Cache-Control", `public, max-age=${maxAge}`);
      return cache.data;
    }
  );
}
