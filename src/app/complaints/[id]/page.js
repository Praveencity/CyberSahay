import ComplaintReview from "../../../components/complaints/ComplaintReview";

export default async function ComplaintReviewPage({ params, searchParams }) {
  const { id } = await params;
  const { edit } = await searchParams;
  return <ComplaintReview id={id} initialEdit={edit === "1"} />;
}
