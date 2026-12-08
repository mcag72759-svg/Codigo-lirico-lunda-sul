-- Allow artists to attach a safe external link to a community publication.
ALTER TABLE community_posts
  ADD COLUMN IF NOT EXISTS external_url text NOT NULL DEFAULT '';
