-- Ponte aditiva entre o conteúdo legado e o modelo social Drizzle.
-- As tabelas de origem nunca são alteradas nem eliminadas.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS poster_url text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS legacy_content_owners (
  source_admin_id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS legacy_content_imports (
  source_table text NOT NULL,
  source_id text NOT NULL,
  post_id uuid NOT NULL,
  legacy_author text,
  legacy_category text,
  legacy_featured boolean,
  legacy_status text,
  legacy_type text,
  legacy_url text,
  legacy_image_url text,
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_table, source_id),
  UNIQUE (post_id)
);
ALTER TABLE legacy_content_imports ADD COLUMN IF NOT EXISTS legacy_author text;
ALTER TABLE legacy_content_imports ADD COLUMN IF NOT EXISTS legacy_category text;
ALTER TABLE legacy_content_imports ADD COLUMN IF NOT EXISTS legacy_featured boolean;
ALTER TABLE legacy_content_imports ADD COLUMN IF NOT EXISTS legacy_status text;
ALTER TABLE legacy_content_imports ADD COLUMN IF NOT EXISTS legacy_type text;
ALTER TABLE legacy_content_imports ADD COLUMN IF NOT EXISTS legacy_url text;
ALTER TABLE legacy_content_imports ADD COLUMN IF NOT EXISTS legacy_image_url text;
--> statement-breakpoint
DO $$
BEGIN
  IF to_regclass('public.platform_admins') IS NULL THEN
    RAISE NOTICE 'Sem dados legados para importar.';
    RETURN;
  END IF;

  -- Perfil público MC AG. O marcador não é um hash de palavra-passe válido.
  INSERT INTO users (
    username, display_name, email, password_hash, account_type, status,
    location, verified, created_at, updated_at
  )
  SELECT
    'mcageigi',
    a.display_name,
    lower(a.email),
    'legacy-unclaimed$' || a.id,
    'musico',
    'ativo',
    'Saurimo, Lunda Sul',
    true,
    a.created_at,
    now()
  FROM platform_admins a
  WHERE a.id = 'root'
    AND a.active = true
    AND NOT EXISTS (SELECT 1 FROM users u WHERE lower(u.email) = lower(a.email))
  ON CONFLICT DO NOTHING;

  INSERT INTO legacy_content_owners (source_admin_id, user_id)
  SELECT a.id, u.id
  FROM platform_admins a
  JOIN users u ON lower(u.email) = lower(a.email)
  WHERE a.id = 'root' AND a.active = true
  ON CONFLICT (source_admin_id) DO NOTHING;

  IF NOT EXISTS (SELECT 1 FROM legacy_content_owners WHERE source_admin_id = 'root') THEN
    RAISE EXCEPTION 'Não foi possível associar os conteúdos ao administrador legado root.';
  END IF;

  -- Publicações originais com IDs estáveis sempre que já são UUID.
  INSERT INTO legacy_content_imports (
    source_table, source_id, post_id, legacy_author, legacy_category,
    legacy_featured, legacy_status, legacy_type, legacy_url, legacy_image_url
  )
  SELECT
    'platform_publications',
    p.id,
    CASE
      WHEN p.id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}

  INSERT INTO posts (
    id, author_id, kind, title, body, media_url, media_kind, cover_url, poster_url,
    link_url, event_at, location, status, created_at, updated_at
  )
  SELECT
    m.post_id,
    o.user_id,
    CASE
      WHEN p.type = 'video' OR lower(p.media_url) LIKE '%.mp4' OR lower(p.media_url) LIKE '%.webm' OR lower(p.media_url) LIKE '%.mov' THEN 'video'
      WHEN p.type = 'music' OR lower(p.media_url) LIKE '%.mp3' OR lower(p.media_url) LIKE '%.m4a' OR lower(p.media_url) LIKE '%.wav' OR lower(p.media_url) LIKE '%.ogg' THEN 'musica'
      WHEN p.type = 'poetry' THEN 'poesia'
      WHEN p.type IN ('event', 'ticket') THEN 'evento'
      WHEN p.type = 'opportunity' THEN 'oportunidade'
      WHEN p.type = 'partnership' THEN 'parceria'
      WHEN p.type = 'gallery' THEN 'foto'
      ELSE 'anuncio'
    END,
    left(p.title, 140),
    left(coalesce(p.description, ''), 5000),
    nullif(p.media_url, ''),
    CASE
      WHEN p.type = 'video' OR lower(p.media_url) LIKE '%.mp4' OR lower(p.media_url) LIKE '%.webm' OR lower(p.media_url) LIKE '%.mov' THEN 'video'
      WHEN p.type = 'music' OR lower(p.media_url) LIKE '%.mp3' OR lower(p.media_url) LIKE '%.m4a' OR lower(p.media_url) LIKE '%.wav' OR lower(p.media_url) LIKE '%.ogg' THEN 'audio'
      WHEN p.type = 'gallery' THEN 'imagem'
      ELSE NULL
    END,
    CASE
      WHEN p.type = 'music' OR lower(p.media_url) LIKE '%.mp3' OR lower(p.media_url) LIKE '%.m4a' OR lower(p.media_url) LIKE '%.wav' OR lower(p.media_url) LIKE '%.ogg' THEN nullif(p.image_url, '')
      ELSE NULL
    END,
    CASE
      WHEN p.type = 'video' OR lower(p.media_url) LIKE '%.mp4' OR lower(p.media_url) LIKE '%.webm' OR lower(p.media_url) LIKE '%.mov' THEN nullif(p.image_url, '')
      ELSE NULL
    END,
    nullif(p.external_url, ''),
    p.event_starts_at,
    nullif(p.location, ''),
    CASE WHEN p.status = 'published' THEN 'publicado' ELSE 'oculto' END,
    p.created_at,
    p.updated_at
  FROM platform_publications p
  JOIN legacy_content_imports m ON m.source_table = 'platform_publications' AND m.source_id = p.id
  CROSS JOIN legacy_content_owners o
  WHERE o.source_admin_id = 'root'
  ON CONFLICT (id) DO NOTHING;

  -- Eventos passados ficam preservados, mas ocultos no feed público.
  INSERT INTO legacy_content_imports (
    source_table, source_id, post_id, legacy_author, legacy_category,
    legacy_status, legacy_type, legacy_url
  )
  SELECT
    'community_events', e.id, gen_random_uuid(), e.organizer, e.category,
    e.status, 'event', coalesce(nullif(e.registration_url, ''), nullif(e.source_url, ''))
  FROM community_events e
  ON CONFLICT (source_table, source_id) DO NOTHING;

  INSERT INTO posts (
    id, author_id, kind, title, body, link_url, event_at, location, status, created_at, updated_at
  )
  SELECT
    m.post_id, o.user_id, 'evento', left(e.title, 140),
    left(coalesce(e.description, ''), 5000),
    coalesce(nullif(e.registration_url, ''), nullif(e.source_url, '')),
    e.starts_at,
    concat_ws(', ', nullif(e.venue, ''), nullif(e.municipality, '')),
    CASE WHEN e.status = 'published' AND (e.starts_at IS NULL OR e.starts_at::date >= current_date) THEN 'publicado'
         ELSE 'oculto' END,
    e.created_at,
    e.updated_at
  FROM community_events e
  JOIN legacy_content_imports m ON m.source_table = 'community_events' AND m.source_id = e.id
  CROSS JOIN legacy_content_owners o
  WHERE o.source_admin_id = 'root'
  ON CONFLICT (id) DO NOTHING;

  -- Oportunidades expiradas continuam arquivadas; as activas são publicadas.
  INSERT INTO legacy_content_imports (
    source_table, source_id, post_id, legacy_author, legacy_category,
    legacy_status, legacy_type, legacy_url
  )
  SELECT
    'cultural_opportunities', c.id, gen_random_uuid(), null, c.category,
    c.status, 'opportunity', coalesce(nullif(c.application_url, ''), nullif(c.source_url, ''))
  FROM cultural_opportunities c
  ON CONFLICT (source_table, source_id) DO NOTHING;

  INSERT INTO posts (
    id, author_id, kind, title, body, link_url, event_at, location, status, created_at, updated_at
  )
  SELECT
    m.post_id, o.user_id, 'oportunidade', left(c.title, 140),
    left(coalesce(c.description, ''), 5000),
    coalesce(nullif(c.application_url, ''), nullif(c.source_url, '')),
    c.deadline,
    nullif(c.location, ''),
    CASE WHEN c.status = 'published' AND (c.deadline IS NULL OR c.deadline >= now()) THEN 'publicado'
         ELSE 'oculto' END,
    c.created_at,
    c.created_at
  FROM cultural_opportunities c
  JOIN legacy_content_imports m ON m.source_table = 'cultural_opportunities' AND m.source_id = c.id
  CROSS JOIN legacy_content_owners o
  WHERE o.source_admin_id = 'root'
  ON CONFLICT (id) DO NOTHING;

  -- Notícias preservadas como anúncios, com texto original e link da fonte.
  INSERT INTO legacy_content_imports (
    source_table, source_id, post_id, legacy_category, legacy_status, legacy_type, legacy_url
  )
  SELECT 'news_articles', n.id, gen_random_uuid(), 'Notícia', n.status, 'article', nullif(n.source_url, '')
  FROM news_articles n
  ON CONFLICT (source_table, source_id) DO NOTHING;

  INSERT INTO posts (
    id, author_id, kind, title, body, link_url, status, created_at, updated_at
  )
  SELECT
    m.post_id, o.user_id, 'anuncio', left(n.title, 140), left(n.body, 5000),
    nullif(n.source_url, ''),
    CASE WHEN n.status = 'published' THEN 'publicado' ELSE 'oculto' END,
    n.created_at,
    n.created_at
  FROM news_articles n
  JOIN legacy_content_imports m ON m.source_table = 'news_articles' AND m.source_id = n.id
  CROSS JOIN legacy_content_owners o
  WHERE o.source_admin_id = 'root'
  ON CONFLICT (id) DO NOTHING;
