import { nationalAcknowledgementPattern } from "../../config/reporting";
import { db } from "../db";
import { validLanguage } from "../auth";
import {
  categories,
  dateFields,
  fieldsForComplaint,
  getRelatedCategories,
  sensitive,
} from "./workflow";
import { assistanceTurn } from "../ai";
import { applyFactCorrection, assistanceView, documentLanguageFor, evidenceOptions, hasFact, incidentStatus, incidentText, sameEvent } from "./assistance";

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
export function changes(input, complaint, files = []) {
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
  const answers = { ...complaint.answers };
  delete answers._narrative;
  delete answers._narrativeLanguage;
  delete answers._narrativeValidated;

  answers._relatedCategories = relatedCategories;
  const workspace = { ...answers._assistance };
  const pending = new Set(workspace.pending || []);
  const pastDates = new Set(workspace.pastDates || []);
  const conflicts = { ...workspace.conflicts };
  const dateAnchors = { ...workspace.dateAnchors };
  const conflictDateAnchors = { ...workspace.conflictDateAnchors };

  let answersEdited = category !== complaint.category ||
    relatedCategories.join() !== getRelatedCategories(complaint.answers, complaint.category).join();
  if (answersEdited || input.confirmCategory === true) workspace.categoryConfirmed = true;
  else if (input.confirmCategory === false) workspace.categoryConfirmed = false;
  if (input.answers !== undefined) {
    if (!input.answers || typeof input.answers !== "object" || Array.isArray(input.answers)) {
      return { error: "Invalid answers.", status: 400 };
    }
    const fields = Object.entries(input.answers).sort(([a], [b]) => Number(b === "description") - Number(a === "description"));
    for (const [key, value] of fields) {
      if (!allowedFields.includes(key)) {
        return { error: "Invalid complaint field.", status: 400 };
      }
      const checked = safeAnswer(value);
      if (checked.error) {
        return checked;
      }
      if ((answers[key] || "") !== checked.text) {
        answersEdited = true;
        pending.delete(key);
        delete conflicts[key];
        delete conflictDateAnchors[key];
        if (input.answers.description === complaint.answers.description || input.answers.description === undefined) {
          applyFactCorrection(answers, workspace, key, answers[key], checked.text);
        }
        if (dateFields.includes(key)) {
          dateAnchors[key] = new Date().toISOString();
          pastDates.delete(key);
        }
      } else if (hasFact(checked.text) && pending.has(key) && !conflicts[key]) {
        pending.delete(key);
        answersEdited = true;
      }
      answers[key] = checked.text;
    }
  }

  if (input.confirmField !== undefined) {
    const field = input.confirmField;
    if (!allowedFields.includes(field) || !hasFact(answers[field]) ||
      (input.useCandidate === true && !hasFact(conflicts[field]))) return invalidEdit();
    if (input.useCandidate === true) {
      applyFactCorrection(answers, workspace, field, answers[field], conflicts[field]);
      pastDates.delete(field);
      answers[field] = conflicts[field];
      if (conflictDateAnchors[field]) dateAnchors[field] = conflictDateAnchors[field];
    }
    pending.delete(field);
    delete conflicts[field];
    delete conflictDateAnchors[field];
    answersEdited = true;
  }
  workspace.pending = [...pending];
  workspace.pastDates = [...pastDates];
  workspace.conflicts = conflicts;
  workspace.dateAnchors = dateAnchors;
  workspace.conflictDateAnchors = conflictDateAnchors;

  // Allow direct editing of the formal narrative, or preserve existing unless regenerating.
  if (input.narrative !== undefined) {
    const checkedNarrative = safeAnswer(input.narrative);
    if (checkedNarrative.error) {
      return checkedNarrative;
    }
    if (checkedNarrative.text) {
      answers._narrative = checkedNarrative.text;
      answers._narrativeLanguage = input.documentLanguage || documentLanguageFor(complaint);
    }
  } else if (!answersEdited && !input.regenerateNarrative && complaint.answers?._narrative) {
    answers._narrative = complaint.answers._narrative;
    answers._narrativeLanguage = complaint.answers._narrativeLanguage || complaint.language;
    if (complaint.answers._narrativeValidated === true) answers._narrativeValidated = true;
  }

  const lang = input.conversationLanguage ?? input.language ?? complaint.language;
  if (!validLanguage(lang)) {
    return { error: "Invalid language.", status: 400 };
  }

  if (input.documentLanguage !== undefined) {
    if (!validLanguage(input.documentLanguage)) return { error: "Invalid language.", status: 400 };
    answers._documentLanguage = input.documentLanguage;
    if (input.documentLanguage !== documentLanguageFor(complaint) && input.narrative === undefined) {
      delete answers._narrative;
      delete answers._narrativeLanguage;
      delete answers._narrativeValidated;
    }
  } else if (input.conversationLanguage !== undefined && !answers._documentLanguage) {
    answers._documentLanguage = documentLanguageFor(complaint);
  }
  if (answersEdited || input.narrative !== undefined || input.documentLanguage !== undefined || input.regenerateNarrative === true) workspace.reviewed = false;
  if (input.workspace !== undefined) {
    const error = editWorkspace(input.workspace, workspace, { ...complaint, category, answers }, files);
    if (error) return error;
  }
  answers._assistance = workspace;
  return { data: { category, answers, language: lang, status: incidentStatus(complaint, answers) } };
}


