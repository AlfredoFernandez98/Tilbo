import type { FastifyInstance } from "fastify";

// Never send internal error text to clients: database errors contain the SQL and its params.
// A plain function, not app.register(): a registered plugin would only cover its own routes.
export function addErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((err: { statusCode?: number; message: string }, req, reply) => {
    const status = err.statusCode ?? 500;
    if (status >= 500) {
      req.log.error({ err }, "request failed");
      return reply.code(status).send({ error: "internal" });
    }
    return reply.code(status).send({ error: err.message });
  });
}
