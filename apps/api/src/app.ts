import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import { env } from "./config/env.js";
import { authPlugin } from "./plugins/auth.js";
import { authRoutes } from "./routes/auth.js";
import { companyRoutes } from "./routes/companies.js";
import { taskRoutes } from "./routes/tasks.js";
import { questionRoutes } from "./routes/questions.js";
import { widgetRoutes } from "./routes/widget.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV === "production"
      ? true
      : { transport: { target: "pino-pretty", options: { colorize: true } } },
  });

  await app.register(cors, {
    origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(",").map((s) => s.trim()),
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-widget-key"],
  });

  await app.register(authPlugin);

  app.get("/health", async () => ({ status: "ok", time: new Date().toISOString() }));

  await app.register(authRoutes);
  await app.register(companyRoutes);
  await app.register(taskRoutes);
  await app.register(questionRoutes);
  await app.register(widgetRoutes);

  return app;
}
