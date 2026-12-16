ALTER TABLE posts
  ADD COLUMN cover_url text;
--> statement-breakpoint
ALTER TABLE posts
  ADD CONSTRAINT posts_cover_audio_only
  CHECK (
    cover_url IS NULL
    OR (media_kind IS NOT NULL AND media_kind = 'audio')
  );
