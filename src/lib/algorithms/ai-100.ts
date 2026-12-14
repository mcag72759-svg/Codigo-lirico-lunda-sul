/**
 * 100 algoritmos adicionais do Código Lírico Lunda Sul.
 *
 * Inteligência algorítmica determinística: utiliza sinais reais já disponíveis
 * na aplicação, sem perfis sensíveis, GPS oculto, decisões opacas ou APIs pagas.
 * Cada saída é normalizada para [-1, 1] e tem peso baixo no ranking combinado.
 */

export type AI100Input = {
  createdAt: Date | number;
  now?: Date | number;
  title?: string | null;
  body?: string;
  kind?: string;
  mediaKind?: string | null;
  hasMedia?: boolean;
  hasLink?: boolean;
  reactions?: Partial<Record<"gostei" | "adoro" | "apoio" | "haha" | "uau" | "triste", number>>;
  reactionCount?: number;
  commentCount?: number;
  viewCount?: number;
  repostCount?: number;
  followsAuthor?: boolean;
  viewerAlreadySaw?: boolean;
  viewerSavedKind?: boolean;
  viewerGenres?: string[];
  postGenres?: string[];
  preferredKinds?: string[];
  profileCompleteness?: number;
  verified?: boolean;
  followers?: number;
  accountAgeDays?: number;
  creatorInactiveDays?: number;
  accountType?: string;
  sameLocation?: boolean;
  viewerScope?: "local" | "regional" | "national" | "global";
  eventHours?: number | null;
  mutualFollows?: number;
  openToWork?: boolean;
  opportunitySkills?: string[];
  creatorSkills?: string[];
  postsByAuthorInFeed?: number;
  tagPostCount?: number;
  tagAgeHours?: number;
  hashtagCount?: number;
  wordCount?: number;
  bodyLength?: number;
  hasTitle?: boolean;
  explorationRatio?: number;
};

type Signals = {
  fresh6: number; fresh24: number; fresh7d: number;
  commentDepth: number; reactionRate: number; engagementEfficiency: number;
  shareRate: number; dialog: number; context: number; title: number;
  bodyRichness: number; wordRichness: number; hashtagBalance: number;
  audio: number; video: number; image: number; music: number; artist: number;
  profile: number; verified: number; creatorActivity: number; emerging: number;
  underexposed: number; network: number; follows: number; genre: number;
  skill: number; local: number; regional: number; national: number;
  eventSoon: number; eventWindow: number; tagMomentum: number; unseen: number;
  exploration: number; savedFormat: number; creatorDiversity: number;
  controlledPopularity: number; positiveQuality: number; support: number;
  affection: number; wow: number; humour: number; sadness: number;
  mediaText: number; titleBody: number; textTags: number; audioGenre: number;
  videoContext: number; musicGenre: number; portfolio: number;
  workReady: number; collaboration: number; community: number;
  localArtist: number; newTalent: number; smallAudience: number;
  growingCreator: number; recentlyActive: number; stableProfile: number;
  relationConfidence: number; networkDepth: number; repeatPenalty: number;
  overexposurePenalty: number; seenPenalty: number; noMediaPenalty: number;
  detail: number; concise: number; wordDensity: number; tagOverflowPenalty: number;
  linkOnlyPenalty: number; noTitlePenalty: number; noContextPenalty: number;
  audioFirst: number; videoFirst: number; imageFirst: number; mixedMedia: number;
  artistCategory: number; formatMatch: number; musicEvent: number; opportunityKind: number;
  eventTiming: number; eventType: number; skillsReady: number; commentActivity: number;
  reactionActivity: number; viewActivity: number; shareActivity: number;
  interactionMix: number; engagementDepth: number; earlyMomentum: number;
  freshnessInteraction: number; audienceInterest: number; nicheDiscovery: number;
  topicPopularity: number; hashtagDensity: number; clearTopic: number;
  postCompleteness: number; creatorTrust: number; audienceFit: number; discoveryBonus: number;
};

type AlgorithmDefinition = {
  slug: string;
  name: string;
  purpose: string;
  mode: "ranking" | "discovery";
  score: (s: Signals) => number;
};

