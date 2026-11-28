import type { FastifyInstance } from "fastify";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// CSRF guard (ADR 0001): writes must carry the app's own Origin. Browsers always send it on non-GET requests,
// so refusing a missing Origin only affects non-browser clients.
export function addOriginGuard(app: FastifyInstance, appOrigin: string) {
  app.addHook("onRequest", async (req, reply) => {
    if (!SAFE_METHODS.has(req.method) && req.headers.origin !== appOrigin) {
      return reply.code(403).send({ error: "forbidden_origin" });
    }
  });
}
