import { portalLanguages } from "../../config/languages.js";
import { words } from "../../locales/portal.js";
import { financialFraudHelpline } from "../../config/reporting.js";
import { getCategoryConfig } from "../../config/categories.js";
import { ambiguousDate, normalizeAmount, normalizeDate, normalizeTime, specialValues } from "./formatting.js";
import { categories, dateFields, fieldsForComplaint, getRelatedCategories, label, NOT_APPLICABLE, question as fieldQuestion, sensitive, SKIPPED, UNKNOWN } from "./workflow.js";

const privateFields = ["name", "contact", "authority"];
const stages = ["understand", "protect", "preserve", "prepare", "report"];
const evidenceStates = ["available", "unavailable", "optional"];
const risks = { financialLoss: "payment", accountAccess: "social", physicalDanger: "danger" };
const list = (value, limit = 20) => Array.isArray(value) ? value.slice(0, limit) : [];

export function incidentText(value, max = 4000) {
  return typeof value === "string" && value.trim().length <= max && !sensitive(value)
    ? value.trim() : "";
}

export function hasFact(value) {
  return Boolean(incidentText(value) && !specialValues.includes(value));
}

export function draftAvailable(answers) {
  return hasFact(answers?.description);
}

export function incidentStatus(complaint, answers) {
  if (!draftAvailable(confirmedComplaint({ ...complaint, answers }).answers)) return "IN_PROGRESS";
  return complaint.status === "DOCUMENT_GENERATED" ? complaint.status : "DRAFT_READY";
}

export function evidenceOptions(category, related = [], language = "en") {
  return [category, ...related].flatMap((id) => {
    const { evidenceTypes } = getCategoryConfig(id);
    return (evidenceTypes[language] || evidenceTypes.en).map((title, i) => ({
      id: id + ":" + i, title,
    }));
  });
}

export function assistanceView(complaint, files = []) {
  const { category, answers, language } = complaint;
  const state = answers._assistance || {};
  const related = getRelatedCategories(answers, category);
  const fields = fieldsForComplaint(category, related);
  const important = new Set(["description", ...[category, ...related].flatMap(
    (id) => getCategoryConfig(id).importantFields,
  )]);
  const conflicts = Object.entries(state.conflicts || {}).filter(([field]) => fields.includes(field));
  const missing = fields.filter((field) => !hasFact(answers[field]) && !specialValues.includes(answers[field]));
  const evidence = evidenceOptions(category, related, language)
    .filter(({ id }) => !state.evidenceSelection || state.evidenceSelection.includes(id) ||
      state.evidence?.[id] || !state.evidenceSelection.some((key) => key.split(":")[0] === id.split(":")[0]))
    .map((item) => {
      const detail = state.evidence?.[item.id];
      const file = files.find(({ id }) => id === detail?.fileId);
      return { ...item, status: file ? "uploaded" : detail?.status || "notProvided", file };
    });
  const selectedActions = { ...state.actions };
  if ((!state.stage || state.categoryConfirmed) && (category !== "other" || draftAvailable(answers))) {
    for (const key of [category, ...related]) selectedActions[key] ||= "next";
  }
  const actions = Object.entries(selectedActions)
    .filter(([id]) => id === "danger" || categories.includes(id))
    .map(([id, priority]) => ({
      id, priority, completed: Boolean(state.completed?.includes(id)),
      description: id === "danger" ? "" : getCategoryConfig(id).safetyGuidance[language],
    }))
    .sort((a, b) => Number(a.completed) - Number(b.completed) ||
      Number(b.priority === "urgent") - Number(a.priority === "urgent"));

  return {
    related, fields, conflicts, evidence, actions, state,
    confirmed: fields.filter((field) => hasFact(answers[field]) &&
      !state.pending?.includes(field) && !state.conflicts?.[field]),
    importantMissing: missing.filter((field) => important.has(field)),
    optionalMissing: missing.filter((field) => !important.has(field)),
    ready: draftAvailable(confirmedComplaint(complaint).answers),
  };
}

