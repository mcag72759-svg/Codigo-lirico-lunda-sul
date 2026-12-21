/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { startConversationAction } from "@/app/actions/messages";
import { toggleBlockAction, toggleFollowAction } from "@/app/actions/social";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { PostCard } from "@/components/post-card";
import { SubmitButton } from "@/components/submit-button";
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { getProfile } from "@/lib/queries/people";
import { getAuthorPosts } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(decodeURIComponent(username), null);
  if (!profile) return { title: "Perfil não encontrado" };

  const publicName = profile.artisticName?.trim() || profile.displayName;
  const title = `${publicName} (@${profile.username})`;
  const description = (profile.bio?.trim() || `${publicName} no Código Lírico Lunda Sul.`).slice(0, 160);
  const image = profile.coverUrl || profile.avatarUrl || "/opengraph-image";

  return {
    title,
    description,
    openGraph: {
      type: "profile",
      title,
      description,
      images: image ? [{ url: image }] : [],
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : [],
    },
  };
}

export default async function PerfilPublicoPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const { user, canModerate } = await getViewer();
  const profile = await getProfile(decodeURIComponent(username), user?.id ?? null);
  if (!profile) notFound();

  const me = user ? { id: user.id, canModerate } : null;
  const posts = await getAuthorPosts(profile.id, user?.id ?? null, 0);

  return (
    <>
      <section className="card profile-card stack">
        <div className="cover">
          {profile.coverUrl && <img src={profile.coverUrl} alt="" />}
        </div>

        <div className="profile-head">
          <Avatar src={profile.avatarUrl} name={profile.displayName} size={88} />
        </div>

        <div>
          <h1 style={{ marginBottom: 2 }}>
            {profile.displayName}
            {profile.verified && <span className="verified" title="Conta verificada">✔</span>}
          </h1>
          <p className="muted small" style={{ margin: 0 }}>
            @{profile.username} · {ACCOUNT_TYPE_LABELS[profile.accountType as AccountType] ?? "Criador"}
            {profile.location ? ` · ${profile.location}` : ""}
          </p>
          {profile.artisticName && <p style={{ margin: "6px 0 0" }}>{profile.artisticName}</p>}
          {profile.bio && <p style={{ margin: "6px 0 0" }}>{profile.bio}</p>}
        </div>

        {profile.genres.length > 0 && (
          <div className="chips">
            {profile.genres.map((genre) => (
              <span key={genre} className="chip">{genre}</span>
            ))}
          </div>
        )}

        <div className="row small">
          {profile.openToWork && <span className="kind-badge">Aberto a trabalhos</span>}
          {profile.websiteUrl && (
            <a href={profile.websiteUrl} target="_blank" rel="noopener noreferrer nofollow">
              {profile.websiteUrl}
            </a>
          )}
        </div>

        <div className="stats">
          <div className="stat"><strong>{formatCount(profile.postsCount)}</strong><span>Publicações</span></div>
          <div className="stat"><strong>{formatCount(profile.followers)}</strong><span>Seguidores</span></div>
          <div className="stat"><strong>{formatCount(profile.following)}</strong><span>A seguir</span></div>
          <div className="stat"><strong>{formatCount(profile.reactionsReceived)}</strong><span>Reações</span></div>
        </div>

        <div className="row">
          {profile.isSelf ? (
            <>
              <Link href="/definicoes" className="btn">Editar perfil</Link>
              {profile.accountType !== "visitante" && (
                <Link href="/painel" className="btn">Painel do criador</Link>
              )}
            </>
          ) : user ? (
            <>
              <form action={toggleFollowAction.bind(null, profile.id)}>
                <SubmitButton className={`btn${profile.viewerFollows ? "" : " primary"}`}>
                  {profile.viewerFollows ? "A seguir" : "Seguir"}
                </SubmitButton>
              </form>
              <ActionForm action={startConversationAction} submitLabel="Mensagem" className="row" buttonClassName="btn">
                <input type="hidden" name="username" value={profile.username} />
                <input type="hidden" name="kind" value="direta" />
              </ActionForm>
              <form action={toggleBlockAction.bind(null, profile.id)}>
                <SubmitButton className="btn danger">Bloquear</SubmitButton>
              </form>
            </>
          ) : (
            <Link href="/entrar" className="btn primary">Entrar para seguir</Link>
          )}
        </div>
      </section>

      <h2>Publicações</h2>
      {posts.length === 0 && <p className="empty">Ainda sem publicações.</p>}
      {posts.map((post) => (
        <PostCard key={post.id} post={post} me={me} />
      ))}
    </>
  );
}
