-- Catálogo persistente e motor SQL dos 30 algoritmos sociais do Código Lírico.
CREATE TABLE IF NOT EXISTS social_algorithm_catalog (
  algorithm_id smallint PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('ranking', 'discovery', 'safety', 'maintenance')),
  purpose text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  weight numeric(8,4) NOT NULL DEFAULT 1,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
INSERT INTO social_algorithm_catalog (algorithm_id, slug, name, category, purpose, enabled, weight)
VALUES
(1,'coracao_de_prata','Coração de Prata','ranking','Relevância social, relações e actualidade.',true,1.0000),
(2,'eco','Eco','ranking','Tendências recentes por reacções, comentários e visualizações.',true,0.4000),
(3,'trilho','Trilho','discovery','Descoberta de pessoas através de ligações em comum.',true,0.2000),
(4,'guardiao','Guardião','safety','Ocultação preventiva após denúncias independentes suficientes.',true,0.0000),
(5,'relogio','Relógio','maintenance','Retenção e limpeza de dados temporários.',true,0.0000),
(6,'farol','Farol','discovery','Pesquisa por correspondência, título e hashtag.',true,0.0000),
(7,'pulso','Pulso','ranking','Ponderação transparente dos seis tipos de reacção.',true,0.4000),
(8,'afinidade','Afinidade','discovery','Afinidade por géneros e interesses declarados.',true,1.0000),
(9,'descoberta','Descoberta','discovery','Redução de repetição e exposição de conteúdo ainda não visto.',true,1.0000),
(10,'vitrine','Vitrine','discovery','Completude pública do perfil artístico.',true,0.3500),
(11,'radar','Radar','discovery','Tendência e actualidade das hashtags.',true,0.1500),
(12,'mare','Maré','ranking','Decaimento temporal monotónico.',true,0.1200),
(13,'ponte','Ponte','discovery','Ligações mútuas e proximidade comunitária escolhida.',true,0.2000),
(14,'escuta','Escuta','discovery','Preferência declarada por formatos de áudio e vídeo.',true,0.3000),
(15,'cena','Cena','discovery','Relevância local, regional ou nacional escolhida pela pessoa.',true,0.3000),
(16,'agenda','Agenda','ranking','Proximidade temporal de eventos futuros.',true,0.4000),
(17,'oportunidade','Oportunidade','discovery','Compatibilidade entre competências e oportunidades.',true,0.8000),
(18,'colmeia','Colmeia','safety','Sinalização de duplicação provável para revisão humana.',true,0.0000),
(19,'sentinela','Sentinela','safety','Sinais de rajadas anormais de autenticação e acções.',true,0.0000),
(20,'equilibrio','Equilíbrio','ranking','Redução da concentração de publicações do mesmo autor.',true,-1.0000),
(21,'contexto','Contexto','ranking','Preferências explícitas de formato.',true,0.5000),
(22,'conversa','Conversa','ranking','Prioridade de conversas por ler e recentes.',true,0.0000),
(23,'mensageiro','Mensageiro','ranking','Prioridade de notificações por importância e actualidade.',true,0.0000),
(24,'cofre','Cofre','discovery','Afinidade com formatos guardados pela pessoa.',true,0.2000),
(25,'reacender','Reacender','discovery','Exposição de criadores com pouca visibilidade recente.',true,0.2000),
(26,'reputacao','Reputação','ranking','Sinais de confiança transparentes e penalização de denúncias.',true,0.3000),
(27,'qualidade','Qualidade','ranking','Completude básica da publicação, sem avaliar opinião.',true,0.4000),
(28,'novos_talentos','Novos Talentos','discovery','Janela de exposição inicial para novos criadores.',true,0.5000),
(29,'alcance','Alcance','discovery','Âmbito local, nacional ou global escolhido.',true,0.2000),
(30,'ciclo','Ciclo','ranking','Equilíbrio configurável entre descoberta e familiaridade.',true,0.2000)
ON CONFLICT (slug) DO UPDATE SET
  algorithm_id = excluded.algorithm_id,
  name = excluded.name,
  category = excluded.category,
  purpose = excluded.purpose,
  enabled = excluded.enabled,
  weight = excluded.weight,
  updated_at = now();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION clls_feature_num(p_features jsonb, p_key text, p_default numeric DEFAULT 0)
