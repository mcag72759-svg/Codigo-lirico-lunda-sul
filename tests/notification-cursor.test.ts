import { and, asc, eq } from "drizzle-orm";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { notifications } from "@/db/schema";
import { notificationCursorCondition } from "@/lib/notifications/cursor";

const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));
const client = new PGlite({ extensions: { pg_trgm, unaccent } });
const db = drizzle(client);

beforeAll(async () => {
  await migrate(db, { migrationsFolder });
});

afterAll(async () => {
  await client.close();
});

describe("cursor de notificações", () => {
  it("não perde notificações com o mesmo instante nem precisão de microssegundos", async () => {
    const inserted = await client.query<{ id: string }>(
      `insert into users (username, display_name, email, password_hash, account_type)
       values ('cursor_test', 'Cursor Test', 'cursor@example.test', 'test-hash', 'visitante')
       returning id`,
    );
    const recipientId = inserted.rows[0].id;

    const firstId = "00000000-0000-4000-8000-000000000001";
    const secondId = "00000000-0000-4000-8000-000000000002";
    const thirdId = "00000000-0000-4000-8000-000000000003";
    const cursorTime = "2026-12-13 10:00:00.000001+00";

    try {
      await client.query(
        `insert into notifications (id, recipient_id, kind, body, created_at)
         values
           ($1::uuid, $4::uuid, 'mensagem', 'Primeira', $5::timestamptz),
           ($2::uuid, $4::uuid, 'mensagem', 'Segunda', $5::timestamptz),
           ($3::uuid, $4::uuid, 'mensagem', 'Terceira', '2026-12-13 10:00:00.000002+00'::timestamptz)`,
        [firstId, secondId, thirdId, recipientId, cursorTime],
      );

      const rows = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(and(
          eq(notifications.recipientId, recipientId),
          notificationCursorCondition(cursorTime, firstId),
        ))
        .orderBy(asc(notifications.createdAt), asc(notifications.id));

      expect(rows.map((row) => row.id)).toEqual([secondId, thirdId]);
    } finally {
      await client.query("delete from users where id = $1::uuid", [recipientId]);
    }
  });
});
