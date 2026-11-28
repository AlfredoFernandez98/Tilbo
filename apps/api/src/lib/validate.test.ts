import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parse } from "./validate.ts";

describe("parse", () => {
  it("returns the parsed value", () => {
    expect(parse(z.string().trim(), " a ")).toBe("a");
  });

  it("answers 400 invalid_request", () => {
    expect(() => parse(z.string(), 1)).toThrow(expect.objectContaining({ statusCode: 400, message: "invalid_request" }));
  });
});
