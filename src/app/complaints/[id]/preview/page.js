import Review from "../../../../components/complaints/Review";

export default async function ComplaintPreviewPage({ params }) {
  const { id } = await params;
  return <Review id={id} preview />;
}
