import { and, eq, isNull } from "drizzle-orm";
import { type } from "arktype";
import { users } from "#db/schema/users";
import type { LedgerTx } from "#api/title-ledger-write";

/**
 * An id in a request. The game writes ids in capitals, and the releases and stored rows have them in lower case. Any 32 digits
 * will do: ids that Unreal made don't follow RFC 4122.
 */
export const uuidSchema = type(/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i).pipe((value) =>
  value.toLowerCase(),
);

/**
 * The player a game server writes for, named in the request body. The game server resolves it from the player's own session,
 * so it is a Rimelight user id.
 */
export const serverPlayerSchema = uuidSchema;

/** Whether a player account exists and has not been deleted. Takes the database or a transaction. */
export async function playerExists(db: Pick<LedgerTx, "select">, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)));
  return row !== undefined;
}
