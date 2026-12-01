import ComplaintReview from "../../../../components/complaints/ComplaintReview";

export default async function ComplaintPreviewPage({ params }) {
  const { id } = await params;
  return <ComplaintReview id={id} preview />;
}
