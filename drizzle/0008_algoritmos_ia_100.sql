-- 100 algoritmos adicionais (31–130), com sinais determinísticos e controlados.
INSERT INTO social_algorithm_catalog (algorithm_id, slug, name, category, purpose, enabled, weight, config)
VALUES
(31,'frescor_seis_horas','Frescor 6h','ranking','Favorece publicações recentes na janela curta.',true,0.0150,jsonb_build_object('signal','fresh6','sign',1)),
(32,'frescor_diario','Frescor diário','ranking','Equilibra actualidade com conteúdo ainda relevante.',true,0.0150,jsonb_build_object('signal','fresh24','sign',1)),
(33,'cauda_longa','Cauda longa','ranking','Mantém conteúdo útil durante vários dias.',true,0.0150,jsonb_build_object('signal','fresh7d','sign',1)),
(34,'conversa_profunda','Conversa profunda','ranking','Valoriza comentários em relação a reacções superficiais.',true,0.0150,jsonb_build_object('signal','commentDepth','sign',1)),
(35,'conversao_reacoes','Conversão de reacções','ranking','Mede reacções em proporção às visualizações.',true,0.0150,jsonb_build_object('signal','reactionRate','sign',1)),
(36,'eficiencia_interacao','Eficiência de interacção','ranking','Compara interacções com a exposição recebida.',true,0.0150,jsonb_build_object('signal','engagementEfficiency','sign',1)),
(37,'partilha_natural','Partilha natural','ranking','Reconhece partilhas proporcionais à audiência.',true,0.0150,jsonb_build_object('signal','shareRate','sign',1)),
(38,'dialogo_comunidade','Diálogo comunitário','ranking','Distingue publicações que geram conversa.',true,0.0150,jsonb_build_object('signal','dialog','sign',1)),
(39,'contexto_completo','Contexto completo','ranking','Combina texto, título e media.',true,0.0150,jsonb_build_object('signal','context','sign',1)),
(40,'titulo_presente','Título presente','ranking','Valoriza títulos úteis sem os tornar obrigatórios.',true,0.0150,jsonb_build_object('signal','title','sign',1)),
(41,'riqueza_textual','Riqueza textual','ranking','Mede contexto textual sem avaliar opinião.',true,0.0150,jsonb_build_object('signal','bodyRichness','sign',1)),
(42,'densidade_palavras','Densidade de palavras','ranking','Reconhece descrições com contexto suficiente.',true,0.0150,jsonb_build_object('signal','wordRichness','sign',1)),
(43,'hashtags_equilibradas','Hashtags equilibradas','discovery','Favorece etiquetas úteis e evita excesso.',true,0.0150,jsonb_build_object('signal','hashtagBalance','sign',1)),
(44,'afinidade_audio','Afinidade áudio','discovery','Dá sinal a publicações em formato áudio.',true,0.0150,jsonb_build_object('signal','audio','sign',1)),
(45,'afinidade_video','Afinidade vídeo','discovery','Dá sinal a publicações em formato vídeo.',true,0.0150,jsonb_build_object('signal','video','sign',1)),
(46,'afinidade_imagem','Afinidade imagem','discovery','Reconhece publicações visuais estáticas.',true,0.0150,jsonb_build_object('signal','image','sign',1)),
(47,'conteudo_musical','Conteúdo musical','discovery','Identifica faixas, música e áudio artístico.',true,0.0150,jsonb_build_object('signal','music','sign',1)),
(48,'perfil_artista','Perfil de artista','discovery','Aproxima conteúdo de perfis criativos.',true,0.0150,jsonb_build_object('signal','artist','sign',1)),
(49,'perfil_completo','Perfil completo','discovery','Usa campos públicos preenchidos pelo próprio criador.',true,0.0150,jsonb_build_object('signal','profile','sign',1)),
(50,'criador_verificado','Criador verificado','discovery','Considera o estado de verificação confirmado.',true,0.0150,jsonb_build_object('signal','verified','sign',1)),
(51,'criador_ativo','Criador activo','discovery','Favorece autores com actividade recente.',true,0.0150,jsonb_build_object('signal','creatorActivity','sign',1)),
(52,'talento_emergente','Talento emergente','discovery','Dá oportunidade proporcional a contas recentes e pequenas.',true,0.0150,jsonb_build_object('signal','emerging','sign',1)),
(53,'criador_pouco_exposto','Criador pouco exposto','discovery','Reduz a concentração nos perfis de maior audiência.',true,0.0150,jsonb_build_object('signal','underexposed','sign',1)),
(54,'rede_em_comum','Rede em comum','discovery','Usa ligações mútuas já existentes.',true,0.0150,jsonb_build_object('signal','network','sign',1)),
(55,'relacao_seguida','Relação seguida','ranking','Respeita a escolha explícita de seguir um autor.',true,0.0150,jsonb_build_object('signal','follows','sign',1)),
(56,'afinidade_generos','Afinidade de géneros','discovery','Compara géneros declarados por pessoa e artista.',true,0.0150,jsonb_build_object('signal','genre','sign',1)),
(57,'compatibilidade_competencias','Compatibilidade de competências','discovery','Cruza competências declaradas com oportunidades.',true,0.0150,jsonb_build_object('signal','skill','sign',1)),
(58,'relevancia_local','Relevância local','discovery','Usa apenas a localização escolhida no perfil e âmbito escolhido.',true,0.0150,jsonb_build_object('signal','local','sign',1)),
(59,'relevancia_regional','Relevância regional','discovery','Ajusta conteúdos ao âmbito regional seleccionado.',true,0.0150,jsonb_build_object('signal','regional','sign',1)),
(60,'relevancia_nacional','Relevância nacional','discovery','Considera o âmbito nacional quando seleccionado.',true,0.0150,jsonb_build_object('signal','national','sign',1)),
(61,'evento_proximo','Evento próximo','ranking','Dá prioridade moderada a eventos próximos.',true,0.0150,jsonb_build_object('signal','eventSoon','sign',1)),
(62,'janela_evento','Janela de evento','ranking','Mantém eventos futuros relevantes até à data.',true,0.0150,jsonb_build_object('signal','eventWindow','sign',1)),
(63,'momentum_hashtag','Momentum de hashtag','discovery','Combina densidade de hashtags na publicação e actualidade.',true,0.0150,jsonb_build_object('signal','tagMomentum','sign',1)),
(64,'novidade_pessoal','Novidade pessoal','discovery','Favorece conteúdo que a pessoa ainda não viu.',true,0.0150,jsonb_build_object('signal','unseen','sign',1)),
(65,'equilibrio_exploracao','Equilíbrio de exploração','ranking','Respeita a proporção de descoberta definida.',true,0.0150,jsonb_build_object('signal','exploration','sign',1)),
(66,'formato_guardado','Formato guardado','discovery','Usa formatos que a pessoa decidiu guardar.',true,0.0150,jsonb_build_object('signal','savedFormat','sign',1)),
(67,'diversidade_criadores','Diversidade de criadores','ranking','Evita sequências do mesmo autor.',true,0.0150,jsonb_build_object('signal','creatorDiversity','sign',1)),
(68,'popularidade_controlada','Popularidade controlada','ranking','Usa popularidade com saturação limitada.',true,0.0150,jsonb_build_object('signal','controlledPopularity','sign',1)),
(69,'qualidade_reacoes','Qualidade das reacções','ranking','Pondera reacções positivas sem premiar reacções negativas.',true,0.0150,jsonb_build_object('signal','positiveQuality','sign',1)),
(70,'sinal_apoio','Sinal de apoio','ranking','Reconhece a reacção Apoio.',true,0.0150,jsonb_build_object('signal','support','sign',1)),
(71,'sinal_afeto','Sinal de afecto','ranking','Reconhece a reacção Adoro.',true,0.0150,jsonb_build_object('signal','affection','sign',1)),
(72,'sinal_surpresa','Sinal de surpresa','ranking','Reconhece a reacção Uau.',true,0.0150,jsonb_build_object('signal','wow','sign',1)),
(73,'sinal_humor','Sinal de humor','ranking','Reconhece a reacção Haha sem sobrevalorizar polémica.',true,0.0150,jsonb_build_object('signal','humour','sign',1)),
(74,'sinal_tristeza','Sinal de tristeza','ranking','Evita transformar reacções de tristeza em prémio de alcance.',true,0.0150,jsonb_build_object('signal','sadness','sign',-1)),
(75,'sinergia_media_texto','Sinergia media e texto','ranking','Combina anexo com descrição contextual.',true,0.0150,jsonb_build_object('signal','mediaText','sign',1)),
(76,'sinergia_titulo_corpo','Sinergia título e corpo','ranking','Valoriza publicações com título e explicação.',true,0.0150,jsonb_build_object('signal','titleBody','sign',1)),
(77,'sinergia_texto_etiquetas','Texto e etiquetas','discovery','Liga hashtags ao contexto textual.',true,0.0150,jsonb_build_object('signal','textTags','sign',1)),
(78,'audio_por_genero','Áudio por género','discovery','Cruza áudio com género musical declarado.',true,0.0150,jsonb_build_object('signal','audioGenre','sign',1)),
(79,'video_com_contexto','Vídeo com contexto','ranking','Valoriza vídeo acompanhado de informação.',true,0.0150,jsonb_build_object('signal','videoContext','sign',1)),
(80,'musica_por_genero','Música por género','discovery','Combina conteúdo musical com afinidade artística.',true,0.0150,jsonb_build_object('signal','musicGenre','sign',1)),
(81,'portfolio_artistico','Portfólio artístico','discovery','Combina perfil preenchido e identidade criativa.',true,0.0150,jsonb_build_object('signal','portfolio','sign',1)),
(82,'disponibilidade_profissional','Disponibilidade profissional','discovery','Respeita a opção pública de disponibilidade.',true,0.0150,jsonb_build_object('signal','workReady','sign',1)),
(83,'prontidao_colaboracao','Prontidão para colaboração','discovery','Cruza competências e disponibilidade declarada.',true,0.0150,jsonb_build_object('signal','collaboration','sign',1)),
(84,'ligacao_comunidade','Ligação à comunidade','discovery','Combina ligações mútuas e âmbito escolhido.',true,0.0150,jsonb_build_object('signal','community','sign',1)),
(85,'artista_local','Artista local','discovery','Dá visibilidade a artistas da comunidade seleccionada.',true,0.0150,jsonb_build_object('signal','localArtist','sign',1)),
(86,'janela_novos_talentos','Janela de novos talentos','discovery','Reserva exposição inicial sem depender de seguidores.',true,0.0150,jsonb_build_object('signal','newTalent','sign',1)),
(87,'audiencia_pequena','Audiência pequena','discovery','Evita que o tamanho da audiência determine tudo.',true,0.0150,jsonb_build_object('signal','smallAudience','sign',1)),
(88,'criador_em_crescimento','Criador em crescimento','discovery','Combina pequena audiência e actividade recente.',true,0.0150,jsonb_build_object('signal','growingCreator','sign',1)),
(89,'actividade_recente','Actividade recente','discovery','Considera a actividade recente do criador.',true,0.0150,jsonb_build_object('signal','recentlyActive','sign',1)),
(90,'perfil_estavel','Perfil estável','discovery','Combina completude e verificação confirmada.',true,0.0150,jsonb_build_object('signal','stableProfile','sign',1)),
(91,'confianca_relacao','Confiança de relação','ranking','Usa seguir ou ligações mútuas, sem inferir intimidade.',true,0.0150,jsonb_build_object('signal','relationConfidence','sign',1)),
(92,'profundidade_rede','Profundidade da rede','discovery','Valoriza uma rede de ligações moderada.',true,0.0150,jsonb_build_object('signal','networkDepth','sign',1)),
(93,'penalizacao_repeticao','Penalização de repetição','ranking','Reduz a sequência do mesmo autor no feed.',true,0.0150,jsonb_build_object('signal','repeatPenalty','sign',1)),
(94,'penalizacao_saturacao','Penalização de saturação','ranking','Limita o domínio permanente de contas muito grandes.',true,0.0150,jsonb_build_object('signal','overexposurePenalty','sign',1)),
(95,'penalizacao_ja_visto','Penalização já visto','ranking','Evita repetir conteúdo já apresentado.',true,0.0150,jsonb_build_object('signal','seenPenalty','sign',1)),
(96,'penalizacao_sem_media','Penalização sem media','ranking','Sinaliza falta de anexo em formatos musicais ou vídeo.',true,0.0150,jsonb_build_object('signal','noMediaPenalty','sign',1)),
(97,'detalhe_publicacao','Detalhe da publicação','ranking','Mede contexto, título e media de forma simples.',true,0.0150,jsonb_build_object('signal','detail','sign',1)),
(98,'texto_conciso','Texto conciso','ranking','Favorece descrições com dimensão legível.',true,0.0150,jsonb_build_object('signal','concise','sign',1)),
(99,'densidade_contextual','Densidade contextual','ranking','Usa quantidade de palavras como sinal auxiliar.',true,0.0150,jsonb_build_object('signal','wordDensity','sign',1)),
(100,'excesso_hashtags','Excesso de hashtags','ranking','Reduz pontuação quando há etiquetas em excesso.',true,0.0150,jsonb_build_object('signal','tagOverflowPenalty','sign',1)),
(101,'link_sem_contexto','Link sem contexto','ranking','Desvaloriza links sem descrição ou media.',true,0.0150,jsonb_build_object('signal','linkOnlyPenalty','sign',1)),
(102,'ausencia_titulo','Ausência de título','ranking','Aplica apenas um pequeno ajuste por falta de título.',true,0.0150,jsonb_build_object('signal','noTitlePenalty','sign',1)),
(103,'ausencia_contexto','Ausência de contexto','ranking','Reduz conteúdo vazio sem penalizar opiniões.',true,0.0150,jsonb_build_object('signal','noContextPenalty','sign',1)),
(104,'audio_primeiro','Áudio primeiro','discovery','Dá sinal combinado a áudio e género compatível.',true,0.0150,jsonb_build_object('signal','audioFirst','sign',1)),
(105,'video_primeiro','Vídeo primeiro','discovery','Equilibra formato vídeo e actualidade.',true,0.0150,jsonb_build_object('signal','videoFirst','sign',1)),
(106,'imagem_primeiro','Imagem primeiro','discovery','Combina imagem com uma descrição mínima.',true,0.0150,jsonb_build_object('signal','imageFirst','sign',1)),
(107,'formato_misto','Formato misto','ranking','Valoriza publicação que junta texto e media.',true,0.0150,jsonb_build_object('signal','mixedMedia','sign',1)),
(108,'formato_preferido','Formato preferido','discovery','Respeita os formatos escolhidos pela pessoa.',true,0.0150,jsonb_build_object('signal','formatMatch','sign',1)),
(109,'musica_evento','Música e evento','discovery','Relaciona anúncios musicais com eventos e lançamentos.',true,0.0150,jsonb_build_object('signal','musicEvent','sign',1)),
(110,'tipo_oportunidade','Tipo oportunidade','discovery','Reconhece ofertas e parcerias relevantes.',true,0.0150,jsonb_build_object('signal','opportunityKind','sign',1)),
(111,'timing_evento','Timing do evento','ranking','Reduz a pontuação de eventos distantes.',true,0.0150,jsonb_build_object('signal','eventTiming','sign',1)),
(112,'tipo_evento','Tipo de evento','discovery','Dá sinal temporal a publicações classificadas como evento.',true,0.0150,jsonb_build_object('signal','eventType','sign',1)),
(113,'competencias_prontas','Competências prontas','discovery','Considera compatibilidade para trabalho ou parceria.',true,0.0150,jsonb_build_object('signal','skillsReady','sign',1)),
(114,'actividade_comentarios','Actividade de comentários','ranking','Usa volume moderado de comentários.',true,0.0150,jsonb_build_object('signal','commentActivity','sign',1)),
(115,'actividade_reacoes','Actividade de reacções','ranking','Usa volume de reacções sem o tornar absoluto.',true,0.0150,jsonb_build_object('signal','reactionActivity','sign',1)),
(116,'actividade_visualizacoes','Actividade de visualizações','ranking','Usa exposição como contexto, não como mérito isolado.',true,0.0150,jsonb_build_object('signal','viewActivity','sign',1)),
(117,'actividade_partilhas','Actividade de partilhas','ranking','Considera partilhas recebidas.',true,0.0150,jsonb_build_object('signal','shareActivity','sign',1)),
(118,'mistura_interacoes','Mistura de interacções','ranking','Considera diversidade de tipos de reacção.',true,0.0150,jsonb_build_object('signal','interactionMix','sign',1)),
(119,'profundidade_engajamento','Profundidade de envolvimento','ranking','Pondera comentários e partilhas acima de visualizações.',true,0.0150,jsonb_build_object('signal','engagementDepth','sign',1)),
(120,'impulso_inicial','Impulso inicial','ranking','Compara interacções com o tempo decorrido.',true,0.0150,jsonb_build_object('signal','earlyMomentum','sign',1)),
(121,'frescura_interacao','Frescura com interacção','ranking','Combina actualidade e resposta da comunidade.',true,0.0150,jsonb_build_object('signal','freshnessInteraction','sign',1)),
(122,'interesse_audiencia','Interesse da audiência','discovery','Combina afinidade e interacções positivas.',true,0.0150,jsonb_build_object('signal','audienceInterest','sign',1)),
(123,'descoberta_nicho','Descoberta de nicho','discovery','Ajuda temas menos saturados a serem descobertos.',true,0.0150,jsonb_build_object('signal','nicheDiscovery','sign',1)),
(124,'popularidade_tema','Popularidade do tema','discovery','Usa a quantidade de etiquetas presentes na publicação.',true,0.0150,jsonb_build_object('signal','topicPopularity','sign',1)),
(125,'densidade_hashtags','Densidade de hashtags','discovery','Mede etiquetas em relação ao tamanho do texto.',true,0.0150,jsonb_build_object('signal','hashtagDensity','sign',1)),
(126,'tema_claro','Tema claro','discovery','Usa título ou hashtag para identificar o assunto.',true,0.0150,jsonb_build_object('signal','clearTopic','sign',1)),
(127,'publicacao_completa','Publicação completa','ranking','Combina título, texto, media e hashtags.',true,0.0150,jsonb_build_object('signal','postCompleteness','sign',1)),
(128,'confianca_criador','Confiança do criador','discovery','Usa sinais públicos e verificáveis do perfil.',true,0.0150,jsonb_build_object('signal','creatorTrust','sign',1)),
(129,'encaixe_audiencia','Encaixe de audiência','discovery','Combina género, seguimento e formato guardado.',true,0.0150,jsonb_build_object('signal','audienceFit','sign',1)),
(130,'bonus_descoberta','Bónus de descoberta','discovery','Combina novidade e oportunidade para novos criadores.',true,0.0150,jsonb_build_object('signal','discoveryBonus','sign',1))
ON CONFLICT (slug) DO UPDATE SET
  algorithm_id = excluded.algorithm_id,
  name = excluded.name,
  category = excluded.category,
  purpose = excluded.purpose,
  enabled = excluded.enabled,
  weight = excluded.weight,
  config = excluded.config,
  updated_at = now();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION social_ai_100_signals(p_features jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  age_hours numeric := greatest(0, clls_feature_num(p_features, 'ageHours', 0));
  body_length numeric := greatest(0, clls_feature_num(p_features, 'bodyLength', char_length(btrim(coalesce(p_features ->> 'body', '')))));
  word_count numeric := greatest(0, clls_feature_num(p_features, 'wordCount', 0));
  hashtag_count numeric := greatest(0, clls_feature_num(p_features, 'hashtagCount', 0));
  reaction_count numeric := greatest(0, clls_feature_num(p_features, 'reactionCount', 0));
  comment_count numeric := greatest(0, clls_feature_num(p_features, 'commentCount', 0));
  view_count numeric := greatest(0, clls_feature_num(p_features, 'viewCount', 0));
  repost_count numeric := greatest(0, clls_feature_num(p_features, 'repostCount', 0));
  followers numeric := greatest(0, clls_feature_num(p_features, 'followers', 0));
  account_age numeric := greatest(0, clls_feature_num(p_features, 'accountAgeDays', 365));
  inactive_days numeric := greatest(0, clls_feature_num(p_features, 'creatorInactiveDays', 365));
  mutual_follows numeric := greatest(0, clls_feature_num(p_features, 'mutualFollows', 0));
  repeats numeric := greatest(0, clls_feature_num(p_features, 'postsByAuthorInFeed', 0));
  event_hours numeric := clls_feature_num(p_features, 'eventHours', 1000000);
  tag_age numeric := greatest(0, clls_feature_num(p_features, 'tagAgeHours', age_hours));
  tag_posts numeric := greatest(0, clls_feature_num(p_features, 'tagPostCount', hashtag_count));
  reactions jsonb := CASE WHEN jsonb_typeof(p_features -> 'reactions') = 'object' THEN p_features -> 'reactions' ELSE '{}'::jsonb END;
  reaction_total numeric;
  positive_reactions numeric;
  interaction_kinds numeric;
  engagement numeric;
  popularity numeric;
  views_scale numeric;
  fresh6 numeric;
  fresh24 numeric;
  fresh7d numeric;
  comment_depth numeric;
  reaction_rate numeric;
  engagement_efficiency numeric;
  share_rate numeric;
  dialog_ratio numeric;
  title_present boolean;
  body_present boolean;
  has_media boolean;
  has_link boolean;
  has_text boolean;
  has_title boolean;
  is_music boolean;
  is_artist boolean;
  is_event boolean;
  is_local boolean;
  is_same_location boolean;
  scope_text text;
  kind_text text;
  media_text text;
  account_type text;
  genre_affinity numeric;
  skill_affinity numeric;
  profile_score numeric;
  creator_activity numeric;
  emerging numeric;
  new_talent numeric;
  event_soon numeric;
  event_window numeric;
  tag_momentum numeric;
  positive_quality numeric;
  has_format_match boolean;
  audio_score numeric;
  video_score numeric;
  image_score numeric;
BEGIN
  reactions := CASE WHEN jsonb_typeof(p_features -> 'reactions') = 'object' THEN p_features -> 'reactions' ELSE '{}'::jsonb END;
  reaction_total := greatest(1, reaction_count);
  positive_reactions :=
      clls_feature_num(reactions, 'gostei', 0)
    + clls_feature_num(reactions, 'adoro', 0)
    + clls_feature_num(reactions, 'apoio', 0)
    + clls_feature_num(reactions, 'haha', 0)
    + clls_feature_num(reactions, 'uau', 0);
  interaction_kinds :=
      (CASE WHEN clls_feature_num(reactions, 'gostei', 0) > 0 THEN 1 ELSE 0 END)
    + (CASE WHEN clls_feature_num(reactions, 'adoro', 0) > 0 THEN 1 ELSE 0 END)
    + (CASE WHEN clls_feature_num(reactions, 'apoio', 0) > 0 THEN 1 ELSE 0 END)
    + (CASE WHEN clls_feature_num(reactions, 'haha', 0) > 0 THEN 1 ELSE 0 END)
    + (CASE WHEN clls_feature_num(reactions, 'uau', 0) > 0 THEN 1 ELSE 0 END)
    + (CASE WHEN clls_feature_num(reactions, 'triste', 0) > 0 THEN 1 ELSE 0 END);
  engagement := reaction_count + comment_count * 2 + repost_count * 3;
  popularity := least(1, ln(engagement + 1) / ln(101::numeric));
  views_scale := least(1, ln(view_count + 1) / ln(101::numeric));
  fresh6 := 1 / (1 + age_hours / 6);
  fresh24 := 1 / (1 + age_hours / 24);
  fresh7d := 1 / (1 + age_hours / 168);
  comment_depth := least(1, comment_count / (comment_count + reaction_count + 1));
  reaction_rate := least(1, reaction_count / (view_count + 1));
  engagement_efficiency := least(1, engagement / (view_count + 10));
  share_rate := least(1, repost_count * 3 / (view_count + 10));
  dialog_ratio := least(1, comment_count / (reaction_count + 1));
  body_present := body_length > 0;
  title_present := clls_feature_bool(p_features, 'hasTitle') OR nullif(btrim(coalesce(p_features ->> 'title', '')), '') IS NOT NULL;
  has_title := title_present;
  has_text := body_present;
  has_media := clls_feature_bool(p_features, 'hasMedia');
  has_link := clls_feature_bool(p_features, 'hasLink');
  kind_text := lower(coalesce(p_features ->> 'kind', ''));
  media_text := lower(coalesce(p_features ->> 'mediaKind', ''));
  account_type := lower(coalesce(p_features ->> 'accountType', ''));
  scope_text := lower(coalesce(p_features ->> 'viewerScope', 'global'));
  is_music := kind_text IN ('musica','música','faixa','album','álbum','single','audio','áudio') OR media_text = 'audio';
  is_artist := account_type IN ('musico','músico','beatmaker','produtora','criador','criador_de_conteudo');
  is_event := kind_text IN ('evento','anuncio','anúncio','oportunidade','parceria');
  is_same_location := clls_feature_bool(p_features, 'sameLocation');
  is_local := is_same_location AND scope_text <> 'global';
  genre_affinity := clls_feature_overlap(p_features, 'viewerGenres', 'postGenres');
  skill_affinity := clls_feature_overlap(p_features, 'creatorSkills', 'opportunitySkills');
  profile_score := least(1, greatest(0, clls_feature_num(p_features, 'profileCompleteness', 0) / 100));
  creator_activity := exp(-inactive_days / 30);
  emerging := 1 / (1 + followers / 250);
  new_talent := 1 / (1 + account_age / 60);
  event_window := CASE WHEN event_hours < 0 THEN 0 ELSE 1 / (1 + event_hours / 168) END;
  event_soon := CASE WHEN event_hours < 0 THEN 0 ELSE 1 / (1 + event_hours / 48) END;
  tag_momentum := least(1, (ln(tag_posts + 1) / ln(21::numeric)) / (1 + tag_age / 168));
  positive_quality := least(1, positive_reactions / reaction_total);
  has_format_match := CASE WHEN jsonb_typeof(p_features -> 'preferredKinds') = 'array'
    THEN (p_features -> 'preferredKinds') ? coalesce(nullif(media_text,''), kind_text) ELSE false END;
  audio_score := CASE WHEN media_text = 'audio' THEN 1 ELSE 0 END;
  video_score := CASE WHEN media_text = 'video' OR kind_text = 'video' THEN 1 ELSE 0 END;
  image_score := CASE WHEN media_text = 'image' THEN 1 ELSE 0 END;

  RETURN
    jsonb_build_object(
      'fresh6',
      fresh6,
      'fresh24',
      fresh24,
      'fresh7d',
      fresh7d,
      'commentDepth',
      comment_depth,
      'reactionRate',
      reaction_rate,
      'engagementEfficiency',
      engagement_efficiency,
      'shareRate',
      share_rate,
      'dialog',
      dialog_ratio,
      'context',
      least(1, (CASE WHEN has_text THEN 0.55 ELSE 0 END) + (CASE WHEN has_title THEN 0.2 ELSE 0 END) + (CASE WHEN has_media THEN 0.25 ELSE 0 END)),
      'title',
      CASE WHEN has_title THEN 1 ELSE 0 END,
      'bodyRichness',
      least(1, body_length / 240),
      'wordRichness',
      least(1, word_count / 45),
      'hashtagBalance',
      least(1, hashtag_count / 3) * (CASE WHEN hashtag_count > 6 THEN 0.35 ELSE 1 END),
      'audio',
      audio_score,
      'video',
      video_score,
      'image',
      image_score,
      'music',
      CASE WHEN is_music THEN 1 ELSE 0 END,
      'artist',
      CASE WHEN is_artist THEN 1 ELSE 0 END,
      'profile',
      profile_score,
      'verified',
      CASE WHEN clls_feature_bool(p_features, 'verified') THEN 1 ELSE 0 END,
      'creatorActivity',
      creator_activity,
      'emerging',
      emerging,
      'underexposed',
      1 / (1 + followers / 500),
      'network',
      least(1, ln(mutual_follows + 1) / ln(11::numeric)),
      'follows',
      CASE WHEN clls_feature_bool(p_features, 'followsAuthor') THEN 1 ELSE 0 END,
      'genre',
      genre_affinity,
      'skill',
      skill_affinity,
      'local',
      CASE WHEN is_local THEN 1 ELSE 0 END,
      'regional',
      CASE WHEN scope_text = 'regional' AND is_local THEN 1 ELSE 0 END,
      'national',
      CASE WHEN scope_text = 'national' THEN 1 ELSE 0 END,
      'eventSoon',
      event_soon,
      'eventWindow',
      event_window,
      'tagMomentum',
      tag_momentum,
      'unseen',
      CASE WHEN clls_feature_bool(p_features, 'viewerAlreadySaw') THEN 0 ELSE 1 END,
      'exploration',
      least(1, greatest(0, clls_feature_num(p_features, 'explorationRatio', 0.35))),
      'savedFormat',
      CASE WHEN clls_feature_bool(p_features, 'viewerSavedKind') THEN 1 ELSE 0 END,
      'creatorDiversity',
      1 / (1 + repeats),
      'controlledPopularity',
      popularity * (1 - 0.35 * views_scale),
      'positiveQuality',
      positive_quality,
      'support',
      least(1, clls_feature_num(reactions, 'apoio', 0) / reaction_total)
    )
    ||
    jsonb_build_object(
      'affection',
      least(1, clls_feature_num(reactions, 'adoro', 0) / reaction_total),
      'wow',
      least(1, clls_feature_num(reactions, 'uau', 0) / reaction_total),
      'humour',
      least(1, clls_feature_num(reactions, 'haha', 0) / reaction_total),
      'sadness',
      least(1, clls_feature_num(reactions, 'triste', 0) / reaction_total),
      'mediaText',
      CASE WHEN has_media AND body_length >= 60 THEN 1 WHEN has_media AND has_text THEN 0.65 ELSE 0 END,
      'titleBody',
      CASE WHEN has_title AND body_length >= 60 THEN 1 WHEN has_title AND has_text THEN 0.65 ELSE 0 END,
      'textTags',
      CASE WHEN has_text AND hashtag_count > 0 THEN least(1, hashtag_count / 3) ELSE 0 END,
      'audioGenre',
      audio_score * genre_affinity,
      'videoContext',
      video_score * (CASE WHEN has_text THEN 1 ELSE 0.5 END),
      'musicGenre',
      (CASE WHEN is_music THEN 1 ELSE 0 END) * genre_affinity,
      'portfolio',
      profile_score * (CASE WHEN is_artist THEN 1 ELSE 0 END),
      'workReady',
      CASE WHEN clls_feature_bool(p_features, 'openToWork') THEN 1 ELSE 0 END,
      'collaboration',
      skill_affinity * (CASE WHEN clls_feature_bool(p_features, 'openToWork') THEN 1 ELSE 0 END),
      'community',
      least(1, mutual_follows / 5) * (CASE WHEN is_local OR is_same_location THEN 1 ELSE 0 END),
      'localArtist',
      CASE WHEN is_local AND is_artist THEN 1 ELSE 0 END,
      'newTalent',
      new_talent * emerging,
      'smallAudience',
      1 / (1 + followers / 1000),
      'growingCreator',
      emerging * creator_activity,
      'recentlyActive',
      creator_activity,
      'stableProfile',
      profile_score * (CASE WHEN clls_feature_bool(p_features, 'verified') THEN 1 ELSE 0.6 END),
      'relationConfidence',
      CASE WHEN clls_feature_bool(p_features, 'followsAuthor') THEN 1 ELSE least(1, mutual_follows / 5) END,
      'networkDepth',
      least(1, ln(mutual_follows + 1) / ln(21::numeric)),
      'repeatPenalty',
      -least(1, repeats / 3),
      'overexposurePenalty',
      -least(1, followers / 5000),
      'seenPenalty',
      CASE WHEN clls_feature_bool(p_features, 'viewerAlreadySaw') THEN -0.8 ELSE 0 END,
      'noMediaPenalty',
      CASE WHEN NOT has_media AND (is_music OR video_score = 1) THEN -0.6 ELSE 0 END,
      'detail',
      least(1, (body_length / 180) * 0.7 + (CASE WHEN has_title THEN 0.15 ELSE 0 END) + (CASE WHEN has_media THEN 0.15 ELSE 0 END)),
      'concise',
      CASE WHEN body_length > 0 THEN least(1, greatest(0, 1 - abs(body_length - 140) / 300)) ELSE 0 END,
      'wordDensity',
      least(1, word_count / 30),
      'tagOverflowPenalty',
      CASE WHEN hashtag_count > 6 THEN -least(1, (hashtag_count - 6) / 8) ELSE 0 END,
      'linkOnlyPenalty',
      CASE WHEN has_link AND body_length < 40 AND NOT has_media THEN -0.7 ELSE 0 END,
      'noTitlePenalty',
      CASE WHEN NOT has_title THEN -0.15 ELSE 0 END,
      'noContextPenalty',
      CASE WHEN NOT has_text AND NOT has_media THEN -0.5 ELSE 0 END,
      'audioFirst',
      audio_score * (0.5 + genre_affinity * 0.5),
      'videoFirst',
      video_score * (0.5 + fresh24 * 0.5),
      'imageFirst',
      image_score * (0.5 + (CASE WHEN has_text THEN 0.5 ELSE 0 END)),
      'mixedMedia',
      CASE WHEN has_media AND has_text THEN 1 ELSE 0 END,
      'formatMatch',
      CASE WHEN has_format_match THEN 1 ELSE 0 END,
      'musicEvent',
      CASE WHEN is_event AND (is_music OR kind_text = 'evento') THEN 1 ELSE 0 END,
      'opportunityKind',
      CASE WHEN kind_text IN ('oportunidade','parceria') THEN 1 ELSE 0 END
    )
    ||
    jsonb_build_object(
      'eventTiming',
      CASE WHEN is_event THEN event_window ELSE 0 END,
      'eventType',
      CASE WHEN kind_text = 'evento' THEN event_soon ELSE 0 END,
      'skillsReady',
      skill_affinity * (CASE WHEN clls_feature_bool(p_features, 'openToWork') THEN 1 ELSE 0.5 END),
      'commentActivity',
      least(1, ln(comment_count + 1) / ln(31::numeric)),
      'reactionActivity',
      least(1, ln(reaction_count + 1) / ln(51::numeric)),
      'viewActivity',
      views_scale,
      'shareActivity',
      least(1, ln(repost_count + 1) / ln(11::numeric)),
      'interactionMix',
      interaction_kinds / 6,
      'engagementDepth',
      (comment_count * 2 + repost_count * 3) / (reaction_count + comment_count * 2 + repost_count * 3 + 1),
      'earlyMomentum',
      least(1, (engagement / (age_hours + 1)) / 10),
      'freshnessInteraction',
      fresh24 * popularity,
      'audienceInterest',
      least(1, 0.55 * genre_affinity + 0.25 * (CASE WHEN clls_feature_bool(p_features, 'followsAuthor') THEN 1 ELSE 0 END) + 0.2 * positive_quality),
      'nicheDiscovery',
      least(1, (1 / (1 + tag_posts / 8)) * (CASE WHEN clls_feature_bool(p_features, 'viewerAlreadySaw') THEN 0 ELSE 1 END)),
      'topicPopularity',
      least(1, ln(tag_posts + 1) / ln(21::numeric)),
      'hashtagDensity',
      least(1, hashtag_count / greatest(1, word_count / 8)),
      'clearTopic',
      CASE WHEN has_title OR hashtag_count > 0 THEN 1 ELSE 0 END,
      'postCompleteness',
      least(1, (CASE WHEN has_title THEN 0.2 ELSE 0 END) + (CASE WHEN has_text THEN 0.35 ELSE 0 END) + (CASE WHEN has_media THEN 0.3 ELSE 0 END) + (CASE WHEN hashtag_count > 0 THEN 0.15 ELSE 0 END)),
      'creatorTrust',
      least(1, 0.6 * profile_score + 0.4 * (CASE WHEN clls_feature_bool(p_features, 'verified') THEN 1 ELSE 0 END)),
      'audienceFit',
      least(1, 0.7 * genre_affinity + 0.2 * (CASE WHEN clls_feature_bool(p_features, 'followsAuthor') THEN 1 ELSE 0 END) + 0.1 * (CASE WHEN clls_feature_bool(p_features, 'viewerSavedKind') THEN 1 ELSE 0 END)),
      'discoveryBonus',
      least(1, 0.55 * (CASE WHEN clls_feature_bool(p_features, 'viewerAlreadySaw') THEN 0 ELSE 1 END) + 0.25 * new_talent + 0.2 * emerging)
    )
  ;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION social_ai_100_score(p_algorithm text, p_features jsonb)
RETURNS numeric LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v_signals jsonb := social_ai_100_signals(p_features);
BEGIN
  CASE lower(p_algorithm)
    WHEN 'frescor_seis_horas' THEN RETURN coalesce((v_signals ->> 'fresh6')::numeric, 0);
    WHEN 'frescor_diario' THEN RETURN coalesce((v_signals ->> 'fresh24')::numeric, 0);
    WHEN 'cauda_longa' THEN RETURN coalesce((v_signals ->> 'fresh7d')::numeric, 0);
    WHEN 'conversa_profunda' THEN RETURN coalesce((v_signals ->> 'commentDepth')::numeric, 0);
    WHEN 'conversao_reacoes' THEN RETURN coalesce((v_signals ->> 'reactionRate')::numeric, 0);
    WHEN 'eficiencia_interacao' THEN RETURN coalesce((v_signals ->> 'engagementEfficiency')::numeric, 0);
    WHEN 'partilha_natural' THEN RETURN coalesce((v_signals ->> 'shareRate')::numeric, 0);
    WHEN 'dialogo_comunidade' THEN RETURN coalesce((v_signals ->> 'dialog')::numeric, 0);
    WHEN 'contexto_completo' THEN RETURN coalesce((v_signals ->> 'context')::numeric, 0);
    WHEN 'titulo_presente' THEN RETURN coalesce((v_signals ->> 'title')::numeric, 0);
    WHEN 'riqueza_textual' THEN RETURN coalesce((v_signals ->> 'bodyRichness')::numeric, 0);
    WHEN 'densidade_palavras' THEN RETURN coalesce((v_signals ->> 'wordRichness')::numeric, 0);
    WHEN 'hashtags_equilibradas' THEN RETURN coalesce((v_signals ->> 'hashtagBalance')::numeric, 0);
    WHEN 'afinidade_audio' THEN RETURN coalesce((v_signals ->> 'audio')::numeric, 0);
    WHEN 'afinidade_video' THEN RETURN coalesce((v_signals ->> 'video')::numeric, 0);
    WHEN 'afinidade_imagem' THEN RETURN coalesce((v_signals ->> 'image')::numeric, 0);
    WHEN 'conteudo_musical' THEN RETURN coalesce((v_signals ->> 'music')::numeric, 0);
    WHEN 'perfil_artista' THEN RETURN coalesce((v_signals ->> 'artist')::numeric, 0);
    WHEN 'perfil_completo' THEN RETURN coalesce((v_signals ->> 'profile')::numeric, 0);
    WHEN 'criador_verificado' THEN RETURN coalesce((v_signals ->> 'verified')::numeric, 0);
    WHEN 'criador_ativo' THEN RETURN coalesce((v_signals ->> 'creatorActivity')::numeric, 0);
    WHEN 'talento_emergente' THEN RETURN coalesce((v_signals ->> 'emerging')::numeric, 0);
    WHEN 'criador_pouco_exposto' THEN RETURN coalesce((v_signals ->> 'underexposed')::numeric, 0);
    WHEN 'rede_em_comum' THEN RETURN coalesce((v_signals ->> 'network')::numeric, 0);
    WHEN 'relacao_seguida' THEN RETURN coalesce((v_signals ->> 'follows')::numeric, 0);
    WHEN 'afinidade_generos' THEN RETURN coalesce((v_signals ->> 'genre')::numeric, 0);
    WHEN 'compatibilidade_competencias' THEN RETURN coalesce((v_signals ->> 'skill')::numeric, 0);
    WHEN 'relevancia_local' THEN RETURN coalesce((v_signals ->> 'local')::numeric, 0);
    WHEN 'relevancia_regional' THEN RETURN coalesce((v_signals ->> 'regional')::numeric, 0);
    WHEN 'relevancia_nacional' THEN RETURN coalesce((v_signals ->> 'national')::numeric, 0);
    WHEN 'evento_proximo' THEN RETURN coalesce((v_signals ->> 'eventSoon')::numeric, 0);
    WHEN 'janela_evento' THEN RETURN coalesce((v_signals ->> 'eventWindow')::numeric, 0);
    WHEN 'momentum_hashtag' THEN RETURN coalesce((v_signals ->> 'tagMomentum')::numeric, 0);
    WHEN 'novidade_pessoal' THEN RETURN coalesce((v_signals ->> 'unseen')::numeric, 0);
    WHEN 'equilibrio_exploracao' THEN RETURN coalesce((v_signals ->> 'exploration')::numeric, 0);
    WHEN 'formato_guardado' THEN RETURN coalesce((v_signals ->> 'savedFormat')::numeric, 0);
    WHEN 'diversidade_criadores' THEN RETURN coalesce((v_signals ->> 'creatorDiversity')::numeric, 0);
    WHEN 'popularidade_controlada' THEN RETURN coalesce((v_signals ->> 'controlledPopularity')::numeric, 0);
    WHEN 'qualidade_reacoes' THEN RETURN coalesce((v_signals ->> 'positiveQuality')::numeric, 0);
    WHEN 'sinal_apoio' THEN RETURN coalesce((v_signals ->> 'support')::numeric, 0);
    WHEN 'sinal_afeto' THEN RETURN coalesce((v_signals ->> 'affection')::numeric, 0);
    WHEN 'sinal_surpresa' THEN RETURN coalesce((v_signals ->> 'wow')::numeric, 0);
    WHEN 'sinal_humor' THEN RETURN coalesce((v_signals ->> 'humour')::numeric, 0);
    WHEN 'sinal_tristeza' THEN RETURN -coalesce((v_signals ->> 'sadness')::numeric, 0);
    WHEN 'sinergia_media_texto' THEN RETURN coalesce((v_signals ->> 'mediaText')::numeric, 0);
    WHEN 'sinergia_titulo_corpo' THEN RETURN coalesce((v_signals ->> 'titleBody')::numeric, 0);
    WHEN 'sinergia_texto_etiquetas' THEN RETURN coalesce((v_signals ->> 'textTags')::numeric, 0);
    WHEN 'audio_por_genero' THEN RETURN coalesce((v_signals ->> 'audioGenre')::numeric, 0);
    WHEN 'video_com_contexto' THEN RETURN coalesce((v_signals ->> 'videoContext')::numeric, 0);
    WHEN 'musica_por_genero' THEN RETURN coalesce((v_signals ->> 'musicGenre')::numeric, 0);
    WHEN 'portfolio_artistico' THEN RETURN coalesce((v_signals ->> 'portfolio')::numeric, 0);
    WHEN 'disponibilidade_profissional' THEN RETURN coalesce((v_signals ->> 'workReady')::numeric, 0);
    WHEN 'prontidao_colaboracao' THEN RETURN coalesce((v_signals ->> 'collaboration')::numeric, 0);
    WHEN 'ligacao_comunidade' THEN RETURN coalesce((v_signals ->> 'community')::numeric, 0);
    WHEN 'artista_local' THEN RETURN coalesce((v_signals ->> 'localArtist')::numeric, 0);
    WHEN 'janela_novos_talentos' THEN RETURN coalesce((v_signals ->> 'newTalent')::numeric, 0);
    WHEN 'audiencia_pequena' THEN RETURN coalesce((v_signals ->> 'smallAudience')::numeric, 0);
    WHEN 'criador_em_crescimento' THEN RETURN coalesce((v_signals ->> 'growingCreator')::numeric, 0);
    WHEN 'actividade_recente' THEN RETURN coalesce((v_signals ->> 'recentlyActive')::numeric, 0);
    WHEN 'perfil_estavel' THEN RETURN coalesce((v_signals ->> 'stableProfile')::numeric, 0);
    WHEN 'confianca_relacao' THEN RETURN coalesce((v_signals ->> 'relationConfidence')::numeric, 0);
    WHEN 'profundidade_rede' THEN RETURN coalesce((v_signals ->> 'networkDepth')::numeric, 0);
    WHEN 'penalizacao_repeticao' THEN RETURN coalesce((v_signals ->> 'repeatPenalty')::numeric, 0);
    WHEN 'penalizacao_saturacao' THEN RETURN coalesce((v_signals ->> 'overexposurePenalty')::numeric, 0);
    WHEN 'penalizacao_ja_visto' THEN RETURN coalesce((v_signals ->> 'seenPenalty')::numeric, 0);
    WHEN 'penalizacao_sem_media' THEN RETURN coalesce((v_signals ->> 'noMediaPenalty')::numeric, 0);
    WHEN 'detalhe_publicacao' THEN RETURN coalesce((v_signals ->> 'detail')::numeric, 0);
    WHEN 'texto_conciso' THEN RETURN coalesce((v_signals ->> 'concise')::numeric, 0);
    WHEN 'densidade_contextual' THEN RETURN coalesce((v_signals ->> 'wordDensity')::numeric, 0);
    WHEN 'excesso_hashtags' THEN RETURN coalesce((v_signals ->> 'tagOverflowPenalty')::numeric, 0);
    WHEN 'link_sem_contexto' THEN RETURN coalesce((v_signals ->> 'linkOnlyPenalty')::numeric, 0);
    WHEN 'ausencia_titulo' THEN RETURN coalesce((v_signals ->> 'noTitlePenalty')::numeric, 0);
    WHEN 'ausencia_contexto' THEN RETURN coalesce((v_signals ->> 'noContextPenalty')::numeric, 0);
    WHEN 'audio_primeiro' THEN RETURN coalesce((v_signals ->> 'audioFirst')::numeric, 0);
    WHEN 'video_primeiro' THEN RETURN coalesce((v_signals ->> 'videoFirst')::numeric, 0);
    WHEN 'imagem_primeiro' THEN RETURN coalesce((v_signals ->> 'imageFirst')::numeric, 0);
    WHEN 'formato_misto' THEN RETURN coalesce((v_signals ->> 'mixedMedia')::numeric, 0);
    WHEN 'formato_preferido' THEN RETURN coalesce((v_signals ->> 'formatMatch')::numeric, 0);
    WHEN 'musica_evento' THEN RETURN coalesce((v_signals ->> 'musicEvent')::numeric, 0);
    WHEN 'tipo_oportunidade' THEN RETURN coalesce((v_signals ->> 'opportunityKind')::numeric, 0);
    WHEN 'timing_evento' THEN RETURN coalesce((v_signals ->> 'eventTiming')::numeric, 0);
    WHEN 'tipo_evento' THEN RETURN coalesce((v_signals ->> 'eventType')::numeric, 0);
    WHEN 'competencias_prontas' THEN RETURN coalesce((v_signals ->> 'skillsReady')::numeric, 0);
    WHEN 'actividade_comentarios' THEN RETURN coalesce((v_signals ->> 'commentActivity')::numeric, 0);
    WHEN 'actividade_reacoes' THEN RETURN coalesce((v_signals ->> 'reactionActivity')::numeric, 0);
    WHEN 'actividade_visualizacoes' THEN RETURN coalesce((v_signals ->> 'viewActivity')::numeric, 0);
    WHEN 'actividade_partilhas' THEN RETURN coalesce((v_signals ->> 'shareActivity')::numeric, 0);
    WHEN 'mistura_interacoes' THEN RETURN coalesce((v_signals ->> 'interactionMix')::numeric, 0);
    WHEN 'profundidade_engajamento' THEN RETURN coalesce((v_signals ->> 'engagementDepth')::numeric, 0);
    WHEN 'impulso_inicial' THEN RETURN coalesce((v_signals ->> 'earlyMomentum')::numeric, 0);
    WHEN 'frescura_interacao' THEN RETURN coalesce((v_signals ->> 'freshnessInteraction')::numeric, 0);
    WHEN 'interesse_audiencia' THEN RETURN coalesce((v_signals ->> 'audienceInterest')::numeric, 0);
    WHEN 'descoberta_nicho' THEN RETURN coalesce((v_signals ->> 'nicheDiscovery')::numeric, 0);
    WHEN 'popularidade_tema' THEN RETURN coalesce((v_signals ->> 'topicPopularity')::numeric, 0);
    WHEN 'densidade_hashtags' THEN RETURN coalesce((v_signals ->> 'hashtagDensity')::numeric, 0);
    WHEN 'tema_claro' THEN RETURN coalesce((v_signals ->> 'clearTopic')::numeric, 0);
    WHEN 'publicacao_completa' THEN RETURN coalesce((v_signals ->> 'postCompleteness')::numeric, 0);
    WHEN 'confianca_criador' THEN RETURN coalesce((v_signals ->> 'creatorTrust')::numeric, 0);
    WHEN 'encaixe_audiencia' THEN RETURN coalesce((v_signals ->> 'audienceFit')::numeric, 0);
    WHEN 'bonus_descoberta' THEN RETURN coalesce((v_signals ->> 'discoveryBonus')::numeric, 0);
    ELSE RETURN 0;
  END CASE;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION social_feed_rank(p_features jsonb)
RETURNS numeric LANGUAGE sql STABLE AS $fn$
  WITH ai_signals AS MATERIALIZED (
    SELECT social_ai_100_signals(p_features) AS signals
  )
  SELECT coalesce(sum(
    c.weight * CASE
      WHEN c.algorithm_id BETWEEN 31 AND 130 THEN
        coalesce((s.signals ->> (c.config ->> 'signal'))::numeric, 0)
        * coalesce((c.config ->> 'sign')::numeric, 1)
      ELSE social_algorithm_score(c.slug, p_features)
    END
  ), 0)::numeric
  FROM social_algorithm_catalog c
  CROSS JOIN ai_signals s
  WHERE c.enabled = true
    AND c.category IN ('ranking', 'discovery');
$fn$;
