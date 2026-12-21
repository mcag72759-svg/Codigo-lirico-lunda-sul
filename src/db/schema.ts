import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  ACCOUNT_STATUSES,
  ACCOUNT_TYPES,
  COMMENT_STATUSES,
  CONVERSATION_KINDS,
  MEDIA_KINDS,
  NOTIFICATION_KINDS,
  POST_KINDS,
  POST_STATUSES,
  REACTION_KINDS,
  REPORT_REASONS,
  REPORT_STATUSES,
  STAFF_ROLES,
} from "../lib/constants";

// Valores vêm de constantes do código, nunca de entrada do utilizador.
const oneOf = (column: string, values: readonly string[]) =>
  sql.raw(`"${column}" IN (${values.map((value) => `'${value}'`).join(", ")})`);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
    passwordHash: text("password_hash").notNull(),
    accountType: text("account_type").notNull().default("visitante"),
    status: text("status").notNull().default("ativo"),
    suspendedUntil: timestamp("suspended_until", { withTimezone: true }),
    artisticName: text("artistic_name"),
    bio: text("bio"),
    location: text("location"),
    genres: text("genres").array().notNull().default(sql`'{}'::text[]`),
    websiteUrl: text("website_url"),
    avatarUrl: text("avatar_url"),
    coverUrl: text("cover_url"),
    verified: boolean("verified").notNull().default(false),
    openToWork: boolean("open_to_work").notNull().default(false),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("users_username_key").on(sql`lower(${t.username})`),
    uniqueIndex("users_email_key").on(sql`lower(${t.email})`),
    uniqueIndex("users_phone_key").on(t.phone),
    check("users_username_format", sql`${t.username} ~ '^[a-z0-9_]{3,30}$'`),
    check("users_display_name_length", sql`char_length(${t.displayName}) between 2 and 80`),
    check("users_contact_required", sql`${t.email} is not null or ${t.phone} is not null`),
    check("users_phone_format", sql`${t.phone} is null or ${t.phone} ~ '^\\+2449[0-9]{8}$'`),
    check("users_bio_length", sql`${t.bio} is null or char_length(${t.bio}) <= 500`),
    check("users_account_type_values", oneOf("account_type", ACCOUNT_TYPES)),
    check("users_status_values", oneOf("status", ACCOUNT_STATUSES)),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    userAgent: text("user_agent"),
    ipHash: text("ip_hash"),
    createdAt,
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

export const authAttempts = pgTable(
  "auth_attempts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    identifierHash: text("identifier_hash").notNull(),
    ipHash: text("ip_hash").notNull(),
    success: boolean("success").notNull().default(false),
    createdAt,
  },
  (t) => [
    index("auth_attempts_identifier_idx").on(t.identifierHash, t.createdAt),
    index("auth_attempts_ip_idx").on(t.ipHash, t.createdAt),
  ],
);

export const follows = pgTable(
  "follows",
  {
    followerId: uuid("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    followedId: uuid("followed_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followedId] }),
    check("follows_not_self", sql`${t.followerId} <> ${t.followedId}`),
    index("follows_followed_idx").on(t.followedId),
  ],
);

export const blocks = pgTable(
  "blocks",
  {
    blockerId: uuid("blocker_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    blockedId: uuid("blocked_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.blockerId, t.blockedId] }),
    check("blocks_not_self", sql`${t.blockerId} <> ${t.blockedId}`),
  ],
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("publicacao"),
    title: text("title"),
    body: text("body").notNull().default(""),
    mediaUrl: text("media_url"),
    mediaKind: text("media_kind"),
    coverUrl: text("cover_url"),
    posterUrl: text("poster_url"),
    linkUrl: text("link_url"),
    eventAt: timestamp("event_at", { withTimezone: true }),
    location: text("location"),
    status: text("status").notNull().default("publicado"),
    ...timestamps,
  },
  (t) => [
    index("posts_author_idx").on(t.authorId, t.createdAt),
    index("posts_feed_idx").on(t.status, t.createdAt),
    index("posts_kind_idx").on(t.kind, t.status, t.createdAt),
    check("posts_kind_values", oneOf("kind", POST_KINDS)),
    check("posts_status_values", oneOf("status", POST_STATUSES)),
    check("posts_media_kind_values", oneOf("media_kind", MEDIA_KINDS)),
    check("posts_cover_audio_only", sql`${t.coverUrl} is null or (${t.mediaKind} is not null and ${t.mediaKind} = 'audio')`),
    check("posts_title_length", sql`${t.title} is null or char_length(${t.title}) <= 140`),
    check("posts_body_length", sql`char_length(${t.body}) <= 5000`),
    check(
      "posts_has_content",
      sql`char_length(btrim(${t.body})) > 0 or ${t.mediaUrl} is not null or ${t.linkUrl} is not null`,
    ),
  ],
);

