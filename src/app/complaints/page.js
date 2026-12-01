import Listing from "../../components/complaints/Listing";

export default async function ComplaintsPage({ searchParams }) {
  const { filter } = await searchParams;
  return <Listing key={filter} filter={filter} />;
}
