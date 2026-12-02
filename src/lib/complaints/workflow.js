import { schemas, patterns } from "../../config/categories.js";
import en from "../../locales/en.js";
import hi from "../../locales/hi.js";
import pa from "../../locales/pa.js";
import hinglish from "../../locales/hi-Latn.js";

const dictionaries = { en, hi, pa, "hi-Latn": hinglish };

export const dateFields = ["date", "startDate", "transactionDate", "orderDate", "discoveryDate", "reportDate"];

export const categories = Object.keys(schemas);

// Special markers stored when the user skips a question or doesn't know the answer.
export const UNKNOWN = "__unknown__";
export const SKIPPED = "__skipped__";
export const NOT_APPLICABLE = "__na__";

const optionalFields = new Set([
  "time",
  "suspect",
  "evidence",
  "actions",
  "recipient",
  "contact",
  "name",
  "sender",
  "seller",
  "safety",
  "reference",
  "startDate",
  "discoveryDate",
  "reportDate",
  "authority",
]);

const placeholderValues = new Set([UNKNOWN, SKIPPED, NOT_APPLICABLE]);

export function isRequired(fieldId) {
  return !optionalFields.has(fieldId);
}

// Extract valid secondary cybercrime categories stored inside answers._relatedCategories.
export function getRelatedCategories(answers = {}, primaryCategory = "") {
  const list = answers?._relatedCategories;
  if (!Array.isArray(list)) {
    return [];
  }
  const seen = new Set();
  const result = [];
  for (const item of list) {
    if (
      typeof item === "string" &&
      categories.includes(item) &&
      item !== primaryCategory &&
      !seen.has(item)
    ) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

// Return all questions for a complaint category (and optional related categories) without duplicates.
export function fieldsForComplaint(category, relatedCategories = []) {
  const primaryExtra = categories.includes(category) ? schemas[category] : schemas.other;
  const combinedExtra = [...primaryExtra];

  for (const extraCat of relatedCategories) {
    if (!categories.includes(extraCat) || extraCat === category) {
      continue;
    }
    for (const fieldId of schemas[extraCat]) {
      if (!combinedExtra.includes(fieldId)) {
        combinedExtra.push(fieldId);
      }
    }
  }

  return [
    "description",
    "date",
    "time",
    "platform",
    ...combinedExtra,
    "suspect",
    "evidence",
    "actions",
    "name",
    "contact",
    "startDate",
    "discoveryDate",
    "reportDate",
    "authority",
  ];
}

// Return all questions for a single complaint category in the order they are asked.
export function fields(category) {
  return fieldsForComplaint(category, []);
}

export function label(fieldId, lang = "en") {
  return dictionaries[lang]?.labels[fieldId] ?? en.labels[fieldId] ?? fieldId;
}

export const documentText = label;

export function question(fieldId, lang = "en") {
  return dictionaries[lang]?.questions[fieldId] ?? en.questions[fieldId] ?? label(fieldId, lang);
}

// Guess the best complaint category by counting keyword matches (used when AI is off).
export function classify(text) {
  const input = String(text).toLowerCase();
  let bestCategory = "other";
  let bestScore = 0;

  for (const [category, pattern] of Object.entries(patterns)) {
    const matches = input.match(pattern) || [];
    const uniqueCount = new Set(matches).size;
    if (uniqueCount > bestScore) {
      bestCategory = category;
      bestScore = uniqueCount;
    }
  }
  return bestCategory;
}

// Find the next unanswered field in the interview.
export function nextField(category, answers = {}) {
  const related = getRelatedCategories(answers, category);
  return fieldsForComplaint(category, related).find((id) => !answers[id]?.trim()) ?? null;
}

// Calculate completion percentage using only required fields with real answers.
export function progress(category, answers = {}) {
  const related = getRelatedCategories(answers, category);
  const required = fieldsForComplaint(category, related).filter(isRequired);
  const answered = required.filter(
    (id) => answers[id]?.trim() && !placeholderValues.has(answers[id]),
  );
  return Math.round((100 * answered.length) / required.length);
}

// Convert Hindi and Punjabi digits to 0-9 so sensitive-data checks work across scripts.
function normalizeDigits(text) {
  return String(text)
    .normalize("NFKC")
    .replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 2406))
    .replace(/[੦-੯]/g, (ch) => String(ch.charCodeAt(0) - 2662));
}

// Block saving actual OTPs, PINs, passwords, or card numbers.
export function sensitive(text) {
  const clean = normalizeDigits(text);
  const hasCode = /(?:otp|pin|cvv|ओटीपी|पिन|सीवीवी|ਓਟੀਪੀ|ਪਿੰਨ|ਸੀਵੀਵੀ)[\s:=#-]*(?:(?:is|was|hai|tha|है|था|ਹੈ|ਸੀ)\s*)?\d{3,8}\b/iu.test(clean);
  const hasPassword = /(?:password|पासवर्ड|ਪਾਸਵਰਡ)\s*(?:is\b|was\b|hai\b|tha\b|है|था|ਹੈ|ਸੀ|[:=])\s*\S+/iu.test(clean);
  const hasCardNumber = /\b(?:\d[ -]?){13,19}\b/.test(clean);
  return hasCode || hasPassword || hasCardNumber;
}

// Simple offline helper: read explicit "Field Name: Value" lines (e.g. "Incident date: 13 March").
export function extractFacts(description, category) {
  const text = String(description);
  const relevant = fields(category).filter((id) => id !== "description");
  const found = {};

  for (const line of text.split(/\r?\n/)) {
    const colon = line.search(/[:：]/);
    if (colon <= 0 || colon > 70) {
      continue;
    }

    const heading = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (!value || value.length > 300 || sensitive(value)) {
      continue;
    }

    const fieldId = relevant.find((id) =>
      Object.keys(dictionaries).some((lang) => label(id, lang).toLowerCase() === heading),
    );
    if (fieldId) {
      found[fieldId] = value;
    }
  }

  return found;
}
