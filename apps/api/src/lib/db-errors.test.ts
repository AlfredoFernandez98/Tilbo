import { describe, expect, it } from "vitest";
import { isUniqueViolation } from "./db-errors.ts";

describe("isUniqueViolation", () => {
  it("recognises PostgreSQL code 23505 on the cause", () => {
    expect(isUniqueViolation({ cause: { code: "23505" } })).toBe(true);
  });

  it("rejects other errors", () => {
    for (const err of [{ cause: { code: "23503" } }, new Error("boom"), null, undefined]) {
      expect(isUniqueViolation(err)).toBe(false);
    }
  });
});
