import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) throw new Error("DATABASE_URL_UNPOOLED is required.");
const sql = postgres(connectionString, { max: 1, prepare: false });
describe("PostgreSQL migrations", () => {
  beforeAll(async () => { await sql`select 1`; });
  it("creates the expected social tables and one-owner index", async () => {
    const tables = await sql`select table_name from information_schema.tables where table_schema = 'public'`;
    const names = tables.map((row) => String(row.table_name));
    for (const name of ["users", "staff", "posts", "post_reactions", "comments", "reports", "messages", "notifications"]) expect(names).toContain(name);
    const indexes = await sql`select indexname from pg_indexes where schemaname = 'public' and indexname = 'staff_um_proprietario'`;
    expect(indexes).toHaveLength(1);
  });

  it("creates notification preferences, recovery challenges and SMS rate-limit records", async () => {
    const [user] = await sql`
      INSERT INTO users (username, display_name, email, password_hash, account_type)
      VALUES (
        'notify_' || substr(md5(random()::text || clock_timestamp()::text), 1, 12),
        'Teste Notificações',
        'notify-' || md5(random()::text || clock_timestamp()::text) || '@example.test',
        'hash-de-teste',
        'visitante'
      )
      RETURNING id
    `;
    const userId = String(user.id);

    try {
      const [preferences] = await sql`
        INSERT INTO notification_preferences (user_id)
        VALUES (${userId}::uuid)
        RETURNING in_app_enabled, sound_enabled, sms_enabled, push_enabled
      `;
      expect(preferences.in_app_enabled).toBe(true);
      expect(preferences.sound_enabled).toBe(false);
      expect(preferences.sms_enabled).toBe(false);
      expect(preferences.push_enabled).toBe(false);

      const [challenge] = await sql`
        INSERT INTO account_recovery_challenges (
          user_id, purpose, channel, provider, provider_challenge_id, expires_at
        )
        VALUES (
          ${userId}::uuid, 'verify_contact', 'sms', 'interweb', 'otp_test_123456789012',
          now() + interval '10 minutes'
        )
        RETURNING purpose, attempts
      `;
      expect(challenge.purpose).toBe("verify_contact");
      expect(challenge.attempts).toBe(0);

      const [attempt] = await sql`
        INSERT INTO communication_attempts (identifier_hash, ip_hash, action)
        VALUES ('identifier-test', 'ip-test', 'phone_verification')
        RETURNING action
      `;
      expect(attempt.action).toBe("phone_verification");
    } finally {
      await sql`DELETE FROM users WHERE id = ${userId}::uuid`;
    }
  });

  it("keeps exactly the six public reactions in the database constraint", async () => {
    const rows = await sql`select pg_get_constraintdef(oid) as definition from pg_constraint where conname = 'post_reactions_kind_values'`;
    expect(rows).toHaveLength(1);
    const definition = String(rows[0].definition);
    expect(definition).not.toContain("raiva");
    for (const reaction of ["gostei", "adoro", "apoio", "haha", "uau", "triste"]) expect(definition).toContain(reaction);
  });
});


