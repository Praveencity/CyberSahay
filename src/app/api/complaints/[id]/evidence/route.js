import { db } from "@/lib/db";
import { chatChanges, commit, getComplaint } from "@/lib/complaints";
import {
  checkEvidenceCount,
  checkStorage,
  complaintWithEvidence,
  evidenceForm,
  evidenceMetadata,
  listEvidence,
  reviseEvidenceDraft,
  uploadedEvidence,
} from "@/lib/evidence";
import { endpoint, fail, limit, owner } from "@/lib/security";

export const GET = endpoint(async (_request, { params }) => {
  const { id: userId } = await owner();
  const { id: complaintId } = await params;
  const { complaint, files } = await complaintWithEvidence(userId, complaintId, { version: true });
  return { version: complaint.version, files };
});

export const POST = endpoint(async (req, ctx) => {
  const user = await owner();
  const c = await getComplaint(user.id, (await ctx.params).id);
  await limit("evidence:" + user.id, 20, 3600);
  const form = await evidenceForm(req);
  if (form.get("version") !== String(c.version))
    fail(409, "This draft changed. Reload before continuing.");
  const file = await uploadedEvidence(form);
  // A chat upload can also carry an answer to the current question.
  const answer = form.get("answer");
  let changes;
  if (answer) {
    await limit("chat:" + user.id, 60, 60);
    changes = await chatChanges(c, { text: answer, version: c.version });
  }
  // Save the draft edit and the new attachment together.
  return db.$transaction(async (tx) => {
    await checkStorage(tx, user.id, file.size);
    const complaint = changes ? await commit(c, changes, tx) : await reviseEvidenceDraft(tx, c);
    const files = await listEvidence(c.id, tx);
    checkEvidenceCount(files);
    const saved = await tx.evidenceFile.create({
      data: { ...file, complaintId: c.id },
      select: evidenceMetadata,
    });
    return { version: complaint.version, files: [...files, saved], ...(form.has("answer") && { complaint }) };
  });
});
