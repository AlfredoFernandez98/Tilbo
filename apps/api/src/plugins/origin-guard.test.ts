import Fastify from "fastify";
import { afterAll, describe, expect, it } from "vitest";
import { addOriginGuard } from "./origin-guard.ts";

const APP_ORIGIN = "http://app.example.com";
const app = Fastify();
addOriginGuard(app, APP_ORIGIN);
app.route({ method: ["GET", "HEAD", "OPTIONS", "POST", "PUT", "PATCH", "DELETE"], url: "/", handler: async () => "ok" });
afterAll(() => app.close());

type Method = "GET" | "HEAD" | "OPTIONS" | "POST" | "PUT" | "PATCH" | "DELETE";
const status = async (method: Method, origin?: string) =>
  (await app.inject({ method, url: "/", headers: origin ? { origin } : {} })).statusCode;

describe("addOriginGuard", () => {
  it("lets reads through without an Origin", async () => {
    for (const method of ["GET", "HEAD", "OPTIONS"] as const) expect(await status(method)).toBe(200);
  });

  it("requires the app's own Origin on writes", async () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"] as const) {
      expect(await status(method)).toBe(403);
      expect(await status(method, "http://evil.example.com")).toBe(403);
      expect(await status(method, APP_ORIGIN)).toBe(200);
    }
  });
});