describe("algoritmos SQL", () => {
  it("executa Farol, Pulso, Afinidade, Descoberta, Vitrine e Radar com dados reais de teste", async () => {
    const created = await sql`
      INSERT INTO users (username, display_name, email, password_hash, account_type, genres)
      SELECT
        'algtest_' || substr(md5(random()::text || clock_timestamp()::text), 1, 12) || '_' || n::text,
        'Teste Algoritmos',
        'algtest-' || md5(random()::text || clock_timestamp()::text) || '@example.test',
        'hash-de-teste',
        'musico',
        ARRAY[]::text[]
      FROM generate_series(1, 8) AS n
      RETURNING id
    `;
    const ids = created.map((row) => String(row.id));
    const [viewer, author, ...reactors] = ids;

    try {
      await sql`UPDATE users SET genres = ARRAY['rap', 'drill']::text[] WHERE id = ${viewer}::uuid`;
      await sql`
        UPDATE users
        SET artistic_name = 'Artista de Teste',
            bio = 'Perfil de integração',
            location = 'Lunda Sul',
            genres = ARRAY['rap']::text[],
            website_url = 'https://example.test',
            avatar_url = 'https://example.test/avatar.png',
            cover_url = 'https://example.test/cover.png',
            verified = true
        WHERE id = ${author}::uuid
      `;

      const firstPostRows = await sql`
        INSERT INTO posts (author_id, kind, title, body, created_at)
        VALUES (${author}::uuid, 'musica', 'Rap Lunda', 'Novo som #lunda #drill para a comunidade.', now() - interval '2 hours')
        RETURNING id
      `;
      const secondPostRows = await sql`
        INSERT INTO posts (author_id, kind, title, body, created_at)
        VALUES (${author}::uuid, 'musica', 'Mais Rap', 'Outra publicação #lunda.', now() - interval '4 hours')
        RETURNING id
      `;
      const postId = String(firstPostRows[0].id);
      const secondPostId = String(secondPostRows[0].id);

      const reactions = ['gostei', 'adoro', 'apoio', 'haha', 'uau', 'triste'];
      for (let index = 0; index < reactions.length; index += 1) {
        await sql`
          INSERT INTO post_reactions (post_id, user_id, kind)
          VALUES (${postId}::uuid, ${reactors[index]}::uuid, ${reactions[index]})
        `;
      }

      const farol = await sql`SELECT * FROM farol_pesquisar(${viewer}::uuid, 'lunda', 20)`;
      expect(farol.some((row) => String(row.post_id) === postId)).toBe(true);

      const pulso = await sql`SELECT pulso_pontuacao(${postId}::uuid) AS score`;
      expect(Number(pulso[0].score)).toBeCloseTo(6.05, 2);

      const afinidade = await sql`SELECT afinidade_pontuacao(${viewer}::uuid, ${postId}::uuid) AS score`;
      expect(Number(afinidade[0].score)).toBeCloseTo(20, 2);

      const descobertaBefore = await sql`SELECT descoberta_pontuacao(${viewer}::uuid, ${postId}::uuid) AS score`;
      expect(Number(descobertaBefore[0].score)).toBeGreaterThan(8);
      await sql`
        INSERT INTO post_views (post_id, viewer_key)
        VALUES (${postId}::uuid, 'user:' || ${viewer})
      `;
      const descobertaAfter = await sql`SELECT descoberta_pontuacao(${viewer}::uuid, ${postId}::uuid) AS score`;
      expect(Number(descobertaAfter[0].score)).toBe(0);

      const vitrine = await sql`SELECT vitrine_pontuacao(${author}::uuid) AS score`;
      expect(Number(vitrine[0].score)).toBeCloseTo(43, 2);

      const radar = await sql`SELECT * FROM radar_hashtags(7, 20)`;
      const lunda = radar.find((row) => row.hashtag === '#lunda');
      expect(lunda).toBeDefined();
      expect(Number(lunda?.post_count)).toBe(2);
      expect(Number(lunda?.score)).toBeGreaterThan(0);

      await sql`INSERT INTO blocks (blocker_id, blocked_id) VALUES (${viewer}::uuid, ${author}::uuid)`;
      const blockedFarol = await sql`
        SELECT * FROM farol_pesquisar(${viewer}::uuid, 'lunda', 20)
        WHERE post_id = ${postId}::uuid
      `;
      expect(blockedFarol).toHaveLength(0);
      expect(secondPostId).not.toBe(postId);
    } finally {
      for (const id of ids) await sql`DELETE FROM users WHERE id = ${id}::uuid`;
    }
  });
});


describe("catálogo dos 130 algoritmos sociais no PostgreSQL", () => {
  it("mantém os 30 base + 100 adicionais e calcula cada pontuação", async () => {
    const features = {
      ageHours: 2, ageDays: 1, retentionDays: 90,
      reactionCount: 10, reactions: { gostei: 2, adoro: 2, apoio: 2, haha: 1, uau: 2, triste: 1 },
      commentCount: 4, viewCount: 50, followsAuthor: true,
      kind: "musica", mediaKind: "audio", hasMedia: true, title: "Rap Lunda", body: "Novo som #rap #drill",
      matchedExact: true, matchedHashtag: true, matchedTitle: true, query: "rap",
      viewerGenres: ["rap", "drill"], postGenres: ["rap"], preferredKinds: ["audio", "video"],
      profileCompleteness: 80, verified: true, followers: 10, sameLocation: true,
      viewerScope: "regional", eventHours: 12, mutualFollows: 2,
      creatorSkills: ["rap"], opportunitySkills: ["rap", "drill"], duplicateSimilarity: 0.1,
      reports: 0, failedAttemptsInWindow: 0, actionsPerMinute: 0,
      unreadMessages: 2, lastMessageAgeHours: 1, notificationKind: "mensagem",
      notificationAgeHours: 1, viewerSavedKind: true, creatorInactiveDays: 5,
      accountAgeDays: 10, explorationRatio: 0.4, viewerAlreadySaw: false,
      openToWork: true, tagPostCount: 4, tagAgeHours: 2
    };
    const catalog = await sql`select algorithm_id, slug from social_algorithm_catalog order by algorithm_id`;
    expect(catalog).toHaveLength(130);
    expect(catalog.filter((row) => Number(row.algorithm_id) >= 31 && Number(row.algorithm_id) <= 130)).toHaveLength(100);

    const scores = await sql`
      select slug,
        case when algorithm_id between 31 and 130
          then social_ai_100_score(slug, ${JSON.stringify(features)}::jsonb)
          else social_algorithm_score(slug, ${JSON.stringify(features)}::jsonb)
        end as score
      from social_algorithm_catalog
      order by algorithm_id
    `;
    expect(scores).toHaveLength(130);
    for (const row of scores) expect(Number.isFinite(Number(row.score))).toBe(true);

    const [rank] = await sql`
      select social_feed_rank(${JSON.stringify(features)}::jsonb) as score
    `;
    expect(Number(rank.score)).toBeGreaterThan(0);
  });
});

afterAll(async () => { await sql.end(); });
