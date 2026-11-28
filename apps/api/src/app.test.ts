import { describe, expect, it } from "vitest";
import { createTestApp } from "./test-utils.ts";

describe("buildApp", () => {
  it("answers a malformed URL with a code, not Fastify's own text", async () => {
    const app = await createTestApp();
    const res = await app.inject({ method: "GET", url: "/api/groups/%E0%A4%A/items" });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: "invalid_request" });
    await app.close();
  });
});
