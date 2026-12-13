-- Eco: publicações em tendência nos últimos 7 dias, com decaimento temporal.
-- Atualizada pelo cron (REFRESH ... CONCURRENTLY), por isso precisa do índice único.
CREATE MATERIALIZED VIEW IF NOT EXISTS trending_posts AS
SELECT
  p.id AS post_id,
  (COALESCE(r.reactions, 0) * 3 + COALESCE(c.comments, 0) * 4 + COALESCE(v.views, 0))::numeric
    / power(extract(epoch FROM (now() - p.created_at)) / 3600 + 2, 1.5) AS score,
  now() AS computed_at
FROM posts p
LEFT JOIN (SELECT post_id, count(*) AS reactions FROM post_reactions GROUP BY post_id) r ON r.post_id = p.id
LEFT JOIN (SELECT post_id, count(*) AS comments FROM comments WHERE status = 'publicado' GROUP BY post_id) c ON c.post_id = p.id
LEFT JOIN (SELECT post_id, count(*) AS views FROM post_views WHERE day >= current_date - 7 GROUP BY post_id) v ON v.post_id = p.id
WHERE p.status = 'publicado' AND p.created_at >= now() - interval '7 days';
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS trending_posts_post_id_key ON trending_posts (post_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS trending_posts_score_idx ON trending_posts (score DESC);
--> statement-breakpoint
-- Trilho: sugestões de contactos (amigos de amigos), sem bloqueados nem quem já segue.
CREATE OR REPLACE FUNCTION trilho_sugestoes(p_user uuid, p_limit integer DEFAULT 10)
RETURNS TABLE (user_id uuid, mutuos bigint)
LANGUAGE sql STABLE AS $$
  SELECT f2.followed_id AS user_id, count(*) AS mutuos
  FROM follows f1
  JOIN follows f2 ON f2.follower_id = f1.followed_id
  JOIN users u ON u.id = f2.followed_id
  WHERE f1.follower_id = p_user
    AND f2.followed_id <> p_user
    AND u.status = 'ativo'
    AND NOT EXISTS (SELECT 1 FROM follows f3 WHERE f3.follower_id = p_user AND f3.followed_id = f2.followed_id)
    AND NOT EXISTS (
      SELECT 1 FROM blocks b
      WHERE (b.blocker_id = p_user AND b.blocked_id = f2.followed_id)
         OR (b.blocker_id = f2.followed_id AND b.blocked_id = p_user)
    )
  GROUP BY f2.followed_id
  ORDER BY mutuos DESC
  LIMIT p_limit
$$;
--> statement-breakpoint
-- Guardião: três ou mais denúncias abertas de pessoas diferentes ocultam a publicação automaticamente.
CREATE OR REPLACE FUNCTION guardiao_ocultar_publicacao() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  denunciantes integer;
BEGIN
  IF NEW.post_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT count(DISTINCT reporter_id) INTO denunciantes
  FROM reports
  WHERE post_id = NEW.post_id AND status IN ('aberta', 'em_analise');

  IF denunciantes >= 3 THEN
    UPDATE posts SET status = 'oculto', updated_at = now()
    WHERE id = NEW.post_id AND status = 'publicado';

    IF FOUND THEN
      INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
      VALUES (NULL, 'guardiao.ocultar', 'post', NEW.post_id::text,
              jsonb_build_object('denunciantes', denunciantes));
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER reports_guardiao
AFTER INSERT ON reports
FOR EACH ROW EXECUTE FUNCTION guardiao_ocultar_publicacao();
--> statement-breakpoint
-- Relógio: limpeza periódica de dados temporários. Devolve quantas linhas removeu em cada tabela.
CREATE OR REPLACE FUNCTION relogio_limpar()
RETURNS TABLE (tabela text, removidas bigint)
LANGUAGE plpgsql AS $$
DECLARE
  n bigint;
BEGIN
  DELETE FROM sessions WHERE expires_at < now() - interval '1 day' OR revoked_at < now() - interval '7 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  tabela := 'sessions'; removidas := n; RETURN NEXT;

  DELETE FROM auth_attempts WHERE created_at < now() - interval '7 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  tabela := 'auth_attempts'; removidas := n; RETURN NEXT;

  DELETE FROM post_views WHERE day < current_date - 90;
  GET DIAGNOSTICS n = ROW_COUNT;
  tabela := 'post_views'; removidas := n; RETURN NEXT;

  DELETE FROM notifications WHERE read_at IS NOT NULL AND read_at < now() - interval '90 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  tabela := 'notifications'; removidas := n; RETURN NEXT;
END;
$$;
