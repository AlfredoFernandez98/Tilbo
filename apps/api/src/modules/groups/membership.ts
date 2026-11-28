import { and, count, eq, sql } from "drizzle-orm";
import { GROUP_LIMITS, type GroupResponse } from "@tilbo/shared";
import type { Db, Tx } from "../../db/client.ts";
import { groupMembers, groups, users } from "../../db/schema.ts";
import { HttpError } from "../../lib/http-error.ts";

// Call inside a transaction before the user joins or creates a group.
// Locking the user's row serialises that user's concurrent joins, so the limits cannot be raced (hole 8).
export async function assertUserCanJoin(tx: Tx, userId: string, groupName: string) {
  // Lock order is always user before group, so concurrent joins cannot deadlock.
  const [user] = await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
  // A valid token for a deleted user is treated as logged out.
  if (!user) throw new HttpError(401, "unauthorized");

  const [{ value: groupCount } = { value: 0 }] = await tx
    .select({ value: count() })
    .from(groupMembers)
    .where(eq(groupMembers.userId, userId));
  if (groupCount >= GROUP_LIMITS.maxGroupsPerUser) throw new HttpError(409, "group_limit");

  const [sameName] = await tx
    .select({ id: groups.id })
    .from(groups)
    .innerJoin(groupMembers, eq(groupMembers.groupId, groups.id))
    .where(and(eq(groupMembers.userId, userId), sql`lower(${groups.name}) = lower(${groupName})`));
  if (sameName) throw new HttpError(409, "group_name_taken");
}

// The caller's role in a group, or undefined if they are not a member.
export async function getRole(db: Db | Tx, groupId: string, userId: string) {
  const [row] = await db
    .select({ role: groupMembers.role })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
  return row?.role;
}

// Locks the group row until the transaction ends, so membership cannot change between this check and the write.
// Non-members get 404, the same as a missing group, so they cannot tell whether it exists.
export async function lockGroupAsMember(tx: Tx, groupId: string, userId: string) {
  await tx.select({ id: groups.id }).from(groups).where(eq(groups.id, groupId)).for("update");
  const role = await getRole(tx, groupId, userId);
  if (!role) throw new HttpError(404, "group_not_found");
  return role;
}

export async function lockGroupAsAdmin(tx: Tx, groupId: string, userId: string) {
  if ((await lockGroupAsMember(tx, groupId, userId)) !== "admin") throw new HttpError(403, "admin_only");
}

export function toGroup(
  group: { id: string; name: string; postalCode: string },
  role: GroupResponse["role"],
  memberCount: number,
): GroupResponse {
  return { id: group.id, name: group.name, postalCode: group.postalCode, role, memberCount };
}
