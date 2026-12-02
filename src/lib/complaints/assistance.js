import { getCategoryConfig } from "../../config/categories.js";
import { portalLanguages } from "../../config/languages.js";
import { financialFraudHelpline } from "../../config/reporting.js";
import { words } from "../../locales/portal.js";
import {
  ambiguousDate,
  normalizeAmount,
  normalizeDate,
  normalizeTime,
  specialValues,
} from "./formatting.js";
import {
  categories,
  dateFields,
  fieldsForComplaint,
  getRelatedCategories,
  label,
  NOT_APPLICABLE,
  question as fieldQuestion,
  sensitive,
  SKIPPED,
  UNKNOWN,
} from "./workflow.js";

// ---------------------------------------------------------------------------
// Constants and domain patterns
// ---------------------------------------------------------------------------

const PRIVATE_FIELDS = ["name", "contact", "authority"];
const VALID_STAGES = ["understand", "protect", "preserve", "prepare", "report"];
const EVIDENCE_STATES = ["available", "unavailable", "optional"];
const RISK_CATEGORY_MAP = {
  financialLoss: "payment",
  accountAccess: "social",
  physicalDanger: "danger",
};
const MONETARY_FIELDS = ["amount", "fee", "loss"];
const MARKER_KINDS = {
  unknown: UNKNOWN,
  unavailable: UNKNOWN,
  notApplicable: NOT_APPLICABLE,
};

const AMOUNT_TOKEN_PATTERN =
  /(?:₹|INR|Rs\.?|रु\.?)\s*[\p{Nd},]+(?:\.\p{Nd}+)?|[\p{Nd},]+(?:\.\p{Nd}+)?(?:\s+(?:rupees?|rupaye|रुपये|ਰੁਪਏ))?/giu;
const AMOUNT_CORRECTION_PATTERN =
  /(?:₹|INR|Rs\.?|रु\.?)\s*[\p{Nd},]+(?:\.\p{Nd}+)?|[\p{Nd},]+(?:\.\p{Nd}+)?\s*(?:rupees?|rupaye|रुपये|ਰੁਪਏ)/giu;
const TIME_TOKEN_PATTERN =
  /(?:(?:approx\.?|approximately|around|about|near|roughly|lagbhag|लगभग|ਲਗਭਗ)\s+)?[\p{Nd}]{1,2}(?::[\p{Nd}]{2})?\s*(?:am|pm)?/giu;
const EMAIL_PATTERN = /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i;
const INDIAN_PHONE_PATTERN = /(?<![\d,])(?:\+91[ -]?)?[6-9]\d{9}(?!\d)/;
const INSTRUCTION_SUGGESTION_PATTERN =
  /^(?:provide|enter|share|tell|mention|give|state|describe|specify|upload|write|send|type|add|explain)\b/i;

