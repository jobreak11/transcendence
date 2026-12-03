import PublicProfilePage from
    "../../../components/profile/PublicProfilePage"

type PageProps = {
  params: Promise<{
    tagId: string;
  }>;
};

export default async function Page({
  params,
}: PageProps) {
  const { tagId } = await params;

  return (
    <PublicProfilePage
      tagId={tagId}
    />
  );
}