export function displayFact(field, value, complaint) {
  const { answers, language, createdAt } = complaint;
  if (dateFields.includes(field)) {
    return normalizeDate(value, answers._assistance?.dateAnchors?.[field] || answers._reportedAt || createdAt, language, answers._assistance?.pastDates?.includes(field));
  }
  if (field === "time") return normalizeTime(value);
  if (["amount", "fee", "loss"].includes(field)) return normalizeAmount(value);
  return value;
}

export function sortTimeline(timeline) {
  return [...timeline].sort((a, b) => timelineKey(a) - timelineKey(b));
}

function timelineKey(event) {
  const date = normalizeDate(event.date, event.anchor, "en", event.past);
  if (!/^(?:\d{4}-\d{2}-\d{2}|\d{1,2} [a-z]+ \d{4})$/i.test(date)) {
    return Number.MAX_SAFE_INTEGER;
  }
  const day = Date.parse(date + " UTC");
  const clock = normalizeTime(event.time).match(/^(?:Approximately )?(\d{1,2}):(\d{2}) (AM|PM)$/);
  const minutes = clock ? (Number(clock[1]) % 12 + (clock[3] === "PM" ? 12 : 0)) * 60 + Number(clock[2]) : 0;
  return Number.isFinite(day) ? day + minutes * 60000 : Number.MAX_SAFE_INTEGER;
}

function sameFact(field, first, second, firstAnchor, secondAnchor, firstPast = false, secondPast = false) {
  if (dateFields.includes(field)) {
    return normalizeDate(first, firstAnchor, "en", firstPast).toLowerCase() ===
      normalizeDate(second, secondAnchor, "en", secondPast).toLowerCase();
  }
  if (first.toLowerCase() === second.toLowerCase()) return true;
  if (field === "time") return normalizeTime(first) === normalizeTime(second);
  if (["amount", "fee", "loss"].includes(field)) return normalizeAmount(first) === normalizeAmount(second);
  return false;
}

function comparable(text) {
  return text.normalize("NFC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/\s+/g, " ").trim().toLowerCase();
}

function quoted(raw, source, max) {
  const value = incidentText(raw, max);
  if (!hasFact(value) || /\[identifier\s+withheld\]|\[redacted\]/i.test(value)) return "";
  // When AI echoes a redacted email/phone placeholder from the prompt, ground it against the real message.
  if (/\[(?:email|phone)\s+redacted\]/i.test(value)) {
    const pattern = value
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\\\[email redacted\\\]/gi, "\\b[\\w.+-]+@[\\w.-]+\\.[a-z]{2,}\\b")
      .replace(/\\\[phone redacted\\\]/gi, "(?:\\+91[ -]?)?[6-9]\\d{9}")
      .replaceAll(" ", "\\s+");
    return source.match(new RegExp(pattern, "iu"))?.[0]?.trim() || "";
  }
  if (source.includes(value)) return value;
  const target = comparable(value).replace(/[.!?।]+$/, "");
  const original = [...source.matchAll(/[^.!?।\n]+/gu)].find(([sentence]) => comparable(sentence) === target);
  if (original) return original[0].trim();
  // For smaller facts, allow innocuous capitalization/whitespace differences, retaining source spelling.
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll(" ", "\\s+");
  return escaped ? source.match(new RegExp("(?<![\\p{L}\\p{N}])" + escaped + "(?![\\p{L}\\p{N}])", "iu"))?.[0]?.trim() || "" : "";
}

function groundedFactValue(field, entry, sourceText) {
  const direct = quoted(entry?.value, sourceText);
  if (direct) return direct;
  const quoteText = quoted(entry?.quote, sourceText);
  if (!quoteText) return "";

  if (["amount", "fee", "loss"].includes(field) && typeof entry?.value === "string") {
    const targetAmount = normalizeAmount(entry.value);
    if (targetAmount.startsWith("₹")) {
      const tokens = quoteText.match(/(?:₹|INR|Rs\.?|रु\.?)\s*[\p{Nd},]+(?:\.\p{Nd}+)?|[\p{Nd},]+(?:\.\p{Nd}+)?(?:\s+(?:rupees?|rupaye|रुपये|ਰੁਪਏ))?/giu) || [];
      const matched = tokens.find((token) => normalizeAmount(token) === targetAmount);
      if (matched) return matched.trim();
    }
  }

  if (field === "time" && typeof entry?.value === "string") {
    const targetTime = normalizeTime(entry.value);
    const tokens = quoteText.match(/(?:(?:approx\.?|approximately|around|about|near|roughly|lagbhag|लगभग|ਲਗਭਗ)\s+)?[\p{Nd}]{1,2}(?::[\p{Nd}]{2})?\s*(?:am|pm)?/giu) || [];
    const matched = tokens.find((token) => token.trim() && normalizeTime(token) === targetTime);
    if (matched) return matched.trim();
  }

  return quoteText;
}

