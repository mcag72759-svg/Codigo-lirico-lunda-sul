import Link from "next/link";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { POST_KIND_LABELS, type PostKind } from "@/lib/constants";
import { getOpportunities, OPPORTUNITY_KINDS } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

export const metadata = {
  title: "Oportunidades",
  description: "Descobre oportunidades, eventos e parcerias para artistas e criadores.",
};

export default async function OportunidadesPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { user, canModerate } = await getViewer();
  const { tipo = "" } = await searchParams;
  const kind = (OPPORTUNITY_KINDS as readonly string[]).includes(tipo) ? tipo : undefined;
  const items = await getOpportunities(user?.id ?? null, kind);
  const me = user ? { id: user.id, canModerate } : null;

  return (
    <>
      <h1>Oportunidades</h1>

      {user ? (
        <Composer userId={user.id} defaultKind="oportunidade" displayName={user.displayName} avatarUrl={user.avatarUrl} />
      ) : (
        <p className="card muted small">
          <Link href="/entrar">Entre</Link> para publicar oportunidades, eventos e parcerias.
        </p>
      )}

      <div className="chips" aria-label="Filtrar oportunidades">
        <Link href="/oportunidades" className={`chip${kind ? "" : " active"}`}>Todas</Link>
        {OPPORTUNITY_KINDS.map((option) => (
          <Link key={option} href={`/oportunidades?tipo=${option}`} className={`chip${kind === option ? " active" : ""}`}>
            {POST_KIND_LABELS[option as PostKind]}
          </Link>
        ))}
      </div>

      {items.length === 0 && <p className="empty">Sem oportunidades neste momento.</p>}
      {items.map((post) => (
        <PostCard key={post.id} post={post} me={me} />
      ))}
    </>
  );
}
