import { getCategoryConfig } from "../../config/categories.js";
import { documentText } from "../../locales/complaint.js";
import { confirmedComplaint, describesPayment, documentLanguageFor } from "./assistance.js";
import {
  formatAbsoluteDate,
  normalizeAmount,
  normalizeDate,
  normalizeTime,
  specialValues,
} from "./formatting.js";
import { buildTemplateNarrative } from "./narrative.js";
import { detectConflicts } from "./validation.js";
import {
  categories,
  dateFields,
  fieldsForComplaint,
  getRelatedCategories,
  label,
  NOT_APPLICABLE,
  sensitive,
  SKIPPED,
  UNKNOWN,
} from "./workflow.js";

// Re-export helpers so existing imports continue working from one place.
export {
  buildTemplateNarrative,
  detectConflicts,
  formatAbsoluteDate,
  normalizeAmount,
  normalizeDate,
  normalizeTime,
};

function pickText(map, lang) {
  return map[lang] ?? map.en;
}

// Build the combined subject line for single or multi-category complaints.
function buildSubject(category, relatedCategories, lang, amountText) {
  const cfg = getCategoryConfig(category);
  let subject =
    amountText && cfg.subjectWithAmount
      ? pickText(cfg.subjectWithAmount, lang).replace("{amount}", amountText)
      : pickText(cfg.subject, lang);

  if (relatedCategories.length > 0) {
    const relatedNames = relatedCategories.map((cat) => label(cat, lang)).join(", ");
    subject += ` (${pickText(documentText.alsoInvolves, lang)}: ${relatedNames})`;
  }

  return subject;
}

// Combine category-specific requests cleanly without adding fund recovery when no financial loss occurred.
function buildCombinedRequest(category, relatedCategories, hasFinancialLoss, lang) {
  const allCats = [category, ...relatedCategories];
  const primaryCfg = getCategoryConfig(category);

  if (!hasFinancialLoss && primaryCfg.hasFinancialAspect) {
    return pickText(documentText.investigate, lang);
  }
  if (!hasFinancialLoss && !primaryCfg.hasFinancialAspect) {
    return pickText(primaryCfg.request, lang);
  }

  const financialCategory = allCats.find((cat) => getCategoryConfig(cat).hasFinancialAspect);
  if (hasFinancialLoss && !primaryCfg.hasFinancialAspect && financialCategory) {
    const primaryRequest = pickText(primaryCfg.request, lang);
    const financialRequest = pickText(getCategoryConfig(financialCategory).request, lang);
    return `${primaryRequest} ${financialRequest}`;
  }

  return pickText(primaryCfg.request, lang);
}

// Normalize a single answer value safely without exposing secrets or raw placeholders.
function formatFieldValue(fieldId, answers, lang, referenceTimestamp) {
  const raw = answers[fieldId];
  if (!raw || !String(raw).trim()) {
    return { text: pickText(documentText.notProvided, lang), missing: true };
  }
  if (raw === UNKNOWN) {
    return { text: pickText(documentText.notKnown, lang), missing: true };
  }
  if (raw === SKIPPED) {
    return { text: pickText(documentText.notProvided, lang), missing: true };
  }
  if (raw === NOT_APPLICABLE) {
    return { text: label(NOT_APPLICABLE, lang), missing: true };
  }
  if (sensitive(raw)) {
    return { text: "", missing: true };
  }
  if (dateFields.includes(fieldId)) {
    const anchor = answers._assistance?.dateAnchors?.[fieldId] || referenceTimestamp;
    const isPast = answers._assistance?.pastDates?.includes(fieldId);
    return { text: normalizeDate(raw, anchor, lang, isPast), missing: false };
  }
  if (fieldId === "time") {
    return { text: normalizeTime(raw), missing: false };
  }
  if (fieldId === "amount" || fieldId === "fee" || fieldId === "loss") {
    return { text: normalizeAmount(raw), missing: false };
  }
  return { text: String(raw).trim(), missing: false };
}

function buildDetailRows(
  category,
  relatedCategories,
  answers,
  hasFinancialLoss,
  lang,
  referenceTimestamp
) {
  const allFields = fieldsForComplaint(category, relatedCategories);
  const excluded = new Set(["description", "name", "contact", "suspect", "evidence", "authority"]);
  const importantSet = new Set(getCategoryConfig(category).importantFields || []);

  for (const rel of relatedCategories) {
    for (const field of getCategoryConfig(rel).importantFields || []) {
      importantSet.add(field);
    }
  }

  const rows = [];
  for (const fieldId of allFields) {
    if (excluded.has(fieldId)) {
      continue;
    }
    // Omit financial loss field when non-financial incident had no loss.
    if (fieldId === "loss" && !hasFinancialLoss && !answers.loss) {
      continue;
    }

    const raw = answers[fieldId];
    if (raw === NOT_APPLICABLE || (raw && sensitive(raw))) {
      continue;
    }
    if (
      fieldId === "impact" &&
      allFields.includes("activity") &&
      repeatsActivity(raw, answers.activity)
    ) {
      continue;
    }

    const disputed =
      answers._assistance?.pending?.includes(fieldId) ||
      answers._assistance?.conflicts?.[fieldId];
    const unknownMatters = importantSet.has(fieldId) || fieldId === "startDate";
    const isEmptyOrPlaceholder = !raw || raw === SKIPPED || raw === UNKNOWN;

    if (isEmptyOrPlaceholder && !(unknownMatters && (raw === UNKNOWN || disputed))) {
      continue;
    }

    const formatted = disputed
      ? { text: pickText(documentText.toConfirm, lang), missing: true }
      : formatFieldValue(fieldId, answers, lang, referenceTimestamp);

    rows.push({
      id: fieldId,
      label: label(fieldId, lang),
      value: formatted.text,
      missing: formatted.missing,
    });
  }

  return rows;
}