function takeLimitedList(value, limit = 20) {
  return Array.isArray(value) ? value.slice(0, limit) : [];
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function removeQuestionSentences(text) {
  return text
    .split(/(?<=[.!?।？])\s+/u)
    .filter((part) => !/[?？]$/.test(part.trim()))
    .join(" ")
    .trim();
}

// ---------------------------------------------------------------------------
// Core incident text, status, and view helpers
// ---------------------------------------------------------------------------

export function incidentText(value, max = 4000) {
  if (typeof value !== "string") {
    return "";
  }
  const trimmed = value.trim();
  if (trimmed.length > max || sensitive(trimmed)) {
    return "";
  }
  return trimmed;
}

export function hasFact(value) {
  return Boolean(incidentText(value) && !specialValues.includes(value));
}

export function draftAvailable(answers) {
  return hasFact(answers?.description);
}

export function incidentStatus(complaint, answers) {
  const verified = confirmedComplaint({ ...complaint, answers });
  if (!draftAvailable(verified.answers)) {
    return "IN_PROGRESS";
  }
  return complaint.status === "DOCUMENT_GENERATED" ? complaint.status : "DRAFT_READY";
}

export function evidenceOptions(category, related = [], language = "en") {
  const options = [];
  for (const id of [category, ...related]) {
    const { evidenceTypes } = getCategoryConfig(id);
    const titles = evidenceTypes[language] || evidenceTypes.en;
    titles.forEach((title, index) => {
      options.push({ id: `${id}:${index}`, title });
    });
  }
  return options;
}

export function assistanceView(complaint, files = []) {
  const { category, answers, language } = complaint;
  const state = answers._assistance || {};
  const related = getRelatedCategories(answers, category);
  const fields = fieldsForComplaint(category, related);

  const importantFieldIds = ["description"];
  for (const id of [category, ...related]) {
    importantFieldIds.push(...getCategoryConfig(id).importantFields);
  }
  const important = new Set(importantFieldIds);

  const conflicts = Object.entries(state.conflicts || {}).filter(([field]) =>
    fields.includes(field)
  );
  const missing = fields.filter(
    (field) => !hasFact(answers[field]) && !specialValues.includes(answers[field])
  );

  const selection = state.evidenceSelection;
  const evidence = evidenceOptions(category, related, language)
    .filter(({ id }) => {
      if (!selection || selection.includes(id) || state.evidence?.[id]) {
        return true;
      }
      const categoryPrefix = id.split(":")[0];
      return !selection.some((selectedKey) => selectedKey.split(":")[0] === categoryPrefix);
    })
    .map((item) => {
      const detail = state.evidence?.[item.id];
      const file = files.find(({ id }) => id === detail?.fileId);
      const status = file ? "uploaded" : detail?.status || "notProvided";
      return { ...item, status, file };
    });

  const selectedActions = { ...state.actions };
  const canSuggestCategoryActions =
    (!state.stage || state.categoryConfirmed) &&
    (category !== "other" || draftAvailable(answers));
  if (canSuggestCategoryActions) {
    for (const key of [category, ...related]) {
      selectedActions[key] ||= "next";
    }
  }

  const actions = Object.entries(selectedActions)
    .filter(([id]) => id === "danger" || categories.includes(id))
    .map(([id, priority]) => ({
      id,
      priority,
      completed: Boolean(state.completed?.includes(id)),
      description: id === "danger" ? "" : getCategoryConfig(id).safetyGuidance[language],
    }))
    .sort((a, b) => {
      const completionDiff = Number(a.completed) - Number(b.completed);
      if (completionDiff !== 0) {
        return completionDiff;
      }
      return Number(b.priority === "urgent") - Number(a.priority === "urgent");
    });

  const confirmed = fields.filter(
    (field) =>
      hasFact(answers[field]) &&
      !state.pending?.includes(field) &&
      !state.conflicts?.[field]
  );

  return {
    related,
    fields,
    conflicts,
    evidence,
    actions,
    state,
    confirmed,
    importantMissing: missing.filter((field) => important.has(field)),
    optionalMissing: missing.filter((field) => !important.has(field)),
    ready: draftAvailable(confirmedComplaint(complaint).answers),
  };
}

export function displayFact(field, value, complaint) {
  const { answers, language, createdAt } = complaint;
  if (dateFields.includes(field)) {
    const anchor = answers._assistance?.dateAnchors?.[field] || answers._reportedAt || createdAt;
    const isPast = answers._assistance?.pastDates?.includes(field);
    return normalizeDate(value, anchor, language, isPast);
  }
  if (field === "time") {
    return normalizeTime(value);
  }
  if (MONETARY_FIELDS.includes(field)) {
    return normalizeAmount(value);
  }
  return value;
}

// ---------------------------------------------------------------------------
// Timeline sorting and fact comparison
// ---------------------------------------------------------------------------

export function sortTimeline(timeline) {
  return [...timeline].sort((a, b) => timelineKey(a) - timelineKey(b));
}

function timelineKey(event) {
  const date = normalizeDate(event.date, event.anchor, "en", event.past);
  if (!/^(?:\d{4}-\d{2}-\d{2}|\d{1,2} [a-z]+ \d{4})$/i.test(date)) {
    return Number.MAX_SAFE_INTEGER;
  }

  const day = Date.parse(`${date} UTC`);
  const clock = normalizeTime(event.time).match(
    /^(?:Approximately )?(\d{1,2}):(\d{2}) (AM|PM)$/
  );
  let minutes = 0;
  if (clock) {
    const hour24 = (Number(clock[1]) % 12) + (clock[3] === "PM" ? 12 : 0);
    minutes = hour24 * 60 + Number(clock[2]);
  }

  return Number.isFinite(day) ? day + minutes * 60000 : Number.MAX_SAFE_INTEGER;
}

function sameFact(
  field,
  first,
  second,
  firstAnchor,
  secondAnchor,
  firstPast = false,
  secondPast = false
) {
  if (dateFields.includes(field)) {
    const firstDate = normalizeDate(first, firstAnchor, "en", firstPast).toLowerCase();
    const secondDate = normalizeDate(second, secondAnchor, "en", secondPast).toLowerCase();
    return firstDate === secondDate;
  }
  if (first.toLowerCase() === second.toLowerCase()) {
    return true;
  }
  if (field === "time") {
    return normalizeTime(first) === normalizeTime(second);
  }
  if (MONETARY_FIELDS.includes(field)) {
    return normalizeAmount(first) === normalizeAmount(second);
  }
  return false;
}

export function sameEvent(first, second) {
  const normalizeText = (text) => text.toLowerCase().replace(/[\p{P}\s]+/gu, " ").trim();
  const sameDescription = normalizeText(first.description) === normalizeText(second.description);
  const sameDate = sameFact(
    "date",
    first.date,
    second.date,
    first.anchor,
    second.anchor,
    first.past,
    second.past
  );
  const sameTime = sameFact("time", first.time, second.time);
  return sameDescription && sameDate && sameTime;
}

// ---------------------------------------------------------------------------
// Fact grounding and domain classification guards
// ---------------------------------------------------------------------------

function comparable(text) {
  return text
    .normalize("NFC")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function quoted(raw, source, max) {
  const value = incidentText(raw, max);
  if (!hasFact(value) || /\[identifier\s+withheld\]|\[redacted\]/i.test(value)) {
    return "";
  }

  // When AI echoes a redacted email/phone placeholder from the prompt, ground it against the real message.
  if (/\[(?:email|phone)\s+redacted\]/i.test(value)) {
    const pattern = escapeRegExp(value)
      .replace(/\\\[email redacted\\\]/gi, "\\b[\\w.+-]+@[\\w.-]+\\.[a-z]{2,}\\b")
      .replace(/\\\[phone redacted\\\]/gi, "(?:\\+91[ -]?)?[6-9]\\d{9}")
      .replaceAll(" ", "\\s+");
    return source.match(new RegExp(pattern, "iu"))?.[0]?.trim() || "";
  }

  if (source.includes(value)) {
    return value;
  }

  const target = comparable(value).replace(/[.!?।]+$/, "");
  const sentences = [...source.matchAll(/[^.!?।\n]+/gu)];
  const matchedSentence = sentences.find(([sentence]) => comparable(sentence) === target);
  if (matchedSentence) {
    return matchedSentence[0].trim();
  }

  // For smaller facts, allow innocuous capitalization/whitespace differences while retaining source spelling.
  const escaped = escapeRegExp(target).replaceAll(" ", "\\s+");
  if (!escaped) {
    return "";
  }
  const fuzzyPattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu");
  return source.match(fuzzyPattern)?.[0]?.trim() || "";
}

function groundedFactValue(field, entry, sourceText) {
  const direct = quoted(entry?.value, sourceText);
  if (direct) {
    return direct;
  }

  const quoteText = quoted(entry?.quote, sourceText);
  if (!quoteText) {
    return "";
  }

  if (MONETARY_FIELDS.includes(field) && typeof entry?.value === "string") {
    const targetAmount = normalizeAmount(entry.value);
    if (targetAmount.startsWith("₹")) {
      const tokens = quoteText.match(AMOUNT_TOKEN_PATTERN) || [];
      const matched = tokens.find((token) => normalizeAmount(token) === targetAmount);
      if (matched) {
        return matched.trim();
      }
    }
  }

  if (field === "time" && typeof entry?.value === "string") {
    const targetTime = normalizeTime(entry.value);
    const tokens = quoteText.match(TIME_TOKEN_PATTERN) || [];
    const matched = tokens.find((token) => token.trim() && normalizeTime(token) === targetTime);
    if (matched) {
      return matched.trim();
    }
  }

  return quoteText;
}

// Payment is a complaint category only when the user reports money actually moving or being lost.
export function describesPayment(text) {
  const attemptOnlyPattern =
    /\b(?:asked|request(?:ed|ing)?|demand(?:ed|ing)?|told|tried|attempt(?:ed)?|wanted|didn['’]t|not|never|would|could)\b|मांग|माँग|नहीं|ਮੰਗ|ਨਹੀਂ/iu;
  const completedPaymentVerbPattern =
    /\b(?:i (?:paid|sent|transferred|lost)|(?:was|were) debited)\b/iu;
  const moneyTermsPattern =
    /₹|\b(?:inr|rs\.?|rupees?|money|funds?|cash|payment|bank|paise|paisa|rupaye)\b|रुपये|पैसे|राशि|भुगतान|ਖਾਤੇ|ਪੈਸੇ|ਰੁਪਏ/iu;
  const transferActionPattern =
    /\b(?:i (?:paid|sent|transferred|lost)|and (?:paid|sent|transferred|lost)|(?:was|were|got) (?:debited|transferred|deducted)|scammed me of|(?:paise|paisa) (?:bheje|kat gaye)|(?:transfer|payment) (?:kiya|kar diya|ho gaya)|(?:mere|maine).*paise.*bhej)\b|(?:भेज दिए|भुगतान किया|ट्रांसफर किया|कट गए|डेबिट हुए|ਭੇਜ ਦਿੱਤੇ|ਭੁਗਤਾਨ ਕੀਤਾ|ਕੱਟ ਗਏ)/iu;

  const clauses = String(text || "").split(/[.!?।\n]+/u);
  return clauses.some((clause) => {
    if (attemptOnlyPattern.test(clause) && !completedPaymentVerbPattern.test(clause)) {
      return false;
    }
    if (!moneyTermsPattern.test(clause)) {
      return false;
    }
    return transferActionPattern.test(clause);
  });
}

// A false identity alone does not show a phishing channel or a request for credentials.
function describesPhishing(text) {
  if (/\bphishing\b|फ़िशिंग|फिशिंग|ਫਿਸ਼ਿੰਗ/iu.test(text)) {
    return true;
  }

  const deliveryActionPattern =
    /\b(?:fake|suspicious|deceptive|sent|clicked|asked|entered|shared|disclosed)\b|नकली|संदिग्ध|भेजा|मांगा|ਜਾਅਲੀ|ਸ਼ੱਕੀ|ਭੇਜਿਆ|ਮੰਗਿਆ/iu;
  const credentialTargetPattern =
    /\b(?:link|otp|pin|password|credentials|verification code|card details|bank details|account number|login details)\b|लिंक|ओटीपी|पासवर्ड|ਲਿੰਕ|ਓਟੀਪੀ|ਪਾਸਵਰਡ/iu;

  return deliveryActionPattern.test(text) && credentialTargetPattern.test(text);
}

function explicitUnknown(text) {
  const unknownPhrasePattern =
    /\b(?:do not know|don['’]t know|not sure|cannot recall|can['’]t recall|unavailable|not applicable|do not have|don['’]t have|pata nahi|maaloom nahi)\b|पता नहीं|याद नहीं|उपलब्ध नहीं|लागू नहीं|ਪਤਾ ਨਹੀਂ|ਯਾਦ ਨਹੀਂ|ਉਪਲਬਧ ਨਹੀਂ|ਲਾਗੂ ਨਹੀਂ/iu;
  const shortNegativePattern = /^(?:unknown|none|no|n\/a|नहीं|ਨਹੀਂ)[.!]?$/iu;
  return unknownPhrasePattern.test(text) || shortNegativePattern.test(text.trim());
}

function profileIdentifier(value, platform) {
  if (value.toLowerCase() === (platform || "").toLowerCase()) {
    return false;
  }
  return /^(?:https?:\/\/[^\s<>]+|(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?:\/[^\s<>]*)?|@?[\p{L}\p{N}_.-]{2,80})$/iu.test(
    value
  );
}

function pastContext(text) {
  return /\b(?:tha|thi|the|kiya|kiye|mila|mili|chala|bataya|dekha|dekhi|hua|hui|bheje)\b|था|थी|किया|बताया|लगा|चला|देखा|ਸੀ|ਕੀਤਾ|ਲੱਗਾ|ਦੱਸਿਆ/iu.test(
    text
  );
}

// A date tied specifically to finding out about an event cannot establish when it happened.
function discoveryContext(source, value) {
  if (!value) {
    return false;
  }

  const discoveryVerbPattern =
    /\b(?:discovered|finding out|found out|became aware|came to know|got to know|noticed|informed me|learned(?: about| that)?|pata chal[ae]|maloom (?:hua|pada))\b|पता चला|पता लगा|मालूम हुआ|जानकारी मिली|ਖ਼ਬਰ ਮਿਲੀ|ਪਤਾ ਲੱਗਾ|ਪਤਾ ਚੱਲਿਆ/iu;
  const occurrenceVerbPattern =
    /\b(?:occurred|started|created|sent|transferred|reported|paid)\b[^,;]*$/iu;

  const lowerValue = value.toLowerCase();
  const sentences = source
    .split(/[.!?।\n]+/u)
    .filter((sentence) => sentence.toLowerCase().includes(lowerValue));

  if (sentences.length === 0) {
    return false;
  }

  return sentences.every((sentence) => {
    const offset = sentence.toLowerCase().indexOf(lowerValue);
    const before = sentence.slice(0, offset);
    if (occurrenceVerbPattern.test(before) && !discoveryVerbPattern.test(before)) {
      return false;
    }
    const windowStart = Math.max(0, before.length - 36);
    const windowEnd = before.length + value.length + 36;
    const localWindow = sentence.slice(windowStart, windowEnd);
    return discoveryVerbPattern.test(localWindow);
  });
}

// ---------------------------------------------------------------------------
// Language, correction, and reply text filtering
// ---------------------------------------------------------------------------

export function documentLanguageFor(complaint) {
  const selected = complaint.answers?._documentLanguage;
  if (Object.hasOwn(portalLanguages, selected)) {
    return selected;
  }
  return complaint.language || "en";
}

// Apply an explicit correction to a single, unambiguous occurrence in the account.
export function correctDescription(description, before, after) {
  if (!hasFact(description) || !hasFact(before) || !hasFact(after)) {
    return description;
  }

  const escaped = escapeRegExp(before);
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu");
  const matches = [...description.matchAll(pattern)];

  if (matches.length !== 1) {
    return description;
  }

  const offset = matches[0].index;
  return description.slice(0, offset) + after + description.slice(offset + matches[0][0].length);
}

// Update every occurrence of a previously established scalar when it is explicitly corrected.
export function applyFactCorrection(answers, workspace, field, before, after) {
  if (!hasFact(before) || !hasFact(after) || field === "description") {
    return;
  }

  const isScalar = ["amount", "fee", "loss", "platform", "reference", "time"].includes(field);

  function replaceScalarInText(text) {
    if (!hasFact(text)) {
      return text;
    }
    if (!isScalar) {
      return correctDescription(text, before, after);
    }

    if (MONETARY_FIELDS.includes(field)) {
      const targetAmount = normalizeAmount(before);
      const nextAmount = normalizeAmount(after);
      if (targetAmount.startsWith("₹") && nextAmount.startsWith("₹")) {
        return text.replace(AMOUNT_CORRECTION_PATTERN, (match) =>
          normalizeAmount(match) === targetAmount ? nextAmount : match
        );
      }
    }

    const escaped = escapeRegExp(before);
    const wordPattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "gu");
    return text.replace(wordPattern, () => after);
  }

  answers.description = replaceScalarInText(answers.description);

  const previousAnchor = workspace.dateAnchors?.[field];
  if (!workspace.timeline) {
    return;
  }

  workspace.timeline = workspace.timeline.map((event) => {
    if (event.edited) {
      return event;
    }
    const matchesEventDate =
      dateFields.includes(field) &&
      event.date === before &&
      (!previousAnchor || event.anchor === previousAnchor);
    if (matchesEventDate) {
      return { ...event, date: after };
    }
    if (field === "time" && event.time === before) {
      return { ...event, time: after };
    }
    return isScalar ? { ...event, description: replaceScalarInText(event.description) } : event;
  });
}

export function matchesComplaintLanguage(text, language) {
  const wordsInText = text.trim().split(/\s+/u);
  if (wordsInText.length < 4) {
    return true;
  }
  if (language === "hi") {
    return /[\u0900-\u097F]/u.test(text);
  }
  if (language === "pa") {
    return /[\u0A00-\u0A7F]/u.test(text);
  }
  if (/[\u0900-\u097F\u0A00-\u0A7F]/u.test(text)) {
    return false;
  }
  if (language !== "en") {
    return true;
  }

  const hinglishMarkers = text
    .toLowerCase()
    .match(
      /\b(?:aap|aapka|aapke|aapko|karein|kya|hain|hai|mujhe|paas|chahiye|bataiye|bataein|batao|turant|isme|hua|hui|tha|thi|nahi|kaunsa|kaunsi|kaunse|kaise|kahan|kab)\b/g
    );
  return new Set(hinglishMarkers).size < 2;
}

// Drop sentences containing new URLs, domains, or ungrounded contact numbers while keeping safe advice.
function replyText(raw, lang, max, context) {
  const text = incidentText(raw, max);
  if (!matchesComplaintLanguage(text, lang)) {
    return "";
  }

  const observedMatches = context.match(/\p{Nd}+(?:,\p{Nd}+)*(?:\.\p{Nd}+)?/gu) || [];
  const observedNumbers = new Set(observedMatches.map((value) => value.replaceAll(",", "")));

  const safeParagraphs = text
    .split(/\n\s*\n/u)
    .map((paragraph) => {
      const safeSentences = paragraph
        .split(/(?<=[.!?।])\s+|\n+/u)
        .filter((sentence) => {
          const withoutApprovedPortal = sentence.replace(
            /(?:https?:\/\/)?(?:www\.)?cybercrime\.gov\.in\b/gi,
            ""
          );
          if (/[<>]|(?:https?:\/\/|www\.|\b[\w-]+\.[a-z]{2,24}\b)/iu.test(withoutApprovedPortal)) {
            return false;
          }

          const numbers = sentence.match(/\p{Nd}+(?:,\p{Nd}+)*(?:\.\p{Nd}+)?/gu) || [];
          const hasUngroundedNumber = numbers.some((value) => {
            const digitsOnly = value.replace(/[^\p{Nd}]/gu, "");
            const normalized = value.replaceAll(",", "");
            return (
              digitsOnly.length >= 3 &&
              value !== financialFraudHelpline &&
              !observedNumbers.has(normalized)
            );
          });
          if (hasUngroundedNumber) {
            return false;
          }

          return !/\b(?:call|dial|phone|text|sms)\s*[:(]?\s*\+?(?!1930\b)\d+/i.test(sentence);
        });

      return safeSentences.join(" ");
    })
    .filter(Boolean);

  return safeParagraphs.join("\n\n").trim();
}

function categoryId(value, language) {
  if (typeof value !== "string") {
    return "";
  }
  const key = value.trim().toLowerCase();
  return (
    categories.find((id) =>
      [id, label(id, language).toLowerCase(), label(id, "en").toLowerCase()].includes(key)
    ) || ""
  );
}

// ---------------------------------------------------------------------------
// Staged assistance merging helpers
// ---------------------------------------------------------------------------

function resolveAssistanceCategories({
  output,
  previousCategory,
  previousState,
  oldAnswers,
  latest,
  language,
  paymentSupported,
}) {
  const combinedHistory = [latest, oldAnswers.description].filter(Boolean).join(" ");

  function supportedCategory(value) {
    if (value && typeof value === "object" && !quoted(value.quote, latest, 1000)) {
      return "";
    }
    const id = categoryId(typeof value === "object" ? value?.id : value, language);
    if (id === "payment" && !paymentSupported) {
      return "";
    }
    if (id === "phishing" && !describesPhishing(combinedHistory)) {
      return "";
    }
    return id;
  }

  const proposed = supportedCategory(output.category);
  const suggestedActions = takeLimitedList(output.actions, categories.length)
    .map(supportedCategory)
    .filter(Boolean);

  let category = previousCategory;
  if (!previousState.categoryConfirmed) {
    if (proposed && proposed !== "other") {
      category = proposed;
    } else if (previousCategory === "other") {
      category = suggestedActions[0] || (paymentSupported ? "payment" : "other");
    }
  }

  let related;
  if (previousState.categoryConfirmed) {
    related = getRelatedCategories(oldAnswers, category);
  } else {
    const mergedRelatedIds = [
      ...getRelatedCategories(oldAnswers, previousCategory).map(supportedCategory),
      ...takeLimitedList(output.relatedCategories, categories.length).map(supportedCategory),
    ];
    related = getRelatedCategories({ _relatedCategories: mergedRelatedIds }, category).filter(
      (id) => id !== "other"
    );
  }

  return { category, related, suggestedActions };
}

function reclassifyDiscoveryDates(rawFacts, sources, latest) {
  const extracted =
    rawFacts && typeof rawFacts === "object" && !Array.isArray(rawFacts)
      ? { ...rawFacts }
      : {};

  for (const field of ["date", "startDate", "transactionDate"]) {
    const entry = extracted[field];
    if (!entry || entry.kind === "confirmation") {
      continue;
    }

    const source = sources.find((message) => message.index === entry.messageIndex);
    const rawDate = typeof entry === "string" ? entry : entry.value || entry.quote;
    const sourceText = source?.text ?? latest;

    if (typeof rawDate === "string" && discoveryContext(sourceText, rawDate)) {
      extracted.discoveryDate ??= entry;
      delete extracted[field];
    }
  }

  return extracted;
}

function extractAndValidateFacts({
  fields,
  extracted,
  oldAnswers,
  answers,
  sources,
  latest,
  now,
  createdAt,
  paymentSupported,
  conflicts,
  dateAnchors,
  conflictDateAnchors,
  pending,
  pastDates,
}) {
  const corrections = [];

  for (const field of fields) {
    const rawEntry = extracted[field];
    const entry = typeof rawEntry === "string" ? { value: rawEntry, kind: "stated" } : rawEntry;
    const prior = oldAnswers[field];

    if (field === "loss" && !paymentSupported) {
      continue;
    }

    const source = Number.isInteger(entry?.messageIndex)
      ? sources.find((message) => message.index === entry.messageIndex)
      : null;

    // Older messages may backfill empty fields, but may not overwrite an existing fact.
    if (source && (hasFact(prior) || ["correction", "confirmation"].includes(entry.kind))) {
      continue;
    }

    const sourceText = source?.text ?? latest;
    const observedAt = source ? source.at : now;

    const isConfirmation =
      entry?.kind === "confirmation" &&
      quoted(entry.quote, latest, 350) &&
      [prior, conflicts[field]].includes(entry.value) &&
      hasFact(entry.value);

    const markerValue =
      !source &&
      Object.hasOwn(MARKER_KINDS, entry?.kind) &&
      quoted(entry.quote || entry.value, latest);
    if (markerValue && explicitUnknown(markerValue)) {
      if (!hasFact(prior)) {
        answers[field] = MARKER_KINDS[entry.kind];
      }
      continue;
    }

    const value = isConfirmation ? entry.value : groundedFactValue(field, entry, sourceText);
    if (dateFields.includes(field) && source && !observedAt) {
      continue;
    }
    if (field === "profile" && !profileIdentifier(value, answers.platform)) {
      continue;
    }
    if (!value || !["stated", "uncertain", "correction", "confirmation"].includes(entry.kind)) {
      continue;
    }

    const current = hasFact(oldAnswers[field]) ? oldAnswers[field] : "";
    const currentAnchor = dateAnchors[field] || oldAnswers._reportedAt || createdAt;
    const valueAnchor = isConfirmation
      ? value === prior
        ? currentAnchor
        : conflictDateAnchors[field] || now
      : observedAt;

    const isSameAsCurrent =
      current &&
      sameFact(
        field,
        current,
        value,
        currentAnchor,
        valueAnchor,
        pastDates.has(field),
        pastContext(sourceText)
      );
    const isConfirmedChange = entry.kind === "correction" || entry.kind === "confirmation";

    if (current && !isSameAsCurrent && !isConfirmedChange) {
      if (field !== "description") {
        conflicts[field] = value;
        if (dateFields.includes(field)) {
          conflictDateAnchors[field] = now;
        }
      }
      continue;
    }

    if (!current || !isSameAsCurrent) {
      let nextValue =
        field === "description" && !current && !/[?？]/.test(sourceText)
          ? quoted(sourceText, sourceText) || value
          : value;

      if (field === "description" && !current && /[?？]/.test(nextValue)) {
        const declarative = removeQuestionSentences(nextValue);
        if (hasFact(declarative)) {
          nextValue = declarative;
        }
      }

      answers[field] = nextValue;
      if (isConfirmedChange && current && field !== "description") {
        corrections.push([field, current, value]);
      }
      if (dateFields.includes(field)) {
        const anchorIso = valueAnchor instanceof Date ? valueAnchor.toISOString() : valueAnchor;
        dateAnchors[field] = anchorIso || now;
        if (ambiguousDate(value) && pastContext(sourceText)) {
          pastDates.add(field);
        } else {
          pastDates.delete(field);
        }
      }
      if (entry.kind === "uncertain") {
        pending.add(field);
      } else {
        pending.delete(field);
      }
    }

    if (isConfirmedChange || entry.kind === "stated") {
      pending.delete(field);
    }
    if (dateFields.includes(field) && ambiguousDate(value) && !pastDates.has(field)) {
      pending.add(field);
    }
    if (isConfirmedChange) {
      delete conflicts[field];
      delete conflictDateAnchors[field];
    }
  }

  return corrections;
}

function applyDirectAnswerFallbacks({
  category,
  fields,
  answers,
  oldAnswers,
  extracted,
  latest,
  now,
  skippedField,
  marker,
  askedField,
  dateAnchors,
}) {
  // Backfill a missing description when the user stated multiple non-date facts for a specific category.
  const newNonDateFacts = fields.filter(
    (field) =>
      !PRIVATE_FIELDS.includes(field) &&
      !dateFields.includes(field) &&
      hasFact(answers[field]) &&
      answers[field] !== oldAnswers[field]
  );
  if (!hasFact(answers.description) && category !== "other" && newNonDateFacts.length >= 2) {
    const account = removeQuestionSentences(latest);
    if (hasFact(account) && quoted(account, latest)) {
      answers.description = account;
    }
  }

  if (skippedField && fields.includes(skippedField) && !hasFact(answers[skippedField])) {
    answers[skippedField] = marker;
  } else if (
    askedField &&
    fields.includes(askedField) &&
    !hasFact(answers[askedField]) &&
    !specialValues.includes(answers[askedField]) &&
    latest &&
    !/[?？]/.test(latest)
  ) {
    const trimmedLatest = latest.trim();
    const isContactField = ["sender", "suspect", "recipient"].includes(askedField);
    const looksLikeContact =
      EMAIL_PATTERN.test(trimmedLatest) || INDIAN_PHONE_PATTERN.test(trimmedLatest);

    if (isContactField && trimmedLatest.length <= 200 && looksLikeContact) {
      answers[askedField] = trimmedLatest;
    } else if (
      explicitUnknown(trimmedLatest) &&
      trimmedLatest.length <= 80 &&
      Object.keys(extracted).length === 0
    ) {
      answers[askedField] = UNKNOWN;
    }
  }

  // Handle a standalone relative or absolute date reply even when the model omitted it from facts.
  const trimmedStandalone = latest ? latest.trim() : "";
  const isStandaloneDate =
    trimmedStandalone &&
    trimmedStandalone.length <= 40 &&
    !/[?？]/.test(trimmedStandalone) &&
    normalizeDate(trimmedStandalone, now, "en") !== trimmedStandalone &&
    !dateFields.some((field) => extracted[field]);

  if (isStandaloneDate) {
    const targetDateField = dateFields.includes(askedField) ? askedField : "date";
    const fieldEmpty =
      fields.includes(targetDateField) &&
      !hasFact(answers[targetDateField]) &&
      !specialValues.includes(answers[targetDateField]);
    if (fieldEmpty) {
      answers[targetDateField] = trimmedStandalone;
      dateAnchors[targetDateField] = now;
    }
  }
}

function mergeTimelineEvents(rawTimeline, previousTimeline, removedEvents, latest, now) {
  const timeline = [...(previousTimeline || [])];
  const removed = removedEvents || [];

  for (const entry of takeLimitedList(rawTimeline, 8)) {
    const index = timeline.findIndex(({ id }) => id === entry?.replace);
    const description = quoted(entry?.description, latest, 600);
    if (!description && (index < 0 || entry?.correction !== true)) {
      continue;
    }

    const event = {
      description,
      date: quoted(entry.date, latest, 100),
      time: quoted(entry.time, latest, 100),
      anchor: now,
      past: pastContext(latest),
    };
    if (!description && !event.date && !event.time) {
      continue;
    }

    if (index >= 0) {
      if (entry.correction !== true || timeline[index].edited) {
        continue;
      }
      const existing = timeline[index];
      const corrected = {
        ...existing,
        description: event.description || existing.description,
        date: event.date || existing.date,
        time: event.time || existing.time,
        anchor: event.date ? event.anchor : existing.anchor,
        past: event.date ? event.past : existing.past,
      };
      const duplicatesAnother = timeline.some(
        (other, otherIdx) => otherIdx !== index && sameEvent(other, corrected)
      );
      if (!duplicatesAnother) {
        timeline[index] = corrected;
      }
    } else if (
      timeline.length < 50 &&
      ![...timeline, ...removed].some((other) => sameEvent(other, event))
    ) {
      timeline.push({ ...event, id: globalThis.crypto.randomUUID() });
    }
  }

  return timeline;
}

function mergeActionsAndEvidence({
  category,
  related,
  suggestedActions,
  verifiedRisks,
  paymentSupported,
  stage,
  previousState,
  outputEvidence,
  latest,
}) {
  const actionIds = [category, ...related];
  const actions = { ...previousState.actions };

  for (const id of suggestedActions) {
    if (actionIds.includes(id)) {
      actions[id] ||= "next";
    }
  }
  for (const indication of verifiedRisks) {
    if (indication.id !== "financialLoss" || paymentSupported) {
      actions[RISK_CATEGORY_MAP[indication.id]] = "urgent";
    }
  }
  if (stage === "protect" && category !== "other") {
    actions[category] ||= "next";
  }

  const evidence = { ...previousState.evidence };
  const allowedEvidence = evidenceOptions(category, related).map(({ id }) => id);
  const evidenceSelection = new Set(previousState.evidenceSelection || []);

  for (const item of takeLimitedList(outputEvidence, 20)) {
    if (!allowedEvidence.includes(item?.id)) {
      continue;
    }
    evidenceSelection.add(item.id);
    if (evidence[item.id]?.manual) {
      continue;
    }
    if (EVIDENCE_STATES.includes(item.status) && quoted(item.quote, latest, 600)) {
      evidence[item.id] = { status: item.status };
    }
  }

  return {
    actions,
    evidence,
    evidenceSelection: [...evidenceSelection],
  };
}

function selectFollowUpQuestion({
  output,
  category,
  related,
  fields,
  answers,
  conflicts,
  pending,
  reply,
  language,
  observedContext,
}) {
  let next = output.nextQuestion;
  const important = [category, ...related].flatMap(
    (id) => getCategoryConfig(id).importantFields
  );
  const priorityField = important.find(
    (field) =>
      fields.includes(field) &&
      !hasFact(answers[field]) &&
      !specialValues.includes(answers[field])
  );

  let selectedFallback = false;
  const shouldAskPriorityInstead =
    hasFact(answers.description) &&
    dateFields.includes(next?.field) &&
    hasFact(answers.discoveryDate) &&
    next.field !== "discoveryDate" &&
    !important.includes(next.field) &&
    priorityField;

  if (shouldAskPriorityInstead) {
    next = { field: priorityField, text: fieldQuestion(priorityField, language) };
    selectedFallback = true;
  }

  const fieldNeedsAnswer =
    next?.field &&
    fields.includes(next.field) &&
    ((!hasFact(answers[next.field]) && !specialValues.includes(answers[next.field])) ||
      conflicts[next.field] ||
      pending.has(next.field));
  const allowedQuestion = !next?.field || fieldNeedsAnswer;

  let questionText =
    reply && allowedQuestion ? replyText(next?.text, language, 350, observedContext) : "";

  if (reply && allowedQuestion && next?.field && next?.text && !questionText) {
    questionText = fieldQuestion(next.field, language);
    selectedFallback = true;
  }

  let suggestions = [];
  if (questionText && !selectedFallback) {
    const cleaned = takeLimitedList(output.suggestions, 3)
      .map((item) => replyText(item, language, 72, observedContext))
      .filter(
        (item) => item && !INSTRUCTION_SUGGESTION_PATTERN.test(item) && !/[?？]$/.test(item)
      );
    suggestions = [...new Set(cleaned)];
  }

  return {
    questionField: questionText && next?.field ? next.field : "",
    questionText,
    suggestions,
  };
}

// ---------------------------------------------------------------------------
// Main assistance turn merge and confirmed complaint filtering
// ---------------------------------------------------------------------------

export function mergeAssistance(
  complaint,
  output,
  latest,
  now,
  skippedField,
  marker = SKIPPED,
  sources = [],
  askedField = ""
) {
  const { language, category: previousCategory } = complaint;
  if (!VALID_STAGES.includes(output?.stage)) {
    return null;
  }

  const oldAnswers = complaint.answers;
  const observedContext = [
    latest,
    oldAnswers.amount,
    oldAnswers.fee,
    oldAnswers.loss,
    oldAnswers.date,
  ]
    .filter(hasFact)
    .join(" ");

  const reply = replyText(output?.reply, language, 1800, observedContext);
  if (!reply && !output.facts) {
    return null;
  }

  const replyMessage = reply || words("workspaceOffline", language);
  const previous = oldAnswers._assistance || {};

  const verifiedRisks = takeLimitedList(output.risks, 5).filter(
    (item) => Object.hasOwn(RISK_CATEGORY_MAP, item?.id) && quoted(item.quote, latest, 600)
  );

  const paymentSupported =
    describesPayment(latest) ||
    describesPayment(oldAnswers.description) ||
    previous.paymentSupported === true ||
    (previousCategory === "payment" && hasFact(oldAnswers.amount));

  const { category, related, suggestedActions } = resolveAssistanceCategories({
    output,
    previousCategory,
    previousState: previous,
    oldAnswers,
    latest,
    language,
    paymentSupported,
  });

  const fields = fieldsForComplaint(category, related).filter(
    (field) => !PRIVATE_FIELDS.includes(field)
  );
  const answers = { ...oldAnswers, _relatedCategories: related };
  const conflicts = { ...previous.conflicts };
  const dateAnchors = { ...previous.dateAnchors };
  const conflictDateAnchors = { ...previous.conflictDateAnchors };
  const pending = new Set(previous.pending || []);
  const pastDates = new Set(previous.pastDates || []);

  const extracted = reclassifyDiscoveryDates(output.facts, sources, latest);

  const corrections = extractAndValidateFacts({
    fields,
    extracted,
    oldAnswers,
    answers,
    sources,
    latest,
    now,
    createdAt: complaint.createdAt,
    paymentSupported,
    conflicts,
    dateAnchors,
    conflictDateAnchors,
    pending,
    pastDates,
  });

  applyDirectAnswerFallbacks({
    category,
    fields,
    answers,
    oldAnswers,
    extracted,
    latest,
    now,
    skippedField,
    marker,
    askedField,
    dateAnchors,
  });

  const revised = { ...previous };
  for (const [field, before, after] of corrections) {
    applyFactCorrection(answers, revised, field, before, after);
    if (dateFields.includes(field) && revised.timeline) {
      revised.timeline = revised.timeline.map((event) =>
        event.date === after && event.anchor === previous.dateAnchors?.[field]
          ? { ...event, anchor: dateAnchors[field] }
          : event
      );
    }
  }

  const timeline = mergeTimelineEvents(
    output.timeline,
    revised.timeline,
    previous.removed,
    latest,
    now
  );

  const { actions, evidence, evidenceSelection } = mergeActionsAndEvidence({
    category,
    related,
    suggestedActions,
    verifiedRisks,
    paymentSupported,
    stage: output.stage,
    previousState: previous,
    outputEvidence: output.evidence,
    latest,
  });

  const factsChanged =
    category !== previousCategory ||
    related.join() !== getRelatedCategories(oldAnswers, previousCategory).join() ||
    fields.some((id) => answers[id] !== oldAnswers[id]) ||
    JSON.stringify(conflicts) !== JSON.stringify(previous.conflicts || {}) ||
    JSON.stringify([...pending]) !== JSON.stringify(previous.pending || []);

  if (factsChanged) {
    delete answers._narrative;
    delete answers._narrativeLanguage;
    delete answers._narrativeValidated;
  }

  const combinedRisks = [
    ...(previous.riskIndicators || []),
    ...verifiedRisks.map(({ id }) => id),
  ];

  answers._assistance = {
    ...previous,
    stage: output.stage,
    conflicts,
    pending: [...pending],
    timeline,
    dateAnchors,
    conflictDateAnchors,
    pastDates: [...pastDates],
    paymentSupported,
    riskIndicators: [...new Set(combinedRisks)],
    actions,
    evidence,
    evidenceSelection,
    reviewed: Boolean(previous.reviewed && !factsChanged),
  };

  const { questionField, questionText, suggestions } = selectFollowUpQuestion({
    output,
    category,
    related,
    fields,
    answers,
    conflicts,
    pending,
    reply,
    language,
    observedContext,
  });

  const message = {
    text: replyMessage + (questionText ? `\n\n${questionText}` : ""),
    language,
    suggestions,
  };
  if (questionField) {
    message.field = questionField;
  }
  if (!reply) {
    message.source = "aiInvalid";
  }

  return { category, answers, message };
}

export function confirmedComplaint(complaint) {
  const { answers } = complaint;
  const fields = fieldsForComplaint(
    complaint.category,
    getRelatedCategories(answers, complaint.category)
  );
  const excludedFields = [
    ...(answers?._assistance?.pending || []),
    ...Object.keys(answers?._assistance?.conflicts || {}),
  ].filter((field) => fields.includes(field));
  const excluded = new Set(excludedFields);

  if (excluded.size === 0) {
    return complaint;
  }

  const confirmed = {};
  for (const [key, value] of Object.entries(answers)) {
    const keepNarrative = key !== "_narrative" || answers._narrativeValidated === true;
    if (keepNarrative && !excluded.has(key)) {
      confirmed[key] = value;
    }
  }

  if (hasFact(confirmed.description)) {
    for (const field of excluded) {
      const disputedValues = new Set([answers[field], answers._assistance?.conflicts?.[field]]);
      for (const disputed of disputedValues) {
        if (hasFact(disputed)) {
          confirmed.description = confirmed.description.replaceAll(
            disputed,
            words("withheldDetail", complaint.language)
          );
        }
      }
    }
  }

  return { ...complaint, answers: confirmed };
}
