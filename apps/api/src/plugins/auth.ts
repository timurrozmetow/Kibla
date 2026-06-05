import fp from "fastify-plugin";
import jwt from "@fastify/jwt";
import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "../config/env.js";

export interface JwtPayload {
  sub: number;
  email: string;
}

declare module "fastify" {
  interface FastifyInstance {
    /** preHandler: требует валидный JWT (заголовок Authorization: Bearer ...) */
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply
    ) => Promise<void>;
    /** preHandler: требует корректный заголовок x-widget-key */
    widgetAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: JwtPayload;
    user: JwtPayload;
  }
}

export const authPlugin = fp(async (fastify) => {
  await fastify.register(jwt, {
    secret: env.JWT_SECRET,
    sign: { expiresIn: "30d" },
  });

  fastify.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify();
      } catch {
        reply.code(401).send({ error: "Не авторизован" });
      }
    }
  );

  fastify.decorate(
    "widgetAuth",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const key = request.headers["x-widget-key"];
      if (key !== env.WIDGET_API_KEY) {
        reply.code(401).send({ error: "Неверный ключ виджета" });
      }
    }
  );
});