export const usernameAliases = pgTable(
  "username_aliases",
  {
    alias: text("alias").primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt,
  },
  (t) => [
    uniqueIndex("username_aliases_alias_lower_idx").on(sql`lower(${t.alias})`),
    index("username_aliases_user_idx").on(t.userId),
  ],
);

export const legacyContentOwners = pgTable(
  "legacy_content_owners",
  {
    sourceAdminId: text("source_admin_id").primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    createdAt,
  },
);

export const legacyContentImports = pgTable(
  "legacy_content_imports",
  {
    sourceTable: text("source_table").notNull(),
    sourceId: text("source_id").notNull(),
    postId: uuid("post_id").notNull(),
    legacyAuthor: text("legacy_author"),
    legacyCategory: text("legacy_category"),
    legacyFeatured: boolean("legacy_featured"),
    legacyStatus: text("legacy_status"),
    legacyType: text("legacy_type"),
    legacyUrl: text("legacy_url"),
    legacyImageUrl: text("legacy_image_url"),
    importedAt: timestamp("imported_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceTable, t.sourceId] }),
    uniqueIndex("legacy_content_imports_post_idx").on(t.postId),
  ],
);

export const postReactions = pgTable(
  "post_reactions",
  {
    postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("post_reactions_user_idx").on(t.userId),
    check("post_reactions_kind_values", oneOf("kind", REACTION_KINDS)),
  ],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => comments.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    status: text("status").notNull().default("publicado"),
    ...timestamps,
  },
  (t) => [
    index("comments_post_idx").on(t.postId, t.createdAt),
    index("comments_parent_idx").on(t.parentId),
    check("comments_body_length", sql`char_length(btrim(${t.body})) between 1 and 1000`),
    check("comments_status_values", oneOf("status", COMMENT_STATUSES)),
  ],
);

export const commentLikes = pgTable(
  "comment_likes",
  {
    commentId: uuid("comment_id").notNull().references(() => comments.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt,
  },
  (t) => [primaryKey({ columns: [t.commentId, t.userId] })],
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    createdAt,
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] }), index("bookmarks_post_idx").on(t.postId)],
);

// Uma visualização por visitante e por dia (utilizador ou hash do IP), para contar sem inflacionar.
export const postViews = pgTable(
  "post_views",
  {
    postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    viewerKey: text("viewer_key").notNull(),
    day: date("day").notNull().default(sql`current_date`),
    createdAt,
  },
  (t) => [primaryKey({ columns: [t.postId, t.viewerKey, t.day] }), index("post_views_day_idx").on(t.day)],
);

export const stories = pgTable(
  "stories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    mediaUrl: text("media_url").notNull(),
    mediaKind: text("media_kind").notNull(),
    caption: text("caption").notNull().default(""),
    audience: text("audience").notNull().default("seguidores"),
    createdAt,
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull().default(sql`now() + interval '24 hours'`),
  },
  (t) => [
    index("stories_active_idx").on(t.expiresAt, t.createdAt),
    index("stories_author_idx").on(t.authorId, t.createdAt),
    check("stories_media_kind_values", sql`${t.mediaKind} in ('imagem', 'video')`),
    check("stories_audience_values", sql`${t.audience} = 'seguidores'`),
    check("stories_caption_length", sql`char_length(${t.caption}) <= 300`),
    check("stories_expiry_window", sql`${t.expiresAt} > ${t.createdAt} and ${t.expiresAt} <= ${t.createdAt} + interval '24 hours'`),
  ],
);

export const storyViews = pgTable(
  "story_views",
  {
    storyId: uuid("story_id").notNull().references(() => stories.id, { onDelete: "cascade" }),
    viewerId: uuid("viewer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.storyId, t.viewerId] }),
    index("story_views_viewer_idx").on(t.viewerId, t.viewedAt),
  ],
);

export const postReposts = pgTable(
  "post_reposts",
  {
    postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    comment: text("comment").notNull().default(""),
    createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("post_reposts_post_idx").on(t.postId, t.createdAt),
    index("post_reposts_user_idx").on(t.userId, t.createdAt),
    check("post_reposts_comment_length", sql`char_length(${t.comment}) <= 280`),
  ],
);

export const feedFeedback = pgTable(
  "feed_feedback",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    feedback: text("feedback").notNull().default("nao_interessado"),
    createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.postId] }),
    index("feed_feedback_user_idx").on(t.userId, t.createdAt),
    check("feed_feedback_kind_values", sql`${t.feedback} = 'nao_interessado'`),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reporterId: uuid("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    commentId: uuid("comment_id").references(() => comments.id, { onDelete: "cascade" }),
    reportedUserId: uuid("reported_user_id").references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    details: text("details"),
    status: text("status").notNull().default("aberta"),
    resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt,
  },
  (t) => [
    check("reports_single_target", sql`num_nonnulls(${t.postId}, ${t.commentId}, ${t.reportedUserId}) = 1`),
    check("reports_reason_values", oneOf("reason", REPORT_REASONS)),
    check("reports_status_values", oneOf("status", REPORT_STATUSES)),
    check("reports_details_length", sql`${t.details} is null or char_length(${t.details}) <= 1000`),
    index("reports_status_idx").on(t.status, t.createdAt),
    index("reports_post_idx").on(t.postId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipientId: uuid("recipient_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    kind: text("kind").notNull(),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt,
  },
  (t) => [
    index("notifications_recipient_idx").on(t.recipientId, t.createdAt),
    index("notifications_unread_idx").on(t.recipientId).where(sql`${t.readAt} is null`),
    check("notifications_kind_values", oneOf("kind", NOTIFICATION_KINDS)),
    check("notifications_body_length", sql`char_length(${t.body}) between 1 and 300`),
  ],
);

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull().default("direta"),
    subject: text("subject"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check("conversations_kind_values", oneOf("kind", CONVERSATION_KINDS)),
    check("conversations_subject_length", sql`${t.subject} is null or char_length(${t.subject}) <= 120`),
  ],
);