END;
$$;
 THEN p.id::uuid
      ELSE gen_random_uuid()
    END,
    p.author, p.category, p.featured, p.status, p.type,
    nullif(p.external_url, ''), nullif(p.image_url, '')
  FROM platform_publications p
  ON CONFLICT (source_table, source_id) DO NOTHING;

  INSERT INTO posts (
    id, author_id, kind, title, body, media_url, media_kind, cover_url, poster_url,
    link_url, event_at, location, status, created_at, updated_at
  )
  SELECT
    m.post_id,
    o.user_id,
    CASE
      WHEN p.type = 'video' OR lower(p.media_url) LIKE '%.mp4' OR lower(p.media_url) LIKE '%.webm' OR lower(p.media_url) LIKE '%.mov' THEN 'video'
      WHEN p.type = 'music' OR lower(p.media_url) LIKE '%.mp3' OR lower(p.media_url) LIKE '%.m4a' OR lower(p.media_url) LIKE '%.wav' OR lower(p.media_url) LIKE '%.ogg' THEN 'musica'
      WHEN p.type = 'poetry' THEN 'poesia'
      WHEN p.type IN ('event', 'ticket') THEN 'evento'
      WHEN p.type = 'opportunity' THEN 'oportunidade'
      WHEN p.type = 'partnership' THEN 'parceria'
      WHEN p.type = 'gallery' THEN 'foto'
      ELSE 'anuncio'
    END,
    left(p.title, 140),
    left(concat_ws(E'\n\n',
      nullif(p.description, ''),
      CASE WHEN nullif(p.author, '') IS NOT NULL AND upper(p.author) <> 'MC AG EIGI'
        THEN 'Artista/colaboração: ' || p.author END,
      CASE WHEN nullif(p.category, '') IS NOT NULL
        THEN 'Categoria: ' || p.category END
    ), 5000),
    nullif(p.media_url, ''),
    CASE
      WHEN p.type = 'video' OR lower(p.media_url) LIKE '%.mp4' OR lower(p.media_url) LIKE '%.webm' OR lower(p.media_url) LIKE '%.mov' THEN 'video'
      WHEN p.type = 'music' OR lower(p.media_url) LIKE '%.mp3' OR lower(p.media_url) LIKE '%.m4a' OR lower(p.media_url) LIKE '%.wav' OR lower(p.media_url) LIKE '%.ogg' THEN 'audio'
      WHEN p.type = 'gallery' THEN 'imagem'
      ELSE NULL
    END,
    CASE
      WHEN p.type = 'music' OR lower(p.media_url) LIKE '%.mp3' OR lower(p.media_url) LIKE '%.m4a' OR lower(p.media_url) LIKE '%.wav' OR lower(p.media_url) LIKE '%.ogg' THEN nullif(p.image_url, '')
      ELSE NULL
    END,
    CASE
      WHEN p.type = 'video' OR lower(p.media_url) LIKE '%.mp4' OR lower(p.media_url) LIKE '%.webm' OR lower(p.media_url) LIKE '%.mov' THEN nullif(p.image_url, '')
      ELSE NULL
    END,
    nullif(p.external_url, ''),
    p.event_starts_at,
    nullif(p.location, ''),
    CASE WHEN p.status = 'published' THEN 'publicado' ELSE 'oculto' END,
    p.created_at,
    p.updated_at
  FROM platform_publications p
  JOIN legacy_content_imports m ON m.source_table = 'platform_publications' AND m.source_id = p.id
  CROSS JOIN legacy_content_owners o
  WHERE o.source_admin_id = 'root'
  ON CONFLICT (id) DO NOTHING;

  -- Eventos passados ficam preservados, mas ocultos no feed público.
  INSERT INTO legacy_content_imports (source_table, source_id, post_id)
  SELECT 'community_events', e.id, gen_random_uuid()
  FROM community_events e
  ON CONFLICT (source_table, source_id) DO NOTHING;

  INSERT INTO posts (
    id, author_id, kind, title, body, link_url, event_at, location, status, created_at, updated_at
  )
  SELECT
    m.post_id, o.user_id, 'evento', left(e.title, 140),
    left(concat_ws(E'\n\n',
      nullif(e.description, ''),
      CASE WHEN nullif(e.organizer, '') IS NOT NULL THEN 'Organização: ' || e.organizer END,
      CASE WHEN nullif(e.venue, '') IS NOT NULL OR nullif(e.municipality, '') IS NOT NULL
        THEN 'Local: ' || concat_ws(', ', nullif(e.venue, ''), nullif(e.municipality, '')) END
    ), 5000),
    coalesce(nullif(e.registration_url, ''), nullif(e.source_url, '')),
    e.starts_at,
    concat_ws(', ', nullif(e.venue, ''), nullif(e.municipality, '')),
    CASE WHEN e.status = 'published' AND (e.starts_at IS NULL OR e.starts_at::date >= current_date) THEN 'publicado'
         ELSE 'oculto' END,
    e.created_at,
    e.updated_at
  FROM community_events e
  JOIN legacy_content_imports m ON m.source_table = 'community_events' AND m.source_id = e.id
  CROSS JOIN legacy_content_owners o
  WHERE o.source_admin_id = 'root'
  ON CONFLICT (id) DO NOTHING;

  -- Oportunidades expiradas continuam arquivadas; as activas são publicadas.
  INSERT INTO legacy_content_imports (source_table, source_id, post_id)
  SELECT 'cultural_opportunities', c.id, gen_random_uuid()
  FROM cultural_opportunities c
  ON CONFLICT (source_table, source_id) DO NOTHING;

  INSERT INTO posts (
    id, author_id, kind, title, body, link_url, event_at, location, status, created_at, updated_at
  )
  SELECT
    m.post_id, o.user_id, 'oportunidade', left(c.title, 140),
    left(concat_ws(E'\n\n',
      nullif(c.description, ''),
      CASE WHEN nullif(c.category, '') IS NOT NULL THEN 'Categoria: ' || c.category END,
      CASE WHEN nullif(c.eligibility, '') IS NOT NULL THEN 'Elegibilidade: ' || c.eligibility END,
      CASE WHEN c.deadline IS NOT NULL THEN 'Prazo: ' || to_char(c.deadline, 'DD/MM/YYYY HH24:MI') END
    ), 5000),
    coalesce(nullif(c.application_url, ''), nullif(c.source_url, '')),
    c.deadline,
    nullif(c.location, ''),
    CASE WHEN c.status = 'published' AND (c.deadline IS NULL OR c.deadline >= now()) THEN 'publicado'
         ELSE 'oculto' END,
    c.created_at,
    c.created_at
  FROM cultural_opportunities c
  JOIN legacy_content_imports m ON m.source_table = 'cultural_opportunities' AND m.source_id = c.id
  CROSS JOIN legacy_content_owners o
  WHERE o.source_admin_id = 'root'
  ON CONFLICT (id) DO NOTHING;

  -- Notícias preservadas como anúncios, com texto original e link da fonte.
  INSERT INTO legacy_content_imports (source_table, source_id, post_id)
  SELECT 'news_articles', n.id, gen_random_uuid()
  FROM news_articles n
  ON CONFLICT (source_table, source_id) DO NOTHING;

  INSERT INTO posts (
    id, author_id, kind, title, body, link_url, status, created_at, updated_at
  )
  SELECT
    m.post_id, o.user_id, 'anuncio', left(n.title, 140), left(n.body, 5000),
    nullif(n.source_url, ''),
    CASE WHEN n.status = 'published' THEN 'publicado' ELSE 'oculto' END,
    n.created_at,
    n.created_at
  FROM news_articles n
  JOIN legacy_content_imports m ON m.source_table = 'news_articles' AND m.source_id = n.id
  CROSS JOIN legacy_content_owners o
  WHERE o.source_admin_id = 'root'
  ON CONFLICT (id) DO NOTHING;
  DO $fk$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = 'legacy_content_imports_post_id_posts_fk'
    ) THEN
      ALTER TABLE legacy_content_imports
        ADD CONSTRAINT legacy_content_imports_post_id_posts_fk
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;
    END IF;
  END;
  $fk$;
END;
$;
