/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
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
  const bio = profile.bio?.trim();
  const usefulBio = bio && bio.toLocaleLowerCase("pt-AO") !== publicName.toLocaleLowerCase("pt-AO") ? bio : null;
  const description = (usefulBio || `${publicName} no Código Lírico Lunda Sul.`).slice(0, 160);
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

type ProfileTab = "publicacoes" | "musicas" | "videos" | "fotos" | "sobre";
const PROFILE_TABS: { id: ProfileTab; label: string }[] = [
  { id: "publicacoes", label: "Publicações" },
  { id: "musicas", label: "Músicas" },
  { id: "videos", label: "Vídeos" },
  { id: "fotos", label: "Fotos" },
  { id: "sobre", label: "Sobre" },
];

function titleCaseGenre(value: string): string {
  const normalized = value.trim().toLocaleLowerCase("pt-AO").replace(/[_-]+/g, " ");
  const known: Record<string, string> = {
    "drill melodic": "Drill Melódico",
    "drill melodico": "Drill Melódico",
    "trap melodic": "Trap Melódico",
    "trap melodico": "Trap Melódico",
    "zouck": "Zouk",
    "kuduro": "Kuduro",
    "afro house": "Afro House",
    "afrobeats": "Afrobeats",
    "acustico": "Acústico",
    "acústico": "Acústico",
  };
  return known[normalized] ?? normalized
    .split(" ")
    .map((word) => word ? word.charAt(0).toLocaleUpperCase("pt-AO") + word.slice(1) : word)
    .join(" ");
}

function formatArtistLocation(value: string | null): string {
  if (!value) return "";
  return value.replace(/lunda\s+sul/ig, "Lunda Sul").replace(/saurimo/ig, "Saurimo");
}

export default async function PerfilPublicoPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ username }, query] = await Promise.all([params, searchParams]);
  const selected = PROFILE_TABS.some((item) => item.id === query.tab)
    ? query.tab as ProfileTab
    : "publicacoes";
  const { user, canModerate } = await getViewer();
  const profile = await getProfile(decodeURIComponent(username), user?.id ?? null);
  if (!profile) notFound();
  if (profile.username.toLowerCase() !== decodeURIComponent(username).toLowerCase()) {
    permanentRedirect(`/perfil/${encodeURIComponent(profile.username)}`);
  }

  const profileBio = profile.bio?.trim() ?? "";
  const showBio = Boolean(profileBio) && ![profile.displayName, profile.artisticName ?? ""]
    .some((name) => name.trim().toLocaleLowerCase("pt-AO") === profileBio.toLocaleLowerCase("pt-AO"));
  const me = user ? { id: user.id, canModerate } : null;
  const posts = selected === "sobre"
    ? []
    : await getAuthorPosts(profile.id, user?.id ?? null, 0, selected === "publicacoes" ? "publicacoes" : selected);
  // O contador do perfil usa a mesma consulta que alimenta os cartões.
  // Isto mantém a estatística certa mesmo quando a subconsulta agregada do perfil fica desactualizada.
  const allProfilePosts = selected === "publicacoes"
    ? posts
    : await getAuthorPosts(profile.id, user?.id ?? null, 0, "publicacoes");
  const publicPostCount = Math.max(Number(profile.postsCount) || 0, allProfilePosts.length);
  const publicReactionCount = Math.max(
    Number(profile.reactionsReceived) || 0,
    allProfilePosts.reduce((total, post) => total + post.reactionCount, 0),
  );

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
            {profile.location ? ` · ${formatArtistLocation(profile.location)}` : ""}
          </p>
          {profile.artisticName && profile.artisticName.trim().toLocaleLowerCase("pt-AO") !== profile.displayName.trim().toLocaleLowerCase("pt-AO") && <p style={{ margin: "6px 0 0" }}>{profile.artisticName}</p>}
          {showBio && <p style={{ margin: "6px 0 0" }}>{profileBio}</p>}
        </div>

        {profile.genres.length > 0 && (
          <div className="chips">
            {profile.genres.map((genre) => (
              <span key={genre} className="chip">{titleCaseGenre(genre)}</span>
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
          <div className="stat"><strong>{formatCount(publicPostCount)}</strong><span>Publicações</span></div>
          <div className="stat"><strong>{formatCount(profile.followers)}</strong><span>Seguidores</span></div>
          <div className="stat"><strong>{formatCount(profile.following)}</strong><span>A seguir</span></div>
          <div className="stat"><strong>{formatCount(publicReactionCount)}</strong><span>Reações</span></div>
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

      <nav className="profile-tabs" aria-label="Separadores do perfil">
        {PROFILE_TABS.map((item) => (
          <Link
            key={item.id}
            href={item.id === "publicacoes" ? `/perfil/${encodeURIComponent(profile.username)}` : `/perfil/${encodeURIComponent(profile.username)}?tab=${item.id}`}
            className={"profile-tab" + (selected === item.id ? " active" : "")}
            aria-current={selected === item.id ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {selected === "sobre" ? (
        <section className="card stack" aria-label="Sobre o artista">
          <h2>Sobre</h2>
          {showBio && <p>{profileBio}</p>}
          <dl className="profile-about-list">
            <div><dt>Nome artístico</dt><dd>{profile.artisticName || profile.displayName}</dd></div>
            <div><dt>Localidade</dt><dd>{formatArtistLocation(profile.location) || "Não indicada"}</dd></div>
            <div><dt>Tipo de conta</dt><dd>{ACCOUNT_TYPE_LABELS[profile.accountType as AccountType] ?? "Criador"}</dd></div>
            <div><dt>Géneros</dt><dd>{profile.genres.length ? profile.genres.map(titleCaseGenre).join(", ") : "Não indicados"}</dd></div>
            <div><dt>Website</dt><dd>{profile.websiteUrl ? <a href={profile.websiteUrl} rel="noopener noreferrer nofollow" target="_blank">{profile.websiteUrl}</a> : "Não indicado"}</dd></div>
          </dl>
        </section>
      ) : (
        <>
          <h2>{PROFILE_TABS.find((item) => item.id === selected)?.label}</h2>
          {posts.length === 0 && <p className="empty">Ainda sem conteúdos nesta secção.</p>}
          {posts.map((post) => (
            <PostCard key={post.id} post={post} me={me} />
          ))}
        </>
      )}
    </>
  );
}