const clamp = (value: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
const signed = (value: number): number => Math.min(1, Math.max(-1, Number.isFinite(value) ? value : 0));
const dateMs = (value: Date | number): number => value instanceof Date ? value.getTime() : value;
const overlap = (left: string[] = [], right: string[] = []): number => {
  const a = new Set(left.map((value) => value.trim().toLocaleLowerCase()).filter(Boolean));
  const b = new Set(right.map((value) => value.trim().toLocaleLowerCase()).filter(Boolean));
  if (!a.size) return 0;
  return [...a].filter((value) => b.has(value)).length / a.size;
};

function buildSignals(input: AI100Input): Signals {
  const now = dateMs(input.now ?? Date.now());
  const ageHours = Math.max(0, (now - dateMs(input.createdAt)) / 3_600_000);
  const body = (input.body ?? "").trim();
  const titleText = (input.title ?? "").trim();
  const bodyLength = Math.max(0, input.bodyLength ?? body.length);
  const wordCount = Math.max(0, input.wordCount ?? (body.match(/[\p{L}\p{N}]+/gu) ?? []).length);
  const hashtagCount = Math.max(0, input.hashtagCount ?? [...body.matchAll(/#([\p{L}\p{N}_]+)/gu)].length);
  const reactions = input.reactions ?? {};
  const totalReactions = Math.max(0, input.reactionCount ?? Object.values(reactions).reduce<number>((sum, value) => sum + (value ?? 0), 0));
  const comments = Math.max(0, input.commentCount ?? 0);
  const views = Math.max(0, input.viewCount ?? 0);
  const reposts = Math.max(0, input.repostCount ?? 0);
  const engagement = totalReactions + comments * 2 + reposts * 3;
  const reactionTotal = Math.max(1, totalReactions);
  const positive = (reactions.gostei ?? 0) + (reactions.adoro ?? 0) + (reactions.apoio ?? 0) + (reactions.haha ?? 0) + (reactions.uau ?? 0);
  const mediaKind = (input.mediaKind ?? "").toLocaleLowerCase();
  const kind = (input.kind ?? "").toLocaleLowerCase();
  const accountType = (input.accountType ?? "").toLocaleLowerCase();
  const isMusic = ["musica", "música", "faixa", "album", "álbum", "single", "audio", "áudio"].includes(kind) || mediaKind === "audio";
  const isArtist = ["musico", "músico", "beatmaker", "produtora", "criador", "criador_de_conteudo"].includes(accountType);
  const isEvent = ["evento", "anuncio", "anúncio", "oportunidade", "parceria"].includes(kind);
  const eventHours = input.eventHours ?? 1_000_000;
  const scope = input.viewerScope ?? "global";
  const genres = overlap(input.viewerGenres, input.postGenres);
  const skills = overlap(input.creatorSkills, input.opportunitySkills);
  const followers = Math.max(0, input.followers ?? 0);
  const accountAge = Math.max(0, input.accountAgeDays ?? 365);
  const inactiveDays = Math.max(0, input.creatorInactiveDays ?? 365);
  const postsByAuthor = Math.max(0, input.postsByAuthorInFeed ?? 0);
  const hasTitle = input.hasTitle ?? Boolean(titleText);
  const hasMedia = Boolean(input.hasMedia);
  const hasLink = Boolean(input.hasLink);
  const audio = mediaKind === "audio" ? 1 : 0;
  const video = mediaKind === "video" || kind === "video" ? 1 : 0;
  const image = mediaKind === "image" ? 1 : 0;
  const local = input.sameLocation && scope !== "global" ? 1 : 0;
  const profile = clamp((input.profileCompleteness ?? 0) / 100);
  const tagAge = Math.max(0, input.tagAgeHours ?? ageHours);
  const tagCount = Math.max(0, input.tagPostCount ?? 0);
  const formatMatch = input.preferredKinds?.includes(mediaKind || kind) ? 1 : 0;
  const positiveQuality = positive / reactionTotal;
  const viewsScale = clamp(Math.log1p(views) / Math.log(101));
  const popularity = clamp(Math.log1p(engagement) / Math.log(101));
  const fresh6 = 1 / (1 + ageHours / 6);
  const fresh24 = 1 / (1 + ageHours / 24);
  const fresh7d = 1 / (1 + ageHours / 168);
  const eventWindow = eventHours < 0 ? 0 : 1 / (1 + eventHours / 168);
  const eventSoon = eventHours < 0 ? 0 : 1 / (1 + eventHours / 48);
  const tagMomentum = clamp((Math.log1p(tagCount) / Math.log(21)) / (1 + tagAge / 168));
  const newTalent = 1 / (1 + accountAge / 60);
  const emerging = 1 / (1 + followers / 250);
  const creatorActivity = Math.exp(-inactiveDays / 30);
  const postGenres = input.postGenres ?? [];
  const reactionKinds = ["gostei", "adoro", "apoio", "haha", "uau", "triste"] as const;
  const interactionKinds = reactionKinds.filter((kindName) => (reactions[kindName] ?? 0) > 0).length;
  const hasText = bodyLength > 0;

  return {
    fresh6, fresh24, fresh7d,
    commentDepth: clamp(comments / (comments + totalReactions + 1)),
    reactionRate: clamp(totalReactions / (views + 1)),
    engagementEfficiency: clamp(engagement / (views + 10)),
    shareRate: clamp((reposts * 3) / (views + 10)),
    dialog: clamp(comments / (totalReactions + 1)),
    context: clamp((hasText ? 0.55 : 0) + (hasTitle ? 0.2 : 0) + (hasMedia ? 0.25 : 0)),
    title: hasTitle ? 1 : 0,
    bodyRichness: clamp(bodyLength / 240),
    wordRichness: clamp(wordCount / 45),
    hashtagBalance: clamp(hashtagCount / 3) * (hashtagCount > 6 ? 0.35 : 1),
    audio, video, image, music: isMusic ? 1 : 0, artist: isArtist ? 1 : 0,
    profile, verified: input.verified ? 1 : 0,
    creatorActivity, emerging,
    underexposed: 1 / (1 + followers / 500),
    network: clamp(Math.log1p(input.mutualFollows ?? 0) / Math.log(11)),
    follows: input.followsAuthor ? 1 : 0,
    genre: genres, skill: skills,
    local, regional: scope === "regional" ? local : 0, national: scope === "national" ? 1 : 0,
    eventSoon, eventWindow, tagMomentum,
    unseen: input.viewerAlreadySaw ? 0 : 1,
    exploration: clamp(input.explorationRatio ?? 0.35),
    savedFormat: input.viewerSavedKind ? 1 : 0,
    creatorDiversity: 1 / (1 + postsByAuthor),
    controlledPopularity: popularity * (1 - 0.35 * viewsScale),
    positiveQuality,
    support: clamp((reactions.apoio ?? 0) / reactionTotal),
    affection: clamp((reactions.adoro ?? 0) / reactionTotal),
    wow: clamp((reactions.uau ?? 0) / reactionTotal),
    humour: clamp((reactions.haha ?? 0) / reactionTotal),
    sadness: clamp((reactions.triste ?? 0) / reactionTotal),
    mediaText: hasMedia && bodyLength >= 60 ? 1 : hasMedia && hasText ? 0.65 : 0,
    titleBody: hasTitle && bodyLength >= 60 ? 1 : hasTitle && hasText ? 0.65 : 0,
    textTags: hasText && hashtagCount > 0 ? clamp(hashtagCount / 3) : 0,
    audioGenre: audio * genres,
    videoContext: video * (hasText ? 1 : 0.5),
    musicGenre: (isMusic ? 1 : 0) * genres,
    portfolio: profile * (isArtist ? 1 : 0),
    workReady: input.openToWork ? 1 : 0,
    collaboration: skills * (input.openToWork ? 1 : 0),
    community: clamp((input.mutualFollows ?? 0) / 5) * (local || (input.sameLocation ? 1 : 0)),
    localArtist: local * (isArtist ? 1 : 0),
    newTalent: newTalent * emerging,
    smallAudience: 1 / (1 + followers / 1000),
    growingCreator: emerging * creatorActivity,
    recentlyActive: creatorActivity,
    stableProfile: profile * (input.verified ? 1 : 0.6),
    relationConfidence: input.followsAuthor ? 1 : clamp((input.mutualFollows ?? 0) / 5),
    networkDepth: clamp(Math.log1p(input.mutualFollows ?? 0) / Math.log(21)),
    repeatPenalty: -clamp(postsByAuthor / 3),
    overexposurePenalty: -clamp(followers / 5000),
    seenPenalty: input.viewerAlreadySaw ? -0.8 : 0,
    noMediaPenalty: !hasMedia && (isMusic || video === 1) ? -0.6 : 0,
    detail: clamp((bodyLength / 180) * 0.7 + (hasTitle ? 0.15 : 0) + (hasMedia ? 0.15 : 0)),
    concise: bodyLength > 0 ? clamp(1 - Math.abs(bodyLength - 140) / 300) : 0,
    wordDensity: clamp(wordCount / 30),
    tagOverflowPenalty: hashtagCount > 6 ? -clamp((hashtagCount - 6) / 8) : 0,
    linkOnlyPenalty: hasLink && bodyLength < 40 && !hasMedia ? -0.7 : 0,
    noTitlePenalty: !hasTitle ? -0.15 : 0,
    noContextPenalty: !hasText && !hasMedia ? -0.5 : 0,
    audioFirst: audio * (0.5 + genres * 0.5),
    videoFirst: video * (0.5 + fresh24 * 0.5),
    imageFirst: image * (0.5 + (hasText ? 0.5 : 0)),
    mixedMedia: hasMedia && hasText ? 1 : 0,
    artistCategory: isArtist ? 1 : 0,
    formatMatch,
    musicEvent: isEvent && (isMusic || kind === "evento") ? 1 : 0,
    opportunityKind: ["oportunidade", "parceria"].includes(kind) ? 1 : 0,
    eventTiming: isEvent ? eventWindow : 0,
    eventType: kind === "evento" ? eventSoon : 0,
    skillsReady: skills * (input.openToWork ? 1 : 0.5),
    commentActivity: clamp(Math.log1p(comments) / Math.log(31)),
    reactionActivity: clamp(Math.log1p(totalReactions) / Math.log(51)),
    viewActivity: viewsScale,
    shareActivity: clamp(Math.log1p(reposts) / Math.log(11)),
    interactionMix: interactionKinds / 6,
    engagementDepth: clamp((comments * 2 + reposts * 3) / (totalReactions + comments * 2 + reposts * 3 + 1)),
    earlyMomentum: clamp((engagement / (ageHours + 1)) / 10),
    freshnessInteraction: fresh24 * popularity,
    audienceInterest: clamp(0.55 * genres + 0.25 * (input.followsAuthor ? 1 : 0) + 0.2 * positiveQuality),
    nicheDiscovery: clamp((1 / (1 + tagCount / 8)) * (input.viewerAlreadySaw ? 0 : 1)),
    topicPopularity: clamp(Math.log1p(tagCount) / Math.log(21)),
    hashtagDensity: clamp(hashtagCount / Math.max(1, wordCount / 8)),
    clearTopic: hasTitle || hashtagCount > 0 ? 1 : 0,
    postCompleteness: clamp((hasTitle ? 0.2 : 0) + (hasText ? 0.35 : 0) + (hasMedia ? 0.3 : 0) + (hashtagCount > 0 ? 0.15 : 0)),
    creatorTrust: clamp(0.6 * profile + 0.4 * (input.verified ? 1 : 0)),
    audienceFit: clamp(0.7 * genres + 0.2 * (input.followsAuthor ? 1 : 0) + 0.1 * (input.viewerSavedKind ? 1 : 0)),
    discoveryBonus: clamp(0.55 * (input.viewerAlreadySaw ? 0 : 1) + 0.25 * newTalent + 0.2 * emerging),
  };
}

const DEFINITIONS: readonly AlgorithmDefinition[] = [
  { slug: "frescor_seis_horas", name: "Frescor 6h", purpose: "Favorece publicações recentes na janela curta.", mode: "ranking", score: (s) => s.fresh6 },
  { slug: "frescor_diario", name: "Frescor diário", purpose: "Equilibra actualidade com conteúdo ainda relevante.", mode: "ranking", score: (s) => s.fresh24 },
  { slug: "cauda_longa", name: "Cauda longa", purpose: "Mantém conteúdo útil durante vários dias.", mode: "ranking", score: (s) => s.fresh7d },
  { slug: "conversa_profunda", name: "Conversa profunda", purpose: "Valoriza comentários em relação a reacções superficiais.", mode: "ranking", score: (s) => s.commentDepth },
  { slug: "conversao_reacoes", name: "Conversão de reacções", purpose: "Mede reacções em proporção às visualizações.", mode: "ranking", score: (s) => s.reactionRate },
  { slug: "eficiencia_interacao", name: "Eficiência de interacção", purpose: "Compara interacções com a exposição recebida.", mode: "ranking", score: (s) => s.engagementEfficiency },
  { slug: "partilha_natural", name: "Partilha natural", purpose: "Reconhece partilhas proporcionais à audiência.", mode: "ranking", score: (s) => s.shareRate },
  { slug: "dialogo_comunidade", name: "Diálogo comunitário", purpose: "Distingue publicações que geram conversa.", mode: "ranking", score: (s) => s.dialog },
  { slug: "contexto_completo", name: "Contexto completo", purpose: "Combina texto, título e media.", mode: "ranking", score: (s) => s.context },
  { slug: "titulo_presente", name: "Título presente", purpose: "Valoriza títulos úteis sem os tornar obrigatórios.", mode: "ranking", score: (s) => s.title },
  { slug: "riqueza_textual", name: "Riqueza textual", purpose: "Mede contexto textual sem avaliar opinião.", mode: "ranking", score: (s) => s.bodyRichness },
  { slug: "densidade_palavras", name: "Densidade de palavras", purpose: "Reconhece descrições com contexto suficiente.", mode: "ranking", score: (s) => s.wordRichness },
  { slug: "hashtags_equilibradas", name: "Hashtags equilibradas", purpose: "Favorece etiquetas úteis e evita excesso.", mode: "discovery", score: (s) => s.hashtagBalance },
  { slug: "afinidade_audio", name: "Afinidade áudio", purpose: "Dá sinal a publicações em formato áudio.", mode: "discovery", score: (s) => s.audio },
  { slug: "afinidade_video", name: "Afinidade vídeo", purpose: "Dá sinal a publicações em formato vídeo.", mode: "discovery", score: (s) => s.video },
  { slug: "afinidade_imagem", name: "Afinidade imagem", purpose: "Reconhece publicações visuais estáticas.", mode: "discovery", score: (s) => s.image },
  { slug: "conteudo_musical", name: "Conteúdo musical", purpose: "Identifica faixas, música e áudio artístico.", mode: "discovery", score: (s) => s.music },
  { slug: "perfil_artista", name: "Perfil de artista", purpose: "Aproxima conteúdo de perfis criativos.", mode: "discovery", score: (s) => s.artist },
  { slug: "perfil_completo", name: "Perfil completo", purpose: "Usa campos públicos preenchidos pelo próprio criador.", mode: "discovery", score: (s) => s.profile },
  { slug: "criador_verificado", name: "Criador verificado", purpose: "Considera o estado de verificação confirmado.", mode: "discovery", score: (s) => s.verified },
  { slug: "criador_ativo", name: "Criador activo", purpose: "Favorece autores com actividade recente.", mode: "discovery", score: (s) => s.creatorActivity },
  { slug: "talento_emergente", name: "Talento emergente", purpose: "Dá oportunidade proporcional a contas recentes e pequenas.", mode: "discovery", score: (s) => s.emerging },
  { slug: "criador_pouco_exposto", name: "Criador pouco exposto", purpose: "Reduz a concentração nos perfis de maior audiência.", mode: "discovery", score: (s) => s.underexposed },
  { slug: "rede_em_comum", name: "Rede em comum", purpose: "Usa ligações mútuas já existentes.", mode: "discovery", score: (s) => s.network },
  { slug: "relacao_seguida", name: "Relação seguida", purpose: "Respeita a escolha explícita de seguir um autor.", mode: "ranking", score: (s) => s.follows },
  { slug: "afinidade_generos", name: "Afinidade de géneros", purpose: "Compara géneros declarados por pessoa e artista.", mode: "discovery", score: (s) => s.genre },
  { slug: "compatibilidade_competencias", name: "Compatibilidade de competências", purpose: "Cruza competências declaradas com oportunidades.", mode: "discovery", score: (s) => s.skill },
  { slug: "relevancia_local", name: "Relevância local", purpose: "Usa apenas a localização escolhida no perfil e âmbito escolhido.", mode: "discovery", score: (s) => s.local },
  { slug: "relevancia_regional", name: "Relevância regional", purpose: "Ajusta conteúdos ao âmbito regional seleccionado.", mode: "discovery", score: (s) => s.regional },
  { slug: "relevancia_nacional", name: "Relevância nacional", purpose: "Considera o âmbito nacional quando seleccionado.", mode: "discovery", score: (s) => s.national },
  { slug: "evento_proximo", name: "Evento próximo", purpose: "Dá prioridade moderada a eventos próximos.", mode: "ranking", score: (s) => s.eventSoon },
  { slug: "janela_evento", name: "Janela de evento", purpose: "Mantém eventos futuros relevantes até à data.", mode: "ranking", score: (s) => s.eventWindow },
  { slug: "momentum_hashtag", name: "Momentum de hashtag", purpose: "Combina volume de publicações e idade do tema.", mode: "discovery", score: (s) => s.tagMomentum },
  { slug: "novidade_pessoal", name: "Novidade pessoal", purpose: "Favorece conteúdo que a pessoa ainda não viu.", mode: "discovery", score: (s) => s.unseen },
  { slug: "equilibrio_exploracao", name: "Equilíbrio de exploração", purpose: "Respeita a proporção de descoberta definida.", mode: "ranking", score: (s) => s.exploration },
  { slug: "formato_guardado", name: "Formato guardado", purpose: "Usa formatos que a pessoa decidiu guardar.", mode: "discovery", score: (s) => s.savedFormat },
  { slug: "diversidade_criadores", name: "Diversidade de criadores", purpose: "Evita sequências do mesmo autor.", mode: "ranking", score: (s) => s.creatorDiversity },
  { slug: "popularidade_controlada", name: "Popularidade controlada", purpose: "Usa popularidade com saturação limitada.", mode: "ranking", score: (s) => s.controlledPopularity },
  { slug: "qualidade_reacoes", name: "Qualidade das reacções", purpose: "Pondera reacções positivas sem premiar reacções negativas.", mode: "ranking", score: (s) => s.positiveQuality },
  { slug: "sinal_apoio", name: "Sinal de apoio", purpose: "Reconhece a reacção Apoio.", mode: "ranking", score: (s) => s.support },
  { slug: "sinal_afeto", name: "Sinal de afecto", purpose: "Reconhece a reacção Adoro.", mode: "ranking", score: (s) => s.affection },
  { slug: "sinal_surpresa", name: "Sinal de surpresa", purpose: "Reconhece a reacção Uau.", mode: "ranking", score: (s) => s.wow },
  { slug: "sinal_humor", name: "Sinal de humor", purpose: "Reconhece a reacção Haha sem sobrevalorizar polémica.", mode: "ranking", score: (s) => s.humour },
  { slug: "sinal_tristeza", name: "Sinal de tristeza", purpose: "Evita transformar reacções de tristeza em prémio de alcance.", mode: "ranking", score: (s) => -s.sadness },
  { slug: "sinergia_media_texto", name: "Sinergia media e texto", purpose: "Combina anexo com descrição contextual.", mode: "ranking", score: (s) => s.mediaText },
  { slug: "sinergia_titulo_corpo", name: "Sinergia título e corpo", purpose: "Valoriza publicações com título e explicação.", mode: "ranking", score: (s) => s.titleBody },
  { slug: "sinergia_texto_etiquetas", name: "Texto e etiquetas", purpose: "Liga hashtags ao contexto textual.", mode: "discovery", score: (s) => s.textTags },
  { slug: "audio_por_genero", name: "Áudio por género", purpose: "Cruza áudio com género musical declarado.", mode: "discovery", score: (s) => s.audioGenre },
  { slug: "video_com_contexto", name: "Vídeo com contexto", purpose: "Valoriza vídeo acompanhado de informação.", mode: "ranking", score: (s) => s.videoContext },
  { slug: "musica_por_genero", name: "Música por género", purpose: "Combina conteúdo musical com afinidade artística.", mode: "discovery", score: (s) => s.musicGenre },
  { slug: "portfolio_artistico", name: "Portfólio artístico", purpose: "Combina perfil preenchido e identidade criativa.", mode: "discovery", score: (s) => s.portfolio },
  { slug: "disponibilidade_profissional", name: "Disponibilidade profissional", purpose: "Respeita a opção pública de disponibilidade.", mode: "discovery", score: (s) => s.workReady },
  { slug: "prontidao_colaboracao", name: "Prontidão para colaboração", purpose: "Cruza competências e disponibilidade declarada.", mode: "discovery", score: (s) => s.collaboration },
  { slug: "ligacao_comunidade", name: "Ligação à comunidade", purpose: "Combina ligações mútuas e âmbito escolhido.", mode: "discovery", score: (s) => s.community },
  { slug: "artista_local", name: "Artista local", purpose: "Dá visibilidade a artistas da comunidade seleccionada.", mode: "discovery", score: (s) => s.localArtist },
  { slug: "janela_novos_talentos", name: "Janela de novos talentos", purpose: "Reserva exposição inicial sem depender de seguidores.", mode: "discovery", score: (s) => s.newTalent },
  { slug: "audiencia_pequena", name: "Audiência pequena", purpose: "Evita que o tamanho da audiência determine tudo.", mode: "discovery", score: (s) => s.smallAudience },
  { slug: "criador_em_crescimento", name: "Criador em crescimento", purpose: "Combina pequena audiência e actividade recente.", mode: "discovery", score: (s) => s.growingCreator },
  { slug: "actividade_recente", name: "Actividade recente", purpose: "Considera a actividade recente do criador.", mode: "discovery", score: (s) => s.recentlyActive },
  { slug: "perfil_estavel", name: "Perfil estável", purpose: "Combina completude e verificação confirmada.", mode: "discovery", score: (s) => s.stableProfile },
  { slug: "confianca_relacao", name: "Confiança de relação", purpose: "Usa seguir ou ligações mútuas, sem inferir intimidade.", mode: "ranking", score: (s) => s.relationConfidence },
  { slug: "profundidade_rede", name: "Profundidade da rede", purpose: "Valoriza uma rede de ligações moderada.", mode: "discovery", score: (s) => s.networkDepth },
  { slug: "penalizacao_repeticao", name: "Penalização de repetição", purpose: "Reduz a sequência do mesmo autor no feed.", mode: "ranking", score: (s) => s.repeatPenalty },
  { slug: "penalizacao_saturacao", name: "Penalização de saturação", purpose: "Limita o domínio permanente de contas muito grandes.", mode: "ranking", score: (s) => s.overexposurePenalty },
  { slug: "penalizacao_ja_visto", name: "Penalização já visto", purpose: "Evita repetir conteúdo já apresentado.", mode: "ranking", score: (s) => s.seenPenalty },
  { slug: "penalizacao_sem_media", name: "Penalização sem media", purpose: "Sinaliza falta de anexo em formatos musicais ou vídeo.", mode: "ranking", score: (s) => s.noMediaPenalty },
  { slug: "detalhe_publicacao", name: "Detalhe da publicação", purpose: "Mede contexto, título e media de forma simples.", mode: "ranking", score: (s) => s.detail },
  { slug: "texto_conciso", name: "Texto conciso", purpose: "Favorece descrições com dimensão legível.", mode: "ranking", score: (s) => s.concise },
  { slug: "densidade_contextual", name: "Densidade contextual", purpose: "Usa quantidade de palavras como sinal auxiliar.", mode: "ranking", score: (s) => s.wordDensity },
  { slug: "excesso_hashtags", name: "Excesso de hashtags", purpose: "Reduz pontuação quando há etiquetas em excesso.", mode: "ranking", score: (s) => s.tagOverflowPenalty },
  { slug: "link_sem_contexto", name: "Link sem contexto", purpose: "Desvaloriza links sem descrição ou media.", mode: "ranking", score: (s) => s.linkOnlyPenalty },
  { slug: "ausencia_titulo", name: "Ausência de título", purpose: "Aplica apenas um pequeno ajuste por falta de título.", mode: "ranking", score: (s) => s.noTitlePenalty },
  { slug: "ausencia_contexto", name: "Ausência de contexto", purpose: "Reduz conteúdo vazio sem penalizar opiniões.", mode: "ranking", score: (s) => s.noContextPenalty },
  { slug: "audio_primeiro", name: "Áudio primeiro", purpose: "Dá sinal combinado a áudio e género compatível.", mode: "discovery", score: (s) => s.audioFirst },
  { slug: "video_primeiro", name: "Vídeo primeiro", purpose: "Equilibra formato vídeo e actualidade.", mode: "discovery", score: (s) => s.videoFirst },
  { slug: "imagem_primeiro", name: "Imagem primeiro", purpose: "Combina imagem com uma descrição mínima.", mode: "discovery", score: (s) => s.imageFirst },
  { slug: "formato_misto", name: "Formato misto", purpose: "Valoriza publicação que junta texto e media.", mode: "ranking", score: (s) => s.mixedMedia },
  { slug: "categoria_artista", name: "Categoria artista", purpose: "Reconhece perfis de música e criação.", mode: "discovery", score: (s) => s.artistCategory },
  { slug: "formato_preferido", name: "Formato preferido", purpose: "Respeita os formatos escolhidos pela pessoa.", mode: "discovery", score: (s) => s.formatMatch },
  { slug: "musica_evento", name: "Música e evento", purpose: "Relaciona anúncios musicais com eventos e lançamentos.", mode: "discovery", score: (s) => s.musicEvent },
  { slug: "tipo_oportunidade", name: "Tipo oportunidade", purpose: "Reconhece ofertas e parcerias relevantes.", mode: "discovery", score: (s) => s.opportunityKind },
  { slug: "timing_evento", name: "Timing do evento", purpose: "Reduz a pontuação de eventos distantes.", mode: "ranking", score: (s) => s.eventTiming },
  { slug: "tipo_evento", name: "Tipo de evento", purpose: "Dá sinal temporal a publicações classificadas como evento.", mode: "discovery", score: (s) => s.eventType },
  { slug: "competencias_prontas", name: "Competências prontas", purpose: "Considera compatibilidade para trabalho ou parceria.", mode: "discovery", score: (s) => s.skillsReady },
  { slug: "actividade_comentarios", name: "Actividade de comentários", purpose: "Usa volume moderado de comentários.", mode: "ranking", score: (s) => s.commentActivity },
  { slug: "actividade_reacoes", name: "Actividade de reacções", purpose: "Usa volume de reacções sem o tornar absoluto.", mode: "ranking", score: (s) => s.reactionActivity },
  { slug: "actividade_visualizacoes", name: "Actividade de visualizações", purpose: "Usa exposição como contexto, não como mérito isolado.", mode: "ranking", score: (s) => s.viewActivity },
  { slug: "actividade_partilhas", name: "Actividade de partilhas", purpose: "Considera partilhas recebidas.", mode: "ranking", score: (s) => s.shareActivity },
  { slug: "mistura_interacoes", name: "Mistura de interacções", purpose: "Considera diversidade de tipos de reacção.", mode: "ranking", score: (s) => s.interactionMix },
  { slug: "profundidade_engajamento", name: "Profundidade de envolvimento", purpose: "Pondera comentários e partilhas acima de visualizações.", mode: "ranking", score: (s) => s.engagementDepth },
  { slug: "impulso_inicial", name: "Impulso inicial", purpose: "Compara interacções com o tempo decorrido.", mode: "ranking", score: (s) => s.earlyMomentum },
  { slug: "frescura_interacao", name: "Frescura com interacção", purpose: "Combina actualidade e resposta da comunidade.", mode: "ranking", score: (s) => s.freshnessInteraction },
  { slug: "interesse_audiencia", name: "Interesse da audiência", purpose: "Combina afinidade e interacções positivas.", mode: "discovery", score: (s) => s.audienceInterest },
  { slug: "descoberta_nicho", name: "Descoberta de nicho", purpose: "Ajuda temas menos saturados a serem descobertos.", mode: "discovery", score: (s) => s.nicheDiscovery },
  { slug: "popularidade_tema", name: "Popularidade do tema", purpose: "Usa volume de publicações por tema.", mode: "discovery", score: (s) => s.topicPopularity },
  { slug: "densidade_hashtags", name: "Densidade de hashtags", purpose: "Mede etiquetas em relação ao tamanho do texto.", mode: "discovery", score: (s) => s.hashtagDensity },
  { slug: "tema_claro", name: "Tema claro", purpose: "Usa título ou hashtag para identificar o assunto.", mode: "discovery", score: (s) => s.clearTopic },
  { slug: "publicacao_completa", name: "Publicação completa", purpose: "Combina título, texto, media e hashtags.", mode: "ranking", score: (s) => s.postCompleteness },
  { slug: "confianca_criador", name: "Confiança do criador", purpose: "Usa sinais públicos e verificáveis do perfil.", mode: "discovery", score: (s) => s.creatorTrust },
  { slug: "encaixe_audiencia", name: "Encaixe de audiência", purpose: "Combina género, seguimento e formato guardado.", mode: "discovery", score: (s) => s.audienceFit },
  { slug: "bonus_descoberta", name: "Bónus de descoberta", purpose: "Combina novidade e oportunidade para novos criadores.", mode: "discovery", score: (s) => s.discoveryBonus },
];

export const AI100_ALGORITHM_COUNT = 100;
export const AI100_WEIGHT = 0.015;

export const AI100_MANIFEST = DEFINITIONS.map((algorithm, index) => ({
  id: 31 + index,
  slug: algorithm.slug,
  name: algorithm.name,
  purpose: algorithm.purpose,
  mode: algorithm.mode,
  weight: AI100_WEIGHT,
}));

export function scoreAI100Algorithms(input: AI100Input): Record<string, number> {
  const signals = buildSignals(input);
  return Object.fromEntries(DEFINITIONS.map((algorithm) => [
    \`AI_\${algorithm.slug}\`,
    signed(algorithm.score(signals)),
  ]));
}

export function scoreAI100Aggregate(input: AI100Input): number {
  const signals = buildSignals(input);
  return DEFINITIONS.reduce((total, algorithm) =>
    total + signed(algorithm.score(signals)) * AI100_WEIGHT, 0);
}

export function countAI100Algorithms(): number {
  return DEFINITIONS.length;
}
