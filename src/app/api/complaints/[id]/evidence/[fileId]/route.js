import { db } from "@/lib/db";
import { checkVersion, getComplaint } from "@/lib/complaints";
import { listEvidence, reviseEvidenceDraft } from "@/lib/evidence";
import { body, endpoint, fail, owner } from "@/lib/security";

// endpoint() handles API errors and checks the request origin for writes.
export const GET = endpoint(async (_request, { params }) => {
  const { id: userId } = await owner();
  const { id: complaintId, fileId } = await params;

  // Look up the file only within the signed-in user's complaint.
  const file = await db.evidenceFile.findFirst({
    where: { id: fileId, complaintId, complaint: { userId } },
    select: { name: true, mediaType: true, bytes: true, size: true },
  });
  if (!file) fail(404, "Evidence file not found.");

  // The download header requires escaping these characters as well.
  const filename = encodeURIComponent(file.name).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16)}`,
  );

  // Send the original bytes as a private download with content protections.
  return new Response(file.bytes, {
    headers: {
      "Content-Type": file.mediaType,
      "Content-Length": String(file.size),
      // Ask the browser to download the file and preserve Unicode in the suggested name.
      "Content-Disposition": "attachment; filename*=UTF-8''" + filename,
      // Keep this user’s evidence out of the browser and shared HTTP caches.
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      // Ask the browser to use the declared media type.
      "X-Content-Type-Options": "nosniff",
    },
  });
});

export const DELETE = endpoint(async (request, { params }) => {
  const { id: userId } = await owner();
  const { id: complaintId, fileId } = await params;
  const complaint = await getComplaint(userId, complaintId);

  // Reject the delete if the browser is working with an older draft version.
  const data = await body(request);
  checkVersion(data, complaint);

  // Roll back the draft revision if the evidence deletion fails.
  return db.$transaction(async (tx) => {
    const { version } = await reviseEvidenceDraft(tx, complaint);
    const { count } = await tx.evidenceFile.deleteMany({
      where: { id: fileId, complaintId },
    });
    if (!count) fail(404, "Evidence file not found.");

    const files = await listEvidence(complaintId, tx);
    return { version, files };
  });
});
