-- 07 Pulso: pesos explícitos para as seis reacções públicas; nenhuma reacção negativa é premiada.
CREATE OR REPLACE FUNCTION pulso_pontuacao(p_post uuid)
RETURNS numeric
LANGUAGE sql STABLE AS $$
  SELECT coalesce(sum(
    CASE kind
      WHEN 'gostei' THEN 1.0
      WHEN 'adoro' THEN 1.4
      WHEN 'apoio' THEN 1.5
      WHEN 'haha' THEN 0.8
      WHEN 'uau' THEN 1.1
      WHEN 'triste' THEN 0.25
      ELSE 0.0
    END
  ), 0)::numeric
  FROM post_reactions
  WHERE post_id = p_post;
$$;
--> statement-breakpoint
-- 06 Farol: pesquisa pública com prioridade por correspondência exacta, título e hashtag.
CREATE OR REPLACE FUNCTION farol_pesquisar(p_user uuid, p_query text, p_limit integer DEFAULT 20)
RETURNS TABLE (post_id uuid, score numeric)
LANGUAGE sql STABLE AS $$
  WITH q AS (
    SELECT regexp_replace(lower(btrim(coalesce(p_query, ''))), '^#', '') AS term
  )
  SELECT
    p.id AS post_id,
    (
      CASE
        WHEN lower(coalesce(p.title, '')) = q.term OR lower(btrim(p.body)) = q.term THEN 60
        ELSE 0
      END
      + CASE WHEN EXISTS (
          SELECT 1
          FROM regexp_matches(lower(coalesce(p.title, '') || ' ' || p.body), '#([[:alnum:]_]+)', 'g') AS tag(capture)
          WHERE tag.capture[1] = q.term
        ) THEN 45 ELSE 0 END
      + CASE WHEN strpos(lower(coalesce(p.title, '')), q.term) > 0 THEN 25 ELSE 0 END
      + CASE WHEN strpos(lower(coalesce(p.title, '') || ' ' || p.body), q.term) > 0 THEN 15 ELSE 0 END
      + (
          SELECT coalesce(sum(
            CASE pr.kind
              WHEN 'gostei' THEN 1.0
              WHEN 'adoro' THEN 1.4
              WHEN 'apoio' THEN 1.5
              WHEN 'haha' THEN 0.8
              WHEN 'uau' THEN 1.1
              WHEN 'triste' THEN 0.25
              ELSE 0.0
            END
          ), 0)::numeric * 0.1
          FROM post_reactions pr
          WHERE pr.post_id = p.id
        )
    )::numeric AS score
  FROM posts p
  JOIN users author ON author.id = p.author_id
  CROSS JOIN q
  WHERE q.term <> ''
    AND p.status = 'publicado'
    AND author.status = 'ativo'
    AND p.created_at >= now() - interval '90 days'
    AND (
      p_user IS NULL
      OR NOT EXISTS (
        SELECT 1 FROM blocks b
        WHERE (b.blocker_id = p_user AND b.blocked_id = p.author_id)
           OR (b.blocker_id = p.author_id AND b.blocked_id = p_user)
      )
    )
    AND strpos(lower(coalesce(p.title, '') || ' ' || p.body), q.term) > 0
  ORDER BY score DESC, p.created_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 20), 100));
$$;
--> statement-breakpoint
-- 08 Afinidade: sobreposição entre géneros declarados pelo visitante e pelo autor.
CREATE OR REPLACE FUNCTION afinidade_pontuacao(p_user uuid, p_post uuid)
RETURNS numeric
LANGUAGE sql STABLE AS $$
  WITH viewer AS (
    SELECT coalesce(array_agg(DISTINCT lower(btrim(g))), '{}'::text[]) AS genres
    FROM users u
    CROSS JOIN LATERAL unnest(u.genres) AS g
    WHERE u.id = p_user AND btrim(g) <> ''
  ),
  author AS (
    SELECT coalesce(array_agg(DISTINCT lower(btrim(g))), '{}'::text[]) AS genres
    FROM posts p
    JOIN users u ON u.id = p.author_id
    CROSS JOIN LATERAL unnest(u.genres) AS g
    WHERE p.id = p_post AND btrim(g) <> ''
  )
  SELECT CASE
    WHEN cardinality(viewer.genres) = 0 THEN 0
    ELSE (
      SELECT count(*)::numeric * 40 / cardinality(viewer.genres)
      FROM unnest(viewer.genres) AS genre
      WHERE genre = ANY(author.genres)
    )
  END
  FROM viewer CROSS JOIN author;
