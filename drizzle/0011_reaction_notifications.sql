-- Add distinct, idempotent notification events for reactions.
-- Existing content notifications are preserved; no member accounts or posts are deleted.
ALTER TABLE public.artist_notifications
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'content',
  ADD COLUMN IF NOT EXISTS actor_id text;

DROP INDEX IF EXISTS public.artist_notifications_recipient_content_unique;

CREATE UNIQUE INDEX IF NOT EXISTS artist_notifications_content_once_unique
  ON public.artist_notifications (recipient_id, content_id)
  WHERE kind = 'content';

CREATE UNIQUE INDEX IF NOT EXISTS artist_notifications_reaction_once_unique
  ON public.artist_notifications (recipient_id, content_id, actor_id)
  WHERE kind = 'reaction' AND actor_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS artist_notifications_kind_created_idx
  ON public.artist_notifications (recipient_id, kind, created_at DESC);
