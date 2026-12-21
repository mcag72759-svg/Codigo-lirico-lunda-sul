-- 0012: aliases públicos para preservar endereços antigos de perfis.
CREATE TABLE IF NOT EXISTS username_aliases (
  alias text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS username_aliases_alias_lower_idx
ON username_aliases (lower(alias));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS username_aliases_user_idx
ON username_aliases (user_id);
--> statement-breakpoint
INSERT INTO username_aliases (alias, user_id)
SELECT 'mc_ag_eigi_e6921e9131124625', user_id
FROM legacy_content_owners
WHERE source_admin_id = 'root'
ON CONFLICT (alias) DO NOTHING;
