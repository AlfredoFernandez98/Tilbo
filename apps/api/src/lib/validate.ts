import type { z } from "zod";
import { HttpError } from "./http-error.ts";

// Parses untrusted input. The error handler turns the thrown error into a 400 reply.
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new HttpError(400, "invalid_request");
  }
  return result.data;
}
