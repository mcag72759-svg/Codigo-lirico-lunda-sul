ALTER TABLE artist_applications
  ADD COLUMN IF NOT EXISTS account_type text NOT NULL DEFAULT 'musico';

CREATE INDEX IF NOT EXISTS artist_applications_account_type_created_idx
  ON artist_applications (account_type, created_at DESC);
