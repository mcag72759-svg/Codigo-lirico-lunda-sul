-- Metadados visuais do leitor de música.
-- Migração aditiva: não apaga nem reescreve publicações existentes.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_cover_url text;
--> statement-breakpoint
ALTER TABLE posts ADD CONSTRAINT posts_media_cover_url_https
  CHECK (media_cover_url IS NULL OR media_cover_url ~ '^https://[^/]+[.]public[.]blob[.]vercel-storage[.]com/');
