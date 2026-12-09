import SearchExperience from "./search-experience";

type SearchPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  return <SearchExperience initialQuery={params.q ?? ""} />;
}
