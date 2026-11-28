// Drizzle wraps the driver error, so the PostgreSQL error code is on `cause`.
export function isUniqueViolation(err: unknown) {
  return (err as { cause?: { code?: string } } | null | undefined)?.cause?.code === "23505";
}
