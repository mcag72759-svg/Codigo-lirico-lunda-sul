-- Member-controlled feed feedback and lightweight personalization support.
-- Existing posts, reactions, comments, follows and bookmarks remain untouched.
CREATE TABLE IF NOT EXISTS public.community_feed_feedback (
  id bigserial PRIMARY KEY,
  actor_id text NOT NULL,
  post_id text NOT NULL,
  feedback text NOT NULL DEFAULT 'hide' CHECK (feedback IN ('hide')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_feed_feedback_actor_post_unique UNIQUE (actor_id, post_id)
);

CREATE INDEX IF NOT EXISTS community_feed_feedback_actor_created_idx
  ON public.community_feed_feedback (actor_id, created_at DESC);