export const conversationMembers = pgTable(
  "conversation_members",
  {
    conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    lastReadAt: timestamp("last_read_at", { withTimezone: true }),
    muted: boolean("muted").notNull().default(false),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.conversationId, t.userId] }), index("conversation_members_user_idx").on(t.userId)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id").references(() => users.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    createdAt,
  },
  (t) => [
    index("messages_conversation_idx").on(t.conversationId, t.createdAt),
    check("messages_body_length", sql`char_length(btrim(${t.body})) between 1 and 2000`),
  ],
);

export const staff = pgTable(
  "staff",
  {
    userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    permissions: text("permissions").array().notNull().default(sql`'{}'::text[]`),
    grantedBy: uuid("granted_by").references(() => users.id, { onDelete: "set null" }),
    createdAt,
  },
  (t) => [check("staff_role_values", oneOf("role", STAFF_ROLES)), uniqueIndex("staff_um_proprietario").on(t.role).where(sql`${t.role} = 'proprietario'`)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    details: jsonb("details").notNull().default(sql`'{}'::jsonb`),
    ipHash: text("ip_hash"),
    createdAt,
  },
  (t) => [index("audit_log_created_idx").on(t.createdAt), check("audit_log_action_length", sql`char_length(${t.action}) <= 80`)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
});

export const warnings = pgTable(
  "warnings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    issuedBy: uuid("issued_by").references(() => users.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    createdAt,
  },
  (t) => [
    index("warnings_user_idx").on(t.userId),
    check("warnings_reason_length", sql`char_length(${t.reason}) between 1 and 500`),
  ],
);


// Preferências de entrega por pessoa: o utilizador escolhe canais e som.
export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    inAppEnabled: boolean("in_app_enabled").notNull().default(true),
    pushEnabled: boolean("push_enabled").notNull().default(false),
    emailEnabled: boolean("email_enabled").notNull().default(false),
    smsEnabled: boolean("sms_enabled").notNull().default(false),
    soundEnabled: boolean("sound_enabled").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

// Desafio para recuperação de conta. Nunca se armazena o código SMS em claro.
export const accountRecoveryChallenges = pgTable(
  "account_recovery_challenges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose").notNull(),
    channel: text("channel").notNull(),
    provider: text("provider").notNull(),
    providerChallengeId: text("provider_challenge_id"),
    tokenHash: text("token_hash"),
    createdAt,
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
  },
  (t) => [
    check("account_recovery_purpose_values", oneOf("purpose", ["verify_contact", "password_reset"])),
    check("account_recovery_channel_values", oneOf("channel", ["email", "sms"])),
    check("account_recovery_provider_values", oneOf("provider", ["resend", "interweb"])),
    check("account_recovery_challenge_material", sql`(${t.providerChallengeId} is not null) <> (${t.tokenHash} is not null)`),
    index("account_recovery_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("account_recovery_token_hash_idx").on(t.tokenHash).where(sql`${t.tokenHash} is not null`),
  ],
);

// Subscripções Web Push pertencem à conta e são revogadas no logout/remoção.
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt,
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("push_subscriptions_user_idx").on(t.userId),
    check("push_subscriptions_endpoint_length", sql`char_length(${t.endpoint}) between 1 and 2048`),
    check("push_subscriptions_keys_length", sql`char_length(${t.p256dh}) between 32 and 256 and char_length(${t.auth}) between 16 and 128`),
  ],
);

export const communicationAttempts = pgTable(
  "communication_attempts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    identifierHash: text("identifier_hash").notNull(),
    ipHash: text("ip_hash").notNull(),
    action: text("action").notNull(),
    createdAt,
  },
  (t) => [
    check("communication_attempt_action_values", oneOf("action", ["phone_verification", "password_reset"])),
    index("communication_attempt_identifier_idx").on(t.identifierHash, t.action, t.createdAt),
    index("communication_attempt_ip_idx").on(t.ipHash, t.action, t.createdAt),
  ],
);
