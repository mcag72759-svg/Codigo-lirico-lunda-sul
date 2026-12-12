-- 0013: reaction values and missing lookup indexes.
-- Safe to rerun. No rows are deleted or rewritten.
BEGIN;

ALTER TABLE public.community_reactions
  DROP CONSTRAINT IF EXISTS community_reactions_reaction_check;

ALTER TABLE public.community_reactions
  ADD CONSTRAINT community_reactions_reaction_check
  CHECK (reaction IN ('like','love','support','care','haha','wow','sad','angry'))
  NOT VALID;

ALTER TABLE public.community_reactions
  VALIDATE CONSTRAINT community_reactions_reaction_check;

CREATE INDEX IF NOT EXISTS artist_sessions_account_id_idx
  ON public.artist_sessions (account_id);

CREATE INDEX IF NOT EXISTS community_comments_author_created_idx
  ON public.community_comments (author_id, created_at DESC);

CREATE INDEX IF NOT EXISTS artist_applications_status_idx
  ON public.artist_applications (status);

CREATE INDEX IF NOT EXISTS artist_media_artist_idx
  ON public.artist_media (application_id, created_at DESC);

COMMIT;
