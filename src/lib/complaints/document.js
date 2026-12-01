import { getCategoryConfig } from "../../config/categories.js";
import { documentText } from "../../locales/complaint.js";
import {
  formatAbsoluteDate,
  normalizeAmount,
  normalizeDate,
  normalizeTime,
  specialValues,
} from "./formatting.js";
import { buildTemplateNarrative } from "./narrative.js";
import { detectConflicts } from "./validation.js";

function pickText(map, lang) {
  return map[lang] ?? map.en;
}
import {
  categories,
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

// Build the combined subject line for single or multi-category complaints.
function buildSubject(category, relatedCategories, lang, amountText) {
  const cfg = getCategoryConfig(category);
  let subject =
    amountText && cfg.subjectWithAmount
      ? pickText(cfg.subjectWithAmount, lang).replace("{amount}", amountText)
      : pickText(cfg.subject, lang);

  if (relatedCategories.length > 0) {
    const relatedNames = relatedCategories.map((c) => label(c, lang)).join(", ");
    subject += ` (${pickText(documentText.alsoInvolves, lang)}: ${relatedNames})`;
  }
  return subject;
}

// Combine category-specific requests cleanly without adding fund recovery when no financial loss occurred.
function buildCombinedRequest(category, relatedCategories, hasFinancialLoss, lang) {
  const allCats = [category, ...relatedCategories];
  const primaryCfg = getCategoryConfig(category);

  // If primary category is non-financial and no financial loss was reported, keep its non-financial request.
  if (!hasFinancialLoss && !primaryCfg.hasFinancialAspect) {
    return pickText(primaryCfg.request, lang);
  }

  // If any related category involves financial loss and primary didn't mention recovery, append financial assistance cleanly.
  if (
    hasFinancialLoss &&
    !primaryCfg.hasFinancialAspect &&
    allCats.some((c) => getCategoryConfig(c).hasFinancialAspect)
  ) {
    const finCat = allCats.find((c) => getCategoryConfig(c).hasFinancialAspect);
    return `${pickText(primaryCfg.request, lang)} ${pickText(getCategoryConfig(finCat).request, lang)}`;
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
    return { text: "[Sensitive credential redacted]", missing: true };
  }
  if (fieldId === "date" || fieldId === "transactionDate" || fieldId === "orderDate") {
    return { text: normalizeDate(raw, referenceTimestamp, lang), missing: false };
  }
  if (fieldId === "time") {
    return { text: normalizeTime(raw), missing: false };
  }
  if (fieldId === "amount" || fieldId === "fee") {
    return { text: normalizeAmount(raw), missing: false };
  }
  return { text: String(raw).trim(), missing: false };
}

function buildDetailRows(category, relatedCategories, answers, hasFinancialLoss, lang, referenceTimestamp) {
  const allFields = fieldsForComplaint(category, relatedCategories);
  const excluded = new Set(["description", "name", "contact", "suspect", "evidence"]);
  const importantSet = new Set(getCategoryConfig(category).importantFields || []);
  for (const rel of relatedCategories) {
    for (const f of getCategoryConfig(rel).importantFields || []) {
      importantSet.add(f);
    }
  }

  const rows = [];
  for (const fieldId of allFields) {
    if (excluded.has(fieldId)) continue;
    // Omit financial loss field when non-financial incident had no loss.
    if (fieldId === "loss" && !hasFinancialLoss && !answers.loss) continue;

    const raw = answers[fieldId];
    if (raw === NOT_APPLICABLE) continue;

    const isBlankOrSkipped = !raw || !String(raw).trim() || raw === SKIPPED;
    // Show "Not known" / "Not provided" only for important fields; omit empty optional fields.
    if (isBlankOrSkipped && !importantSet.has(fieldId)) continue;

    const formatted = formatFieldValue(fieldId, answers, lang, referenceTimestamp);
    rows.push({
      id: fieldId,
      label: label(fieldId, lang),
      value: formatted.text,
      missing: formatted.missing,
    });
  }
  return rows;
}

function safeCleanText(value) {
  if (!value || !String(value).trim()) return "";
  if (specialValues.includes(value) || sensitive(value)) return "";
  return String(value).trim();
}

// Build the shared normalized complaint structure used by both the website Preview and PDF generator.
export function buildComplaintDocument(complaint, files = []) {
  const lang = complaint.language || "en";
  const answers = complaint.answers || {};
  const category = categories.includes(complaint.category) ? complaint.category : "other";
  const relatedCategories = getRelatedCategories(answers, category);
  const config = getCategoryConfig(category);
  const referenceTimestamp = answers._reportedAt || complaint.createdAt;

  const preparedDate = new Intl.DateTimeFormat(
    lang === "hi-Latn" ? "en-IN" : lang + "-IN",
    { dateStyle: "long", timeZone: "Asia/Kolkata" },
  ).format(new Date());

  const rawAmount = answers.amount || answers.fee || answers.loss || "";
  const formattedAmount = safeCleanText(rawAmount) ? normalizeAmount(rawAmount) : "";
  const hasFinancialLoss = Boolean(
    formattedAmount && !/^(?:none|no|nil|zero|0)$/i.test(String(rawAmount).trim()),
  );

  const storedNarrative =
    typeof answers._narrative === "string" &&
    answers._narrative.trim() &&
    !sensitive(answers._narrative)
      ? answers._narrative.trim()
      : "";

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
    recipient: pickText(documentText.recipient, lang),
    subjectLabel: label("subject", lang),
    subject: buildSubject(category, relatedCategories, lang, formattedAmount),
    salutation: label("greeting", lang),
    intro: pickText(config.intro, lang),
    narrativeHeading: pickText(documentText.narrativeHeading, lang),
    narrative: storedNarrative || buildTemplateNarrative(complaint),
    detailsHeading: pickText(documentText.detailsHeading, lang),
    detailRows: buildDetailRows(
      category,
      relatedCategories,
      answers,
      hasFinancialLoss,
      lang,
      referenceTimestamp,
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
    possessedEvidence: safeCleanText(answers.evidence),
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
        lines.push(`${index + 1}. ${file.name}${file.note ? ` (${file.note})` : ""}`);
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
