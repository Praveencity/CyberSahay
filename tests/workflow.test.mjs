import test from "node:test";
import assert from "node:assert/strict";
import {
  categories,
  fields,
  classify,
  label,
  question,
  nextField,
  isRequired,
  progress,
  extractFacts,
  UNKNOWN,
  SKIPPED,
  NOT_APPLICABLE,
  sensitive,
} from "../src/lib/complaints/workflow.js";
import { answerFollowUp, draftReply } from "../src/lib/ai.js";

test("category-specific questions and human-readable translations cover every flow", () => {
  assert.equal(categories.length, 10);
  for (const category of categories) {
    for (const lang of ["en", "hi", "hi-Latn", "pa"]) {
      assert.notEqual(label(category, lang), category);
      for (const id of fields(category)) {
        assert.notEqual(question(id, lang), id);
        if (lang !== "en") {
          assert.notEqual(question(id, lang), question(id, "en"));
        }
      }
    }
  }
  assert.ok(fields("payment").includes("reference"));
  assert.ok(!fields("harassment").includes("reference"));
});

test("classification recognizes multiple languages and defaults to other", () => {
  assert.equal(classify("The UPI transfer went through"), "payment");
  assert.equal(classify("मेरे खाते को हैक किया गया"), "social");
  assert.equal(classify("ਨੌਕਰੀ ਲਈ ਪੈਸੇ ਮੰਗੇ"), "job");
  assert.equal(classify("Naukri ke liye fees maangi"), "job");
  assert.equal(classify("Mere account se paise kat gaye"), "payment");
  assert.equal(classify("Something unusual happened"), "other");
});

test("unknowns and skipped fields advance the conversation without inventing information", () => {
  for (const state of [UNKNOWN, SKIPPED, NOT_APPLICABLE]) {
    const answers = { description: "My profile was copied", date: state };
    assert.equal(nextField("identity", answers), "time");
    assert.equal(
      progress("identity", answers),
      Math.round(100 / fields("identity").filter(isRequired).length),
    );
  }
  assert.equal(progress("payment", {}), 0);
  const all = Object.fromEntries(
    fields("payment").map((id) => [id, "User answer"]),
  );
  assert.equal(progress("payment", all), 100);
  assert.equal(nextField("payment", all), null);
});

test("credential warning handles common patterns across scripts", () => {
  for (const value of [
    "OTP is 123456",
    "mera OTP hai 123456",
    "password tha abc",
    "पिन १२३४",
    "ਪਿੰਨ ੧੨੩੪",
    "my password: abc",
    "1234 5678 9012 3456",
  ]) {
    assert.equal(sensitive(value), true);
  }
  assert.equal(sensitive("They asked me for an OTP."), false);
});

