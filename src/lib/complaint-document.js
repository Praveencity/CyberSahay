import { categoryConfig, getCategoryConfig } from "../config/categories.js";
import {
  categories,
  classify,
  fieldsForComplaint,
  getRelatedCategories,
  label,
  NOT_APPLICABLE,
  sensitive,
  SKIPPED,
  UNKNOWN,
} from "./workflow.js";

const specialValues = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

const documentText = {
  heading: {
    en: "User-Prepared Cybercrime Complaint Draft",
    hi: "उपयोगकर्ता द्वारा तैयार साइबर अपराध शिकायत मसौदा",
    pa: "ਵਰਤੋਂਕਾਰ ਵੱਲੋਂ ਤਿਆਰ ਸਾਈਬਰ ਅਪਰਾਧ ਸ਼ਿਕਾਇਤ ਖਰੜਾ",
    "hi-Latn": "User-Prepared Cybercrime Complaint Draft",
  },
  referenceLabel: {
    en: "CyberSahay Draft Reference",
    hi: "CyberSahay मसौदा संदर्भ",
    pa: "CyberSahay ਖਰੜਾ ਹਵਾਲਾ",
    "hi-Latn": "CyberSahay Draft Reference",
  },
  preparedDateLabel: {
    en: "Preparation Date",
    hi: "तैयारी की तारीख",
    pa: "ਤਿਆਰੀ ਦੀ ਮਿਤੀ",
    "hi-Latn": "Taiyaari ki Tareekh",
  },
  recipient: {
    en: "To,\nThe Officer-in-Charge / Cyber Crime Cell,\nConcerned Police Station / Cyber Crime Authority",
    hi: "सेवा में,\nप्रभारी अधिकारी / साइबर अपराध प्रकोष्ठ,\nसंबंधित पुलिस थाना / साइबर अपराध प्राधिकरण",
    pa: "ਸੇਵਾ ਵਿਖੇ,\nਇੰਚਾਰਜ ਅਧਿਕਾਰੀ / ਸਾਈਬਰ ਅਪਰਾਧ ਸੈੱਲ,\nਸਬੰਧਤ ਪੁਲਿਸ ਥਾਣਾ / ਸਾਈਬਰ ਅਪਰਾਧ ਅਥਾਰਟੀ",
    "hi-Latn": "To,\nThe Officer-in-Charge / Cyber Crime Cell,\nSambandhit Police Station / Cyber Crime Authority",
  },
  narrativeHeading: {
    en: "Formal Incident Description",
    hi: "घटना का औपचारिक विवरण",
    pa: "ਘਟਨਾ ਦਾ ਰਸਮੀ ਵੇਰਵਾ",
    "hi-Latn": "Ghatna ka Aupcharik Vivaran",
  },
  detailsHeading: {
    en: "Incident Details",
    hi: "घटना संबंधी मुख्य विवरण",
    pa: "ਘਟਨਾ ਸੰਬੰਧੀ ਮੁੱਖ ਵੇਰਵੇ",
    "hi-Latn": "Ghatna ki Mukhya Details",
  },
  suspectHeading: {
    en: "Suspected Offender Information (As Reported)",
    hi: "संदिग्ध व्यक्ति / खाते का विवरण (शिकायतकर्ता द्वारा दी गई जानकारी)",
    pa: "ਸ਼ੱਕੀ ਵਿਅਕਤੀ / ਖਾਤੇ ਦੀ ਜਾਣਕਾਰੀ (ਸ਼ਿਕਾਇਤਕਰਤਾ ਅਨੁਸਾਰ)",
    "hi-Latn": "Sandigdh Vyakti / Account ki Jaankari (As Reported)",
  },
  evidenceHeading: {
    en: "Supporting Evidence",
    hi: "सहायक साक्ष्य",
    pa: "ਸਹਾਇਕ ਸਬੂਤ",
    "hi-Latn": "Sahayak Saboot (Supporting Evidence)",
  },
  uploadedEvidenceLabel: {
    en: "Files attached in this CyberSahay draft",
    hi: "इस CyberSahay मसौदे में संलग्न फ़ाइलें",
    pa: "ਇਸ CyberSahay ਖਰੜੇ ਨਾਲ ਨੱਥੀ ਫ਼ਾਈਲਾਂ",
    "hi-Latn": "Is CyberSahay draft mein attach ki gayi files",
  },
  possessedEvidenceLabel: {
    en: "Evidence stated to be in complainant's possession",
    hi: "शिकायतकर्ता के पास उपलब्ध बताए गए साक्ष्य",
    pa: "ਸ਼ਿਕਾਇਤਕਰਤਾ ਕੋਲ ਮੌਜੂਦ ਦੱਸੇ ਗਏ ਸਬੂਤ",
    "hi-Latn": "Shikayatkartaa ke paas maujood bataye gaye saboot",
  },
  complainantHeading: {
    en: "Complainant Details",
    hi: "शिकायतकर्ता का विवरण",
    pa: "ਸ਼ਿਕਾਇਤਕਰਤਾ ਦਾ ਵੇਰਵਾ",
    "hi-Latn": "Shikayatkartaa ki Details",
  },
  signatureLabel: {
    en: "Signature of Complainant",
    hi: "शिकायतकर्ता के हस्ताक्षर",
    pa: "ਸ਼ਿਕਾਇਤਕਰਤਾ ਦੇ ਦਸਤਖ਼ਤ",
    "hi-Latn": "Shikayatkartaa ke Hastakshar (Signature)",
  },
  notKnown: {
    en: "Not known",
    hi: "ज्ञात नहीं",
    pa: "ਪਤਾ ਨਹੀਂ",
    "hi-Latn": "Pata nahi",
  },
  notProvided: {
    en: "Not provided",
    hi: "उपलब्ध नहीं कराया गया",
    pa: "ਉਪਲਬਧ ਨਹੀਂ ਕਰਵਾਇਆ ਗਿਆ",
    "hi-Latn": "Nahi bataya gaya",
  },
  alsoInvolves: {
    en: "Also involves",
    hi: "अन्य संबंधित श्रेणी",
    pa: "ਹੋਰ ਸਬੰਧਤ ਸ਼੍ਰੇਣੀ",
    "hi-Latn": "Isme yeh bhi shamil hai",
  },
  disclaimer: {
    en: "This is a user-prepared complaint draft generated through CyberSahay. It does not constitute an officially registered police complaint, FIR or government-issued acknowledgement.",
    hi: "यह CyberSahay के माध्यम से तैयार किया गया एक उपयोगकर्ता-निर्मित शिकायत मसौदा है। यह आधिकारिक रूप से दर्ज पुलिस शिकायत, एफआईआर या सरकारी पावती नहीं है।",
    pa: "ਇਹ CyberSahay ਰਾਹੀਂ ਤਿਆਰ ਕੀਤਾ ਗਿਆ ਇੱਕ ਵਰਤੋਂਕਾਰ-ਨਿਰਮਿਤ ਸ਼ਿਕਾਇਤ ਖਰੜਾ ਹੈ। ਇਹ ਅਧਿਕਾਰਤ ਤੌਰ ’ਤੇ ਦਰਜ ਪੁਲਿਸ ਸ਼ਿਕਾਇਤ, ਐਫਆਈਆਰ ਜਾਂ ਸਰਕਾਰੀ ਰਸੀਦ ਨਹੀਂ ਹੈ।",
    "hi-Latn": "This is a user-prepared complaint draft generated through CyberSahay. It does not constitute an officially registered police complaint, FIR or government-issued acknowledgement.",
  },
};

