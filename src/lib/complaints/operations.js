import { db } from "../db";
import { validLanguage } from "../auth";
import {
  categories,
  fieldsForComplaint,
  getRelatedCategories,
  nextField,
  SKIPPED,
  UNKNOWN,
  NOT_APPLICABLE,
  sensitive,
  label,
} from "./workflow";
import { answerFollowUp, draftReply, generateFormalNarrative } from "../ai";

// Look up the ID and owner together to keep private drafts scoped to one user.
export async function getComplaint(userId, id, client = db, select) {
  return client.complaint.findFirst({ where: { userId, id }, select });
}

// Check a complaint answer before saving it.
export function safeAnswer(value) {
  if (typeof value !== "string" || value.length > 4000) {
    return { error: "Invalid field.", status: 400 };
  }
  const text = value.trim();
  if (sensitive(text)) {
    return {
      error: "Remove passwords, PINs, OTPs and card details before saving.",
      status: 400,
    };
  }
  return { text };
}

// Save the edit only if this is still the latest version of the complaint.
export async function commit(complaint, data, client = db) {
  const result = await client.complaint.updateManyAndReturn({
    where: { id: complaint.id, userId: complaint.userId, version: complaint.version },
    data: { ...data, version: { increment: 1 } },
  });
  return result[0] ?? null;
}

// Prepare the category, related categories, answers, formal narrative, language and status from a review form.
export function changes(input, complaint) {
  if (input.version !== complaint.version) {
    return {
      error: "This draft changed. Reload before continuing.",
      status: 409,
    };
  }

  const category = input.category ?? complaint.category;
  if (!categories.includes(category)) {
    return { error: "Invalid category.", status: 400 };
  }

  // Validate optional secondary cybercrime categories.
  let relatedCategories = getRelatedCategories(complaint.answers, category);
  if (input.relatedCategories !== undefined) {
    if (!Array.isArray(input.relatedCategories)) {
      return { error: "Invalid related categories.", status: 400 };
    }
    relatedCategories = [];
    for (const rel of input.relatedCategories) {
      if (typeof rel !== "string" || !categories.includes(rel)) {
        return { error: "Invalid category.", status: 400 };
      }
      if (rel !== category && !relatedCategories.includes(rel)) {
        relatedCategories.push(rel);
      }
    }
  }

  const allowedFields = fieldsForComplaint(category, relatedCategories);
  const answers = {};
  for (const key of allowedFields) {
    if (complaint.answers[key]) {
      answers[key] = complaint.answers[key];
    }
  }

  // Preserve internal draft metadata keys (_reportedAt, _narrative, _relatedCategories).
  if (complaint.answers?._reportedAt) {
    answers._reportedAt = complaint.answers._reportedAt;
  }
  if (relatedCategories.length > 0) {
    answers._relatedCategories = relatedCategories;
  }

  let answersEdited = false;
  if (input.answers !== undefined) {
    if (!input.answers || typeof input.answers !== "object" || Array.isArray(input.answers)) {
      return { error: "Invalid answers.", status: 400 };
    }
    for (const [key, value] of Object.entries(input.answers)) {
      if (!allowedFields.includes(key)) {
        return { error: "Invalid complaint field.", status: 400 };
      }
      const checked = safeAnswer(value);
      if (checked.error) {
        return checked;
      }
      if (answers[key] !== checked.text) {
        answersEdited = true;
      }
      answers[key] = checked.text;
    }
  }

  // Allow direct editing of the formal narrative, or preserve existing unless regenerating.
  if (input.narrative !== undefined) {
    const checkedNarrative = safeAnswer(input.narrative);
    if (checkedNarrative.error) {
      return checkedNarrative;
    }
    if (checkedNarrative.text) {
      answers._narrative = checkedNarrative.text;
    }
  } else if (!answersEdited && !input.regenerateNarrative && complaint.answers?._narrative) {
    answers._narrative = complaint.answers._narrative;
  }

  const lang = input.language ?? complaint.language;
  if (!validLanguage(lang)) {
    return { error: "Invalid language.", status: 400 };
  }

  return {
    data: {
      category,
      answers,
      language: lang,
      status: nextField(category, answers) ? "IN_PROGRESS" : "DRAFT_READY",
    },
  };
}

// Process a user's chat message: either collect/extract complaint fields or answer a follow-up question.
export async function chatChanges(complaint, input) {
  if (input.version !== complaint.version) {
    return {
      error: "This draft changed. Reload before continuing.",
      status: 409,
    };
  }

  const field = nextField(complaint.category, complaint.answers);

  let answer = SKIPPED;
  if (!input.skip) {
    const checked = safeAnswer(input.text);
    if (checked.error) {
      return checked;
    }
    answer = checked.text;
  }

  const isPlaceholder = [SKIPPED, UNKNOWN, NOT_APPLICABLE].includes(answer);
  if (!answer || (field === "description" && isPlaceholder)) {
    return { error: "Describe the incident first.", status: 400 };
  }

  // If all fields are already filled, let the user keep asking the assistant cybercrime questions.
  if (!field) {
    if (isPlaceholder) {
      return { error: "Review your completed draft.", status: 400 };
    }
    const followUp = await answerFollowUp({
      category: complaint.category,
      answers: complaint.answers,
      language: complaint.language,
      latestMessage: answer,
    });
    return {
      data: {
        messages: [
          ...complaint.messages,
          { role: "user", text: answer },
          {
            role: "assistant",
            text: followUp.text,
            language: complaint.language,
            source: followUp.source,
          },
        ],
      },
    };
  }

  // Anchor relative dates ("today", "yesterday") to the original report timestamp.
  const reportedAt = complaint.answers?._reportedAt || new Date().toISOString();

  // On opening turn or placeholder (Skip / Unknown / N/A), write that field directly;
  // otherwise pass latestMessage to AI so it can distinguish a help question from an answer.
  const baseAnswers =
    field === "description" || isPlaceholder
      ? { ...complaint.answers, [field]: answer, _reportedAt: reportedAt }
      : { ...complaint.answers, _reportedAt: reportedAt };

  const reply = await draftReply({
    answers: baseAnswers,
    category: complaint.category,
    opening: field === "description",
    language: complaint.language,
    currentField: field,
    latestMessage: isPlaceholder ? undefined : answer,
    createdAt: complaint.createdAt,
  });

  const finalAnswers = { ...reply.answers };
  // Clear old formal narrative when new details arrive; regenerate automatically once draft is complete.
  delete finalAnswers._narrative;
  if (reply.complete) {
    finalAnswers._narrative = await generateFormalNarrative({
      category: reply.category,
      relatedCategories: getRelatedCategories(finalAnswers, reply.category),
      answers: finalAnswers,
      language: complaint.language,
      createdAt: complaint.createdAt,
    });
  }

  const messages = [
    ...complaint.messages,
    {
      role: "user",
      text: isPlaceholder ? label(answer, complaint.language) : answer,
    },
    reply.message,
  ];

  return {
    data: {
      category: reply.category,
      answers: finalAnswers,
      messages,
      status: reply.complete ? "DRAFT_READY" : "IN_PROGRESS",
    },
  };
}