function invalidEdit() {
  return { error: "Invalid incident update.", status: 400 };
}

function editWorkspace(edit, state, complaint, files) {
  if (!edit || typeof edit !== "object") return invalidEdit();
  const { answers, category } = complaint;
  const view = assistanceView(complaint, files);
  if (edit.type === "action") {
    if (!view.actions.some(({ id }) => id === edit.id) || typeof edit.completed !== "boolean") return invalidEdit();
    const completed = new Set(state.completed || []);
    if (edit.completed) completed.add(edit.id);
    else completed.delete(edit.id);
    state.completed = [...completed];
  } else if (edit.type === "evidence") {
    const allowed = evidenceOptions(category, getRelatedCategories(answers, category));
    if (!allowed.some(({ id }) => id === edit.id) ||
      !["notProvided", "available", "unavailable", "optional"].includes(edit.status) ||
      (edit.fileId && !files.some(({ id }) => id === edit.fileId))) return invalidEdit();
    state.evidence = {
      ...state.evidence,
      [edit.id]: { status: edit.status, fileId: edit.fileId || "", manual: true },
    };
  } else if (edit.type === "timeline") {
    const events = state.timeline || [];
    const existing = events.find(({ id }) => id === edit.id);
    if (edit.id && !existing) return invalidEdit();
    if (edit.remove === true && existing) {
      state.timeline = events.filter(({ id }) => id !== edit.id);
      state.removed = [...(state.removed || []), existing].slice(-50);
      return null;
    }
    const description = incidentText(edit.description, 600);
    const date = incidentText(edit.date, 100);
    const time = incidentText(edit.time, 100);
    if (!description || (edit.date && !date) || (edit.time && !time) || (!existing && events.length >= 50)) return invalidEdit();
    const event = { id: existing?.id || globalThis.crypto.randomUUID(), description, date, time,
      anchor: existing?.date === date ? existing.anchor : new Date().toISOString(), edited: true };
    if (events.some((item) => item.id !== event.id && sameEvent(item, event))) return invalidEdit();
    state.timeline = existing ? events.map((item) => item.id === edit.id ? event : item) : [...events, event];
  } else if (edit.type === "review") {
    if (!view.ready || typeof edit.reviewed !== "boolean") return invalidEdit();
    state.reviewed = edit.reviewed;
  } else if (edit.type === "report") {
    const provided = typeof edit.acknowledgement === "string" ? edit.acknowledgement.trim() : "";
    const acknowledgement = nationalAcknowledgementPattern.test(provided)
      ? provided : incidentText(provided, 100);
    if (typeof edit.acknowledgement !== "string" || (provided && !acknowledgement) || typeof edit.reported !== "boolean") return invalidEdit();
    state.report = { acknowledgement, reported: edit.reported };
  } else {
    return invalidEdit();
  }
  return null;
}

export async function chatChanges(complaint, input, files = [], attached = false) {
  if (input.version !== complaint.version) {
    return { error: "This draft changed. Reload before continuing.", status: 409 };
  }
  const checked = safeAnswer(input.text ?? (attached ? "" : undefined));
  if (checked.error) return checked;
  if (!checked.text && !attached) return { error: "Enter a message.", status: 400 };
  return { data: await assistanceTurn(complaint, checked.text, files, new Date(), attached) };
}
