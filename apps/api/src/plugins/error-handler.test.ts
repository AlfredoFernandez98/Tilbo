import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { HttpError } from "../lib/http-error.ts";
import { addErrorHandler } from "./error-handler.ts";

async function replyFor(err: Error) {
  const app = Fastify();
  addErrorHandler(app);
  app.get("/", async () => {
    throw err;
  });
  const res = await app.inject({ method: "GET", url: "/" });
  await app.close();
  return { status: res.statusCode, body: res.json() };
}

describe("addErrorHandler", () => {
  it("sends the code and message of a client error", async () => {
    expect(await replyFor(new HttpError(409, "email_taken"))).toEqual({ status: 409, body: { error: "email_taken" } });
  });

  it("hides the message of server errors", async () => {
    expect(await replyFor(new Error("select secret"))).toEqual({ status: 500, body: { error: "internal" } });
    expect(await replyFor(new HttpError(503, "db down"))).toEqual({ status: 503, body: { error: "internal" } });
  });
});