function repeatsActivity(impact, activity) {
  if (typeof impact !== "string" || typeof activity !== "string") {
    return false;
  }

  const normalizeKey = (value) =>
    value
      .toLowerCase()
      .replace(/^\s*(?:they are |they were |they |the account is )/u, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();

  const describedActivity = normalizeKey(activity);
  return describedActivity.length >= 12 && normalizeKey(impact) === describedActivity;
}

function safeCleanText(value) {
  if (!value || !String(value).trim()) {
    return "";
  }
  if (specialValues.includes(value) || sensitive(value)) {
    return "";
  }
  return String(value).trim();
}

function formalEvidence(text) {
  if (!text) {
    return "";
  }

  const negativeOnlyPattern = /^(?:no|none|nothing|nahi|नहीं|ਨਹੀਂ)[.!]?$/iu;
  const lacksEvidencePattern =
    /^(?:no,?\s+i (?:do not|don['’]t) have|i (?:do not|don['’]t) have|mere paas .* nahi|मेरे पास .* नहीं|ਮੇਰੇ ਕੋਲ .* ਨਹੀਂ)/iu;
  if (negativeOnlyPattern.test(text) || lacksEvidencePattern.test(text)) {
    return "";
  }

  const stripped = text
    .replace(
      /^(?:(?:yes|haan|ji haan|हाँ|जी हाँ|ਹਾਂ|ਜੀ ਹਾਂ)[, ]+)?(?:i (?:also )?have(?: got)?|we have|mere paas|मेरे पास|ਮੇਰੇ ਕੋਲ)\s+/iu,
      ""
    )
    .replace(/^(?:yes|haan|ji haan|हाँ|जी हाँ|ਹਾਂ|ਜੀ ਹਾਂ)[, ]+/iu, "")
    .replace(/\s+(?:hai|hain|है|हैं|ਹੈ|ਹਨ)[.!]?$/iu, "")
    .trim()
    .replace(/\.$/, "");

  if (/^(?:yes|haan|ji haan|हाँ|जी हाँ|ਹਾਂ|ਜੀ ਹਾਂ)[.!]?$/iu.test(stripped)) {
    return "";
  }
  return stripped;
}

// Build the shared normalized complaint structure used by both the website Preview and PDF generator.
export function buildComplaintDocument(complaint, files = []) {
  const lang = documentLanguageFor(complaint);
  const { answers = {} } = confirmedComplaint(complaint);
  const category = categories.includes(complaint.category) ? complaint.category : "other";
  const relatedCategories = getRelatedCategories(answers, category).filter((id) => {
    if (id !== "payment") {
      return true;
    }
    if (answers._assistance?.categoryConfirmed || answers._assistance?.paymentSupported === true) {
      return true;
    }
    return answers._assistance?.paymentSupported !== false && describesPayment(answers.description);
  });

  const config = getCategoryConfig(category);
  const referenceTimestamp = answers._reportedAt || complaint.createdAt;
  const preparedDate = new Intl.DateTimeFormat(
    lang === "hi-Latn" ? "en-IN" : `${lang}-IN`,
    { dateStyle: "long", timeZone: "Asia/Kolkata" }
  ).format(new Date());

  const relevantFields = fieldsForComplaint(category, relatedCategories);
  const rawAmount =
    ["amount", "fee", "loss"]
      .filter((id) => relevantFields.includes(id))
      .map((id) => safeCleanText(answers[id]))
      .find(Boolean) || "";
  const amount = normalizeAmount(rawAmount);

  const hasPositiveRupeeAmount =
    /^₹[\d,]+(?:\.\d{1,2})?$/.test(amount) && Number(amount.replace(/[^\d.]/g, "")) > 0;
  const financialContextPresent =
    category === "payment" ||
    relatedCategories.includes("payment") ||
    describesPayment(answers.description) ||
    Boolean(answers.loss && relevantFields.includes("loss"));
  const hasFinancialLoss = hasPositiveRupeeAmount && financialContextPresent;
  const formattedAmount = hasFinancialLoss ? amount : "";

  const storedNarrativeValid =
    (answers._narrativeLanguage || complaint.language || "en") === lang &&
    typeof answers._narrative === "string" &&
    answers._narrative.trim() &&
    !sensitive(answers._narrative);
  const storedNarrative = storedNarrativeValid ? answers._narrative.trim() : "";

  const fallbackNarrative = buildTemplateNarrative({
    ...complaint,
    language: lang,
    answers: { ...answers, _relatedCategories: relatedCategories },
  });

  const authority = safeCleanText(answers.authority);
  const recipient = authority
    ? `${pickText(documentText.to, lang)}\n${authority}`
    : pickText(documentText.recipient, lang);

  const nameField = formatFieldValue("name", answers, lang, referenceTimestamp);
  const contactField = formatFieldValue("contact", answers, lang, referenceTimestamp);

  return {
    language: lang,
    category,
    relatedCategories,
    heading: pickText(documentText.heading, lang),
    referenceLabel: pickText(documentText.referenceLabel, lang),
    reference: complaint.id.slice(-8).toUpperCase(),
    preparedDateLabel: pickText(documentText.preparedDateLabel, lang),
    preparedDate,
    recipient,
    subjectLabel: label("subject", lang),
    subject: buildSubject(category, relatedCategories, lang, formattedAmount),
    salutation: label("greeting", lang),
    intro: pickText(config.intro, lang),
    narrativeHeading: pickText(documentText.narrativeHeading, lang),
    narrative: storedNarrative || fallbackNarrative,
    detailsHeading: pickText(documentText.detailsHeading, lang),
    detailRows: buildDetailRows(
      category,
      relatedCategories,
      answers,
      hasFinancialLoss,
      lang,
      referenceTimestamp
    ),
    suspectHeading: pickText(documentText.suspectHeading, lang),
    suspectText: safeCleanText(answers.suspect),
    evidenceHeading: pickText(documentText.evidenceHeading, lang),
    uploadedEvidenceLabel: pickText(documentText.uploadedEvidenceLabel, lang),
    uploadedFiles: files.map((file) => ({
      id: file.id,
      name: file.name,
      note: file.note && !sensitive(file.note) ? file.note : "",
    })),
    possessedEvidenceLabel: pickText(documentText.possessedEvidenceLabel, lang),
    possessedEvidence: formalEvidence(safeCleanText(answers.evidence)),
    recommendedEvidence: config.evidenceTypes[lang] || config.evidenceTypes.en,
    request: buildCombinedRequest(category, relatedCategories, hasFinancialLoss, lang),
    complainantHeading: pickText(documentText.complainantHeading, lang),
    complainantNameLabel: label("name", lang),
    complainantName: nameField.missing ? "" : nameField.text,
    complainantContactLabel: label("contact", lang),
    complainantContact: contactField.missing ? "" : contactField.text,
    closing: label("closing", lang),
    signatureLabel: pickText(documentText.signatureLabel, lang),
    disclaimer: pickText(documentText.disclaimer, lang),
  };
}

// Convert the normalized complaint document into clean plain text for Copy Text.
export function formatComplaintText(complaint, files = []) {
  const doc = buildComplaintDocument(complaint, files);
  const divider = "----------------------------------------";

  const lines = [
    doc.heading.toUpperCase(),
    `${doc.referenceLabel}: ${doc.reference}  |  ${doc.preparedDateLabel}: ${doc.preparedDate}`,
    divider,
    "",
    doc.recipient,
    "",
    `${doc.subjectLabel}: ${doc.subject}`,
    "",
    doc.salutation,
    "",
    doc.intro,
  ];

  if (doc.narrative) {
    lines.push("", `${doc.narrativeHeading}:`, doc.narrative);
  }

  if (doc.detailRows.length > 0) {
    lines.push("", `${doc.detailsHeading}:`, divider);
    for (const row of doc.detailRows) {
      lines.push(`${row.label}: ${row.value}`);
    }
    lines.push(divider);
  }

  if (doc.suspectText) {
    lines.push("", `${doc.suspectHeading}:`, doc.suspectText);
  }

  if (doc.uploadedFiles.length > 0 || doc.possessedEvidence) {
    lines.push("", `${doc.evidenceHeading}:`);
    if (doc.uploadedFiles.length > 0) {
      lines.push(`${doc.uploadedEvidenceLabel}:`);
      doc.uploadedFiles.forEach((file, index) => {
        const noteSuffix = file.note ? ` (${file.note})` : "";
        lines.push(`${index + 1}. ${file.name}${noteSuffix}`);
      });
    }
    if (doc.possessedEvidence) {
      lines.push(`${doc.possessedEvidenceLabel}: ${doc.possessedEvidence}`);
    }
  }

  lines.push("", doc.request, "", `${doc.complainantHeading}:`);
  lines.push(`${doc.complainantNameLabel}: ${doc.complainantName || "____________________"}`);
  lines.push(`${doc.complainantContactLabel}: ${doc.complainantContact || "____________________"}`);
  lines.push("", doc.closing);
  if (doc.complainantName) {
    lines.push(doc.complainantName);
  }
  lines.push(`${doc.signatureLabel}: ____________________`);
  lines.push(doc.preparedDate, "", divider, doc.disclaimer);

  return lines.join("\n");
}
