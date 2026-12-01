import ComplaintReview from "../../../components/complaints/ComplaintReview";

export default async function ComplaintReviewPage({ params }) {
  const { id } = await params;
  return <ComplaintReview id={id} />;
}
