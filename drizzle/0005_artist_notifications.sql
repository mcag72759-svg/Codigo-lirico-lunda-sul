CREATE TABLE IF NOT EXISTS public.artist_notifications (
  id text PRIMARY KEY,
  recipient_id text NOT NULL,
  content_id text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  href text NOT NULL DEFAULT '/downloads',
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX IF NOT EXISTS artist_notifications_recipient_created_idx
  ON public.artist_notifications (recipient_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS artist_notifications_recipient_content_unique
  ON public.artist_notifications (recipient_id, content_id);