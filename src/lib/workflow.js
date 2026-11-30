import { schemas, patterns } from "../config/categories.js";
import en from "../locales/en.js";
import hi from "../locales/hi.js";
import pa from "../locales/pa.js";

import hinglish from "../locales/hi-Latn.js";

const dictionaries = { en, hi, pa, "hi-Latn": hinglish };
export const categories = Object.keys(schemas);
// These markers advance the interview while preserving why a fact is missing.
export const UNKNOWN = "__unknown__";
export const SKIPPED = "__skipped__";
export const NOT_APPLICABLE = "__na__";
const optional = new Set([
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
]);
const emptyValues = new Set([UNKNOWN, SKIPPED, NOT_APPLICABLE]);
export function isRequired(id) {
  return !optional.has(id);
}
export function fields(category) {
  const specific = categories.includes(category)
    ? schemas[category]
    : schemas.other;
  return [
    "description",
    "date",
    "time",
    "platform",
    ...specific,
    "suspect",
    "evidence",
    "actions",
    "name",
    "contact",
  ];
}
export function label(id, lang = "en") {
  return dictionaries[lang]?.labels[id] ?? en.labels[id] ?? id;
}
export const documentText = label;
export function question(id, lang = "en") {
  return (
    dictionaries[lang]?.questions[id] ?? en.questions[id] ?? label(id, lang)
  );
}
export function classify(text) {
  // Score each category by the number of distinct keyword matches.
  let bestCategory = "other";
  let bestScore = 0;
  for (const [id, pattern] of Object.entries(patterns)) {
    const matchCount = new Set(String(text).toLowerCase().match(pattern)).size;
    if (matchCount > bestScore) {
      bestCategory = id;
      bestScore = matchCount;
    }
  }
  return bestCategory;
}
// Ask for the first field that has yet to receive an answer or a marker.
export function nextField(category, answers = {}) {
  return fields(category).find((id) => !answers[id]?.trim()) ?? null;
}
// Progress counts required fields with a known answer.
export function progress(category, answers = {}) {
  const required = fields(category).filter(isRequired);
  const known = required.filter(
    (id) => answers[id]?.trim() && !emptyValues.has(answers[id]),
  );
  return Math.round((100 * known.length) / required.length);
}
export function sensitive(text) {
  const value = String(text)
    .normalize("NFKC")
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 2406))
    .replace(/[੦-੯]/g, (c) => String(c.charCodeAt(0) - 2662));
  return /(?:otp|pin|cvv|ओटीपी|पिन|सीवीवी|ਓਟੀਪੀ|ਪਿੰਨ|ਸੀਵੀਵੀ)[\s:=#-]*(?:(?:is|was|hai|tha|है|था|ਹੈ|ਸੀ)\s*)?\d{3,8}\b|(?:password|पासवर्ड|ਪਾਸਵਰਡ)\s*(?:is\b|was\b|hai\b|tha\b|है|था|ਹੈ|ਸੀ|[:=])\s*\S+|\b(?:\d[ -]?){13,19}\b/iu.test(
    value,
  );
}