function pickText(map, lang) {
  return map[lang] ?? map.en;
}

// Convert a Date or timestamp into the calendar year/month/day in Asia/Kolkata.
function getIstCalendarParts(timestamp) {
  const date = timestamp ? new Date(timestamp) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(safeDate);

  const values = {};
  for (const part of parts) {
    values[part.type] = Number(part.value);
  }
  return new Date(Date.UTC(values.year, values.month - 1, values.day));
}

export function formatAbsoluteDate(utcDate, lang = "en") {
  const locale = lang === "hi-Latn" ? "en-IN" : lang + "-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

// Normalize relative dates ("today", "yesterday", "2 days ago", "last Monday") using the saved draft timestamp.
export function normalizeDate(rawValue, referenceTimestamp, lang = "en") {
  if (typeof rawValue !== "string") {
    return "";
  }
  const value = rawValue.trim();
  if (!value || specialValues.includes(value)) {
    return value;
  }

  const base = getIstCalendarParts(referenceTimestamp);
  const lower = value.toLowerCase();

  if (/^(today|aaj|आज|ਅੱਜ)$/i.test(lower)) {
    return formatAbsoluteDate(base, lang);
  }

  if (/^(yesterday|kal|कल|ਕੱਲ੍ਹ)$/i.test(lower)) {
    const shifted = new Date(base);
    shifted.setUTCDate(shifted.getUTCDate() - 1);
    return formatAbsoluteDate(shifted, lang);
  }

  if (/^(day before yesterday|parso|परसों|ਪਰਸੋਂ)$/i.test(lower)) {
    const shifted = new Date(base);
    shifted.setUTCDate(shifted.getUTCDate() - 2);
    return formatAbsoluteDate(shifted, lang);
  }

  const daysAgoMatch = lower.match(/^(\d+)\s+days?\s+ago$/);
  if (daysAgoMatch) {
    const days = Number(daysAgoMatch[1]);
    if (days >= 1 && days <= 365) {
      const shifted = new Date(base);
      shifted.setUTCDate(shifted.getUTCDate() - days);
      return formatAbsoluteDate(shifted, lang);
    }
  }

  const weekdayMatch = lower.match(
    /^(?:last\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/,
  );
  if (weekdayMatch) {
    const names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const targetDay = names.indexOf(weekdayMatch[1]);
    const currentDay = base.getUTCDay();
    let diff = currentDay - targetDay;
    if (diff <= 0) {
      diff += 7;
    }
    const shifted = new Date(base);
    shifted.setUTCDate(shifted.getUTCDate() - diff);
    return formatAbsoluteDate(shifted, lang);
  }

  return value;
}

// Format times cleanly ("3 pm" -> "Approximately 3:00 PM") while preserving approximate words.
export function normalizeTime(rawValue) {
  if (typeof rawValue !== "string") {
    return "";
  }
  const value = rawValue.trim();
  if (!value || specialValues.includes(value)) {
    return value;
  }

  const approx = /\b(approx|approximately|around|about|near|roughly)\b/i.test(value);
  const clean = value.replace(/\b(approx\.?|approximately|around|about)\b/gi, "").trim();

  const amPmMatch = clean.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (amPmMatch) {
    const hour = Number(amPmMatch[1]);
    const minute = amPmMatch[2] || "00";
    const meridiem = amPmMatch[3].toUpperCase();
    if (hour >= 1 && hour <= 12 && Number(minute) < 60) {
      const formatted = `${hour}:${minute} ${meridiem}`;
      return approx ? `Approximately ${formatted}` : formatted;
    }
  }

  const twentyFourMatch = clean.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (twentyFourMatch) {
    let hour = Number(twentyFourMatch[1]);
    const minute = twentyFourMatch[2];
    const meridiem = hour >= 12 ? "PM" : "AM";
    if (hour === 0) {
      hour = 12;
    } else if (hour > 12) {
      hour -= 12;
    }
    const formatted = `${hour}:${minute} ${meridiem}`;
    return approx ? `Approximately ${formatted}` : formatted;
  }

  return value;
}

// Format plain numbers or Rs/INR values into consistent Indian Rupee formatting ("₹15,000").
export function normalizeAmount(rawValue) {
  if (typeof rawValue !== "string") {
    return "";
  }
  const value = rawValue.trim();
  if (!value || specialValues.includes(value)) {
    return value;
  }

  const match = value.match(/^(?:₹|inr|rs\.?)?\s*([\d,]+(?:\.\d{1,2})?)$/i);
  if (!match) {
    return value;
  }

  const numeric = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return value;
  }

  const hasDecimals = match[1].includes(".");
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: hasDecimals ? 2 : 0,
    minimumFractionDigits: hasDecimals ? 2 : 0,
  }).format(numeric);
  return `₹${formatted}`;
}

