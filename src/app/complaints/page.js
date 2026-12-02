import ComplaintList from "../../components/complaints/ComplaintList";

export default async function ComplaintsPage({ searchParams }) {
  const { filter } = await searchParams;
  return <ComplaintList key={filter} filter={filter} />;
}
