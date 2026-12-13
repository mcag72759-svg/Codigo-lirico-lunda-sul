-- Experiência social híbrida: Stories, reposts e controlo explícito do feed.
-- Migração aditiva: não altera nem elimina dados existentes.

CREATE TABLE IF NOT EXISTS stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  media_url text NOT NULL,
  media_kind text NOT NULL,
  caption text NOT NULL DEFAULT '',
  audience text NOT NULL DEFAULT 'seguidores',
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  CONSTRAINT stories_media_kind_values CHECK (media_kind IN ('imagem', 'video')),
  CONSTRAINT stories_caption_length CHECK (char_length(caption) <= 300),
  CONSTRAINT stories_audience_values CHECK (audience = 'seguidores'),
  CONSTRAINT stories_expiry_window CHECK (expires_at > created_at AND expires_at <= created_at + interval '24 hours')
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS stories_active_idx ON stories (expires_at, created_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS stories_author_idx ON stories (author_id, created_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS story_views (
  story_id uuid NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, viewer_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS story_views_viewer_idx ON story_views (viewer_id, viewed_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS post_reposts (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id),
  CONSTRAINT post_reposts_comment_length CHECK (char_length(comment) <= 280)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS post_reposts_post_idx ON post_reposts (post_id, created_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS post_reposts_user_idx ON post_reposts (user_id, created_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS feed_feedback (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  feedback text NOT NULL DEFAULT 'nao_interessado',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, post_id),
  CONSTRAINT feed_feedback_kind_values CHECK (feedback IN ('nao_interessado'))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS feed_feedback_user_idx ON feed_feedback (user_id, created_at DESC);
