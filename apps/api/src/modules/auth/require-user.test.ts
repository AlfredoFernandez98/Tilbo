import { describe, expect, it } from "vitest";
import { requireUser } from "./require-user.ts";

describe("requireUser", () => {
  it("returns the user it is given", () => {
    const user = { id: "u1" };
    expect(requireUser(user)).toBe(user);
  });

  it("answers 401 when the user is gone", () => {
    expect(() => requireUser(undefined)).toThrow(expect.objectContaining({ statusCode: 401, message: "unauthorized" }));
  });
});
