import { current } from "@/lib/auth";
import { commit } from "@/lib/complaints/operations";
import { complaintWithEvidence } from "@/lib/complaints/evidence";
import { generatePdf } from "@/lib/complaints/pdf";
import { generateFormalNarrative } from "@/lib/ai";
import { getRelatedCategories } from "@/lib/complaints/workflow";

// GET & POST /api/complaints/[id]/pdf (POST also used via /generate).
// Ensures a formal narrative exists, renders the complaint + evidence list to PDF,
// and marks the draft as DOCUMENT_GENERATED on POST.
async function download(request, context) {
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
  if (!complaint.answers.description) {
    return Response.json(
      { error: "Describe the incident first." },
      { status: 400 },
    );
  }

  let complaintForPdf = complaint;
  if (!complaint.answers._narrative) {
    const formalNarrative = await generateFormalNarrative({
      category: complaint.category,
      relatedCategories: getRelatedCategories(complaint.answers, complaint.category),
      answers: complaint.answers,
      language: complaint.language,
      createdAt: complaint.createdAt,
    });
    complaintForPdf = {
      ...complaint,
      answers: { ...complaint.answers, _narrative: formalNarrative },
    };
  }

  const pdf = await generatePdf(complaintForPdf, files);

  if (request.method === "POST") {
    const updates = {};
    if (complaint.status !== "DOCUMENT_GENERATED") {
      updates.status = "DOCUMENT_GENERATED";
    }
    if (!complaint.answers._narrative && complaintForPdf.answers._narrative) {
      updates.answers = complaintForPdf.answers;
    }
    if (Object.keys(updates).length > 0) {
      await commit(complaint, updates);
    }
  }

  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="complaint-draft.pdf"',
    },
  });
}

export { download as GET, download as POST };
