import HashtagExperience from "../hashtag-experience";

type PageProps = { params: Promise<{ tag: string }> };

export default async function HashtagPage({ params }: PageProps) {
  const { tag } = await params;
  return <HashtagExperience tag={tag} />;
}