test("AI classifies, extracts stated details, and falls back cleanly on errors", async (t) => {
  const keys = ["AI_API_KEY", "AI_MODEL", "AI_BASE_URL"];
  const prev = keys.map((k) => process.env[k]);
  t.after(() =>
    keys.forEach((k, i) => {
      if (prev[i] === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = prev[i];
      }
    }),
  );

  const opening = {
    answers: { description: "UPI payment of ₹2,500 via Paytm yesterday at 4pm" },
    opening: true,
    language: "en",
  };

  delete process.env.AI_API_KEY;
  assert.equal((await draftReply(opening)).message.source, "aiOff");

  Object.assign(process.env, {
    AI_API_KEY: "test-only",
    AI_MODEL: "test-model",
    AI_BASE_URL: "https://generativelanguage.googleapis.com/v1beta/openai",
  });

  const calls = [];
  let providerReply = {
    category: "payment",
    extracted: {
      date: "yesterday",
      time: "4pm",
      platform: "Paytm",
      amount: "₹2,500",
      suspect: "OTP is 123456",
    },
    nextField: "transactionDate",
    question: "What was the transaction date?",
  };

  const mock = t.mock.method(globalThis, "fetch", async (url, opts) => {
    calls.push({ url: url.href, body: JSON.parse(opts.body) });
    return Response.json({
      choices: [{ message: { content: JSON.stringify(providerReply) } }],
    });
  });

  const first = await draftReply(opening);
  assert.equal(first.category, "payment");
  assert.equal(first.answers.platform, "Paytm");
  assert.equal(first.answers.amount, "₹2,500");
  assert.equal(first.answers.date, "yesterday");
  assert.equal(first.answers.time, "4pm");
  assert.equal(first.answers.suspect, undefined);
  assert.equal(first.message.field, "transactionDate");
  assert.equal(first.message.source, "aiGemini");
  assert.equal(first.message.text, providerReply.question);

  const followup = {
    answers: { ...first.answers, transactionDate: "19 March 2025" },
    category: first.category,
    language: "hi",
    latestMessage: "19 March 2025",
  };
  providerReply = {
    category: "payment",
    extracted: {},
    nextField: "reference",
    question: "क्या आपके पास लेनदेन संदर्भ संख्या (UTR/Reference ID) है?",
  };
  const second = await draftReply(followup);
  assert.equal(second.message.field, "reference");
  assert.equal(second.message.text, providerReply.question);
  assert.equal(second.message.source, "aiGemini");
  assert.equal(calls.length, 2);
  assert.equal(
    calls[1].url,
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  );

  // When the user asks a help question, isQuestion=true keeps currentField unanswered.
  providerReply = {
    category: "payment",
    isQuestion: true,
    advice: "Open PhonePe History, tap the payment, and copy the 12-digit UTR number.",
    extracted: {},
    nextField: "reference",
    question: "What is your 12-digit UTR reference number?",
  };
  const helpTurn = await draftReply({
    answers: { ...first.answers, transactionDate: "19 March 2025" },
    category: "payment",
    language: "en",
    currentField: "reference",
    latestMessage: "Where do I find my UTR number in PhonePe?",
  });
  assert.equal(helpTurn.answers.reference, undefined);
  assert.match(helpTurn.message.text, /Open PhonePe History/);
  assert.equal(helpTurn.message.field, "reference");

  // Wrong nextField falls back to the built-in question for the real missing field.
  providerReply = {
    category: "payment",
    extracted: {},
    nextField: "contact",
    question: "Wrong field question",
  };
  const invalid = await draftReply(followup);
  assert.equal(invalid.message.source, "aiInvalid");
  assert.equal(invalid.message.field, "reference");
  assert.equal(invalid.message.text, question("reference", "hi"));

  providerReply = { answer: "Call 1930 or file on cybercrime.gov.in with your PDF." };
  const postDone = await answerFollowUp({
    category: "payment",
    answers: first.answers,
    language: "en",
    latestMessage: "Where should I submit this?",
  });
  assert.match(postDone.text, /1930/);

  for (const [status, expected] of [
    [429, "aiQuota"],
    [403, "aiAccess"],
    [404, "aiConfig"],
    [503, "aiUnavailable"],
  ]) {
    mock.mock.mockImplementation(async () => new Response(null, { status }));
    const fallback = await draftReply(opening);
    assert.equal(fallback.message.source, expected);
    assert.equal(fallback.category, "payment");
    assert.equal(fallback.message.text, question("date", "en"));
  }

  mock.mock.mockImplementation(async () => {
    throw Error("unavailable");
  });
  assert.equal((await draftReply(followup)).message.source, "aiUnavailable");

  const before = mock.mock.callCount();
  const done = await draftReply({
    category: "payment",
    language: "en",
    answers: Object.fromEntries(fields("payment").map((k) => [k, "answered"])),
  });
  assert.ok(done.complete);
  assert.equal(mock.mock.callCount(), before);
});

test("extractFacts reads explicit labeled lines as offline fallback", () => {
  assert.deepEqual(
    extractFacts("Incident date: 13 March\nPlatform or service: PhonePe", "payment"),
    { date: "13 March", platform: "PhonePe" },
  );
  assert.deepEqual(extractFacts("घटना की तारीख: २ अक्टूबर", "other"), {
    date: "२ अक्टूबर",
  });
});

