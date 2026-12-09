-- Public artist profiles: store the optional cover image URL without replacing existing profile data.
ALTER TABLE public.artist_applications
  ADD COLUMN IF NOT EXISTS cover_photo_url text NOT NULL DEFAULT '';
