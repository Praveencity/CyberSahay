import Evidence from "@/components/complaints/Evidence";

export default async function ComplaintEvidencePage({ params }) {
  const { id } = await params;
  return <Evidence key={id} id={id} />;
}