// Extract numeric rupee values mentioned in narrative text for conflict checks.
function extractNumericAmounts(text) {
  const results = new Set();
  const regex = /(?:₹|\bINR\s*|\bRs\.?\s*)([\d,]+(?:\.\d{1,2})?)/gi;
  for (const match of String(text || "").matchAll(regex)) {
    const num = Number(match[1].replace(/,/g, ""));
    if (Number.isFinite(num) && num > 0) {
      results.add(num);
    }
  }
  return [...results];
}

const knownPlatforms = [
  "WhatsApp",
  "Instagram",
  "Facebook",
  "Telegram",
  "Paytm",
  "PhonePe",
  "Google Pay",
  "Amazon",
  "Flipkart",
];

// Detect contradictions or mismatches in the draft before generating the final complaint.
export function detectConflicts(complaint) {
  const answers = complaint?.answers || {};
  const description = String(answers.description || "");
  const conflicts = [];

  if (!description.trim()) {
    return conflicts;
  }

  const lowerDesc = description.toLowerCase();
  const lowerDate = String(answers.date || "").trim().toLowerCase();
  const lowerTxnDate = String(answers.transactionDate || "").trim().toLowerCase();

  // 1. Check relative date contradictions ("today" vs "yesterday").
  if (
    (/\btoday\b|\baaj\b/i.test(lowerDesc) && /\byesterday\b|\bkal\b/i.test(lowerDate)) ||
    (/\byesterday\b/i.test(lowerDesc) && /\btoday\b|\baaj\b/i.test(lowerDate))
  ) {
    conflicts.push({
      id: "date-mismatch",
      field: "date",
      message:
        "Your incident description and Incident Date mention conflicting days (today vs. yesterday). Please confirm the exact date.",
    });
  }

  if (lowerDate && lowerTxnDate && !specialValues.includes(lowerDate) && !specialValues.includes(lowerTxnDate)) {
    if (
      (/\btoday\b/i.test(lowerDate) && /\byesterday\b/i.test(lowerTxnDate)) ||
      (/\byesterday\b/i.test(lowerDate) && /\btoday\b/i.test(lowerTxnDate))
    ) {
      conflicts.push({
        id: "transaction-date-mismatch",
        field: "transactionDate",
        message:
          "Incident Date and Transaction Date disagree (today vs. yesterday). Please confirm both dates.",
      });
    }
  }

  // 2. Check conflicting financial loss amounts.
  const descAmounts = extractNumericAmounts(description);
  const structuredAmountText = answers.amount || answers.fee || answers.loss || "";
  const structuredAmounts = extractNumericAmounts(normalizeAmount(structuredAmountText));
  if (descAmounts.length > 1) {
    conflicts.push({
      id: "multiple-amounts",
      field: "amount",
      message:
        "Multiple different monetary amounts appear in the description. Please verify the exact total loss in the Amount field.",
    });
  } else if (
    descAmounts.length === 1 &&
    structuredAmounts.length === 1 &&
    descAmounts[0] !== structuredAmounts[0]
  ) {
    conflicts.push({
      id: "amount-mismatch",
      field: "amount",
      message: `The description mentions ₹${descAmounts[0].toLocaleString("en-IN")}, while the structured field says ${normalizeAmount(structuredAmountText)}. Please confirm the exact amount.`,
    });
  }

  // 3. Check conflicting platforms.
  const mentionedPlatforms = knownPlatforms.filter((p) =>
    new RegExp(`\\b${p.replace(" ", "\\s+")}\\b`, "i").test(description),
  );
  if (answers.platform && !specialValues.includes(answers.platform) && mentionedPlatforms.length === 1) {
    const selected = answers.platform.trim().toLowerCase();
    const mentioned = mentionedPlatforms[0].toLowerCase();
    if (!selected.includes(mentioned) && !mentioned.includes(selected)) {
      conflicts.push({
        id: "platform-mismatch",
        field: "platform",
        message: `The description mentions ${mentionedPlatforms[0]}, while Platform lists "${answers.platform}". Please confirm which platform was used.`,
      });
    }
  }

  // 4. Check category mismatch if description strongly points to a different category not in relatedCategories.
  const suggested = classify(description);
  const related = getRelatedCategories(answers, complaint.category);
  if (
    suggested !== "other" &&
    complaint.category &&
    complaint.category !== "other" &&
    suggested !== complaint.category &&
    !related.includes(suggested)
  ) {
    conflicts.push({
      id: "category-mismatch",
      field: "category",
      suggestedCategory: suggested,
      message: `Your description sounds related to "${label(suggested, "en")}", while the selected category is "${label(complaint.category, "en")}". You can switch the category or add it as a related type.`,
    });
  }

  return conflicts;
}