RETURNS numeric
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN coalesce(p_features ->> p_key, '') ~ '^-?[0-9]+([.][0-9]+)?$'
      THEN (p_features ->> p_key)::numeric
    ELSE p_default
  END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION clls_feature_bool(p_features jsonb, p_key text)
RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT lower(coalesce(p_features ->> p_key, '')) IN ('true', '1', 'yes');
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION clls_feature_overlap(p_features jsonb, p_left text, p_right text)
RETURNS numeric
LANGUAGE sql IMMUTABLE AS $$
  WITH left_values AS (
    SELECT DISTINCT lower(btrim(value)) AS item
    FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(p_features -> p_left) = 'array' THEN p_features -> p_left ELSE '[]'::jsonb END
    ) AS values_left(value)
    WHERE btrim(value) <> ''
  ),
  right_values AS (
    SELECT DISTINCT lower(btrim(value)) AS item
    FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(p_features -> p_right) = 'array' THEN p_features -> p_right ELSE '[]'::jsonb END
    ) AS values_right(value)
    WHERE btrim(value) <> ''
  )
  SELECT CASE
    WHEN (SELECT count(*) FROM left_values) = 0 THEN 0::numeric
    ELSE (
      SELECT count(*)::numeric FROM left_values l JOIN right_values r USING (item)
    ) / (SELECT count(*)::numeric FROM left_values)
  END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION social_algorithm_score(p_algorithm text, p_features jsonb)
RETURNS numeric
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  age_hours numeric := greatest(0, clls_feature_num(p_features, 'ageHours', 0));
  engagement numeric;
  reactions jsonb := CASE WHEN jsonb_typeof(p_features -> 'reactions') = 'object' THEN p_features -> 'reactions' ELSE '{}'::jsonb END;
  reaction_score numeric;
  query_text text := lower(btrim(regexp_replace(coalesce(p_features ->> 'query', ''), '^#', '')));
  search_text text := lower(coalesce(p_features ->> 'title', '') || ' ' || coalesce(p_features ->> 'body', ''));
  body_length numeric := char_length(btrim(coalesce(p_features ->> 'body', '')));
  scope_text text := lower(coalesce(p_features ->> 'viewerScope', 'global'));
  notification_text text := lower(coalesce(p_features ->> 'notificationKind', ''));
  notification_priority numeric;
  exploration numeric;
  age_days numeric;
  followers numeric;
  reports numeric;
  same_location boolean;
  media_text text;