test("image pastes preserve the original file and leave plain text to the browser", async () => {
  const { clipboardImage, maxEvidenceBytes } = await import("../src/config/evidence.js");
  const file = new File(["image data"], "Screenshot.png", { type: "image/png" });
  const text = { kind: "string", type: "text/plain" };
  const item = { kind: "file", getAsFile: () => file };
  assert.equal(clipboardImage({ items: [text] }), null);
  assert.equal(clipboardImage({ files: [file], items: [item] }).file, file);
  assert.equal(clipboardImage({ items: [text, item] }).file, file);
  assert.equal(clipboardImage({ files: [file, file] }).error, "onePaste");
  assert.equal(
    clipboardImage({ files: [new File(["x"], "icon.svg", { type: "image/svg+xml" })] }).error,
    "pasteFormats",
  );
  assert.equal(
    clipboardImage({ files: [{ type: "image/png", size: maxEvidenceBytes + 1 }] }).error,
    "Each file must be 10 MB or smaller.",
  );
});

test("Hinglish guides, draft fields and UI use Latin script", async () => {
  const lang = "hi-Latn";
  const { awarenessLanguages, awarenessPath, awarenessText, guideCopy } = await import(
    "../src/config/awareness/languages.js"
  );
  const { guides } = await import("../src/config/awareness/index.js");
  const { words } = await import("../src/locales/portal.js");
  assert.equal(awarenessLanguages[lang], "Hinglish");
  assert.equal(awarenessText(lang, "Guide language"), "Guide ki language");
  for (const slug of Object.keys(guides)) {
    const copy = guideCopy(slug, lang);
    assert.equal(copy.length, 4);
    for (const [i, paragraph] of copy.entries()) {
      assert.notEqual(paragraph, guideCopy(slug, "en")[i]);
      assert.doesNotMatch(paragraph, /\p{Script=Devanagari}/u);
    }
  }
  assert.equal(awarenessPath({ slug: "sim-swap", lang }), "/awareness/sim-swap?lang=hi-Latn");
  assert.equal(words("send", lang), "Bhejein");
  assert.equal(label("subject", lang), "Vishay");
  assert.deepEqual(extractFacts("Ghatna ki tareekh: 5 June", "other"), { date: "5 June" });
});

