import Fastify, { type FastifyReply, type FastifyRequest, type FastifyServerOptions } from "fastify";
import cookie from "@fastify/cookie";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import type { Config } from "./config.ts";
import type { Db } from "./db/client.ts";
import { HttpError } from "./lib/http-error.ts";
import { AUTH_COOKIE, authRoutes } from "./modules/auth/auth.routes.ts";
import { groupsRoutes } from "./modules/groups/groups.routes.ts";
import { healthRoutes } from "./modules/health/health.routes.ts";
import { membersRoutes } from "./modules/groups/members.routes.ts";
import { invitesRoutes } from "./modules/invites/invites.routes.ts";
import { shoppingListRoutes } from "./modules/shopping-list/shopping-list.routes.ts";
import { authenticate } from "./plugins/authenticate.ts";
import { addErrorHandler } from "./plugins/error-handler.ts";
import { addOriginGuard } from "./plugins/origin-guard.ts";

declare module "fastify" {
  interface FastifyInstance {
    db: Db;
    config: Config;
    // Use as a route's onRequest hook: replies 401 unless the login cookie is valid.
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string };
    user: { sub: string };
  }
}

export function buildApp(db: Db, config: Config, opts: FastifyServerOptions = {}) {
  const app = Fastify({
    // Malformed and too long URLs never reach the error handler.
    frameworkErrors: (err, _req, reply: FastifyReply) =>
      reply.code(err.statusCode ?? 400).send({ error: "invalid_request" }),
    ...opts,
  });
  app.decorate("db", db);
  app.decorate("config", config);
  // Close the database on shutdown so the PGlite folder is not left half-written.
  app.addHook("onClose", () => db.$client.close());

  app.register(cookie);
  app.register(jwt, {
    secret: config.JWT_SECRET,
    cookie: { cookieName: AUTH_COOKIE, signed: false },
    sign: { expiresIn: "7d" },
    // Only the cookie, not an Authorization header (ADR 0001).
    verify: { onlyCookie: true },
  });

  // Off by default; routes opt in with config.rateLimit. Counted per client IP, in memory (one process).
  // shortcut: behind Caddy every request has the proxy's IP, set trustProxy before deploy.
  app.register(rateLimit, { global: false, errorResponseBuilder: () => new HttpError(429, "too_many_attempts") });

  addErrorHandler(app);
  addOriginGuard(app, config.APP_ORIGIN);
  app.decorate("authenticate", authenticate);

  app.register(healthRoutes);
  app.register(authRoutes);
  app.register(groupsRoutes);
  app.register(membersRoutes);
  app.register(invitesRoutes);
  app.register(shoppingListRoutes);
  return app;
}
