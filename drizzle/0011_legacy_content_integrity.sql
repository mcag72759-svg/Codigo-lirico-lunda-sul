-- 0011: normaliza a ponte legada sem alterar as tabelas de origem nem textos.
-- Conteúdo artístico pertence a MC AG; notícias/eventos/oportunidades pertencem à conta institucional.
DO $$
DECLARE
  v_system uuid;
BEGIN
  IF to_regclass('public.platform_admins') IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO users (
    username, display_name, email, password_hash, account_type, status,
    location, verified, created_at, updated_at
  )
  SELECT
    'codigo-lirico',
    'Código Lírico',
    'codigo-lirico@system.invalid',
    'system-disabled$no-login',
    'criador_digital',
    'ativo',
    'Saurimo, Lunda Sul',
    true,
    now(),
    now()
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE lower(username) = 'codigo-lirico')
    AND NOT EXISTS (SELECT 1 FROM users WHERE lower(email) = 'codigo-lirico@system.invalid')
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_system
  FROM users
  WHERE lower(username) = 'codigo-lirico'
  LIMIT 1;

  IF v_system IS NULL THEN
    RAISE EXCEPTION 'Não foi possível preparar a conta institucional Código Lírico.';
  END IF;

  INSERT INTO legacy_content_owners (source_admin_id, user_id)
  VALUES ('system', v_system)
  ON CONFLICT (source_admin_id) DO NOTHING;

  -- Corrige metadados preservando os valores originais nas tabelas legadas.
  UPDATE legacy_content_imports m
  SET legacy_author = p.author,
      legacy_category = p.category,
      legacy_featured = p.featured,
      legacy_status = p.status,
      legacy_type = p.type,
      legacy_url = nullif(p.external_url, ''),
      legacy_image_url = nullif(p.image_url, '')
  FROM platform_publications p
  WHERE m.source_table = 'platform_publications' AND m.source_id = p.id;

  UPDATE posts p
  SET body = left(coalesce(src.description, ''), 5000),
      updated_at = now()
  FROM platform_publications src
  JOIN legacy_content_imports m
    ON m.source_table = 'platform_publications' AND m.source_id = src.id
  WHERE p.id = m.post_id;

  UPDATE legacy_content_imports m
  SET legacy_author = e.organizer,
      legacy_category = e.category,
      legacy_status = e.status,
      legacy_type = 'event',
      legacy_url = coalesce(nullif(e.registration_url, ''), nullif(e.source_url, ''))
  FROM community_events e
  WHERE m.source_table = 'community_events' AND m.source_id = e.id;

  UPDATE posts p
  SET author_id = v_system,
      body = left(coalesce(src.description, ''), 5000),
      updated_at = now()
  FROM community_events src
  JOIN legacy_content_imports m
    ON m.source_table = 'community_events' AND m.source_id = src.id
  WHERE p.id = m.post_id;

  UPDATE legacy_content_imports m
  SET legacy_category = c.category,
      legacy_status = c.status,
      legacy_type = 'opportunity',
      legacy_url = coalesce(nullif(c.application_url, ''), nullif(c.source_url, ''))
  FROM cultural_opportunities c
  WHERE m.source_table = 'cultural_opportunities' AND m.source_id = c.id;

  UPDATE posts p
  SET author_id = v_system,
      body = left(coalesce(src.description, ''), 5000),
      updated_at = now()
  FROM cultural_opportunities src
  JOIN legacy_content_imports m
    ON m.source_table = 'cultural_opportunities' AND m.source_id = src.id
  WHERE p.id = m.post_id;

  UPDATE legacy_content_imports m
  SET legacy_category = 'Notícia',
      legacy_status = n.status,
      legacy_type = 'article',
      legacy_url = nullif(n.source_url, '')
  FROM news_articles n
  WHERE m.source_table = 'news_articles' AND m.source_id = n.id;

  UPDATE posts p
  SET author_id = v_system,
      body = left(coalesce(src.body, ''), 5000),
      updated_at = now()
  FROM news_articles src
  JOIN legacy_content_imports m
    ON m.source_table = 'news_articles' AND m.source_id = src.id
  WHERE p.id = m.post_id;
END;
$$;
