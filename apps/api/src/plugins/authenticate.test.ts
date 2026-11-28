import cookie from "@fastify/cookie";
import jwt from "@fastify/jwt";
import Fastify from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authenticate } from "./authenticate.ts";

const app = Fastify();
app.register(cookie);
app.register(jwt, { secret: "test-only-secret", cookie: { cookieName: "session", signed: false } });
app.get("/", { onRequest: [authenticate] }, async (req) => req.user);
beforeAll(async () => {
  await app.ready();
});
afterAll(() => app.close());

describe("authenticate", () => {
  it("lets a valid cookie through and sets the user", async () => {
    const res = await app.inject({ method: "GET", url: "/", cookies: { session: app.jwt.sign({ sub: "u1" }) } });
    expect(res.json()).toMatchObject({ sub: "u1" });
  });

  it("answers 401 for a missing or forged cookie", async () => {
    const bad: Record<string, string>[] = [{}, { session: "forged" }];
    for (const cookies of bad) {
      const res = await app.inject({ method: "GET", url: "/", cookies });
      expect(res.statusCode).toBe(401);
      expect(res.json()).toEqual({ error: "unauthorized" });
    }
  });
});
