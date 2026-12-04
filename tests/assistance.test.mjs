import assert from "node:assert/strict";
import { after, test } from "node:test";
import { assistanceTurn } from "../src/lib/ai.js";
import { assistanceView, displayFact, sortTimeline } from "../src/lib/complaints/assistance.js";
import { buildComplaintDocument, formatComplaintText, normalizeDate, normalizeTime } from "../src/lib/complaints/document.js";
import { classify, SKIPPED } from "../src/lib/complaints/workflow.js";

const originalFetch = globalThis.fetch;
const originalEnv = {
  AI_MODEL: process.env.AI_MODEL,
  AI_API_KEY: process.env.AI_API_KEY,
  AI_BASE_URL: process.env.AI_BASE_URL,
};
process.env.AI_MODEL = "test-model";
process.env.AI_API_KEY = "test-key";
process.env.AI_BASE_URL = "https://provider.example.invalid/v1";
after(() => {
  globalThis.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

const initialDate = new Date("2026-01-16T10:00:00Z");
const followingDate = new Date("2026-01-17T10:00:00Z");
const initial = () => ({
  id: "synthetic-incident", category: "other", language: "en", answers: {},
  messages: [], createdAt: initialDate, status: "IN_PROGRESS",
});
const stated = (value, kind = "stated") => ({ value, kind });

async function turn(complaint, message, response, files = [], date = initialDate) {
  let requestCount = 0;
  let context;
  globalThis.fetch = async (_url, options) => {
    requestCount++;
    context = JSON.parse(JSON.parse(options.body).messages[1].content);
    if (response instanceof Error) throw response;
    return Response.json({ choices: [{ message: { content: JSON.stringify(response) } }] });
  };
  const updated = { ...complaint, ...await assistanceTurn(complaint, message, files, date) };
  assert.equal(requestCount, 1);
  return { updated, context };
}

test("one call handles multiple details, selects immediate help, and ignores invalid fields", async () => {
  const message = "I lost ₹7,200 over mobile banking yesterday around 4 PM after a caller used a fake support link.";
  const result = await turn(initial(), message, {
    category: "payment", relatedCategories: ["phishing", "made-up", "payment"], stage: "protect",
    reply: "Call 1930 and contact your bank about the ₹7,200 transfer.",
    facts: {
      description: stated(message), date: stated("yesterday"), time: stated("around 4 PM"),
      amount: stated("₹7,200"), platform: stated("mobile banking"), method: stated("fake support link"),
      name: stated("caller"), secret: stated("caller"), reference: stated("not in the source"),
    },
    risks: [{ id: "financialLoss", quote: "I lost ₹7,200" }, { id: "physicalDanger", quote: "fabricated" }],
    timeline: [{ description: "a caller used a fake support link" }, { description: "I lost ₹7,200", date: "yesterday", time: "around 4 PM" }],
    nextQuestion: { field: "amount", text: "How much did you lose?" }, suggestions: ["I don't know"],
  });
  const { updated } = result;
  assert.equal(updated.category, "payment");
  assert.deepEqual(updated.answers._relatedCategories, ["phishing"]);
  assert.equal(updated.answers.method, "fake support link");
  assert.equal(updated.answers.name, undefined);
  assert.equal(updated.answers.secret, undefined);
  assert.equal(updated.answers.reference, undefined);
  assert.equal(updated.messages.at(-1).suggestions.length, 0);
  assert.match(displayFact("date", updated.answers.date, updated), /15 January 2026/);
  assert.equal(sortTimeline(updated.answers._assistance.timeline)[0].description, "I lost ₹7,200");
  assert.deepEqual(assistanceView(updated).actions.map(({ id, priority, completed }) => [id, priority, completed]),
    [["payment", "urgent", false]]);
  assert.equal(assistanceView(updated).ready, true);
});

test("saved context distinguishes contradictory values, explicit corrections, and uncertainty", async () => {
  const complaint = initial();
  complaint.category = "payment";
  complaint.answers = {
    description: "I sent ₹900 yesterday.", amount: "₹900", date: "yesterday",
    _reportedAt: initialDate.toISOString(),
    _assistance: { timeline: [{ id: "saved", description: "I sent ₹900", date: "yesterday", time: "", anchor: initialDate.toISOString() }] },
  };
  complaint.messages = [{ role: "user", text: complaint.answers.description }];
  const { updated, context } = await turn(complaint, "The transfer was ₹950. It might have been Metro Bank.", {
    stage: "prepare", reply: "Please verify your receipt.",
    facts: { amount: stated("₹950"), bank: stated("Metro Bank", "uncertain") },
    nextQuestion: { field: "amount", text: "Which amount is shown on the receipt?" },
    suggestions: ["The amount on the receipt is correct."],
  });
  assert.deepEqual(context.conversation, [{ role: "user", text: complaint.answers.description }]);
  assert.equal(updated.answers.amount, "₹900");
  assert.equal(updated.answers._assistance.conflicts.amount, "₹950");
  const document = buildComplaintDocument(updated);
  assert.equal(document.detailRows.find(({ id }) => id === "amount").missing, true);
  assert.equal(document.detailRows.find(({ id }) => id === "bank").missing, true);
  const correction = await turn(updated, "Correction: the receipt shows ₹950. The transfer was today, around noon.", {
    stage: "prepare", reply: "I updated the amount and transfer date.",
    facts: { amount: stated("₹950", "correction"), date: stated("today", "correction") },
    timeline: [{ replace: "saved", correction: true, date: "today", time: "around noon" }],
  }, [], followingDate);
  assert.equal(correction.context.incident.conflicts[0].candidate, "₹950");
  assert.equal(correction.updated.answers.amount, "₹950");
  assert.match(correction.updated.answers.description, /₹950/);
  assert.equal(correction.updated.answers._assistance.conflicts.amount, undefined);
  assert.equal(correction.updated.answers._assistance.timeline.length, 1);
  assert.equal(correction.updated.answers._assistance.timeline[0].time, "around noon");
  assert.match(displayFact("date", "today", correction.updated), /17 January 2026/);
});

test("context uses attachment status and redacts personal contact data instead of sending filenames or bytes", async () => {
  const complaint = initial();
  complaint.category = "shopping";
  complaint.answers = { name: "Private Name", contact: "private@example.org" };
  const files = [{ id: "file", bytes: "private", name: "personal-picture", note: "secret" }];
  const { context, updated } = await turn(complaint, "I have the order invoice. Write to private@example.org.", {
    category: "shopping", stage: "preserve", reply: "Keep the original invoice for your records.",
    evidence: [{ id: "shopping:0", status: "available", quote: "I have the order invoice" },
      { id: "shopping:1", status: "uploaded", quote: "I have the order invoice" }],
  }, files);
  for (const secret of ["Private Name", "private@example.org", "personal-picture", "secret", "bytes"]) {
    assert.ok(!JSON.stringify(context).includes(secret));
  }
  assert.equal(context.incident.attachmentCount, 1);
  const view = assistanceView(updated, files);
  assert.equal(view.evidence[0].status, "available");
  assert.equal(view.evidence[1].status, "notProvided");
  updated.answers._assistance.evidence["shopping:0"].fileId = "file";
  assert.equal(assistanceView(updated, files).evidence[0].status, "uploaded");
  assert.equal(assistanceView(updated, []).evidence[0].status, "available");
});

test("advice-only, skipped information, language changes, and provider failure keep the workspace usable", async () => {
  const { updated } = await turn(initial(), "How do I check a suspicious link safely?", {
    category: "phishing", stage: "protect", actions: ["phishing"], reply: "Verify the sender independently.",
  });
  assert.equal(assistanceView(updated).ready, false);
  assert.ok(updated.messages.at(-1).text.includes("independently"));
  updated.messages.at(-1).field = "sender";
  updated.language = "hi-Latn";
  const skipped = await turn(updated, SKIPPED, {
    category: "phishing", stage: "preserve", reply: "Sender ki detail chhod sakte hain.",
    nextQuestion: { field: "sender", text: "Sender ka naam kya hai?" },
  });
  assert.equal(skipped.updated.answers.sender, SKIPPED);
  assert.equal(skipped.updated.messages.at(-1).field, undefined);
  assert.equal(skipped.context.language, "hi-Latn");
  const failed = await turn(skipped.updated, "Reporting kaise karein?", new Error("offline"));
  assert.equal(failed.updated.messages.at(-1).source, "aiUnavailable");
  assert.equal(failed.updated.answers.sender, SKIPPED);
  assert.equal(failed.updated.language, "hi-Latn");
});

const situations = [
  ["job", "A recruiter asked for a deposit before an interview.", "recruiter", "A recruiter"],
  ["social", "I lost access to my photo account after an unknown login.", "account", "photo account"],
  ["identity", "A cloned profile is messaging my classmates.", "misuse", "messaging my classmates"],
  ["harassment", "I keep getting abusive messages in a club group chat.", "channel", "club group chat"],
  ["blackmail", "Someone threatened to publish private pictures unless I pay.", "threat", "threatened to publish private pictures"],
  ["shopping", "A seller took my payment for a jacket and then closed the shop.", "seller", "A seller"],
];
for (const [category, description, field, value] of situations) {
  test(`uses the appropriate configuration for ${category}`, async () => {
    const { updated } = await turn(initial(), description, {
      category, stage: "protect", actions: [category],
      facts: { description: stated(description), [field]: stated(value) },
      reply: "Save a record of the messages.",
    });
    const view = assistanceView(updated);
    assert.equal(updated.category, category);
    assert.ok(view.confirmed.includes(field));
    assert.equal(view.actions[0].id, category);
    assert.ok(view.evidence.every(({ id }) => id.startsWith(category + ":")));
  });
}

test("unapproved official details are withheld without pretending the model succeeded", async () => {
  const { updated } = await turn(initial(), "Where should I report?", {
    category: "other", stage: "report", reply: "Call 87654321 or visit https://fraud.example.net.",
  });
  assert.equal(updated.messages.at(-1).source, "aiInvalid");
  assert.doesNotMatch(updated.messages.at(-1).text, /87654321|example\.net/);
});

test("defensive advice still appears when an invalid example is removed", async () => {
  const { updated } = await turn(initial(), "How can I check an unexpected job offer?", {
    category: "other", stage: "understand", actions: ["job"],
    reply: "Verify the employer through an independent channel. For example, email their team at hr@example.com. Avoid paying an upfront fee.",
  });
  assert.equal(updated.category, "job");
  assert.equal(updated.messages.at(-1).source, "aiProvider");
  assert.match(updated.messages.at(-1).text, /Verify the employer.*Avoid paying/);
  assert.doesNotMatch(updated.messages.at(-1).text, /example/);
  assert.equal(assistanceView(updated).ready, false);
});

const formattedReplies = {
  en: {
    intro: "Keep a record of what happened.  Save the original messages.",
    heading: "Save evidence",
    extra: "Keep the original files.",
    bullets: ["Keep **screenshots**.", "Save the receipts."],
    steps: ["Review your records.", "Visit the [official portal](https://cybercrime.gov.in)."],
    question: "Did you save the messages?",
    suggestion: "Yes",
  },
  hi: {
    intro: "घटना का रिकॉर्ड रखें।  मूल संदेश सुरक्षित रखें।",
    heading: "सबूत सुरक्षित रखें",
    extra: "मूल फ़ाइलें रखें।",
    bullets: ["**स्क्रीनशॉट** रखें।", "रसीदें सुरक्षित रखें।"],
    steps: ["अपने रिकॉर्ड देखें।", "[आधिकारिक पोर्टल](https://cybercrime.gov.in) खोलें।"],
    question: "क्या आपने संदेश सुरक्षित रखे?",
    suggestion: "हाँ",
  },
  "hi-Latn": {
    intro: "Jo hua uska record rakhein.  Original messages sambhal kar rakhein.",
    heading: "Saboot sambhalein",
    extra: "Original files sambhal kar rakhein.",
    bullets: ["**Screenshots** rakhein.", "Receipts save karein."],
    steps: ["Apne records dekhein.", "[Official portal](https://cybercrime.gov.in) kholein."],
    question: "Kya aapne messages save kiye?",
    suggestion: "Haan",
  },
  pa: {
    intro: "ਘਟਨਾ ਦਾ ਰਿਕਾਰਡ ਰੱਖੋ।  ਅਸਲ ਸੁਨੇਹੇ ਸੰਭਾਲੋ।",
    heading: "ਸਬੂਤ ਸੰਭਾਲੋ",
    extra: "ਅਸਲ ਫਾਈਲਾਂ ਰੱਖੋ।",
    bullets: ["**ਸਕ੍ਰੀਨਸ਼ਾਟ** ਰੱਖੋ।", "ਰਸੀਦਾਂ ਸੰਭਾਲੋ।"],
    steps: ["ਆਪਣਾ ਰਿਕਾਰਡ ਵੇਖੋ।", "[ਅਧਿਕਾਰਤ ਪੋਰਟਲ](https://cybercrime.gov.in) ਖੋਲ੍ਹੋ।"],
    question: "ਕੀ ਤੁਸੀਂ ਸੁਨੇਹੇ ਸੰਭਾਲੇ ਹਨ?",
    suggestion: "ਹਾਂ",
  },
};

for (const [language, { intro, heading, extra, bullets, steps, question, suggestion }] of Object.entries(formattedReplies)) {
  test(`preserves formatted advice and a separate follow-up in ${language}`, async () => {
    const lines = [
      intro,
      "",
      `## ${heading}`,
      `- ${bullets[0]} • ${bullets[1]}`,
      `* ${extra}`,
      "",
      `2) ${steps[0]}`,
      `4. ${steps[1]}`,
      "5.",
      "•",
    ];
    const lineBreaks = ["\n", "\r\n", String.raw`\n`, String.raw`\r\n`, String.raw`\\n`];
    const reply = lines.map((line, index) => line + (lineBreaks[index % lineBreaks.length])).join("");
    const { updated } = await turn({ ...initial(), language }, question, {
      stage: "preserve", reply,
      nextQuestion: { text: question }, suggestions: [suggestion],
    });
    const message = updated.messages.at(-1);
    assert.equal(message.source, "aiProvider");
    assert.equal(message.text, [
      intro, "", `## ${heading}`,
      `- ${bullets[0]}`, `• ${bullets[1]}`, `* ${extra}`, "",
      `1. ${steps[0]}`, `2. ${steps[1]}`, "", question,
    ].join("\n"));
    assert.deepEqual(message.suggestions, [suggestion]);
  });
}

test("filters whole unsafe sentences and renumbers the surviving list items", async () => {
  const { updated } = await turn(initial(), "How do I keep evidence?", {
    stage: "preserve",
    reply: [
      "1. Visit https://example.invalid. Keep the screenshots.",
      "2. Dial 87654321. 4. Store the receipts.",
      "5. Visit [this site. See the details](https://example.invalid).",
      "6. Use another source, e.g. https://example.invalid.",
      "",
      "8. Review the [official portal](https://cybercrime.gov.in).",
      "9.",
      "",
      "•",
      "- <script>Skip this.</script>",
      "- Keep original messages. •",
    ].join(String.raw`\n`),
  });

  assert.equal(updated.messages.at(-1).text, [
    "1. Keep the screenshots.",
    "2. Store the receipts.",
    "",
    "3. Review the [official portal](https://cybercrime.gov.in).",
    "",
    "- Keep original messages.",
  ].join("\n"));
});

test("normalizes only assistant text and checks for sensitive content after decoding line breaks", async () => {
  const savedUserText = String.raw`My note contains alpha\nbeta.`;
  const savedAssistantText = String.raw`Keep the note.\n\nDid you save a copy?`;
  const latest = String.raw`I saved the literal text one\ntwo and three\tfour.`;
  const complaint = { ...initial(), messages: [
    { role: "user", text: savedUserText },
    { role: "assistant", text: savedAssistantText },
  ] };

  const { updated, context } = await turn(complaint, latest, {
    stage: "preserve", reply: String.raw`Keep it private.\nOTP\n123456`,
    facts: { description: stated(latest) },
  });

  assert.equal(context.latest, latest);
  assert.equal(context.conversation[0].text, savedUserText);
  assert.equal(context.conversation[1].text, "Keep the note.\n\nDid you save a copy?");
  assert.equal(context.previousQuestions[0].text, "Did you save a copy?");
  assert.equal(updated.messages[1].text, savedAssistantText);
  assert.equal(updated.messages.at(-2).text, latest);
  assert.equal(updated.answers.description, latest);
  assert.equal(updated.messages.at(-1).source, "aiInvalid");
  assert.doesNotMatch(updated.messages.at(-1).text, /123456/);
});

test("impersonation keeps discovery, activity and money requests separate from transactions", async () => {
  const message = "Someone created a fake Instagram account using my name and profile picture. They are messaging my friends and asking them for money. I discovered this yesterday when one of my friends informed me.";
  const { updated } = await turn(initial(), message, {
    category: "identity", relatedCategories: [{ id: "payment", quote: "asking them for money" }], stage: "prepare",
    facts: {
      platform: stated("instagram"),
      misuse: { value: "Unauthorized use of name and photograph", quote: "using my name and profile picture", kind: "stated" },
      activity: stated("messaging my friends and asking them for money"),
      impact: stated("They are messaging my friends and asking them for money."),
      date: stated("yesterday"),
      source: stated("one of my friends informed me"),
      profile: stated("Someone created a fake Instagram account"),
    },
    risks: [{ id: "financialLoss", quote: "asking them for money" }],
    nextQuestion: { field: "date", text: "When did the account start messaging people?" },
    reply: "This sounds like impersonation. Keep records of the messages.",
  });
  const doc = buildComplaintDocument(updated);
  assert.equal(updated.category, "identity");
  assert.equal(updated.answers.description, message);
  assert.deepEqual(doc.relatedCategories, []);
  assert.equal(updated.answers.platform, "Instagram");
  assert.equal(updated.answers.misuse, "using my name and profile picture");
  assert.equal(updated.answers.activity, "messaging my friends and asking them for money");
  assert.equal(updated.answers.source, "one of my friends informed me");
  assert.equal(doc.detailRows.find(({ id }) => id === "discoveryDate").value, "15 January 2026");
  assert.equal(updated.answers.startDate, undefined);
  assert.equal(updated.answers.profile, undefined);
  assert.equal(updated.answers.amount, undefined);
  assert.ok(!doc.detailRows.some(({ id }) => ["date", "amount", "loss", "bank", "reference", "impact"].includes(id)));
  assert.doesNotMatch(doc.request, /recover/i);
  assert.equal(updated.messages.at(-1).field, "profile");
});

test("corrected amounts replace formatted repetitions and remain consistent with the timeline and exports", async () => {
  const message = "I transferred ₹18,500 through PhonePe yesterday at 4 PM after someone pretended to be an SBI employee.";
  const { updated } = await turn(initial(), message, {
    category: "payment", relatedCategories: [{ id: "phishing", quote: "pretended to be an SBI employee" }], stage: "prepare", reply: "Keep any proofs of the transfer.",
    facts: {
      description: stated(message), platform: stated("PhonePe"), amount: stated("₹18,500"),
      transactionDate: stated("yesterday at 4 PM"), time: stated("4 PM"), method: stated("pretended to be an SBI employee"),
    },
    timeline: [{ description: "I transferred ₹18,500", date: "yesterday", time: "4 PM" }],
    nextQuestion: { field: "transactionDate", text: "When did the transfer happen?" },
  });
  assert.equal(updated.messages.at(-1).field, undefined);
  assert.deepEqual(updated.answers._relatedCategories, []);
  const { updated: revised } = await turn(updated, "Actually, the amount was ₹16,500.", {
    stage: "prepare", reply: "I've updated the amount.",
    facts: { amount: stated("₹16,500", "correction") },
  }, [], followingDate);
  const doc = buildComplaintDocument(revised);
  assert.match(doc.narrative, /₹16,500/);
  assert.match(doc.narrative, /15 January 2026 at 4 PM/);
  assert.doesNotMatch(doc.narrative, /₹18,500/);
  assert.equal(displayFact("amount", revised.answers.amount, revised), "₹16,500");
  assert.match(revised.answers._assistance.timeline[0].description, /₹16,500/);
  assert.equal(doc.detailRows.find(({ id }) => id === "transactionDate").value, "15 January 2026");
  const fallback = await turn(updated, "Actually, the amount was ₹16,500.", new Error("provider unavailable"), [], followingDate);
  assert.equal(fallback.updated.answers.amount, "₹16,500");
  assert.doesNotMatch(buildComplaintDocument(fallback.updated).narrative, /₹18,500/);
});

test("recovering an omitted Hinglish fact uses its original message timestamp", async () => {
  const first = "Kal subah mujhe pata chala ki kisi ne mera naam use kiya.";
  const complaint = { ...initial(), language: "hi-Latn", category: "identity",
    answers: { description: first, _documentLanguage: "en" },
    messages: [{ role: "user", text: first, at: initialDate.toISOString() }] };
  const { updated } = await turn(complaint, "Username pata nahi.", {
    stage: "prepare", reply: "Aap draft review kar sakte hain.",
    facts: {
      profile: { kind: "unknown", quote: "Username pata nahi" },
      discoveryDate: { kind: "stated", value: "Kal subah", messageIndex: 0 },
      misuse: { kind: "stated", value: "mera naam use kiya", messageIndex: 0 },
    },
    nextQuestion: { field: "profile", text: "Username kya hai?" },
  }, [], followingDate);
  assert.equal(updated.messages.at(-1).field, undefined);
  assert.equal(updated.answers.profile, "__unknown__");
  const doc = buildComplaintDocument(updated);
  assert.equal(doc.language, "en");
  assert.equal(doc.detailRows.find(({ id }) => id === "discoveryDate").value, "15 January 2026");
  assert.equal(doc.detailRows.find(({ id }) => id === "misuse").value, "mera naam use kiya");
});

test("mentioned evidence has neutral wording and does not become an attachment", () => {
  const doc = buildComplaintDocument({ ...initial(), category: "harassment",
    answers: { description: "An abusive message was sent to me.", evidence: "Yes, I have screenshots.", bank: "An irrelevant bank" },
  });
  assert.equal(doc.possessedEvidence, "screenshots");
  assert.equal(doc.uploadedFiles.length, 0);
  assert.equal(doc.detailRows.some(({ id }) => id === "bank"), false);
});

test("sparse extraction on a multi-statement account gets one grounded recovery pass", async () => {
  const account = "I learned yesterday from my sister that someone used my photo on a fake profile. They sent messages to my classmates.";
  const first = { category: "identity", stage: "prepare", reply: "This may be impersonation.",
    facts: { description: stated(account), date: stated("yesterday") } };
  const recovered = { facts: {
    misuse: stated("used my photo"),
    source: stated("from my sister"),
    activity: stated("sent messages to my classmates"),
    profile: stated("fabricated account handle"),
    bank: stated("my sister"),
  } };
  let requests = 0;
  globalThis.fetch = async () => Response.json({ choices: [{ message: {
    content: JSON.stringify([first, recovered][requests++]),
  } }] });
  const result = await assistanceTurn(initial(), account, [], initialDate);
  assert.equal(requests, 2);
  assert.equal(result.answers.misuse, "used my photo");
  assert.equal(result.answers.source, "from my sister");
  assert.equal(result.answers.activity, "sent messages to my classmates");
  assert.equal(result.answers.profile, undefined);
  assert.equal(result.answers.bank, undefined);
  assert.equal(result.answers.date, undefined);
});

test("a wrong-language reply is withheld while its grounded facts are retained", async () => {
  const { updated } = await turn(initial(), "Someone took over my account.", {
    category: "social", stage: "protect", reply: "Aap apne account ki settings check karein.",
    facts: { description: stated("Someone took over my account.") },
  });
  assert.equal(updated.answers.description, "Someone took over my account.");
  assert.equal(updated.messages.at(-1).source, "aiInvalid");
  assert.doesNotMatch(updated.messages.at(-1).text, /karein/);
});

test("narrative rewriting omits private fields and rejects an unsupported account takeover or amount", async () => {
  const { generateFormalNarrative } = await import("../src/lib/ai.js");
  const complaint = { ...initial(), category: "identity", answers: {
    description: "A fake account used my photograph.",
    name: "Synthetic Private Name", contact: "private@example.invalid", platform: "Photo network",
  } };
  const outputs = [
    "Someone gained access to my account and used my photograph.",
    "An unknown person used my photograph and transferred ₹900.",
    "I am reporting the use of my photograph on a fake account.",
  ];
  for (const [index, output] of outputs.entries()) {
    globalThis.fetch = async (_url, options) => {
      const context = JSON.parse(options.body).messages[1].content;
      assert.doesNotMatch(context, /Synthetic Private Name|private@example/);
      return Response.json({ choices: [{ message: { content: JSON.stringify({ narrative: output }) } }] });
    };
    assert.equal(await generateFormalNarrative(complaint), index < 2 ? complaint.answers.description : output);
  }
});

test("suspect emails and phone numbers stay redacted from AI context while preserved in saved answers", async () => {
  const message = "I received a phishing email from scam@fake-bank.example and a call from 9876543210.";
  const { context, updated } = await turn(initial(), message, {
    category: "phishing", stage: "preserve", reply: "Save the email headers and do not reply.",
    facts: {
      description: { value: "I received a phishing email from [email redacted] and a call from [phone redacted].", quote: "I received a phishing email from [email redacted] and a call from [phone redacted].", kind: "stated" },
      sender: { value: "[email redacted]", quote: "[email redacted]", kind: "stated" },
      suspect: { value: "[phone redacted]", quote: "[phone redacted]", kind: "stated" },
    },
  });
  assert.doesNotMatch(JSON.stringify(context), /scam@fake-bank\.example|9876543210/);
  assert.equal(updated.answers.description, message);
  assert.equal(updated.answers.sender, "scam@fake-bank.example");
  assert.equal(updated.answers.suspect, "9876543210");

  // Direct reply to an asked field containing a redacted email is still captured.
  const asked = { ...initial(), category: "phishing", messages: [{ role: "assistant", field: "sender", text: "Which sender appeared?" }] };
  const direct = await turn(asked, "alerts@fake-portal.example", {
    category: "phishing", stage: "preserve", reply: "Thank you, keep that sender address for your complaint.",
  });
  assert.doesNotMatch(JSON.stringify(direct.context), /alerts@fake-portal\.example/);
  assert.equal(direct.updated.answers.sender, "alerts@fake-portal.example");
});

test("grounded amount/time extraction avoids storing full sentences and strips trailing questions from description", async () => {
  const message = "I paid 18500 rupees around 4:30 pm yesterday on PhonePe. What should I do right now?";
  const { updated } = await turn(initial(), message, {
    category: "payment", stage: "protect", reply: "Call 1930 and alert your bank.",
    facts: {
      description: stated(message),
      amount: { value: "₹18,500", quote: "I paid 18500 rupees around 4:30 pm yesterday on PhonePe.", kind: "stated" },
      time: { value: "Approximately 4:30 PM", quote: "I paid 18500 rupees around 4:30 pm yesterday on PhonePe.", kind: "stated" },
      date: stated("yesterday"),
      platform: stated("PhonePe"),
    },
  });
  assert.equal(updated.answers.description, "I paid 18500 rupees around 4:30 pm yesterday on PhonePe.");
  assert.equal(updated.answers.amount, "18500 rupees");
  assert.equal(updated.answers.time, "around 4:30 pm");
  const doc = buildComplaintDocument(updated);
  assert.equal(doc.detailRows.find((r) => r.id === "amount").value, "₹18,500");
  assert.equal(doc.detailRows.find((r) => r.id === "time").value, "Approximately 4:30 PM");
});

test("multilingual date expressions, offline classification, informal evidence, and document consistency", async () => {
  const anchor = "2026-12-02T10:00:00Z";
  assert.equal(normalizeDate("two days ago", anchor, "en"), "30 November 2026");
  assert.equal(normalizeDate("last Monday", anchor, "en"), "30 November 2026");
  assert.equal(normalizeDate("this morning", anchor, "en"), "2 December 2026");
  assert.equal(normalizeDate("the day before yesterday", anchor, "en"), "30 November 2026");
  assert.equal(normalizeDate("last week", anchor, "en"), "23 November 2026 – 29 November 2026");
  assert.equal(normalizeDate("पिछले सोमवार", anchor, "hi"), "30 नवंबर 2026");
  assert.equal(normalizeDate("ਦੋ ਦਿਨ ਪਹਿਲਾਂ", anchor, "pa"), "30 ਨਵੰਬਰ 2026");
  assert.equal(normalizeDate("kal shaam", anchor, "hi-Latn", true), "1 December 2026");
  assert.equal(normalizeTime("लगभग ४:३० pm."), "Approximately 4:30 PM");

  // Offline classify recognizes impersonation without hardcoding Instagram.
  assert.equal(classify("Someone created a fake profile using my photo and name."), "identity");

  // Offline fallback still saves substantial 'other' incident descriptions.
  const offline = await turn(initial(), "Someone installed remote access software on my laptop and accessed my files.", new Error("offline"));
  assert.equal(offline.updated.answers.description, "Someone installed remote access software on my laptop and accessed my files.");

  // Informal evidence answers become clean wording and empty affirmatives/negatives are omitted.
  const evDoc = buildComplaintDocument({
    ...initial(),
    category: "identity",
    answers: {
      description: "Someone created a fake profile on Instagram.",
      platform: "Instagram",
      profile: "instagram.com/fake_profile_1",
      evidence: "Yes, screenshots of the fake profile and chats.",
      authority: "Cyber Crime Police Station, Delhi",
    },
  });
  assert.equal(evDoc.possessedEvidence, "screenshots of the fake profile and chats");
  assert.match(evDoc.recipient, /Cyber Crime Police Station, Delhi/);
  const textExport = formatComplaintText({
    ...initial(),
    category: "identity",
    answers: {
      description: "Someone created a fake profile on Instagram.",
      platform: "Instagram",
      profile: "instagram.com/fake_profile_1",
      evidence: "Yes, screenshots of the fake profile and chats.",
      authority: "Cyber Crime Police Station, Delhi",
    },
  });
  assert.ok(textExport.includes(evDoc.subject));
  assert.ok(textExport.includes("instagram.com/fake_profile_1"));
  assert.ok(textExport.includes("screenshots of the fake profile and chats"));

  const emptyEvDoc = buildComplaintDocument({
    ...initial(),
    category: "harassment",
    answers: { description: "Someone threatened me online.", evidence: "Yes" },
  });
  assert.equal(emptyEvDoc.possessedEvidence, "");

  // Wrong-language question falls back to localized field question instead of dropping it.
  const langFallback = await turn(initial(), "Someone hacked my social account.", {
    category: "social",
    stage: "protect",
    reply: "Change your password immediately.",
    facts: { description: stated("Someone hacked my social account.") },
    nextQuestion: { field: "account", text: "Kaunsa account hack hua?" },
  });
  assert.equal(langFallback.updated.messages.at(-1).field, "account");
  assert.match(langFallback.updated.messages.at(-1).text, /Which username or account was affected\?/);
});

test("financial fraud keeps a reference question open without repeating it after unrelated details", async () => {
  const account = "I sent ₹900 using UPI to a scammer.";
  const referenceQuestion = { field: "reference", text: "What transaction reference appears on the receipt?" };
  const safety = "I'm sorry this happened. Call 1930 now and notify your bank.";
  const opening = await turn(initial(), account, {
    category: "payment", stage: "protect", reply: safety,
    facts: { description: stated(account), amount: stated("₹900"), platform: stated("UPI") },
    risks: [{ id: "financialLoss", quote: "I sent ₹900" }],
    timeline: [{ description: "I sent ₹900 using UPI" }],
    nextQuestion: referenceQuestion,
    suggestions: ["I don't know", "ABC12345", "ABC12345"],
  });
  assert.match(opening.updated.messages.at(-1).text, /Call 1930/);
  assert.deepEqual(opening.updated.messages.at(-1).suggestions, []);
  assert.deepEqual(opening.updated.messages.at(-1).urgentActions, ["payment"]);

  const date = await turn(opening.updated, "Yesterday.", {
    stage: "prepare", reply: "I'm sorry you went through this. Please contact your bank immediately and dial 1930.",
    nextQuestion: referenceQuestion,
  });
  assert.equal(date.context.askedField, "reference");
  assert.equal(date.context.incident.ready, true);
  assert.equal(date.context.previousQuestions[0].text, referenceQuestion.text);
  assert.deepEqual(date.context.incident.pendingQuestions, [
    { field: "reference", turnsAgo: 0, count: 1, declined: false },
  ]);
  assert.equal(date.updated.answers.date, "Yesterday");
  assert.notEqual(date.updated.messages.at(-1).field, "reference");
  assert.doesNotMatch(date.updated.messages.at(-1).text, /sorry|1930|transaction reference appears/);

  const receipt = await turn(date.updated, "I saved the transaction receipt.", {
    stage: "preserve", reply: "Save the original copy.", nextQuestion: referenceQuestion,
    facts: { reference: { value: "ABC12345", quote: "the transaction receipt", kind: "stated" } },
    evidence: [{ id: "payment:0", status: "available", quote: "I saved the transaction receipt" }],
  });
  assert.equal(receipt.updated.answers.reference, undefined);
  assert.equal(receipt.updated.answers._assistance.evidence["payment:0"].status, "available");
  assert.notEqual(receipt.updated.messages.at(-1).field, "reference");
  assert.equal(receipt.context.incident.pendingQuestions.find(({ field }) => field === "reference").turnsAgo, 1);

  const corrected = await turn(receipt.updated, "Correction: I sent ₹950.", {
    stage: "prepare", reply: "I updated the amount. Call 1930 and inform your bank.",
    facts: { amount: stated("₹950", "correction") },
    nextQuestion: { field: "amount", text: "What was the amount?" },
  });
  assert.equal(corrected.updated.answers.amount, "₹950");
  assert.doesNotMatch(corrected.updated.messages.at(-1).text, /1930|What was the amount/);
  assert.match(buildComplaintDocument(corrected.updated).narrative, /₹950/);
  assert.doesNotMatch(buildComplaintDocument(corrected.updated).narrative, /₹900/);

  const clarification = await turn(corrected.updated, "How do I call 1930 and contact my bank?", {
    stage: "protect", reply: "Call 1930 now and notify your bank. Use the bank’s official app to find its support contact.",
  });
  assert.match(clarification.updated.messages.at(-1).text, /Call 1930.*official app/);
  assert.doesNotMatch(clarification.updated.messages.at(-1).text, /sorry/);

  const reference = await turn(clarification.updated, "The UTR is ABC12345.", {
    stage: "prepare", reply: "I saved the reference.", facts: { reference: stated("ABC12345") },
    nextQuestion: referenceQuestion,
  });
  assert.equal(reference.updated.answers.reference, "ABC12345");
  assert.notEqual(reference.updated.messages.at(-1).field, "reference");

  const complete = await turn(reference.updated, "I contacted the bank.", {
    stage: "prepare", reply: "I recorded that update.", facts: { bank: stated("I contacted the bank") },
  });
  const reviewMessages = complete.updated.messages.filter(({ reviewSuggested }) => reviewSuggested);
  assert.equal(reviewMessages.length, 1);
  assert.match(reviewMessages[0].text, /preview the draft/);
  assert.equal(complete.updated.status, "DRAFT_READY");
  assert.doesNotMatch(JSON.stringify(complete.context), /ABC12345/);
});

test("identity impersonation progresses in Hinglish after an unavailable optional detail", async () => {
  const account = "Kisi ne Instagram par mera naam aur photo use karke fake profile banayi aur doston ko message bheje.";
  const safety = "Apne doston ko fake profile ke baare mein bata dein.";
  const profileQuestion = { field: "profile", text: "Fake profile ka username kya hai?" };
  const opening = await turn({ ...initial(), language: "hi-Latn" }, account, {
    category: "identity", stage: "protect", reply: safety,
    facts: {
      description: stated(account), platform: stated("Instagram"), misuse: stated("mera naam aur photo"),
      activity: stated("doston ko message bheje"),
    },
    nextQuestion: profileQuestion,
  });

  const noUsername = await turn(opening.updated, "Username pata nahi.", {
    stage: "prepare", reply: safety,
    facts: { profile: { kind: "unknown", quote: "Username pata nahi" } },
    nextQuestion: profileQuestion,
  });
  assert.equal(noUsername.updated.answers.profile, "__unknown__");
  assert.doesNotMatch(noUsername.updated.messages.at(-1).text, /fake profile ke baare|username kya hai/);

  const source = await turn(noUsername.updated, "Dost ne bataya.", {
    stage: "prepare", reply: "", facts: { source: stated("Dost ne bataya") },
    nextQuestion: { field: "discoveryDate", text: "Aapko kab pata chala?" },
  });
  assert.deepEqual(source.context.incident.unavailableFields, ["profile"]);
  assert.ok(!source.context.incident.pendingQuestions.some(({ field }) => field === "profile"));
  assert.equal(source.updated.messages.at(-1).text, "Aapko kab pata chala?");

  const completed = await turn(source.updated, "Pichhle hafte", {
    stage: "prepare", reply: safety,
    facts: { discoveryDate: stated("Pichhle hafte") },
    nextQuestion: profileQuestion,
  });
  assert.equal(completed.updated.answers.discoveryDate, "Pichhle hafte");
  assert.match(completed.updated.messages.at(-1).text, /Draft abhi dekhein/);
  assert.equal(completed.updated.messages.at(-1).field, undefined);
  assert.equal(buildComplaintDocument(completed.updated).category, "identity");
});

test("account takeover in Hindi handles a short time answer after giving urgent recovery guidance", async () => {
  const account = "किसी ने मेरा ईमेल खाता खोल लिया और मेरे नाम से संदेश भेजे।";
  const opening = await turn({ ...initial(), language: "hi" }, account, {
    category: "social", stage: "protect", reply: "सुरक्षा अलर्ट संभालें।",
    facts: { description: stated(account), account: stated("ईमेल खाता"), activity: stated("मेरे नाम से संदेश भेजे") },
    risks: [{ id: "accountAccess", quote: "किसी ने मेरा ईमेल खाता खोल लिया" }],
    nextQuestion: { field: "time", text: "यह किस समय हुआ?" },
  });
  assert.match(opening.updated.messages.at(-1).text, /आधिकारिक ऐप या वेबसाइट/);
  assert.deepEqual(opening.updated.messages.at(-1).urgentActions, ["social"]);

  const time = await turn(opening.updated, "4 PM", {
    stage: "prepare", reply: "सुरक्षा अलर्ट संभालें।",
    nextQuestion: { field: "time", text: "यह किस समय हुआ?" },
  });
  assert.equal(time.updated.answers.time, "4 PM");
  assert.notEqual(time.updated.messages.at(-1).field, "time");
  assert.doesNotMatch(time.updated.messages.at(-1).text, /सुरक्षा अलर्ट|आधिकारिक ऐप/);

  time.updated.answers._assistance.completed = ["social"];
  const tip = await turn(time.updated, "रिकवरी का सुरक्षित तरीका क्या है?", {
    stage: "protect", reply: "रिकवरी के लिए आधिकारिक ऐप खोलें और अपने दूसरे डिवाइस से पहचान की पुष्टि करें।",
  });
  assert.deepEqual(tip.context.incident.completedActions, ["social"]);
  assert.match(tip.updated.messages.at(-1).text, /पहचान की पुष्टि/);
  assert.equal(tip.updated.messages.at(-1).urgentActions, undefined);

  const completed = await turn(tip.updated, "मैंने खाता वापस पा लिया।", {
    stage: "prepare", reply: "", facts: { recovery: stated("खाता वापस पा लिया") },
  });
  assert.match(completed.updated.messages.at(-1).text, /मसौदा देखें/);
  assert.equal(completed.updated.answers.recovery, "खाता वापस पा लिया");
});

test("phishing without a payment handles advice, supplied facts and neutral quick replies", async () => {
  const account = "I received a phishing message with a fake login link but I did not click it or send money.";
  const safety = "Keep the message and avoid opening the link.";
  const opening = await turn(initial(), account, {
    category: "phishing", stage: "protect", reply: safety,
    relatedCategories: [{ id: "payment", quote: "did not click it or send money" }],
    risks: [{ id: "financialLoss", quote: "did not click it or send money" }],
    facts: { description: stated(account), loss: stated("money") },
    nextQuestion: { field: "sender", text: "Which account sent the message?" },
  });
  assert.equal(opening.updated.category, "phishing");
  assert.equal(opening.updated.answers.loss, undefined);
  assert.equal(opening.updated.answers._assistance.actions.payment, undefined);

  const platform = await turn(opening.updated, "Email", {
    stage: "prepare", reply: safety, facts: { platform: stated("Email"), sender: stated("First National") },
    nextQuestion: { field: "platform", text: "What platform was it on?" }, suggestions: ["Email", "SMS", "WhatsApp"],
  });
  assert.equal(platform.updated.answers.platform, "Email");
  assert.equal(platform.updated.answers.sender, undefined);
  assert.notEqual(platform.updated.messages.at(-1).field, "platform");
  assert.doesNotMatch(platform.updated.messages.at(-1).text, /Keep the message/);

  const advice = await turn(platform.updated, "How can I check who sent it?", {
    stage: "protect", reply: "Check the sender address by viewing the email headers without opening the link.",
    nextQuestion: { field: "disclosed", text: "Did you share any credentials?" },
    suggestions: ["Yes", "YES!", "Yes, I did", "No", "No, I don't know", "I don’t know", "ICICI Bank", "₹500"],
  });
  assert.match(advice.updated.messages.at(-1).text, /email headers/);
  assert.deepEqual(advice.updated.messages.at(-1).suggestions, ["Yes", "No"]);
  assert.ok(advice.context.incident.pendingQuestions.some(({ field }) => field === "sender"));

  const clicked = await turn(advice.updated, "No", {
    stage: "prepare", reply: "Thanks for clarifying.",
    facts: { disclosed: { kind: "unknown", quote: "No" } },
    nextQuestion: { field: "disclosed", text: "Did you share any credentials?" },
  });
  assert.equal(clicked.updated.answers.disclosed, "No");
  assert.notEqual(clicked.updated.messages.at(-1).field, "disclosed");

  const completed = await turn(advice.updated, "I did not share any credentials.", {
    stage: "prepare", reply: safety, facts: { disclosed: stated("did not share any credentials") },
    nextQuestion: { field: "disclosed", text: "Did you share any credentials?" },
  });
  assert.equal(completed.updated.answers.disclosed, "did not share any credentials");
  assert.equal(completed.updated.answers.loss, undefined);
  assert.doesNotMatch(completed.updated.messages.at(-1).text, /1930|Did you share|Keep the message/);
  assert.equal(completed.updated.status, "DRAFT_READY");
});

test("Punjabi harassment flow respects a skipped date and escalates only for a new threat", async () => {
  const account = "ਮੈਨੂੰ WhatsApp ਗਰੁੱਪ ਵਿੱਚ ਧਮਕੀ ਭਰੇ ਸੁਨੇਹੇ ਆ ਰਹੇ ਹਨ।";
  const safety = "ਸੁਨੇਹਿਆਂ ਦੇ ਸਕ੍ਰੀਨਸ਼ਾਟ ਸੰਭਾਲੋ।";
  const opening = await turn({ ...initial(), language: "pa" }, account, {
    category: "harassment", stage: "preserve", reply: safety,
    facts: { description: stated(account), platform: stated("WhatsApp"), channel: stated("WhatsApp ਗਰੁੱਪ") },
    nextQuestion: { field: "frequency", text: "ਇਹ ਸੁਨੇਹੇ ਕਿੰਨੀ ਵਾਰ ਆਉਂਦੇ ਹਨ?" },
  });

  const frequency = await turn(opening.updated, "ਹਰ ਰੋਜ਼", {
    stage: "prepare", reply: safety, facts: { frequency: stated("ਹਰ ਰੋਜ਼") },
    nextQuestion: { field: "date", text: "ਇਹ ਕਦੋਂ ਸ਼ੁਰੂ ਹੋਇਆ?" }, suggestions: ["ਸੋਮਵਾਰ", "ਮੈਨੂੰ ਨਹੀਂ ਪਤਾ"],
  });
  assert.equal(frequency.updated.answers.frequency, "ਹਰ ਰੋਜ਼");
  assert.equal(frequency.updated.messages.at(-1).text, "ਇਹ ਕਦੋਂ ਸ਼ੁਰੂ ਹੋਇਆ?");
  assert.deepEqual(frequency.updated.messages.at(-1).suggestions, []);

  const skipped = await turn(frequency.updated, SKIPPED, {
    stage: "prepare", reply: safety, nextQuestion: { field: "date", text: "ਇਹ ਕਦੋਂ ਸ਼ੁਰੂ ਹੋਇਆ?" },
  });
  assert.equal(skipped.updated.answers.date, SKIPPED);
  assert.notEqual(skipped.updated.messages.at(-1).field, "date");

  const threat = "ਹੁਣ ਉਸ ਨੇ ਮੇਰੇ ਘਰ ਆਉਣ ਦੀ ਧਮਕੀ ਦਿੱਤੀ ਹੈ।";
  const escalation = await turn(skipped.updated, threat, {
    stage: "protect", reply: safety, risks: [{ id: "physicalDanger", quote: threat }],
  });
  assert.deepEqual(escalation.context.incident.unavailableFields, ["date"]);
  assert.match(escalation.updated.messages.at(-1).text, /ਐਮਰਜੈਂਸੀ/);
  assert.doesNotMatch(escalation.updated.messages.at(-1).text, /ਸਕ੍ਰੀਨਸ਼ਾਟ/);
  assert.equal(escalation.updated.answers._assistance.actions.danger, "urgent");

  const completed = await turn(escalation.updated, "ਮੈਂ ਹੁਣ ਸੁਰੱਖਿਅਤ ਥਾਂ ਤੇ ਹਾਂ।", {
    stage: "prepare", reply: safety, facts: { safety: stated("ਸੁਰੱਖਿਅਤ ਥਾਂ ਤੇ ਹਾਂ") },
  });
  assert.match(completed.updated.messages.at(-1).text, /ਹੁਣ ਖਰੜਾ ਵੇਖੋ/);
  assert.equal(completed.updated.answers.date, SKIPPED);
  assert.doesNotMatch(completed.updated.messages.at(-1).text, /ਐਮਰਜੈਂਸੀ|ਸਕ੍ਰੀਨਸ਼ਾਟ/);
});

test("an unresolved question and urgent action can return when there is a reason to revisit", async () => {
  const account = "I transferred ₹2,400 through PhonePe after a caller tricked me.";
  const advice = "Call 1930 now and notify your bank. Don't share your PIN or OTP.";
  const question = { field: "reference", text: "What transaction reference is printed on the receipt?" };
  const risk = { id: "financialLoss", quote: "I transferred ₹2,400" };
  const opening = await turn(initial(), account, {
    category: "payment", stage: "protect", reply: advice, risks: [risk],
    facts: {
      description: stated(account), platform: stated("PhonePe"), amount: stated("₹2,400"),
      method: stated("a caller tricked me"),
    },
    nextQuestion: question,
  });
  let complaint = opening.updated;

  for (const unrelated of ["I saved the screenshots.", "I wrote down the time.", "I blocked the caller.", "I kept the messages."]) {
    const result = await turn(complaint, unrelated, { stage: "preserve", reply: advice });
    complaint = result.updated;
    assert.doesNotMatch(complaint.messages.at(-1).text, /1930|OTP/);
  }

  const pending = await turn(complaint, "I transferred ₹2,400 and the debit still shows as pending.", {
    stage: "protect", reply: advice, risks: [risk], nextQuestion: question,
  });
  const message = pending.updated.messages.at(-1);
  assert.equal(message.field, "reference");
  assert.match(message.text, /1930/);
  assert.doesNotMatch(message.text, /OTP/);
  assert.deepEqual(pending.context.incident.pendingActions, [{ id: "payment", priority: "urgent" }]);

  const skipped = await turn(pending.updated, SKIPPED, { stage: "prepare", reply: advice, nextQuestion: question });
  assert.equal(skipped.updated.answers.reference, SKIPPED);
  assert.notEqual(skipped.updated.messages.at(-1).field, "reference");
  assert.doesNotMatch(skipped.updated.messages.at(-1).text, /1930|OTP/);
});
