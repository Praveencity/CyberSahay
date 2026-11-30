import { db } from "./db";
import { fail, language, string } from "./security";
import {
  categories,
  fields,
  nextField,
  SKIPPED,
  UNKNOWN,
  NOT_APPLICABLE,
  sensitive,
  label,
} from "./workflow";
import { draftReply } from "./ai";
// Look up the ID and owner together to keep private drafts scoped to one user.
export async function getComplaint(userId, id, client = db, select) {
  return (
    (await client.complaint.findFirst({ where: { userId, id }, select })) ||
    fail(404, "Complaint not found.")
  );
}
// Reject requests based on a draft that was already stale when it was loaded.
export function checkVersion(input, complaint) {
  if (input.version !== complaint.version)
    fail(409, "This draft changed. Reload before continuing.");
}
export function safeAnswer(value) {
  const text = string(value, 0, 4000);
  if (sensitive(text))
    fail(400, "Remove passwords, PINs, OTPs and card details before saving.");
  return text;
}
export async function commit(complaint, data, client = db) {
  // Repeat the version check in the write in case the draft changed after it was read.
  const result = await client.complaint.updateManyAndReturn({
    where: { id: complaint.id, userId: complaint.userId, version: complaint.version },
    // Save the new draft data and advance the version in the same write.
    data: { ...data, version: { increment: 1 } },
  });
  if (!result.length)
    fail(409, "This draft changed. Reload before continuing.");
  return result[0];
}
export function changes(input, complaint) {
  checkVersion(input, complaint);
  const category = input.category ?? complaint.category;
  if (!categories.includes(category)) fail(400, "Invalid category.");
  // Keep only the answers that belong to the selected category.
  const valid = fields(category);
  const answers = {};
  for (const key of valid) if (complaint.answers[key]) answers[key] = complaint.answers[key];
  if (input.answers !== undefined) {
    if (!input.answers || typeof input.answers !== "object" || Array.isArray(input.answers))
      fail(400, "Invalid answers.");
    for (const [key, value] of Object.entries(input.answers)) {
      if (!valid.includes(key)) fail(400, "Invalid complaint field.");
      answers[key] = safeAnswer(value);
    }
  }
  return {
    category,
    answers,
    language: language(input.language ?? complaint.language),
    status: nextField(category, answers) ? "IN_PROGRESS" : "DRAFT_READY",
  };
}
export async function chatChanges(complaint, input) {
  checkVersion(input, complaint);
  const field = nextField(complaint.category, complaint.answers);
  if (!field) fail(400, "Review your completed draft.");
  const answer = input.skip ? SKIPPED : safeAnswer(input.text);
  if (
    !answer ||
    (field === "description" &&
      [SKIPPED, UNKNOWN, NOT_APPLICABLE].includes(answer))
  )
    fail(400, "Describe the incident first.");
  const reply = await draftReply({
    answers: { ...complaint.answers, [field]: answer },
    category: complaint.category,
    opening: field === "description",
    language: complaint.language,
  });
  // Store the submitted answer and the next assistant reply in the transcript.
  const messages = [
    ...complaint.messages,
    {
      role: "user",
      text: [SKIPPED, UNKNOWN, NOT_APPLICABLE].includes(answer)
        ? label(answer, complaint.language)
        : answer,
    },
    reply.message,
  ];
  return {
    category: reply.category,
    answers: reply.answers,
    messages,
    status: reply.complete ? "DRAFT_READY" : "IN_PROGRESS",
  };
}

export async function chatTurn(complaint, input) {
  const updatedFields = await chatChanges(complaint, input);
  return commit(complaint, updatedFields);
}
