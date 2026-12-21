import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CommentsThread } from "@/components/comments-thread";
import { PostCard } from "@/components/post-card";
import { getComments, getPostById } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!UUID.test(id)) return { title: "Publicação não encontrada" };

  const post = await getPostById(id, null);
  if (!post) return { title: "Publicação não encontrada" };

  const title = post.title?.trim() || `Publicação de ${post.author.displayName}`;
  const description = (post.body?.trim() || `Descobre esta publicação no Código Lírico Lunda Sul.`).slice(0, 180);
  const image = post.coverUrl || post.posterUrl || (post.mediaKind === "imagem" ? post.mediaUrl : null) || post.author.avatarUrl || "/opengraph-image";

  return {
    title,
    description,
    openGraph: {
      type: "article",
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

export default async function PublicacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { user, canModerate } = await getViewer();
  const me = user ? { id: user.id, canModerate } : null;
  const post = await getPostById(id, user?.id ?? null);
  if (!post) notFound();

  const comments = await getComments(id, user?.id ?? null);

  const structuredData = post.kind === "musica"
    ? {
        "@context": "https://schema.org",
        "@type": "MusicRecording",
        name: post.title?.trim() || `Música de ${post.author.displayName}`,
        byArtist: { "@type": "Person", name: post.author.displayName },
        datePublished: post.createdAt.toISOString(),
        image: post.coverUrl || post.posterUrl || post.author.avatarUrl || undefined,
        url: new URL(`/publicacao/${post.id}`, process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : process.env.APP_URL || "https://codigo-lirico-lunda-sul.vercel.app").toString(),
      }
    : null;

  return (
    <>
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <PostCard post={post} me={me} detail />
      <h2>Comentários ({comments.length})</h2>
      <CommentsThread postId={id} comments={comments} me={me} />
    </>
  );
}