// Payment is a complaint category only when the user reports money actually moving or being lost.
export function describesPayment(text) {
  return String(text || "").split(/[.!?।\n]+/u).some((clause) => {
    if (/\b(?:asked|request(?:ed|ing)?|demand(?:ed|ing)?|told|tried|attempt(?:ed)?|wanted|didn['’]t|not|never|would|could)\b|मांग|माँग|नहीं|ਮੰਗ|ਨਹੀਂ/iu.test(clause) &&
      !/\b(?:i (?:paid|sent|transferred|lost)|(?:was|were) debited)\b/iu.test(clause)) return false;
    if (!/₹|\b(?:inr|rs\.?|rupees?|money|funds?|cash|payment|bank|paise|paisa|rupaye)\b|रुपये|पैसे|राशि|भुगतान|ਖਾਤੇ|ਪੈਸੇ|ਰੁਪਏ/iu.test(clause)) return false;
    return /\b(?:i (?:paid|sent|transferred|lost)|and (?:paid|sent|transferred|lost)|(?:was|were|got) (?:debited|transferred|deducted)|scammed me of|(?:paise|paisa) (?:bheje|kat gaye)|(?:transfer|payment) (?:kiya|kar diya|ho gaya)|(?:mere|maine).*paise.*bhej)\b|(?:भेज दिए|भुगतान किया|ट्रांसफर किया|कट गए|डेबिट हुए|ਭੇਜ ਦਿੱਤੇ|ਭੁਗਤਾਨ ਕੀਤਾ|ਕੱਟ ਗਏ)/iu.test(clause);
  });
}

// A false identity alone does not show a phishing channel or a request for credentials.
function describesPhishing(text) {
  return /\bphishing\b|फ़िशिंग|फिशिंग|ਫਿਸ਼ਿੰਗ/iu.test(text) ||
    /\b(?:fake|suspicious|deceptive|sent|clicked|asked|entered|shared|disclosed)\b|नकली|संदिग्ध|भेजा|मांगा|ਜਾਅਲੀ|ਸ਼ੱਕੀ|ਭੇਜਿਆ|ਮੰਗਿਆ/iu.test(text) &&
    /\b(?:link|otp|pin|password|credentials|verification code|card details|bank details|account number|login details)\b|लिंक|ओटीपी|पासवर्ड|ਲਿੰਕ|ਓਟੀਪੀ|ਪਾਸਵਰਡ/iu.test(text);
}

function explicitUnknown(text) {
  return /\b(?:do not know|don['’]t know|not sure|cannot recall|can['’]t recall|unavailable|not applicable|do not have|don['’]t have|pata nahi|maaloom nahi)\b|पता नहीं|याद नहीं|उपलब्ध नहीं|लागू नहीं|ਪਤਾ ਨਹੀਂ|ਯਾਦ ਨਹੀਂ|ਉਪਲਬਧ ਨਹੀਂ|ਲਾਗੂ ਨਹੀਂ/iu.test(text) ||
    /^(?:unknown|none|no|n\/a|नहीं|ਨਹੀਂ)[.!]?$/iu.test(text.trim());
}

function profileIdentifier(value, platform) {
  if (value.toLowerCase() === (platform || "").toLowerCase()) return false;
  return /^(?:https?:\/\/[^\s<>]+|(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?:\/[^\s<>]*)?|@?[\p{L}\p{N}_.-]{2,80})$/iu.test(value);
}

function pastContext(text) {
  return /\b(?:tha|thi|the|kiya|kiye|mila|mili|chala|bataya|dekha|dekhi|hua|hui|bheje)\b|था|थी|किया|बताया|लगा|चला|देखा|ਸੀ|ਕੀਤਾ|ਲੱਗਾ|ਦੱਸਿਆ/iu.test(text);
}

export function documentLanguageFor(complaint) {
  const selected = complaint.answers?._documentLanguage;
  return Object.hasOwn(portalLanguages, selected) ? selected : complaint.language || "en";
}

// Update every occurrence of a previously established scalar when it is explicitly corrected.
export function applyFactCorrection(answers, workspace, field, before, after) {
  if (!hasFact(before) || !hasFact(after) || field === "description") return;
  const scalar = ["amount", "fee", "loss", "platform", "reference", "time"].includes(field);
  const correct = (text) => {
    if (!hasFact(text)) return text;
    if (!scalar) return correctDescription(text, before, after);
    if (["amount", "fee", "loss"].includes(field)) {
      const amount = normalizeAmount(before);
      const normalized = normalizeAmount(after);
      if (amount.startsWith("₹") && normalized.startsWith("₹")) {
        return text.replace(
          /(?:₹|INR|Rs\.?|रु\.?)\s*[\p{Nd},]+(?:\.\p{Nd}+)?|[\p{Nd},]+(?:\.\p{Nd}+)?\s*(?:rupees?|rupaye|रुपये|ਰੁਪਏ)/giu,
          (match) => normalizeAmount(match) === amount ? normalized : match,
        );
      }
    }
    const escaped = before.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return text.replace(new RegExp("(?<![\\p{L}\\p{N}])" + escaped + "(?![\\p{L}\\p{N}])", "gu"), () => after);
  };
  answers.description = correct(answers.description);
  const previousAnchor = workspace.dateAnchors?.[field];
  if (workspace.timeline) workspace.timeline = workspace.timeline.map((event) => {
    if (event.edited) return event;
    if (dateFields.includes(field) && event.date === before &&
      (!previousAnchor || event.anchor === previousAnchor)) return { ...event, date: after };
    if (field === "time" && event.time === before) return { ...event, time: after };
    return scalar ? { ...event, description: correct(event.description) } : event;
  });
}

export function matchesComplaintLanguage(text, language) {
  const words = text.trim().split(/\s+/u);
  if (words.length < 4) return true;
  if (language === "hi") return /[\u0900-\u097F]/u.test(text);
  if (language === "pa") return /[\u0A00-\u0A7F]/u.test(text);
  if (/[\u0900-\u097F\u0A00-\u0A7F]/u.test(text)) return false;
  if (language !== "en") return true;
  const hinglish = new Set(text.toLowerCase().match(/\b(?:aap|aapka|aapke|aapko|karein|kya|hain|hai|mujhe|paas|chahiye|bataiye|bataein|batao|turant|isme|hua|hui|tha|thi|nahi|kaunsa|kaunsi|kaunse|kaise|kahan|kab)\b/g));
  return hinglish.size < 2;
}

// A date tied specifically to finding out about an event cannot establish when it happened.
function discoveryContext(source, value) {
  if (!value) return false;
  const discovered = /\b(?:discovered|finding out|found out|became aware|came to know|got to know|noticed|informed me|learned(?: about| that)?|pata chal[ae]|maloom (?:hua|pada))\b|पता चला|पता लगा|मालूम हुआ|जानकारी मिली|ਖ਼ਬਰ ਮਿਲੀ|ਪਤਾ ਲੱਗਾ|ਪਤਾ ਚੱਲਿਆ/iu;
  const occurrences = source.split(/[.!?।\n]+/u).filter((sentence) => sentence.toLowerCase().includes(value.toLowerCase()));
  return occurrences.length > 0 && occurrences.every((sentence) => {
    const before = sentence.slice(0, sentence.toLowerCase().indexOf(value.toLowerCase()));
    if (/\b(?:occurred|started|created|sent|transferred|reported|paid)\b[^,;]*$/iu.test(before) && !discovered.test(before)) return false;
    const local = sentence.slice(Math.max(0, before.length - 36), before.length + value.length + 36);
    return discovered.test(local);
  });
}

// Drop sentences containing new contact details while keeping the useful advice.
function replyText(raw, lang, max, context) {
  const text = incidentText(raw, max);
  if (!matchesComplaintLanguage(text, lang)) return "";
  const observedNumbers = new Set((context.match(/\p{Nd}+(?:,\p{Nd}+)*(?:\.\p{Nd}+)?/gu) || [])
    .map((value) => value.replaceAll(",", "")));
  const paragraphs = text.split(/\n\s*\n/u).map((paragraph) => paragraph
    .split(/(?<=[.!?।])\s+|\n+/u)
    .filter((sentence) => {
      const withoutApprovedPortal = sentence.replace(/(?:https?:\/\/)?(?:www\.)?cybercrime\.gov\.in\b/gi, "");
      if (/[<>]|(?:https?:\/\/|www\.|\b[\w-]+\.[a-z]{2,24}\b)/iu.test(withoutApprovedPortal)) return false;
      const numbers = sentence.match(/\p{Nd}+(?:,\p{Nd}+)*(?:\.\p{Nd}+)?/gu) || [];
      if (numbers.some((value) => value.replace(/[^\p{Nd}]/gu, "").length >= 3 &&
        value !== financialFraudHelpline && !observedNumbers.has(value.replaceAll(",", "")))) return false;
      return !/\b(?:call|dial|phone|text|sms)\s*[:(]?\s*\+?(?!1930\b)\d+/i.test(sentence);
    }).join(" "));
  return paragraphs.filter(Boolean).join("\n\n").trim();
}

export function sameEvent(first, second) {
  const normalize = (text) => text.toLowerCase().replace(/[\p{P}\s]+/gu, " ").trim();
  return normalize(first.description) === normalize(second.description) &&
    sameFact("date", first.date, second.date, first.anchor, second.anchor, first.past, second.past) &&
    sameFact("time", first.time, second.time);
}

// Apply an explicit correction to a single, unambiguous occurrence in the account.
export function correctDescription(description, before, after) {
  if (!hasFact(description) || !hasFact(before) || !hasFact(after)) return description;
  const escaped = before.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...description.matchAll(new RegExp("(?<![\\p{L}\\p{N}])" + escaped + "(?![\\p{L}\\p{N}])", "giu"))];
  if (matches.length !== 1) return description;
  const offset = matches[0].index;
  return description.slice(0, offset) + after + description.slice(offset + matches[0][0].length);
}

function categoryId(value, language) {
  if (typeof value !== "string") return "";
  const key = value.trim().toLowerCase();
  return categories.find((id) => [id, label(id, language).toLowerCase(), label(id, "en").toLowerCase()].includes(key)) || "";
}

export function mergeAssistance(complaint, output, latest, now, skippedField, marker = SKIPPED, sources = [], askedField = "") {
  const { language, category: previousCategory } = complaint;
  if (!stages.includes(output?.stage)) return null;
  const old = complaint.answers;
  const observedContext = [latest, old.amount, old.fee, old.loss, old.date].filter(hasFact).join(" ");
  const reply = replyText(output?.reply, language, 1800, observedContext);
  if (!reply && !output.facts) return null;
  const replyMessage = reply || words("workspaceOffline", language);
  const previous = old._assistance || {};
  const verifiedRisks = list(output.risks, 5).filter((item) =>
    Object.hasOwn(risks, item?.id) && quoted(item.quote, latest, 600),
  );
  const paymentSupported = describesPayment(latest) || describesPayment(old.description) ||
    previous.paymentSupported === true || (previousCategory === "payment" && hasFact(old.amount));
  const supportedCategory = (value) => {
    if (value && typeof value === "object" && !quoted(value.quote, latest, 1000)) return "";
    const id = categoryId(typeof value === "object" ? value?.id : value, language);
    if (id === "payment" && !paymentSupported) return "";
    if (id === "phishing" && !describesPhishing([latest, old.description].filter(Boolean).join(" "))) return "";
    return id;
  };
  const proposed = supportedCategory(output.category);
  const suggestedActions = list(output.actions, categories.length).map(supportedCategory).filter(Boolean);
  let category = previousCategory;
  if (!previous.categoryConfirmed) {
    if (proposed && proposed !== "other") category = proposed;
    else if (previousCategory === "other") category = suggestedActions[0] || (paymentSupported ? "payment" : "other");
  }
  const related = previous.categoryConfirmed
    ? getRelatedCategories(old, category)
    : getRelatedCategories({ _relatedCategories: [
      ...getRelatedCategories(old, previousCategory).map(supportedCategory),
      ...list(output.relatedCategories, categories.length).map(supportedCategory),
    ] }, category).filter((id) => id !== "other");
  const fields = fieldsForComplaint(category, related).filter((field) => !privateFields.includes(field));
  const answers = { ...old, _relatedCategories: related };
  const conflicts = { ...previous.conflicts };
  const dateAnchors = { ...previous.dateAnchors };
  const conflictDateAnchors = { ...previous.conflictDateAnchors };
  const pending = new Set(previous.pending || []);
  const corrections = [];
  const pastDates = new Set(previous.pastDates || []);
  const extracted = output.facts && typeof output.facts === "object" && !Array.isArray(output.facts) ? { ...output.facts } : {};
  for (const field of ["date", "startDate", "transactionDate"]) {
    const entry = extracted[field];
    if (!entry || entry.kind === "confirmation") continue;
    const source = sources.find((message) => message.index === entry.messageIndex);
    const rawDate = typeof entry === "string" ? entry : entry.value || entry.quote;
    if (typeof rawDate === "string" && discoveryContext(source?.text ?? latest, rawDate)) {
      extracted.discoveryDate ??= entry;
      delete extracted[field];
    }
  }

  for (const field of fields) {
    const rawEntry = extracted[field];
    const entry = typeof rawEntry === "string" ? { value: rawEntry, kind: "stated" } : rawEntry;
    const prior = old[field];
    if (field === "loss" && !paymentSupported) continue;
    const source = Number.isInteger(entry?.messageIndex) ? sources.find((message) => message.index === entry.messageIndex) : null;
    // Older messages may backfill empty fields. They may not overwrite an existing fact.
    if (source && (hasFact(prior) || ["correction", "confirmation"].includes(entry.kind))) continue;
    const sourceText = source?.text ?? latest;
    const observedAt = source ? source.at : now;
    const confirmation = entry?.kind === "confirmation" && quoted(entry.quote, latest, 350) &&
      [prior, conflicts[field]].includes(entry.value) && hasFact(entry.value);
    const markers = { unknown: UNKNOWN, unavailable: UNKNOWN, notApplicable: NOT_APPLICABLE };
    const markerValue = !source && Object.hasOwn(markers, entry?.kind) && quoted(entry.quote || entry.value, latest);
    if (markerValue && explicitUnknown(markerValue)) {
      if (!hasFact(prior)) answers[field] = markers[entry.kind];
      continue;
    }
    const value = confirmation ? entry.value : groundedFactValue(field, entry, sourceText);
    if (dateFields.includes(field) && source && !observedAt) continue;
    if (field === "profile" && !profileIdentifier(value, answers.platform)) continue;
    if (!value || !["stated", "uncertain", "correction", "confirmation"].includes(entry.kind)) continue;
    const current = hasFact(old[field]) ? old[field] : "";
    const currentAnchor = dateAnchors[field] || old._reportedAt || complaint.createdAt;
    const valueAnchor = confirmation ? (value === prior ? currentAnchor : conflictDateAnchors[field] || now) : observedAt;
    const same = current && sameFact(field, current, value, currentAnchor, valueAnchor, pastDates.has(field), pastContext(sourceText));
    const confirmed = entry.kind === "correction" || entry.kind === "confirmation";
    if (current && !same && !confirmed && field === "description") continue;
    if (current && !same && !confirmed) {
      conflicts[field] = value;
      if (dateFields.includes(field)) conflictDateAnchors[field] = now;
      continue;
    }
    if (!current || !same) {
      let nextValue = field === "description" && !current && !/[?？]/.test(sourceText)
        ? quoted(sourceText, sourceText) || value : value;
      if (field === "description" && !current && /[?？]/.test(nextValue)) {
        const declarative = nextValue.split(/(?<=[.!?।？])\s+/u).filter((part) => !/[?？]$/.test(part.trim())).join(" ").trim();
        if (hasFact(declarative)) nextValue = declarative;
      }
      answers[field] = nextValue;
      if (confirmed && current && field !== "description") corrections.push([field, current, value]);
      if (dateFields.includes(field)) dateAnchors[field] = valueAnchor instanceof Date ? valueAnchor.toISOString() : valueAnchor || now;
      if (dateFields.includes(field) && ambiguousDate(value) && pastContext(sourceText)) pastDates.add(field);
      else if (dateFields.includes(field)) pastDates.delete(field);
      if (entry.kind === "uncertain") pending.add(field);
      else pending.delete(field);
    }
    if (confirmed || entry.kind === "stated") pending.delete(field);
    if (dateFields.includes(field) && ambiguousDate(value) && !pastDates.has(field)) pending.add(field);
    if (confirmed) {
      delete conflicts[field];
      delete conflictDateAnchors[field];
    }
  }

  if (!hasFact(answers.description) && category !== "other" &&
    fields.filter((field) => !privateFields.includes(field) && !dateFields.includes(field) &&
      hasFact(answers[field]) && answers[field] !== old[field]).length >= 2) {
    const account = latest.split(/(?<=[.!?।？])\s+/u).filter((part) => !/[?？]$/.test(part.trim())).join(" ");
    if (hasFact(account) && quoted(account, latest)) answers.description = account;
  }

  const revised = { ...previous };
  for (const [field, before, after] of corrections) {
    applyFactCorrection(answers, revised, field, before, after);
    if (dateFields.includes(field)) revised.timeline = revised.timeline?.map((event) =>
      event.date === after && event.anchor === previous.dateAnchors?.[field] ? { ...event, anchor: dateAnchors[field] } : event);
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
    if (["sender", "suspect", "recipient"].includes(askedField) &&
      trimmedLatest.length <= 200 &&
      (/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(trimmedLatest) || /(?<![\d,])(?:\+91[ -]?)?[6-9]\d{9}(?!\d)/.test(trimmedLatest))) {
      answers[askedField] = trimmedLatest;
    } else if (explicitUnknown(trimmedLatest) && trimmedLatest.length <= 80 && !Object.keys(extracted).length) {
      answers[askedField] = UNKNOWN;
    }
  }
  const trimmedStandalone = latest ? latest.trim() : "";
  if (
    trimmedStandalone &&
    trimmedStandalone.length <= 40 &&
    !/[?？]/.test(trimmedStandalone) &&
    normalizeDate(trimmedStandalone, now, "en") !== trimmedStandalone &&
    !dateFields.some((field) => extracted[field])
  ) {
    const targetDateField = dateFields.includes(askedField) ? askedField : "date";
    if (fields.includes(targetDateField) && !hasFact(answers[targetDateField]) && !specialValues.includes(answers[targetDateField])) {
      answers[targetDateField] = trimmedStandalone;
      dateAnchors[targetDateField] = now;
    }
  }

  const timeline = [...(revised.timeline || [])];
  const removed = previous.removed || [];
  for (const entry of list(output.timeline, 8)) {
    const index = timeline.findIndex(({ id }) => id === entry?.replace);
    const description = quoted(entry?.description, latest, 600);
    if (!description && (index < 0 || entry?.correction !== true)) continue;
    const event = {
      description,
      date: quoted(entry.date, latest, 100),
      time: quoted(entry.time, latest, 100),
      anchor: now,
      past: pastContext(latest),
    };
    if (!description && !event.date && !event.time) continue;
    if (index >= 0) {
      if (entry.correction !== true || timeline[index].edited) continue;
      const existing = timeline[index];
      const corrected = {
        ...existing,
        description: event.description || existing.description,
        date: event.date || existing.date,
        time: event.time || existing.time,
        anchor: event.date ? event.anchor : existing.anchor,
        past: event.date ? event.past : existing.past,
      };
      if (!timeline.some((other, i) => i !== index && sameEvent(other, corrected))) timeline[index] = corrected;
    } else if (timeline.length < 50 && ![...timeline, ...removed].some((other) => sameEvent(other, event))) {
      timeline.push({ ...event, id: globalThis.crypto.randomUUID() });
    }
  }

  const actionIds = [category, ...related];
  const actions = { ...previous.actions };
  for (const id of suggestedActions) {
    if (actionIds.includes(id)) actions[id] ||= "next";
  }
  for (const indication of verifiedRisks) {
    if (indication.id !== "financialLoss" || paymentSupported) actions[risks[indication.id]] = "urgent";
  }
  if (output.stage === "protect" && category !== "other") actions[category] ||= "next";

  const evidence = { ...previous.evidence };
  const allowedEvidence = evidenceOptions(category, related).map(({ id }) => id);
  const evidenceSelection = new Set(previous.evidenceSelection || []);
  for (const item of list(output.evidence, 20)) {
    if (!allowedEvidence.includes(item?.id)) continue;
    evidenceSelection.add(item.id);
    if (evidence[item.id]?.manual) continue;
    if (evidenceStates.includes(item.status) && quoted(item.quote, latest, 600)) {
      evidence[item.id] = { status: item.status };
    }
  }

  const factsChanged = category !== previousCategory || related.join() !== getRelatedCategories(old, previousCategory).join() ||
    fields.some((id) => answers[id] !== old[id]) ||
    JSON.stringify(conflicts) !== JSON.stringify(previous.conflicts || {}) ||
    JSON.stringify([...pending]) !== JSON.stringify(previous.pending || []);
  if (factsChanged) {
    delete answers._narrative;
    delete answers._narrativeLanguage;
    delete answers._narrativeValidated;
  }
  answers._assistance = {
    ...previous, stage: output.stage, conflicts, pending: [...pending], timeline, dateAnchors, conflictDateAnchors,
    pastDates: [...pastDates], paymentSupported, riskIndicators: [...new Set([...(previous.riskIndicators || []), ...verifiedRisks.map(({ id }) => id)])],
    actions, evidence, evidenceSelection: [...evidenceSelection], reviewed: Boolean(previous.reviewed && !factsChanged),
  };

  let next = output.nextQuestion;
  const important = [category, ...related].flatMap((id) => getCategoryConfig(id).importantFields);
  const priorityField = important.find((field) => fields.includes(field) &&
    !hasFact(answers[field]) && !specialValues.includes(answers[field]));
  let selectedFallback = false;
  if (hasFact(answers.description) && dateFields.includes(next?.field) && hasFact(answers.discoveryDate) &&
    next.field !== "discoveryDate" && !important.includes(next.field) && priorityField) {
    next = { field: priorityField, text: fieldQuestion(priorityField, language) };
    selectedFallback = true;
  }
  const allowedQuestion = !next?.field || (fields.includes(next.field) &&
    ((!hasFact(answers[next.field]) && !specialValues.includes(answers[next.field])) ||
      conflicts[next.field] || pending.has(next.field)));
  let question = reply && allowedQuestion ? replyText(next?.text, language, 350, observedContext) : "";
  if (reply && allowedQuestion && next?.field && next?.text && !question) {
    question = fieldQuestion(next.field, language);
    selectedFallback = true;
  }
  const instructionSuggestion = /^(?:provide|enter|share|tell|mention|give|state|describe|specify|upload|write|send|type|add|explain)\b/i;
  const suggestions = question && !selectedFallback ? [...new Set(list(output.suggestions, 3)
    .map((item) => replyText(item, language, 72, observedContext))
    .filter((item) => item && !instructionSuggestion.test(item) && !/[?？]$/.test(item)))] : [];
  return {
    category, answers,
    message: {
      text: replyMessage + (question ? "\n\n" + question : ""), language, suggestions,
      ...(question && next.field ? { field: next.field } : {}),
      ...(!reply && { source: "aiInvalid" }),
    },
  };
}

export function confirmedComplaint(complaint) {
  const { answers } = complaint;
  const fields = fieldsForComplaint(complaint.category, getRelatedCategories(answers, complaint.category));
  const excluded = new Set([
    ...(answers?._assistance?.pending || []),
    ...Object.keys(answers?._assistance?.conflicts || {}),
  ].filter((field) => fields.includes(field)));
  if (!excluded.size) return complaint;
  const confirmed = Object.fromEntries(Object.entries(answers)
    .filter(([key]) => (key !== "_narrative" || answers._narrativeValidated === true) && !excluded.has(key)));
  if (hasFact(confirmed.description)) {
    for (const field of excluded) {
      for (const disputed of new Set([answers[field], answers._assistance?.conflicts?.[field]])) {
        if (hasFact(disputed)) {
          confirmed.description = confirmed.description.replaceAll(disputed, words("withheldDetail", complaint.language));
        }
      }
    }
  }
  return { ...complaint, answers: confirmed };
}
