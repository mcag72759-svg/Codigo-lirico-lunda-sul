CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.clls_search_normalize(value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
RETURNS NULL ON NULL INPUT
AS $$
  SELECT regexp_replace(
    lower(public.unaccent(value)),
    '[[:space:]_]+',
    '',
    'g'
  );
$$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS users_username_search_trgm_idx
  ON public.users USING gin (public.clls_search_normalize(username) gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS users_display_name_search_trgm_idx
  ON public.users USING gin (public.clls_search_normalize(display_name) gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS users_artistic_name_search_trgm_idx
  ON public.users USING gin (public.clls_search_normalize(artistic_name) gin_trgm_ops);
