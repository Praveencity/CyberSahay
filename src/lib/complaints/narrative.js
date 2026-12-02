import { correctDescription, displayFact, hasFact } from "./assistance.js";
import { datePortion } from "./formatting.js";
import { dateFields, fieldsForComplaint, getRelatedCategories, label } from "./workflow.js";

// A factual fallback keeps the user's account, resolves dates from their source turns,
// and supplies separately stated details without inventing transitions or events.
export function buildTemplateNarrative(complaint) {
  const { answers = {}, category, language = "en" } = complaint;
  if (!hasFact(answers.description)) {
    return "";
  }

  const fields = fieldsForComplaint(category, getRelatedCategories(answers, category));
  let description = answers.description
    .trim()
    .replace(/^(?:hi|hello|namaste|नमस्ते|ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ)[,.! ]+/iu, "");

  const summaryFields = new Set(["date", "discoveryDate", "transactionDate", "amount", "loss"]);
  const details = [];

  for (const field of [...dateFields, "time", "amount", "fee", "loss"]) {
    if (!fields.includes(field) || !hasFact(answers[field])) {
      continue;
    }

    const value = displayFact(field, answers[field], complaint);
    if (dateFields.includes(field)) {
      description = correctDescription(description, datePortion(answers[field]), value);
    }

    const shouldAppendDetail =
      summaryFields.has(field) && !description.toLowerCase().includes(value.toLowerCase());
    if (shouldAppendDetail) {
      details.push(`${label(field, language)}: ${value}`);
    }
  }

  return [description, details.join(" · ")].filter(Boolean).join("\n\n");
}
