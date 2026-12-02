import { invalidComplaintOrigin } from "@/lib/complaints/origin";
import { current } from "@/lib/auth";
import { commit } from "@/lib/complaints/operations";
import { complaintWithEvidence } from "@/lib/complaints/evidence";
import { generatePdf } from "@/lib/complaints/pdf";
import { confirmedComplaint, draftAvailable } from "@/lib/complaints/assistance";

// GET & POST /api/complaints/[id]/pdf (POST also used via /generate).
// Shares the preview document formatter and marks explicit POST generation in complaint history.
async function download(request, context) {
  const originError = request.method === "POST" && invalidComplaintOrigin(request);
  if (originError) {
    return originError;
  }
  const user = await current();
  if (!user) {
    return Response.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const { id: complaintId } = await context.params;
  const result = await complaintWithEvidence(user.id, complaintId);
  if (!result) {
    return Response.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  const { complaint, files } = result;
  if (!draftAvailable(confirmedComplaint(complaint).answers)) {
    return Response.json(
      { error: "Describe the incident first." },
      { status: 400 },
    );
  }

  const pdf = await generatePdf(complaint, files);

  if (request.method === "POST" && complaint.status !== "DOCUMENT_GENERATED") {
    await commit(complaint, { status: "DOCUMENT_GENERATED" });
  }

  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="complaint-draft.pdf"',
    },
  });
}

export { download as GET, download as POST };
