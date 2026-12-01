import { NOT_APPLICABLE, SKIPPED, UNKNOWN } from "./workflow.js";

export const specialValues = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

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

// Format a UTC calendar date in the selected complaint language.
export function formatAbsoluteDate(utcDate, lang = "en") {
  const locale = lang === "hi-Latn" ? "en-IN" : lang + "-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

// Return a new UTC Date shifted backward by a whole number of days.
function subtractDays(baseDate, days) {
  const shifted = new Date(baseDate);
  shifted.setUTCDate(shifted.getUTCDate() - days);
  return shifted;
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
    return formatAbsoluteDate(subtractDays(base, 1), lang);
  }
  if (/^(day before yesterday|parso|परसों|ਪਰਸੋਂ)$/i.test(lower)) {
    return formatAbsoluteDate(subtractDays(base, 2), lang);
  }

  const daysAgoMatch = lower.match(/^(\d+)\s+days?\s+ago$/);
  if (daysAgoMatch) {
    const days = Number(daysAgoMatch[1]);
    if (days >= 1 && days <= 365) {
      return formatAbsoluteDate(subtractDays(base, days), lang);
    }
  }

  const weekdayMatch = lower.match(
    /^(?:last\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/,
  );
  if (weekdayMatch) {
    const names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const targetDay = names.indexOf(weekdayMatch[1]);
    let diff = base.getUTCDay() - targetDay;
    if (diff <= 0) {
      diff += 7;
    }
    return formatAbsoluteDate(subtractDays(base, diff), lang);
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
