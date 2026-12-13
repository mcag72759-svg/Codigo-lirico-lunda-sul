CREATE UNIQUE INDEX IF NOT EXISTS "staff_um_proprietario" ON "staff" ("role") WHERE "role" = 'proprietario';
