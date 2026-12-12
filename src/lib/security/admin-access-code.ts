import "server-only";

import { scryptSync, timingSafeEqual } from "node:crypto";
import { inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { platformRuntimeSettings } from "@/lib/db/schema";

function verifyStoredCode(candidate: string, salt: string, expectedHex: string): boolean {
  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  const actual = scryptSync(candidate, salt, 64, { maxmem: 128 * 1024 * 1024 });
  const expected = Buffer.from(expectedHex, "hex");
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

function safeEqualText(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function verifyAdminAccessCode(candidate: string): Promise<boolean> {
  if (candidate.length < 8 || candidate.length > 256) return false;

  const rows = await db.select({
    key: platformRuntimeSettings.key,
    value: platformRuntimeSettings.value,
  }).from(platformRuntimeSettings).where(inArray(platformRuntimeSettings.key, [
    "root_admin_access_code_salt",
    "root_admin_access_code_hash",
  ]));

  const values = new Map(rows.map(row => [row.key, row.value]));
  const salt = values.get("root_admin_access_code_salt");
  const hash = values.get("root_admin_access_code_hash");
  if (salt && hash) return verifyStoredCode(candidate, salt, hash);

  const configured = process.env.ADMIN_ACCESS_CODE ?? "";
  return configured.length >= 8 && safeEqualText(candidate, configured);
}
