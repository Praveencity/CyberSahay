import { normalizeAmount, specialValues } from "./complaint-format.js";
import { classify, getRelatedCategories, label } from "./workflow.js";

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

function hasTodayYesterdayConflict(firstText, secondText) {
  return (
    (/\btoday\b|\baaj\b/i.test(firstText) && /\byesterday\b|\bkal\b/i.test(secondText)) ||
    (/\byesterday\b/i.test(firstText) && /\btoday\b|\baaj\b/i.test(secondText))
  );
}

function checkDateConflicts(answers, lowerDesc) {
  const conflicts = [];
  const lowerDate = String(answers.date || "").trim().toLowerCase();
  const lowerTxnDate = String(answers.transactionDate || "").trim().toLowerCase();

  if (hasTodayYesterdayConflict(lowerDesc, lowerDate)) {
    conflicts.push({
      id: "date-mismatch",
      field: "date",
      message:
        "Your incident description and Incident Date mention conflicting days (today vs. yesterday). Please confirm the exact date.",
    });
  }

  if (
    lowerDate &&
    lowerTxnDate &&
    !specialValues.includes(lowerDate) &&
    !specialValues.includes(lowerTxnDate) &&
    hasTodayYesterdayConflict(lowerDate, lowerTxnDate)
  ) {
    conflicts.push({
      id: "transaction-date-mismatch",
      field: "transactionDate",
      message:
        "Incident Date and Transaction Date disagree (today vs. yesterday). Please confirm both dates.",
    });
  }

  return conflicts;
}

function checkAmountConflicts(answers, description) {
  const descAmounts = extractNumericAmounts(description);
  const structuredAmountText = answers.amount || answers.fee || answers.loss || "";
  const structuredAmounts = extractNumericAmounts(normalizeAmount(structuredAmountText));

  if (descAmounts.length > 1) {
    return [
      {
        id: "multiple-amounts",
        field: "amount",
        message:
          "Multiple different monetary amounts appear in the description. Please verify the exact total loss in the Amount field.",
      },
    ];
  }

  if (
    descAmounts.length === 1 &&
    structuredAmounts.length === 1 &&
    descAmounts[0] !== structuredAmounts[0]
  ) {
    return [
      {
        id: "amount-mismatch",
        field: "amount",
        message: `The description mentions ₹${descAmounts[0].toLocaleString("en-IN")}, while the structured field says ${normalizeAmount(structuredAmountText)}. Please confirm the exact amount.`,
      },
    ];
  }

  return [];
}

function checkPlatformConflict(answers, description) {
  const mentioned = knownPlatforms.filter((p) =>
    new RegExp(`\\b${p.replace(" ", "\\s+")}\\b`, "i").test(description),
  );
  if (!answers.platform || specialValues.includes(answers.platform) || mentioned.length !== 1) {
    return [];
  }

  const selected = answers.platform.trim().toLowerCase();
  const inDescription = mentioned[0].toLowerCase();
  if (selected.includes(inDescription) || inDescription.includes(selected)) {
    return [];
  }

  return [
    {
      id: "platform-mismatch",
      field: "platform",
      message: `The description mentions ${mentioned[0]}, while Platform lists "${answers.platform}". Please confirm which platform was used.`,
    },
  ];
}

function checkCategoryConflict(complaint, answers, description) {
  const suggested = classify(description);
  const related = getRelatedCategories(answers, complaint.category);
  if (
    suggested === "other" ||
    !complaint.category ||
    complaint.category === "other" ||
    suggested === complaint.category ||
    related.includes(suggested)
  ) {
    return [];
  }

  return [
    {
      id: "category-mismatch",
      field: "category",
      suggestedCategory: suggested,
      message: `Your description sounds related to "${label(suggested, "en")}", while the selected category is "${label(complaint.category, "en")}". You can switch the category or add it as a related type.`,
    },
  ];
}

// Detect contradictions or mismatches in the draft before generating the final complaint.
export function detectConflicts(complaint) {
  const answers = complaint?.answers || {};
  const description = String(answers.description || "");
  if (!description.trim()) {
    return [];
  }

  return [
    ...checkDateConflicts(answers, description.toLowerCase()),
    ...checkAmountConflicts(answers, description),
    ...checkPlatformConflict(answers, description),
    ...checkCategoryConflict(complaint, answers, description),
  ];
}
