import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) throw new Error("DATABASE_URL_UNPOOLED is required.");
const sql = postgres(connectionString, { max: 1, prepare: false });

describe("funcionalidades sociais adicionais", () => {
  beforeAll(async () => { await sql`select 1`; });
  afterAll(async () => { await sql.end(); });

  it("aplica a audiência de seguidores, expiração de 24 horas, visualizações, reposts e feedback", async () => {
    const users = await sql`
      insert into users (username, display_name, email, password_hash, account_type)
      values
        ('social_author_' || substr(md5(random()::text), 1, 12), 'Autor Social', md5(random()::text) || '@example.test', 'test-hash', 'musico'),
        ('social_viewer_' || substr(md5(random()::text), 1, 12), 'Pessoa Social', md5(random()::text) || '@example.test', 'test-hash', 'visitante')
      returning id
    `;
    const authorId = String(users[0].id);
    const viewerId = String(users[1].id);

    try {
      const [post] = await sql`
        insert into posts (author_id, kind, body)
        values (${authorId}::uuid, 'video', 'Vídeo de teste da comunidade')
        returning id
      `;
      const postId = String(post.id);

      const [story] = await sql`
        insert into stories (author_id, media_url, media_kind, caption, audience)
        values (
          ${authorId}::uuid,
          'https://social-test.public.blob.vercel-storage.com/story.mp4',
          'video',
          'Bastidores',
          'seguidores'
        )
        returning id, created_at, expires_at
      `;
      const storyId = String(story.id);
      expect(new Date(story.expires_at).getTime() - new Date(story.created_at).getTime()).toBeLessThanOrEqual(24 * 60 * 60 * 1000 + 1000);
      expect(new Date(story.expires_at).getTime()).toBeGreaterThan(Date.now());

      const [beforeFollow] = await sql`
        select count(*)::int as total
        from stories s
        where s.id = ${storyId}::uuid
          and s.expires_at > now()
          and exists (
            select 1 from follows f
            where f.follower_id = ${viewerId}::uuid and f.followed_id = s.author_id
          )
          and not exists (
            select 1 from blocks b
            where (b.blocker_id = ${viewerId}::uuid and b.blocked_id = s.author_id)
               or (b.blocker_id = s.author_id and b.blocked_id = ${viewerId}::uuid)
          )
      `;
      expect(Number(beforeFollow.total)).toBe(0);

      await sql`insert into follows (follower_id, followed_id) values (${viewerId}::uuid, ${authorId}::uuid)`;
      const [afterFollow] = await sql`
        select count(*)::int as total from stories s
        where s.id = ${storyId}::uuid and s.expires_at > now()
          and exists (select 1 from follows f where f.follower_id = ${viewerId}::uuid and f.followed_id = s.author_id)
      `;
      expect(Number(afterFollow.total)).toBe(1);

      await sql`insert into story_views (story_id, viewer_id) values (${storyId}::uuid, ${viewerId}::uuid)`;
      const viewed = await sql`select story_id from story_views where story_id = ${storyId}::uuid and viewer_id = ${viewerId}::uuid`;
      expect(viewed).toHaveLength(1);

      await sql`insert into post_reposts (post_id, user_id) values (${postId}::uuid, ${viewerId}::uuid)`;
      await sql`insert into post_reposts (post_id, user_id) values (${postId}::uuid, ${viewerId}::uuid) on conflict do nothing`;
      const reposts = await sql`select count(*)::int as total from post_reposts where post_id = ${postId}::uuid`;
      expect(Number(reposts[0].total)).toBe(1);

      await sql`insert into feed_feedback (user_id, post_id) values (${viewerId}::uuid, ${postId}::uuid)`;
      const [hidden] = await sql`
        select not exists (
          select 1 from feed_feedback ff
          where ff.user_id = ${viewerId}::uuid and ff.post_id = ${postId}::uuid
        ) as shown
      `;
      expect(hidden.shown).toBe(false);

      await sql`insert into blocks (blocker_id, blocked_id) values (${viewerId}::uuid, ${authorId}::uuid)`;
      const [blockedStory] = await sql`
        select count(*)::int as total from stories s
        where s.id = ${storyId}::uuid
          and not exists (
            select 1 from blocks b
            where (b.blocker_id = ${viewerId}::uuid and b.blocked_id = s.author_id)
               or (b.blocker_id = s.author_id and b.blocked_id = ${viewerId}::uuid)
          )
      `;
      expect(Number(blockedStory.total)).toBe(0);
    } finally {
      await sql`delete from users where id in (${sql.unsafe("'" + authorId + "','" + viewerId + "'")}::uuid[])`;
    }
  });
});
