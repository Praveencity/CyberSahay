import { endpoint, fail, limit, owner } from "@/lib/security";
import { commit } from "@/lib/complaints";
import { complaintWithEvidence } from "@/lib/evidence";
import { generatePdf } from "@/lib/pdf";
async function download(req, ctx) {
  if (req.headers.get("sec-fetch-site") === "cross-site")
    fail(403, "Invalid request origin.");
  const { id: userId } = await owner();
  const { id: complaintId } = await ctx.params;
  const { complaint, files } = await complaintWithEvidence(userId, complaintId);
  if (!complaint.answers.description) fail(400, "Describe the incident first.");
  await limit("pdf:" + userId, 12, 300);
  const pdf = await generatePdf(complaint, files);
  // POST records the generated status. GET returns the existing draft as a PDF.
  if (req.method === "POST" && complaint.status !== "DOCUMENT_GENERATED")
    await commit(complaint, { status: "DOCUMENT_GENERATED" });
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="complaint-draft.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
export const GET = endpoint(download);
export const POST = endpoint(download);