BEGIN
  engagement := clls_feature_num(p_features, 'reactionCount', 0) * 3
    + clls_feature_num(p_features, 'commentCount', 0) * 4
    + clls_feature_num(p_features, 'viewCount', 0);

  reaction_score :=
      clls_feature_num(reactions, 'gostei', 0)
    + clls_feature_num(reactions, 'adoro', 0) * 1.4
    + clls_feature_num(reactions, 'apoio', 0) * 1.5
    + clls_feature_num(reactions, 'haha', 0) * 0.8
    + clls_feature_num(reactions, 'uau', 0) * 1.1
    + clls_feature_num(reactions, 'triste', 0) * 0.25;

  followers := greatest(0, clls_feature_num(p_features, 'followers', 0));
  reports := greatest(0, clls_feature_num(p_features, 'reports', 0));
  same_location := clls_feature_bool(p_features, 'sameLocation');
  media_text := lower(coalesce(p_features ->> 'mediaKind', ''));

  CASE lower(p_algorithm)
    WHEN 'coracao_de_prata' THEN
      RETURN (
        1 + clls_feature_num(p_features, 'reactionCount', 0)
          + 2 * clls_feature_num(p_features, 'commentCount', 0)
      ) * CASE WHEN clls_feature_bool(p_features, 'followsAuthor') THEN 3 ELSE 1 END
        / power(age_hours + 2, 1.3);
    WHEN 'eco' THEN
      RETURN engagement / power(age_hours + 2, 1.5);
    WHEN 'trilho' THEN
      RETURN ln(greatest(0, clls_feature_num(p_features, 'mutualFollows', 0)) + 1) / ln(2::numeric) * 12;
    WHEN 'guardiao' THEN
      RETURN CASE WHEN reports >= 3 THEN 100 ELSE 0 END;
    WHEN 'relogio' THEN
      RETURN CASE
        WHEN clls_feature_num(p_features, 'ageDays', age_hours / 24) >
             clls_feature_num(p_features, 'retentionDays', 90) THEN 100
        ELSE 0
      END;
    WHEN 'farol' THEN
      RETURN
        (CASE WHEN clls_feature_bool(p_features, 'matchedExact') THEN 60 ELSE 0 END)
        + (CASE WHEN clls_feature_bool(p_features, 'matchedHashtag') THEN 45 ELSE 0 END)
        + (CASE WHEN clls_feature_bool(p_features, 'matchedTitle') THEN 25 ELSE 0 END)
        + (CASE WHEN query_text <> '' AND strpos(search_text, query_text) > 0 THEN 15 ELSE 0 END);
    WHEN 'pulso' THEN
      RETURN reaction_score;
    WHEN 'afinidade' THEN
      RETURN clls_feature_overlap(p_features, 'viewerGenres', 'postGenres') * 40;
    WHEN 'descoberta' THEN
      RETURN CASE WHEN clls_feature_bool(p_features, 'viewerAlreadySaw') THEN 0 ELSE 8 + (engagement / power(age_hours + 2, 1.5)) * 0.15 END;
    WHEN 'vitrine' THEN
      RETURN least(100, greatest(0, clls_feature_num(p_features, 'profileCompleteness', 0))) * 0.35
        + CASE WHEN clls_feature_bool(p_features, 'verified') THEN 8 ELSE 0 END;
    WHEN 'radar' THEN
      RETURN ln(greatest(0, clls_feature_num(p_features, 'tagPostCount', 0)) + 1) / ln(2::numeric) * 10
        / power(greatest(0, clls_feature_num(p_features, 'tagAgeHours', age_hours)) + 2, 0.7);
    WHEN 'mare' THEN
      RETURN 100 * power(0.5::numeric, age_hours / 36);
    WHEN 'ponte' THEN
      RETURN least(50, greatest(0, clls_feature_num(p_features, 'mutualFollows', 0)) * 5)
        + CASE WHEN same_location THEN 6 ELSE 0 END;
    WHEN 'escuta' THEN
      RETURN (CASE WHEN media_text IN ('audio', 'video') THEN 10 ELSE 0 END)
        + CASE WHEN jsonb_typeof(p_features -> 'preferredKinds') = 'array'
            AND (p_features -> 'preferredKinds') ? media_text THEN 12 ELSE 0 END;
    WHEN 'cena' THEN
      RETURN CASE
        WHEN scope_text = 'global' THEN 0
        WHEN same_location AND scope_text = 'local' THEN 24
        WHEN same_location AND scope_text = 'regional' THEN 14
        WHEN same_location AND scope_text = 'national' THEN 8
        ELSE 0
      END;
    WHEN 'agenda' THEN
      RETURN CASE
        WHEN clls_feature_num(p_features, 'eventHours', 999999) < 0 THEN -100
        WHEN clls_feature_num(p_features, 'eventHours', 999999) = 999999 THEN 0
        ELSE 30 / (1 + clls_feature_num(p_features, 'eventHours', 999999) / 24)
      END;
    WHEN 'oportunidade' THEN
      RETURN clls_feature_overlap(p_features, 'creatorSkills', 'opportunitySkills') * 50
        + CASE WHEN clls_feature_bool(p_features, 'openToWork') THEN 10 ELSE 0 END;
    WHEN 'colmeia' THEN
      RETURN least(100, greatest(0, clls_feature_num(p_features, 'duplicateSimilarity', 0) * 100));
    WHEN 'sentinela' THEN
      RETURN least(100, greatest(0,
        greatest(0, clls_feature_num(p_features, 'failedAttemptsInWindow', 0) - 3) * 8
        + greatest(0, clls_feature_num(p_features, 'actionsPerMinute', 0) - 30) * 1.5
      ));
    WHEN 'equilibrio' THEN
      RETURN least(35, greatest(0, clls_feature_num(p_features, 'postsByAuthorInFeed', 0)) * 8);
    WHEN 'contexto' THEN
      RETURN CASE
        WHEN jsonb_typeof(p_features -> 'preferredKinds') = 'array'
          AND (p_features -> 'preferredKinds') ? lower(coalesce(p_features ->> 'kind', '')) THEN 16
        ELSE 0
      END;
    WHEN 'conversa' THEN
      RETURN least(40, greatest(0, clls_feature_num(p_features, 'unreadMessages', 0)) * 6)
        + 20 / (1 + greatest(0, clls_feature_num(p_features, 'lastMessageAgeHours', 720)) / 12);
    WHEN 'mensageiro' THEN
      notification_priority := CASE notification_text
        WHEN 'mensagem' THEN 30 WHEN 'resposta' THEN 24 WHEN 'comentario' THEN 20
        WHEN 'oportunidade' THEN 18 WHEN 'aviso' THEN 16 WHEN 'seguidor' THEN 12
        WHEN 'reacao' THEN 8 WHEN 'sistema' THEN 5 ELSE 0 END;
      RETURN notification_priority / (1 + greatest(0, clls_feature_num(p_features, 'notificationAgeHours', 0)) / 24);
    WHEN 'cofre' THEN
      RETURN CASE WHEN clls_feature_bool(p_features, 'viewerSavedKind') THEN 12 ELSE 0 END;
    WHEN 'reacender' THEN
      age_days := greatest(0, clls_feature_num(p_features, 'creatorInactiveDays', 365));
      IF age_days > 90 THEN RETURN 0; END IF;
      RETURN least(18, age_days * 0.15 + CASE WHEN followers < 100 THEN 8 WHEN followers < 500 THEN 4 ELSE 0 END);
    WHEN 'reputacao' THEN
      RETURN (CASE WHEN clls_feature_bool(p_features, 'verified') THEN 8 ELSE 0 END)
        - least(30, reports * 5);
    WHEN 'qualidade' THEN
      RETURN (CASE WHEN nullif(btrim(coalesce(p_features ->> 'title', '')), '') IS NOT NULL THEN 4 ELSE 0 END)
        + (CASE WHEN clls_feature_bool(p_features, 'hasMedia') THEN 8 ELSE 0 END)
        + least(12, body_length / 80)
        + CASE WHEN lower(coalesce(p_features ->> 'kind', '')) IN ('musica', 'video') THEN 3 ELSE 0 END;
    WHEN 'novos_talentos' THEN
      age_days := greatest(0, clls_feature_num(p_features, 'accountAgeDays', 365));
      IF age_days > 60 THEN RETURN 0; END IF;
      RETURN greatest(0, 18 - age_days * 0.25) + CASE WHEN followers < 100 THEN 6 ELSE 0 END;
    WHEN 'alcance' THEN
      RETURN CASE
        WHEN scope_text = 'global' THEN 4
        WHEN same_location THEN 18
        WHEN scope_text = 'national' THEN 8
        ELSE 2
      END;
    WHEN 'ciclo' THEN
      exploration := least(1, greatest(0, clls_feature_num(p_features, 'explorationRatio', 0.35)));
      RETURN (CASE WHEN clls_feature_bool(p_features, 'viewerAlreadySaw') THEN 0 ELSE 1 END) * (5 + exploration * 15)
        + (CASE WHEN clls_feature_bool(p_features, 'followsAuthor') THEN 1 - exploration ELSE exploration END) * 8;
    ELSE
      RETURN 0;
  END CASE;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION social_feed_rank(p_features jsonb)
RETURNS numeric
LANGUAGE sql STABLE AS $$
  SELECT coalesce(sum(c.weight * social_algorithm_score(c.slug, p_features)), 0)::numeric
  FROM social_algorithm_catalog c
  WHERE c.enabled = true
    AND c.category IN ('ranking', 'discovery');
$$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS social_algorithm_catalog_enabled_idx
  ON social_algorithm_catalog (category, enabled, algorithm_id);
