import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { createTestApp } from "../../test-utils.ts";
import { LOGIN_LIMIT, SIGNUP_LIMIT } from "./auth.routes.ts";

let app: FastifyInstance;
beforeEach(async () => {
  app = await createTestApp();
});
afterEach(async () => {
  await app.close();
});

const post = (url: string, payload: object, remoteAddress = "192.0.2.1") =>
  app.inject({ method: "POST", url, payload, remoteAddress });
const login = (remoteAddress?: string) =>
  post("/api/auth/login", { email: "nobody@example.com", password: "wrong password" }, remoteAddress);

describe("rate limit", () => {
  it("stops password guessing after the limit, per address", async () => {
    for (let i = 0; i < LOGIN_LIMIT.max; i++) expect((await login()).statusCode).toBe(401);

    const blocked = await login();
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json()).toEqual({ error: "too_many_attempts" });
    expect((await login("192.0.2.2")).statusCode).toBe(401);
  });

  it("stops mass signup after the limit", async () => {
    for (let i = 0; i < SIGNUP_LIMIT.max; i++) expect((await post("/api/auth/signup", {})).statusCode).toBe(400);
    expect((await post("/api/auth/signup", {})).statusCode).toBe(429);
  });

  it("does not limit other routes", async () => {
    // A limited route sends this header from the first request.
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.headers["x-ratelimit-limit"]).toBeUndefined();
  });
});