const month = String.raw`(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Mar\.?|Apr\.?|Jun\.?|Jul\.?|Aug\.?|Sept?\.?|Oct\.?|Nov\.?|Dec\.?)`;
const day = String.raw`(?:0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?`;
const writtenDate = String.raw`(?:${month}[ \t]+${day}(?:,?[ \t]+\d{4})?|${day}[ \t]+${month}(?:,?[ \t]+\d{4})?|\d{4}-\d{2}-\d{2})\b(?!-\d)`;
const currencyAmount = String.raw`(?:₹|\bINR\s+|\bRs\.?\s+)[ \t]*[\d०-९੦-੯]+(?:,[\d०-९੦-੯]+)*(?:\.[\d०-९੦-੯]{1,2})?(?![\d०-९੦-੯]|[,.][\d०-९੦-੯])`;
const orderReferencePrefix = String.raw`\border\s*(?:#\s*|(?:id|number|no\.?)\s*[:#]?\s*)`;
const referenceValue = String.raw`(?=[a-z0-9_/-]*\d)[a-z0-9]+(?:[-_/][a-z0-9]+)*\b`;
const purchase = String.raw`\b(?<!\b(?:never|not|didn't|didn’t) )(?:purchased|bought|ordered|placed (?:my|the|an) order)(?: online)?(?:[ \t]+(?:an?|the|my|this)\b[^,.!?\n]{1,80}?)?`;
const purchaseDate = String.raw`${purchase}[ \t]+on[ \t]+(${writtenDate})`;
const incidentDate = [
  String.raw`\b(?:the (?:issue|problem) (?:started|began)|I (?:first )?noticed (?:the )?(?:issue|problem|defect|damage))[ \t]+on[ \t]+(${writtenDate})`,
  String.raw`\b(?:arrived|was delivered)[ \t]+on[ \t]+(${writtenDate}),?[ \t]+(?:but|and)[ \t]+[^.!?\n]{0,160}?\b(?:defective|damaged|broken|leaks?|leaking|malfunctions?|stops? (?:working|heating)|(?:did not|didn’t|does not|doesn’t) work)\b`,
];
const shoppingFacts = {
  date: incidentDate.map((pattern) => new RegExp(pattern, "giu")),
  orderDate: [new RegExp(purchaseDate, "giu")],
  reference: [new RegExp(`${orderReferencePrefix}(${referenceValue})`, "giu")],
  amount: [
    new RegExp(
      String.raw`${purchase}(?:[ \t]+on[ \t]+${writtenDate})?(?:,?[ \t]+under[ \t]+${orderReferencePrefix}${referenceValue})?,?[ \t]+for[ \t]+(${currencyAmount})`,
      "giu",
    ),
  ],
  actions: [/\b(I (?:contacted|emailed|called) [^.!?\n]{0,60}?\b(?:support|customer service|(?:the|your) (?:seller|merchant))\b[^.!?\n]{0,220})(?=[.!?\n]|$)/giu],
  evidence: [/\bI (?:have )?(?:attached|saved|kept) ([^.!?\n]{0,60}?\b(?:invoice|receipt|photos?|screenshots?|video|emails?|messages?)\b[^.!?\n]{0,220})(?=[.!?\n]|$)/giu],
};

// Prefer labeled answers and copy only unambiguous details from prose.
export function extractFacts(description, category) {
  description = String(description);
  const relevant = fields(category).filter((id) => id !== "description");
  const facts = {};
  for (const line of description.split(/\r?\n/)) {
    const match = line.match(/^\s*([^:：]{1,70})\s*[:：]\s*(.{1,300})\s*$/u);
    if (!match) continue;
    const [, prefix, value] = match;
    const id = relevant.find((id) =>
      Object.keys(dictionaries).some(
        (lang) => label(id, lang).toLowerCase() === prefix.trim().toLowerCase(),
      ),
    );
    if (id && !sensitive(value)) facts[id] = value.trim();
  }
  if (category === "shopping") {
    for (const [id, patterns] of Object.entries(shoppingFacts)) {
      if (facts[id]) continue;
      const values = new Set(
        patterns.flatMap((pattern) =>
          Array.from(description.matchAll(pattern), (match) => match[1].trim()),
        ),
      );
      if (values.size === 1) {
        const [value] = values;
        if (!sensitive(value)) facts[id] = value;
      }
    }
  }
  // Unlabelled amounts are ambiguous when more than one transaction is discussed.
  if (relevant.includes("amount") && !facts.amount) {
    const mentions = [
      ...description.matchAll(new RegExp(currencyAmount, "giu")),
    ];
    if (mentions.length === 1) {
      const mention = mentions[0];
      const before = description.slice(0, mention.index);
      if (
        /(?:^|[.!?]\s+)\s*I\s+(?:paid|sent|transferred|lost)\s*$/iu.test(before)
      )
        facts.amount = mention[0];
    }
  }
  if (!facts.platform) {
    const explicit = description.matchAll(
      /(?:\b(?:on|through|via|using)\s+(WhatsApp|Instagram|Facebook|Telegram|Paytm|PhonePe|Google Pay|Amazon|Flipkart)\b)|(?:(व्हाट्सऐप|इंस्टाग्राम|फेसबुक|टेलीग्राम|पेटीएम|फोनपे|गूगल पे)\s+(?:पर|से))|(?:(ਵਟਸਐਪ|ਇੰਸਟਾਗ੍ਰਾਮ|ਫੇਸਬੁੱਕ|ਟੈਲੀਗ੍ਰਾਮ|ਪੇਟੀਐਮ|ਫੋਨਪੇ|ਗੂਗਲ ਪੇ)\s+(?:ਉੱਤੇ|ਤੇ|ਰਾਹੀਂ))/giu,
    );
    const names = new Set(
      Array.from(explicit, (match) => match[1] || match[2] || match[3]),
    );
    if (names.size === 1) facts.platform = [...names][0];
  }
  return facts;
}
