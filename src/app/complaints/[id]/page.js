import Review from "../../../components/complaints/Review";

export default async function ComplaintReviewPage({ params }) {
  const { id } = await params;
  return <Review id={id} />;
}
