import { describe, expect, it } from "vitest";
import { createTestApp } from "./test-utils.ts";

describe("buildApp", () => {
  it("answers a malformed or too long URL with a code, not Fastify's own text", async () => {
    const app = await createTestApp();
    const reply = async (url: string) => {
      const res = await app.inject({ method: "GET", url });
      return [res.statusCode, res.json()];
    };

    expect(await reply("/api/groups/%E0%A4%A/items")).toEqual([400, { error: "invalid_request" }]);
    expect(await reply(`/api/groups/${"a".repeat(200)}/items`)).toEqual([414, { error: "invalid_request" }]);
    await app.close();
  });
});
