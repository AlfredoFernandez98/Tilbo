import type { FastifyReply, FastifyRequest } from "fastify";

// Use as a route's onRequest hook: replies 401 unless the login cookie is valid.
export async function authenticate(req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify();
  } catch {
    return reply.code(401).send({ error: "unauthorized" });
  }
}