// Build a clean, formal first-person narrative when AI narrative generation is unavailable.
export function buildTemplateNarrative(complaint) {
  const lang = complaint.language || "en";
  const answers = complaint.answers || {};
  const referenceTimestamp = answers._reportedAt || complaint.createdAt;
  const incidentDate = normalizeDate(answers.date, referenceTimestamp, lang);
  const incidentTime = normalizeTime(answers.time);
  const platform = answers.platform && !specialValues.includes(answers.platform) ? answers.platform.trim() : "";
  const amount = answers.amount && !specialValues.includes(answers.amount)
    ? normalizeAmount(answers.amount)
    : answers.fee && !specialValues.includes(answers.fee)
      ? normalizeAmount(answers.fee)
      : "";
  const rawDescription = String(answers.description || "").trim();

  if (!rawDescription || specialValues.includes(rawDescription)) {
    return "";
  }

  if (lang === "hi") {
    const parts = [];
    if (incidentDate && !specialValues.includes(incidentDate)) {
      parts.push(
        incidentTime && !specialValues.includes(incidentTime)
          ? `${incidentDate} को लगभग ${incidentTime} बजे`
          : `${incidentDate} को`,
      );
    }
    const opening = parts.length
      ? `${parts.join(" ")}, मेरे साथ ${label(complaint.category, "hi")} की घटना हुई`
      : `मेरे साथ ${label(complaint.category, "hi")} की घटना हुई`;
    const viaPlatform = platform ? ` (${platform} के माध्यम से)` : "";
    const withAmount = amount ? ` इसमें ${amount} की राशि शामिल थी।` : "।";
    return `${opening}${viaPlatform}${withAmount} घटना का विवरण इस प्रकार है: ${rawDescription}`;
  }

  if (lang === "pa") {
    const parts = [];
    if (incidentDate && !specialValues.includes(incidentDate)) {
      parts.push(
        incidentTime && !specialValues.includes(incidentTime)
          ? `${incidentDate} ਨੂੰ ਲਗਭਗ ${incidentTime} ਵਜੇ`
          : `${incidentDate} ਨੂੰ`,
      );
    }
    const opening = parts.length
      ? `${parts.join(" ")}, ਮੇਰੇ ਨਾਲ ${label(complaint.category, "pa")} ਦੀ ਘਟਨਾ ਵਾਪਰੀ`
      : `ਮੇਰੇ ਨਾਲ ${label(complaint.category, "pa")} ਦੀ ਘਟਨਾ ਵਾਪਰੀ`;
    const viaPlatform = platform ? ` (${platform} ਰਾਹੀਂ)` : "";
    const withAmount = amount ? ` ਇਸ ਵਿੱਚ ${amount} ਦੀ ਰਕਮ ਸ਼ਾਮਲ ਸੀ।` : "।";
    return `${opening}${viaPlatform}${withAmount} ਘਟਨਾ ਦਾ ਵੇਰਵਾ ਇਸ ਪ੍ਰਕਾਰ ਹੈ: ${rawDescription}`;
  }

  if (lang === "hi-Latn") {
    const timePrefix =
      incidentDate && !specialValues.includes(incidentDate)
        ? incidentTime && !specialValues.includes(incidentTime)
          ? `${incidentDate} ko lagbhag ${incidentTime} par, `
          : `${incidentDate} ko, `
        : "";
    const viaPlatform = platform ? ` ${platform} ke zariye` : "";
    const withAmount = amount ? `, jisme ${amount} ka nuksaan hua` : "";
    return `${timePrefix}mere saath${viaPlatform} ${label(complaint.category, "hi-Latn")} ki ghatna hui${withAmount}. Details is prakar hain: ${rawDescription}`;
  }

  // English default formal first-person narrative
  const timeParts = [];
  if (incidentTime && !specialValues.includes(incidentTime)) {
    timeParts.push(incidentTime.toLowerCase().startsWith("approx") ? incidentTime : `at ${incidentTime}`);
  }
  if (incidentDate && !specialValues.includes(incidentDate)) {
    timeParts.push(`on ${incidentDate}`);
  }

  const whenPrefix = timeParts.length > 0 ? `${timeParts.join(" ")}, ` : "";
  const capPrefix = whenPrefix ? whenPrefix[0].toUpperCase() + whenPrefix.slice(1) : "";
  const categoryName = label(complaint.category, "en").toLowerCase();
  const platformClause = platform ? ` involving ${platform}` : "";
  const amountClause = amount ? `, resulting in a financial impact of ${amount}` : "";

  return `${capPrefix}I experienced an incident of ${categoryName}${platformClause}${amountClause}. As recorded in my account of events: ${rawDescription}`;
}

