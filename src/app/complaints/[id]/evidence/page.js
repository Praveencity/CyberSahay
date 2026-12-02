import EvidenceManager from "@/components/complaints/EvidenceManager";

export default async function ComplaintEvidencePage({ params }) {
  const { id } = await params;
  return <EvidenceManager key={id} id={id} />;
}
