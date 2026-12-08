-- Ensure optional artist email addresses are unique, case-insensitively.
-- Existing data was checked for duplicates before applying this index.
CREATE UNIQUE INDEX IF NOT EXISTS artist_applications_email_unique
  ON artist_applications (lower(email))
  WHERE btrim(coalesce(email, '')) <> '';
