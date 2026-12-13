import { notFound } from "next/navigation";
import { CommentsThread } from "@/components/comments-thread";
import { PostCard } from "@/components/post-card";
import { getComments, getPostById } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PublicacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { user, canModerate } = await getViewer();
  const me = user ? { id: user.id, canModerate } : null;
  const post = await getPostById(id, user?.id ?? null);
  if (!post) notFound();

  const comments = await getComments(id, user?.id ?? null);

  return (
    <>
      <PostCard post={post} me={me} detail />
      <h2>Comentários ({comments.length})</h2>
      <CommentsThread postId={id} comments={comments} me={me} />
    </>
  );
}
