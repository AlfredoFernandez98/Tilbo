import { HttpError } from "../../lib/http-error.ts";

// A valid token for a deleted user is treated as logged out.
export function requireUser<T>(user: T | undefined): T {
  if (!user) throw new HttpError(401, "unauthorized");
  return user;
}
