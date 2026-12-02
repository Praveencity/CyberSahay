import { NOT_APPLICABLE, SKIPPED, UNKNOWN } from "./workflow.js";

export const specialValues = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

function toAsciiDigits(text) {
  return text.replace(/[०-९੦-੯]/g, (digit) => {
    const zeroCodePoint = digit >= "੦" ? 2662 : 2406;
    return String(digit.charCodeAt(0) - zeroCodePoint);
  });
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

// Format a UTC calendar date in the selected complaint language.
export function formatAbsoluteDate(utcDate, lang = "en") {
  const locale = lang === "hi-Latn" ? "en-IN" : `${lang}-IN`;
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

const dayNumbers = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  "एक": 1,
  "दो": 2,
  "तीन": 3,
  "चार": 4,
  "पाँच": 5,
  "पांच": 5,
  "छह": 6,
  "सात": 7,
  "आठ": 8,
  "नौ": 9,
  "दस": 10,
  "ਇੱਕ": 1,
  "ਦੋ": 2,
  "ਤਿੰਨ": 3,
  "ਚਾਰ": 4,
  "ਪੰਜ": 5,
  "ਛੇ": 6,
  "ਸੱਤ": 7,
  "ਅੱਠ": 8,
  "ਨੌਂ": 9,
  "ਦਸ": 10,
};

const weekdays = [
  "sunday|ravivaar|ravivar|itvaar|etwaar|रविवार|ਐਤਵਾਰ",
  "monday|somvaar|somvar|somwar|सोमवार|ਸੋਮਵਾਰ",
  "tuesday|mangalvaar|mangalvar|mangalwar|मंगलवार|ਮੰਗਲਵਾਰ",
  "wednesday|budhvaar|budhvar|budhwar|बुधवार|ਬੁੱਧਵਾਰ",
  "thursday|guruvaar|guruwar|veervaar|virvar|वीरवार|गुरुवार|ਵੀਰਵਾਰ",
  "friday|shukravaar|shukravar|shukrawar|शुक्रवार|ਸ਼ੁੱਕਰਵਾਰ",
  "saturday|shanivaar|shanivar|shaniwar|शनिवार|ਸ਼ਨੀਵਾਰ",
];

const timeOfDaySuffix =
  "(?:morning|afternoon|evening|night|subah|dopahar|shaam|raat|सुबह|दोपहर|शाम|रात|ਸਵੇਰੇ|ਦੁਪਹਿਰ|ਸ਼ਾਮ|ਰਾਤ)";

export function ambiguousDate(value) {
  const pattern = new RegExp(
    `^(?:kal|parso|कल|परसों|ਕੱਲ੍ਹ|ਪਰਸੋਂ)(?:\\s+${timeOfDaySuffix})?$`,
    "iu"
  );
  return pattern.test(value);
}

export function datePortion(value) {
  return value
    .replace(
      /\s+(?:at|around|about|approx\.?|approximately|lagbhag)\s+[\p{Nd}]{1,2}(?::[\p{Nd}]{2})?\s*(?:am|pm)\.?$/iu,
      ""
    )
    .trim();
}

// Resolve relative dates against the source message in India. A week remains a date range.
export function normalizeDate(rawValue, referenceTimestamp, lang = "en", past = false) {
  if (typeof rawValue !== "string") {
    return "";
  }
  const value = rawValue.trim();
  if (!value || specialValues.includes(value)) {
    return value;
  }

  const dateOnly = datePortion(value);
  const isoMatch = dateOnly.match(/^\d{4}-\d{2}-\d{2}$/);
  if (isoMatch) {
    const parsed = new Date(`${dateOnly}T00:00:00Z`);
    const validIso = !Number.isNaN(+parsed) && parsed.toISOString().slice(0, 10) === dateOnly;
    return validIso ? formatAbsoluteDate(parsed, lang) : value;
  }

  if (!referenceTimestamp || Number.isNaN(+new Date(referenceTimestamp))) {
    return value;
  }

  const base = getIstCalendarParts(referenceTimestamp);
  const lower = toAsciiDigits(dateOnly.toLowerCase());
  const formatOffset = (daysAgo) => formatAbsoluteDate(subtractDays(base, daysAgo), lang);

  const todayPattern = new RegExp(
    `^(?:today(?:\\s+${timeOfDaySuffix})?|this (?:morning|afternoon|evening)|tonight|aaj(?:\\s+${timeOfDaySuffix})?|आज(?:\\s+${timeOfDaySuffix})?|ਅੱਜ(?:\\s+${timeOfDaySuffix})?)$`,
    "iu"
  );
  if (todayPattern.test(lower)) {
    return formatOffset(0);
  }

  const yesterdayPattern = new RegExp(
    `^(?:yesterday(?:\\s+${timeOfDaySuffix})?|last night)$`,
    "iu"
  );
  const isYesterdayAmbiguous =
    past && ambiguousDate(lower) && !/^(?:parso|परसों|ਪਰਸੋਂ)/u.test(lower);
  if (yesterdayPattern.test(lower) || isYesterdayAmbiguous) {
    return formatOffset(1);
  }

  const parsoPattern = new RegExp(
    `^(?:parso|परसों|ਪਰਸੋਂ)(?:\\s+${timeOfDaySuffix})?$`,
    "iu"
  );
  if (/^(?:the\s+)?day before yesterday$/i.test(lower) || (past && parsoPattern.test(lower))) {
    return formatOffset(2);
  }

  const lastWeekPattern =
    /^(?:last week|pichhle hafte|pichle hafte|पिछले हफ्ते|पिछले हफ़्ते|ਪਿਛਲੇ ਹਫ਼ਤੇ|ਪਿਛਲੇ ਹਫਤੇ)$/iu;
  if (lastWeekPattern.test(lower)) {
    const sinceMonday = (base.getUTCDay() + 6) % 7;
    return `${formatOffset(sinceMonday + 7)} – ${formatOffset(sinceMonday + 1)}`;
  }

  const daysAgoMatch = lower.match(
    /^([\p{L}\p{M}\d]+)\s+(?:days? (?:ago|back)|din (?:pehle|pahle|pahile)|दिन पहले|ਦਿਨ ਪਹਿਲਾਂ)$/u
  );
  const days =
    daysAgoMatch &&
    (Number(daysAgoMatch[1]) ||
      (Object.hasOwn(dayNumbers, daysAgoMatch[1]) && dayNumbers[daysAgoMatch[1]]));
  if (days >= 1 && days <= 365) {
    return formatOffset(days);
  }

  const weekdayName = lower.replace(/^(?:last|pichhle|pichle|पिछले|ਪਿਛਲੇ)\s+/u, "");
  const weekdayIndex = weekdays.findIndex((names) => names.split("|").includes(weekdayName));
  if (weekdayIndex >= 0) {
    const offset = (base.getUTCDay() - weekdayIndex + 7) % 7 || 7;
    return formatOffset(offset);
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

  const normalizedDigits = toAsciiDigits(value);
  const approx = /\b(approx|approximately|around|about|near|roughly|lagbhag)\b|लगभग|ਲਗਭਗ/iu.test(
    normalizedDigits
  );
  const clean = normalizedDigits
    .replace(/\b(approx\.?|approximately|around|about|near|roughly|lagbhag)\b|लगभग|ਲਗਭਗ/giu, "")
    .replace(/\.$/, "")
    .trim();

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

  const digits = toAsciiDigits(value);
  const match = digits.match(
    /^(?:₹|inr|rs\.?|रु\.?)?\s*([\d,]+(?:\.\d{1,2})?)(?:\s+(?:rupees?|rupaye|रुपये|ਰੁਪਏ))?$/iu
  );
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
