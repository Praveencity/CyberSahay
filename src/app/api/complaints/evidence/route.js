import { invalidComplaintOrigin } from "@/lib/complaints/origin";
import { db } from "@/lib/db";
import { safeAnswer } from "@/lib/complaints/operations";
import { checkStorage, evidenceMetadata, uploadedEvidence } from "@/lib/complaints/evidence";
import { current, validLanguage } from "@/lib/auth";
import { assistanceTurn, fallbackIncidentCategory } from "@/lib/ai";
import { NOT_APPLICABLE, SKIPPED, UNKNOWN } from "@/lib/complaints/workflow";

// POST /api/complaints/evidence — Called by the standalone Evidence form (or Assistant on first message with file)
// to create a new complaint draft and attach the first evidence file together.
export async function POST(request) {
  const originError = invalidComplaintOrigin(request);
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

  const form = await request.formData().catch(() => null);
  if (!form) {
    return Response.json(
      { error: "Invalid evidence upload." },
      { status: 400 },
    );
  }

  const checkedDesc = safeAnswer(form.get("description") ?? "");
  if (checkedDesc.error) {
    return Response.json(
      { error: checkedDesc.error },
      { status: checkedDesc.status },
    );
  }

  const description = checkedDesc.text;
  const fromChat = form.has("fromChat");
  if ((!fromChat && !description) || [SKIPPED, UNKNOWN, NOT_APPLICABLE].includes(description)) {
    return Response.json(
      { error: "Describe the incident first." },
      { status: 400 },
    );
  }

  const uploaded = await uploadedEvidence(form);
  if (uploaded.error) {
    return Response.json(
      { error: uploaded.error },
      { status: uploaded.status },
    );
  }
  const file = uploaded.file;

  const lang = form.get("language") || user.language;
  if (!validLanguage(lang)) {
    return Response.json(
      { error: "Invalid language." },
      { status: 400 },
    );
  }

  const storageError = await checkStorage(db, user.id, file.size);
  if (storageError) {
    return Response.json(
      { error: storageError.error },
      { status: storageError.status },
    );
  }

  const blank = { category: "other", language: lang, answers: {}, messages: [] };
  const incident = fromChat
    ? await assistanceTurn(blank, description, [], new Date(), true)
    : {
        category: fallbackIncidentCategory(description),
        status: "DRAFT_READY",
        answers: {
          description,
          _reportedAt: new Date().toISOString(),
        },
      };
  const complaint = await db.complaint.create({
    data: {
      userId: user.id,
      ...incident,
      language: lang,
      evidence: { create: file },
    },
    ...(fromChat
      ? { include: { evidence: { select: evidenceMetadata } } }
      : { select: { id: true } }),
  });

  const { evidence: files, ...draft } = complaint;
  return Response.json({ complaint: draft, ...(files && { files }) });
}