// Build the combined subject line for single or multi-category complaints.
function buildSubject(category, relatedCategories, answers, lang, amountText) {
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
  if (hasFinancialLoss && !primaryCfg.hasFinancialAspect && allCats.some((c) => getCategoryConfig(c).hasFinancialAspect)) {
    const finCat = allCats.find((c) => getCategoryConfig(c).hasFinancialAspect);
    return `${pickText(primaryCfg.request, lang)} ${pickText(getCategoryConfig(finCat).request, lang)}`;
  }

  return pickText(primaryCfg.request, lang);
}

// Build the shared normalized complaint structure used by both the website Preview and PDF generator.
export function buildComplaintDocument(complaint, files = []) {
  const lang = complaint.language || "en";
  const answers = complaint.answers || {};
  const category = categories.includes(complaint.category) ? complaint.category : "other";
  const relatedCategories = getRelatedCategories(answers, category);
  const config = getCategoryConfig(category);
  const referenceTimestamp = answers._reportedAt || complaint.createdAt;

  const reference = complaint.id.slice(-8).toUpperCase();
  const preparedDate = new Intl.DateTimeFormat(
    lang === "hi-Latn" ? "en-IN" : lang + "-IN",
    {
      dateStyle: "long",
      timeZone: "Asia/Kolkata",
    },
  ).format(new Date());

  // Normalize key values safely without exposing secrets or raw placeholders.
  function formatFieldValue(fieldId) {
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

  const rawAmount = answers.amount || answers.fee || answers.loss || "";
  const formattedAmount =
    rawAmount && !specialValues.includes(rawAmount) && !sensitive(rawAmount)
      ? normalizeAmount(rawAmount)
      : "";
  const hasFinancialLoss = Boolean(
    formattedAmount && !/^(?:none|no|nil|zero|0)$/i.test(rawAmount.trim()),
  );

  // Determine which detail fields should appear in the structured details table.
  const allFields = fieldsForComplaint(category, relatedCategories);
  const excluded = new Set(["description", "name", "contact", "suspect", "evidence"]);
  const importantSet = new Set(config.importantFields || []);
  for (const rel of relatedCategories) {
    for (const f of getCategoryConfig(rel).importantFields || []) {
      importantSet.add(f);
    }
  }

  const detailRows = [];
  for (const fieldId of allFields) {
    if (excluded.has(fieldId)) {
      continue;
    }
    // Omit financial loss field when non-financial incident had no loss.
    if (fieldId === "loss" && !hasFinancialLoss && !answers.loss) {
      continue;
    }

    const raw = answers[fieldId];
    const isBlankOrSkipped = !raw || !String(raw).trim() || raw === SKIPPED || raw === NOT_APPLICABLE;

    // Show "Not known" / "Not provided" only for important fields; omit empty optional fields.
    if (isBlankOrSkipped && !importantSet.has(fieldId)) {
      continue;
    }
    if (raw === NOT_APPLICABLE) {
      continue;
    }

    const formatted = formatFieldValue(fieldId);
    detailRows.push({
      id: fieldId,
      label: label(fieldId, lang),
      value: formatted.text,
      missing: formatted.missing,
    });
  }

  // Suspected offender information (kept separate so suspicions are not presented as proven facts).
  const rawSuspect = answers.suspect;
  const hasSuspect =
    rawSuspect &&
    String(rawSuspect).trim() &&
    !specialValues.includes(rawSuspect) &&
    !sensitive(rawSuspect);

  // Formal first-person narrative (AI-generated if confirmed, otherwise reliable template fallback).
  const storedNarrative =
    typeof answers._narrative === "string" &&
    answers._narrative.trim() &&
    !sensitive(answers._narrative)
      ? answers._narrative.trim()
      : "";
  const narrative = storedNarrative || buildTemplateNarrative(complaint);

  // Evidence: distinguish attached files in CyberSahay from evidence the user mentions possessing.
  const uploadedFiles = files.map((file) => ({
    id: file.id,
    name: file.name,
    note: file.note && !sensitive(file.note) ? file.note : "",
  }));

  const rawEvidenceNote = answers.evidence;
  const possessedEvidence =
    rawEvidenceNote &&
    String(rawEvidenceNote).trim() &&
    !specialValues.includes(rawEvidenceNote) &&
    !sensitive(rawEvidenceNote)
      ? String(rawEvidenceNote).trim()
      : "";

  const nameField = formatFieldValue("name");
  const contactField = formatFieldValue("contact");

  return {
    language: lang,
    category,
    relatedCategories,
    heading: pickText(documentText.heading, lang),
    referenceLabel: pickText(documentText.referenceLabel, lang),
    reference,
    preparedDateLabel: pickText(documentText.preparedDateLabel, lang),
    preparedDate,
    recipient: pickText(documentText.recipient, lang),
    subjectLabel: label("subject", lang),
    subject: buildSubject(category, relatedCategories, answers, lang, formattedAmount),
    salutation: label("greeting", lang),
    intro: pickText(config.intro, lang),
    narrativeHeading: pickText(documentText.narrativeHeading, lang),
    narrative,
    detailsHeading: pickText(documentText.detailsHeading, lang),
    detailRows,
    suspectHeading: pickText(documentText.suspectHeading, lang),
    suspectText: hasSuspect ? String(rawSuspect).trim() : "",
    evidenceHeading: pickText(documentText.evidenceHeading, lang),
    uploadedEvidenceLabel: pickText(documentText.uploadedEvidenceLabel, lang),
    uploadedFiles,
    possessedEvidenceLabel: pickText(documentText.possessedEvidenceLabel, lang),
    possessedEvidence,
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
