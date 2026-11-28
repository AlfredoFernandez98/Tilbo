import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type Db } from "../../db/client.ts";
import { groupMembers, groups, users } from "../../db/schema.ts";
import { lockGroupAsAdmin, lockGroupAsMember, toGroup } from "./membership.ts";

const NO_SUCH_GROUP = "00000000-0000-0000-0000-000000000000";
let db: Db;
let adminId: string;
let memberId: string;
let outsiderId: string;
let groupId: string;

beforeAll(async () => {
  db = await createTestDb();
  const created = await db
    .insert(users)
    .values(["admin", "member", "outsider"].map((n) => ({ name: n, email: `${n}@example.com`, passwordHash: "x" })))
    .returning();
  [adminId, memberId, outsiderId] = created.map((u) => u.id) as [string, string, string];
  const [group] = await db.insert(groups).values({ name: "Home", postalCode: "2100", createdBy: adminId }).returning();
  groupId = group!.id;
  await db.insert(groupMembers).values([
    { groupId, userId: adminId, role: "admin" },
    { groupId, userId: memberId, role: "member" },
  ]);
});
afterAll(async () => {
  await db.$client.close();
});

const asMember = (userId: string, id = groupId) => db.transaction((tx) => lockGroupAsMember(tx, id, userId));
const asAdmin = (userId: string, id = groupId) => db.transaction((tx) => lockGroupAsAdmin(tx, id, userId));
const notFound = { statusCode: 404, message: "group_not_found" };

describe("lockGroupAsMember", () => {
  it("returns the caller's role", async () => {
    expect(await asMember(adminId)).toBe("admin");
    expect(await asMember(memberId)).toBe("member");
  });

  it("hides the group from outsiders and answers the same for a missing group", async () => {
    await expect(asMember(outsiderId)).rejects.toMatchObject(notFound);
    await expect(asMember(adminId, NO_SUCH_GROUP)).rejects.toMatchObject(notFound);
  });
});

describe("lockGroupAsAdmin", () => {
  it("lets the admin through", async () => {
    await expect(asAdmin(adminId)).resolves.toBeUndefined();
  });

  it("refuses a member with 403 and an outsider with 404", async () => {
    await expect(asAdmin(memberId)).rejects.toMatchObject({ statusCode: 403, message: "admin_only" });
    await expect(asAdmin(outsiderId)).rejects.toMatchObject(notFound);
  });
});

describe("toGroup", () => {
  it("keeps only the public fields", () => {
    const row = { id: "g1", name: "Home", postalCode: "2100", createdBy: "u1" };
    expect(toGroup(row, "member", 2)).toStrictEqual({
      id: "g1",
      name: "Home",
      postalCode: "2100",
      role: "member",
      memberCount: 2,
    });
  });
});