test("category-specific documents, normalization, multi-category, and disclaimers work across all categories", async () => {
  const {
    buildComplaintDocument,
    detectConflicts,
    formatComplaintText,
    normalizeAmount,
    normalizeDate,
    normalizeTime,
  } = await import("../src/lib/complaints/document.js");
  const { generateFormalNarrative } = await import("../src/lib/ai.js");

  // 1. Date, time, and amount normalization stays anchored to reportedAt timestamp.
  const reportedAt = "2026-11-30T10:00:00.000Z";
  assert.equal(normalizeDate("today", reportedAt, "en"), "30 November 2026");
  assert.equal(normalizeDate("yesterday", reportedAt, "en"), "29 November 2026");
  assert.equal(normalizeDate("around mid-November", reportedAt, "en"), "around mid-November");
  assert.equal(normalizeTime("around 3 pm"), "Approximately 3:00 PM");
  assert.equal(normalizeAmount("15000"), "₹15,000");

  // 2. Payment fraud includes amount in subject, fund recovery in request, and required disclaimer.
  const upiComplaint = {
    id: "cmp_12345678",
    category: "payment",
    language: "en",
    createdAt: reportedAt,
    answers: {
      _reportedAt: reportedAt,
      description: "Someone scammed me of ₹15,000 via UPI on PhonePe today at 3 PM.",
      date: "today",
      time: "around 3 pm",
      platform: "PhonePe",
      amount: "15000",
      transactionDate: "today",
      reference: "432198765432",
      recipient: "fraud@ybl",
      bank: "SBI",
      suspect: "Unknown caller +91-9876500000",
      evidence: "UPI receipt screenshot",
      name: "Asha Sharma",
      contact: "asha@example.com",
    },
  };

  const upiDoc = buildComplaintDocument(upiComplaint, [
    { id: "f1", name: "upi-receipt.png", note: "PhonePe receipt" },
  ]);
  assert.equal(upiDoc.referenceLabel, "CyberSahay Draft Reference");
  assert.equal(upiDoc.reference, "12345678");
  assert.match(upiDoc.subject, /₹15,000/);
  assert.match(upiDoc.request, /recovering the lost funds/i);
  assert.match(upiDoc.disclaimer, /does not constitute an officially registered police complaint/i);
  assert.equal(upiDoc.detailRows.find((r) => r.id === "date").value, "30 November 2026");
  assert.equal(upiDoc.detailRows.find((r) => r.id === "time").value, "Approximately 3:00 PM");
  assert.equal(upiDoc.detailRows.find((r) => r.id === "amount").value, "₹15,000");
  assert.equal(upiDoc.uploadedFiles.length, 1);
  assert.equal(upiDoc.possessedEvidence, "UPI receipt screenshot");

  const plainText = formatComplaintText(upiComplaint, []);
  assert.doesNotMatch(plainText, /\bnull\b|\bundefined\b|\[object Object\]/);
  assert.match(plainText, /CyberSahay Draft Reference: 12345678/);

  // 3. Non-financial harassment omits financial loss and fund recovery wording.
  const harassmentDoc = buildComplaintDocument({
    id: "cmp_harass01",
    category: "harassment",
    language: "en",
    createdAt: reportedAt,
    answers: {
      description: "An unknown account has been sending abusive threats daily on Instagram.",
      date: "yesterday",
      platform: "Instagram",
      channel: "Instagram DM",
      frequency: "Daily",
      safety: "No immediate physical threat",
    },
  });
  assert.doesNotMatch(harassmentDoc.request, /recovering.*funds/i);
  assert.equal(harassmentDoc.detailRows.some((r) => r.id === "amount" || r.id === "loss"), false);

  // 4. Multi-category complaint combines fields cleanly without duplicate rows.
  const multiDoc = buildComplaintDocument({
    id: "cmp_multi001",
    category: "phishing",
    language: "en",
    createdAt: reportedAt,
    answers: {
      _relatedCategories: ["payment"],
      description: "I clicked a fake bank SMS link and lost ₹8,000 via UPI.",
      date: "today",
      platform: "SMS / PhonePe",
      method: "SMS link",
      sender: "fake-bank.example",
      disclosed: "Account number",
      amount: "8000",
    },
  });
  assert.match(multiDoc.subject, /Also involves: UPI \/ online payment fraud/);
  assert.match(multiDoc.request, /recovering the lost funds/i);
  assert.equal(multiDoc.detailRows.filter((r) => r.id === "date").length, 1);

  // 5. All 10 categories render cleanly in every supported language without null/undefined.
  for (const cat of categories) {
    for (const lang of ["en", "hi", "pa", "hi-Latn"]) {
      const doc = buildComplaintDocument({
        id: "cmp_test_" + cat,
        category: cat,
        language: lang,
        createdAt: reportedAt,
        answers: { description: "Sample cyber incident description for " + cat },
      });
      assert.ok(doc.subject.length > 5);
      assert.ok(doc.intro.length > 5);
      assert.ok(doc.request.length > 5);
      assert.ok(doc.narrative.length > 10);
      assert.ok(doc.disclaimer.length > 20);
    }
  }

  // 6. Conflict detection catches contradicting dates, amounts, platforms, and category mismatch.
  const conflicts = detectConflicts({
    category: "shopping",
    answers: {
      description: "Today someone blackmailed me on Google Pay and demanded ₹15,000.",
      date: "yesterday",
      platform: "PhonePe",
      amount: "10000",
    },
  });
  assert.ok(conflicts.some((c) => c.id === "date-mismatch"));
  assert.ok(conflicts.some((c) => c.id === "amount-mismatch"));
  assert.ok(conflicts.some((c) => c.id === "platform-mismatch"));
  assert.ok(conflicts.some((c) => c.id === "category-mismatch"));

  // 7. Narrative generator falls back cleanly when AI is unconfigured.
  const prevKey = process.env.AI_API_KEY;
  delete process.env.AI_API_KEY;
  try {
    const fallbackNarrative = await generateFormalNarrative({
      category: "payment",
      answers: upiComplaint.answers,
      language: "en",
      createdAt: reportedAt,
    });
    assert.match(fallbackNarrative, /30 November 2026/);
    assert.match(fallbackNarrative, /₹15,000/);
  } finally {
    if (prevKey !== undefined) {
      process.env.AI_API_KEY = prevKey;
    }
  }
});
