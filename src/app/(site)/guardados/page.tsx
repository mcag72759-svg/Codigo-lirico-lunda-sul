import { PostCard } from "@/components/post-card";
import { requireUser } from "@/lib/auth/guards";
import { getSavedPosts } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

export const metadata = {
  title: "Publicações guardadas",
  robots: { index: false, follow: false },
};

export default async function GuardadosPage() {
  const user = await requireUser();
  const { canModerate } = await getViewer();
  const items = await getSavedPosts(user.id);
  const me = { id: user.id, canModerate };

  return (
    <>
      <h1>Guardados</h1>
      {items.length === 0 && <p className="empty">Ainda não guardou publicações.</p>}
      {items.map((post) => (
        <PostCard key={post.id} post={post} me={me} />
      ))}
    </>
  );
}
