// Domínio da plataforma. Fonte única: schema, validação, UI e testes leem daqui.

export const ACCOUNT_TYPES = ["musico", "beatmaker", "criador_digital", "produtora_musical", "visitante"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];
export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  musico: "Músico",
  beatmaker: "Beatmaker",
  criador_digital: "Criador de conteúdos digitais",
  produtora_musical: "Produtora musical",
  visitante: "Visitante",
};

export const ACCOUNT_STATUSES = ["ativo", "suspenso", "removido"] as const;

export const POST_KINDS = [
  "publicacao",
  "anuncio",
  "video",
  "musica",
  "poesia",
  "texto",
  "panfleto",
  "foto",
  "oportunidade",
  "evento",
  "link",
  "parceria",
] as const;
export type PostKind = (typeof POST_KINDS)[number];
export const POST_KIND_LABELS: Record<PostKind, string> = {
  publicacao: "Publicação",
  anuncio: "Anúncio",
  video: "Vídeo",
  musica: "Música",
  poesia: "Poesia",
  texto: "Texto",
  panfleto: "Panfleto",
  foto: "Foto",
  oportunidade: "Oportunidade",
  evento: "Evento",
  link: "Link",
  parceria: "Parceria",
};

// Publicações vão para o feed sem aprovação prévia; a equipa vigia e pode ocultar ou remover.
export const POST_STATUSES = ["publicado", "oculto", "removido"] as const;
export const COMMENT_STATUSES = ["publicado", "removido"] as const;

export const REACTION_KINDS = ["gostei", "adoro", "apoio", "haha", "uau", "triste"] as const;
export type ReactionKind = (typeof REACTION_KINDS)[number];
export const REACTION_LABELS: Record<ReactionKind, string> = {
  gostei: "Gostei",
  adoro: "Adoro",
  apoio: "Apoio",
  haha: "Haha",
  uau: "Uau",
  triste: "Triste",
};
export const REACTION_EMOJI: Record<ReactionKind, string> = {
  gostei: "👍",
  adoro: "❤️",
  apoio: "🤝",
  haha: "😂",
  uau: "😮",
  triste: "😢",
};

export const MEDIA_KINDS = ["imagem", "video", "audio", "documento"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export const REPORT_REASONS = [
  "spam",
  "conteudo_sexual",
  "violencia",
  "discurso_de_odio",
  "fora_do_criativo",
  "direitos_autorais",
  "outro",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: "Spam ou engano",
  conteudo_sexual: "Conteúdo sexual",
  violencia: "Violência",
  discurso_de_odio: "Discurso de ódio",
  fora_do_criativo: "Fora do âmbito criativo",
  direitos_autorais: "Direitos de autor",
  outro: "Outro",
};
export const REPORT_STATUSES = ["aberta", "em_analise", "resolvida", "rejeitada"] as const;

export const NOTIFICATION_KINDS = [
  "reacao",
  "comentario",
  "resposta",
  "seguidor",
  "mensagem",
  "aviso",
  "oportunidade",
  "sistema",
] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const CONVERSATION_KINDS = ["direta", "negociacao"] as const;

export const STAFF_ROLES = ["proprietario", "administrador", "moderador"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  proprietario: "Proprietário",
  administrador: "Administrador",
  moderador: "Mini-administrador",
};
export const STAFF_PERMISSIONS = [
  "moderar_conteudo",
  "gerir_utilizadores",
  "gerir_equipa",
  "gerir_site",
  "ver_auditoria",
] as const;
export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];
export const STAFF_PERMISSION_LABELS: Record<StaffPermission, string> = {
  moderar_conteudo: "Moderar conteúdo",
  gerir_utilizadores: "Suspender e avisar utilizadores",
  gerir_equipa: "Gerir equipa",
  gerir_site: "Suspender o site",
  ver_auditoria: "Ver auditoria",
};
export const ROLE_DEFAULT_PERMISSIONS: Record<StaffRole, readonly StaffPermission[]> = {
  proprietario: STAFF_PERMISSIONS,
  administrador: ["moderar_conteudo", "gerir_utilizadores", "ver_auditoria"],
  moderador: ["moderar_conteudo"],
};

export const LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  displayNameMin: 2,
  displayNameMax: 80,
  passwordMin: 8,
  passwordMax: 200,
  titleMax: 140,
  bodyMax: 5000,
  commentMax: 1000,
  messageMax: 2000,
  bioMax: 500,
  reportDetailsMax: 1000,
  warningMax: 500,
  genresMax: 8,
} as const;

export const SESSION_DAYS = 30;
export const LOGIN_MAX_FAILURES = 8;
export const LOGIN_WINDOW_MINUTES = 15;

export const UPLOAD_RULES = {
  imagem: { maxBytes: 10 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp", "image/gif"] },
  video: { maxBytes: 200 * 1024 * 1024, types: ["video/mp4", "video/webm", "video/quicktime"] },
  audio: { maxBytes: 50 * 1024 * 1024, types: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg"] },
  documento: { maxBytes: 20 * 1024 * 1024, types: ["application/pdf"] },
} as const satisfies Record<MediaKind, { maxBytes: number; types: readonly string[] }>;
