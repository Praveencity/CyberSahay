import { normalizeAmount, normalizeDate, normalizeTime, specialValues } from "./complaint-format.js";
import { label } from "./workflow.js";

function cleanValue(value) {
  const text = String(value || "").trim();
  if (!text || specialValues.includes(text)) {
    return "";
  }
  return text;
}

function buildHindiNarrative({ category, date, time, platform, amount, description }) {
  const parts = [];
  if (date) {
    parts.push(time ? `${date} को लगभग ${time} बजे` : `${date} को`);
  }
  const opening = parts.length
    ? `${parts.join(" ")}, मेरे साथ ${label(category, "hi")} की घटना हुई`
    : `मेरे साथ ${label(category, "hi")} की घटना हुई`;
  const viaPlatform = platform ? ` (${platform} के माध्यम से)` : "";
  const withAmount = amount ? ` इसमें ${amount} की राशि शामिल थी।` : "।";
  return `${opening}${viaPlatform}${withAmount} घटना का विवरण इस प्रकार है: ${description}`;
}

function buildPunjabiNarrative({ category, date, time, platform, amount, description }) {
  const parts = [];
  if (date) {
    parts.push(time ? `${date} ਨੂੰ ਲਗਭਗ ${time} ਵਜੇ` : `${date} ਨੂੰ`);
  }
  const opening = parts.length
    ? `${parts.join(" ")}, ਮੇਰੇ ਨਾਲ ${label(category, "pa")} ਦੀ ਘਟਨਾ ਵਾਪਰੀ`
    : `ਮੇਰੇ ਨਾਲ ${label(category, "pa")} ਦੀ ਘਟਨਾ ਵਾਪਰੀ`;
  const viaPlatform = platform ? ` (${platform} ਰਾਹੀਂ)` : "";
  const withAmount = amount ? ` ਇਸ ਵਿੱਚ ${amount} ਦੀ ਰਕਮ ਸ਼ਾਮਲ ਸੀ।` : "।";
  return `${opening}${viaPlatform}${withAmount} ਘਟਨਾ ਦਾ ਵੇਰਵਾ ਇਸ ਪ੍ਰਕਾਰ ਹੈ: ${description}`;
}

function buildHinglishNarrative({ category, date, time, platform, amount, description }) {
  const timePrefix = date ? (time ? `${date} ko lagbhag ${time} par, ` : `${date} ko, `) : "";
  const viaPlatform = platform ? ` ${platform} ke zariye` : "";
  const withAmount = amount ? `, jisme ${amount} ka nuksaan hua` : "";
  return `${timePrefix}mere saath${viaPlatform} ${label(category, "hi-Latn")} ki ghatna hui${withAmount}. Details is prakar hain: ${description}`;
}

function buildEnglishNarrative({ category, date, time, platform, amount, description }) {
  const timeParts = [];
  if (time) {
    timeParts.push(time.toLowerCase().startsWith("approx") ? time : `at ${time}`);
  }
  if (date) {
    timeParts.push(`on ${date}`);
  }

  const whenPrefix = timeParts.length > 0 ? `${timeParts.join(" ")}, ` : "";
  const capPrefix = whenPrefix ? whenPrefix[0].toUpperCase() + whenPrefix.slice(1) : "";
  const categoryName = label(category, "en").toLowerCase();
  const platformClause = platform ? ` involving ${platform}` : "";
  const amountClause = amount ? `, resulting in a financial impact of ${amount}` : "";

  return `${capPrefix}I experienced an incident of ${categoryName}${platformClause}${amountClause}. As recorded in my account of events: ${description}`;
}

// Build a clean, formal first-person narrative when AI narrative generation is unavailable.
export function buildTemplateNarrative(complaint) {
  const lang = complaint.language || "en";
  const answers = complaint.answers || {};
  const description = cleanValue(answers.description);
  if (!description) {
    return "";
  }

  const referenceTimestamp = answers._reportedAt || complaint.createdAt;
  const rawDate = normalizeDate(answers.date, referenceTimestamp, lang);
  const rawTime = normalizeTime(answers.time);
  const rawAmount = cleanValue(answers.amount) || cleanValue(answers.fee);

  const info = {
    category: complaint.category,
    date: cleanValue(rawDate),
    time: cleanValue(rawTime),
    platform: cleanValue(answers.platform),
    amount: rawAmount ? normalizeAmount(rawAmount) : "",
    description,
  };

  if (lang === "hi") return buildHindiNarrative(info);
  if (lang === "pa") return buildPunjabiNarrative(info);
  if (lang === "hi-Latn") return buildHinglishNarrative(info);
  return buildEnglishNarrative(info);
}