$$;
--> statement-breakpoint
-- 09 Descoberta: recompensa conteúdo ainda não visto, usando a mesma base do Eco.
CREATE OR REPLACE FUNCTION descoberta_pontuacao(p_user uuid, p_post uuid)
RETURNS numeric
LANGUAGE sql STABLE AS $$
  SELECT CASE
    WHEN EXISTS (
      SELECT 1 FROM post_views v
      WHERE v.post_id = p.id AND v.viewer_key = 'user:' || p_user::text
    ) THEN 0::numeric
    ELSE 8 + (
      (
        coalesce(r.reactions, 0) * 3
        + coalesce(c.comments, 0) * 4
        + coalesce(v.views, 0)
      )::numeric
      / power(greatest(extract(epoch FROM (now() - p.created_at)) / 3600, 0) + 2, 1.5)
    ) * 0.15
  END
  FROM posts p
  LEFT JOIN LATERAL (
    SELECT count(*) AS reactions FROM post_reactions WHERE post_id = p.id
  ) r ON true
  LEFT JOIN LATERAL (
    SELECT count(*) AS comments FROM comments WHERE post_id = p.id AND status = 'publicado'
  ) c ON true
  LEFT JOIN LATERAL (
    SELECT count(*) AS views FROM post_views WHERE post_id = p.id AND day >= current_date - 7
  ) v ON true
  WHERE p.id = p_post AND p.status = 'publicado';
$$;
--> statement-breakpoint
-- 10 Vitrine: perfil artístico preenchido e verificação; não usa atributos sensíveis.
CREATE OR REPLACE FUNCTION vitrine_pontuacao(p_user uuid)
RETURNS numeric
LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN u.id IS NULL THEN 0::numeric ELSE
    (
      (
        (CASE WHEN nullif(btrim(u.artistic_name), '') IS NOT NULL THEN 1 ELSE 0 END)
        + (CASE WHEN nullif(btrim(u.bio), '') IS NOT NULL THEN 1 ELSE 0 END)
        + (CASE WHEN nullif(btrim(u.location), '') IS NOT NULL THEN 1 ELSE 0 END)
        + (CASE WHEN cardinality(u.genres) > 0 THEN 1 ELSE 0 END)
        + (CASE WHEN nullif(btrim(u.website_url), '') IS NOT NULL THEN 1 ELSE 0 END)
        + (CASE WHEN nullif(btrim(u.avatar_url), '') IS NOT NULL THEN 1 ELSE 0 END)
        + (CASE WHEN nullif(btrim(u.cover_url), '') IS NOT NULL THEN 1 ELSE 0 END)
      )::numeric / 7 * 100 * 0.35
    ) + CASE WHEN u.verified THEN 8 ELSE 0 END
  END
  FROM (SELECT * FROM users WHERE id = p_user) u
  RIGHT JOIN (SELECT 1) singleton ON true;
$$;
--> statement-breakpoint
-- 11 Radar: hashtags repetidas em publicações recentes, ordenadas por volume e actualidade.
CREATE OR REPLACE FUNCTION radar_hashtags(p_days integer DEFAULT 7, p_limit integer DEFAULT 20)
RETURNS TABLE (hashtag text, post_count bigint, score numeric)
LANGUAGE sql STABLE AS $$
  WITH tagged AS (
    SELECT
      lower(tag.capture[1]) AS tag,
      p.id AS post_id,
      greatest(extract(epoch FROM (now() - p.created_at)) / 3600, 0)::numeric AS age_hours
    FROM posts p
    JOIN users author ON author.id = p.author_id
    CROSS JOIN LATERAL regexp_matches(
      lower(coalesce(p.title, '') || ' ' || p.body),
      '#([[:alnum:]_]+)',
      'g'
    ) AS tag(capture)
    WHERE p.status = 'publicado'
      AND author.status = 'ativo'
      AND p.created_at >= now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 30)))
  )
  SELECT
    '#' || tagged.tag AS hashtag,
    count(DISTINCT tagged.post_id) AS post_count,
    (
      ln(count(DISTINCT tagged.post_id)::numeric + 1) / ln(2::numeric)
    ) * 10 / power(avg(tagged.age_hours) + 2, 0.7) AS score
  FROM tagged
  GROUP BY tagged.tag
  HAVING count(DISTINCT tagged.post_id) >= 2
  ORDER BY score DESC, post_count DESC, hashtag ASC
  LIMIT greatest(1, least(coalesce(p_limit, 20), 100));
$$;
