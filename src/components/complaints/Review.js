"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Paperclip,
  Pencil,
  PhoneCall,
  Printer,
  RefreshCw,
  Trash2,
} from "lucide-react";
import FeedSharing from "../feed/FeedSharing";
import { words } from "@/locales/portal";
import { api, Notice, useResource, useText, Workspace } from "../ui/shared";
import { getCategoryConfig } from "@/config/categories";
import {
  buildComplaintDocument,
  detectConflicts,
  formatComplaintText,
} from "@/lib/complaint-document";
import {
  categories,
  fieldsForComplaint,
  getRelatedCategories,
  isRequired,
  nextField,
  label,
  UNKNOWN,
  SKIPPED,
  NOT_APPLICABLE,
} from "@/lib/workflow";

export { formatComplaintText };

const special = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

// Formal document preview rendered from the same normalized structure used by the PDF.
export function Draft({ c: complaint, files = [] }) {
  const doc = buildComplaintDocument(complaint, files);

  return (
    <article className="portal-paper" lang={doc.language}>
      <header className="paper-header">
        <span className="paper-badge">{doc.heading}</span>
        <div className="paper-meta">
          <span>
            {doc.referenceLabel}: <strong>{doc.reference}</strong>
          </span>
          <span>
            {doc.preparedDateLabel}: {doc.preparedDate}
          </span>
        </div>
      </header>

      <p className="paper-to">{doc.recipient}</p>

      <div className="paper-subject">
        <h2>
          {doc.subjectLabel}: {doc.subject}
        </h2>
      </div>

      <p>{doc.salutation}</p>
      <p>{doc.intro}</p>

      {doc.narrative && (
        <section className="paper-narrative">
          <h3>{doc.narrativeHeading}</h3>
          <p>{doc.narrative}</p>
        </section>
      )}

      {doc.detailRows.length > 0 && (
        <section className="paper-section">
          <h3>{doc.detailsHeading}</h3>
          <dl className="paper-details">
            {doc.detailRows.map((row) => (
              <div key={row.id}>
                <dt>{row.label}</dt>
                <dd data-missing={row.missing || undefined}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {doc.suspectText && (
        <section className="paper-section">
          <h3>{doc.suspectHeading}</h3>
          <p className="paper-block-text">{doc.suspectText}</p>
        </section>
      )}

      {(doc.uploadedFiles.length > 0 || doc.possessedEvidence) && (
        <section className="evidence-list-in-report">
          <h3>{doc.evidenceHeading}</h3>
          {doc.uploadedFiles.length > 0 && (
            <>
              <p className="paper-sublabel">{doc.uploadedEvidenceLabel}:</p>
              <ol>
                {doc.uploadedFiles.map((file) => (
                  <li key={file.id}>
                    <strong>{file.name}</strong>
                    {file.note && <div className="evidence-note">{file.note}</div>}
                  </li>
                ))}
              </ol>
            </>
          )}
          {doc.possessedEvidence && (
            <>
              <p className="paper-sublabel">{doc.possessedEvidenceLabel}:</p>
              <p className="paper-block-text">{doc.possessedEvidence}</p>
            </>
          )}
        </section>
      )}

      <p className="paper-request">{doc.request}</p>

      <section className="paper-complainant">
        <h3>{doc.complainantHeading}</h3>
        <dl className="paper-details">
          <div>
            <dt>{doc.complainantNameLabel}</dt>
            <dd data-missing={!doc.complainantName || undefined}>
              {doc.complainantName || "__________________________"}
            </dd>
          </div>
          <div>
            <dt>{doc.complainantContactLabel}</dt>
            <dd data-missing={!doc.complainantContact || undefined}>
              {doc.complainantContact || "__________________________"}
            </dd>
          </div>
        </dl>
      </section>

      <footer className="paper-closing">
        <span>{doc.closing}</span>
        <span className="paper-signature-line">
          {doc.signatureLabel}: __________________________
        </span>
        {doc.complainantName && <strong>{doc.complainantName}</strong>}
        <span>{doc.preparedDate}</span>
      </footer>

      <p className="paper-disclaimer">{doc.disclaimer}</p>
    </article>
  );
}

// Show any detected date, amount, platform, or category contradictions before downloading PDF.
function ConflictCheck({ complaint, onEdit, onApplyCategory, busy, t }) {
  const conflicts = detectConflicts(complaint);
  if (conflicts.length === 0) {
    return null;
  }

  return (
    <section className="portal-conflicts" role="alert" aria-labelledby="conflict-title">
      <div className="portal-readiness-head">
        <AlertTriangle size={18} aria-hidden="true" />
        <h2 id="conflict-title">
          {t(
            "Check conflicting details",
            "विरोधाभासी विवरण की जाँच करें",
            "ਵਿਰੋਧੀ ਵੇਰਵਿਆਂ ਦੀ ਜਾਂਚ ਕਰੋ",
          )}
        </h2>
      </div>
      <ul>
        {conflicts.map((item) => (
          <li key={item.id}>
            <span>{item.message}</span>
            {item.suggestedCategory && (
              <button
                type="button"
                className="portal-secondary"
                disabled={busy}
                onClick={() => onApplyCategory(item.suggestedCategory)}
              >
                {t("Switch category", "श्रेणी बदलें", "ਸ਼੍ਰੇਣੀ ਬਦਲੋ")} (
                {label(item.suggestedCategory, complaint.language)})
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="portal-actions">
        <button type="button" className="portal-secondary" onClick={onEdit}>
          <Pencil size={15} aria-hidden="true" />
          {t("Resolve in edit form", "संपादन फ़ॉर्म में सुधारें", "ਸੋਧ ਫਾਰਮ ਵਿੱਚ ਠੀਕ ਕਰੋ")}
        </button>
      </div>
    </section>
  );
}

function ReadinessCheck({ complaint, files, onEdit, t }) {
  const related = getRelatedCategories(complaint.answers, complaint.category);
  const config = getCategoryConfig(complaint.category);
  const keysToCheck = [
    ...new Set([
      ...(config.importantFields || []),
      ...fieldsForComplaint(complaint.category, related).filter(isRequired),
      "name",
      "contact",
    ]),
  ];
  const missing = keysToCheck.filter(
    (k) => !complaint.answers[k]?.trim() || special.includes(complaint.answers[k]),
  );
  const hasAnyEvidence =
    files.length > 0 ||
    (complaint.answers.evidence && !special.includes(complaint.answers.evidence));
  const allReady = missing.length === 0 && hasAnyEvidence;

  return (
    <section
      className="portal-readiness"
      data-ready={allReady || undefined}
      aria-labelledby="readiness-title"
    >
      <div className="portal-readiness-head">
        {allReady ? (
          <CheckCircle2 size={18} aria-hidden="true" />
        ) : (
          <AlertCircle size={18} aria-hidden="true" />
        )}
        <h2 id="readiness-title">
          {t(
            "Filing readiness check",
            "शिकायत दर्ज करने की तैयारी",
            "ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਨ ਦੀ ਤਿਆਰੀ",
          )}
        </h2>
      </div>
      {missing.length === 0 ? (
        <p>
          {t(
            "All key details look ready for filing.",
            "सभी मुख्य विवरण शिकायत दर्ज करने के लिए तैयार दिख रहे हैं।",
            "ਸਾਰੇ ਮੁੱਖ ਵੇਰਵੇ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਨ ਲਈ ਤਿਆਰ ਜਾਪਦੇ ਹਨ।",
          )}{" "}
          (
          {files.length > 0
            ? t(
                "Evidence files attached",
                "साक्ष्य फाइलें संलग्न हैं",
                "ਸਬੂਤ ਫਾਈਲਾਂ ਨੱਥੀ ਹਨ",
              )
            : t(
                "No evidence files attached yet",
                "अभी कोई साक्ष्य फाइल संलग्न नहीं है",
                "ਅਜੇ ਕੋਈ ਸਬੂਤ ਫਾਈਲ ਨੱਥੀ ਨਹੀਂ ਹੈ",
              )}
          )
        </p>
      ) : (
        <p>
          {t(
            "Some helpful details are still missing:",
            "कुछ उपयोगी विवरण अभी भी अधूरे हैं:",
            "ਕੁਝ ਲਾਭਦਾਇਕ ਵੇਰਵੇ ਅਜੇ ਵੀ ਗੁੰਮ ਹਨ:",
          )}{" "}
          <strong>
            {missing.map((k) => label(k, complaint.language)).join(", ")}
          </strong>
        </p>
      )}
      <p className="portal-safety-tip">
        {config.safetyGuidance[complaint.language] || config.safetyGuidance.en}
      </p>
      {(missing.length > 0 || files.length === 0) && (
        <div className="portal-actions">
          {missing.length > 0 && (
            <button type="button" className="portal-secondary" onClick={onEdit}>
              <Pencil size={15} aria-hidden="true" />
              {t(
                "Fill missing details",
                "अधूरे विवरण भरें",
                "ਅਧੂਰੇ ਵੇਰਵੇ ਭਰੋ",
              )}
            </button>
          )}
          {files.length === 0 && (
            <Link
              className="portal-secondary"
              href={"/complaints/" + encodeURIComponent(complaint.id) + "/evidence"}
            >
              <Paperclip size={15} aria-hidden="true" />
              {t(
                "Add evidence files",
                "साक्ष्य फाइलें जोड़ें",
                "ਸਬੂਤ ਫਾਈਲਾਂ ਸ਼ਾਮਲ ਕਰੋ",
              )}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

function SubmissionGuide({ complaint, files, t }) {
  const checklistStorageKey = "cybersahay:filing:" + complaint.id;
  const ackStorageKey = "cybersahay:ack:" + complaint.id;
  const [checks, setChecks] = useState(() => {
    try {
      const savedChecks = localStorage.getItem(checklistStorageKey);
      return savedChecks ? JSON.parse(savedChecks) : {};
    } catch {
      return {};
    }
  });
  const [ackNumber, setAckNumber] = useState(() => {
    try {
      return localStorage.getItem(ackStorageKey) || "";
    } catch {
      return "";
    }
  });

  function toggleCheck(key) {
    setChecks((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  function updateAck(value) {
    setAckNumber(value);
    try {
      localStorage.setItem(ackStorageKey, value);
    } catch {}
  }

  const config = getCategoryConfig(complaint.category);
  const recommendedEvidence =
    config.evidenceTypes[complaint.language] || config.evidenceTypes.en;

  const checklistItems = [
    [
      "govId",
      t(
        "Government Photo ID ready (Aadhaar, PAN, or Voter ID — required on cybercrime.gov.in & police stations)",
        "सरकारी फोटो पहचान पत्र तैयार रखें (आधार, पैन या वोटर आईडी — cybercrime.gov.in और पुलिस स्टेशन पर आवश्यक)",
        "ਸਰਕਾਰੀ ਫੋਟੋ ਪਛਾਣ ਪੱਤਰ ਤਿਆਰ ਰੱਖੋ (ਆਧਾਰ, ਪੈਨ ਜਾਂ ਵੋਟਰ ਆਈਡੀ — cybercrime.gov.in ਅਤੇ ਪੁਲਿਸ ਸਟੇਸ਼ਨ ’ਤੇ ਲੋੜੀਂਦਾ)",
      ),
    ],
    [
      "pdfOrCopy",
      t(
        "Complaint PDF downloaded or complaint text copied",
        "शिकायत PDF डाउनलोड या टेक्स्ट कॉपी हो गया",
        "ਸ਼ਿਕਾਇਤ PDF ਡਾਊਨਲੋਡ ਜਾਂ ਟੈਕਸਟ ਕਾਪੀ ਹੋ ਗਿਆ",
      ),
    ],
    [
      "evidenceFiles",
      t(
        "Original evidence files downloaded (screenshots, call logs, bank/UPI receipts)",
        "मूल साक्ष्य फाइलें डाउनलोड हो गईं (स्क्रीनशॉट, कॉल लॉग, बैंक/यूपीआई रसीदें)",
        "ਅਸਲ ਸਬੂਤ ਫਾਈਲਾਂ ਡਾਊਨਲੋਡ ਹੋ ਗਈਆਂ (ਸਕ੍ਰੀਨਸ਼ਾਟ, ਕਾਲ ਲੌਗ, ਬੈਂਕ/ਯੂਪੀਆਈ ਰਸੀਦਾਂ)",
      ),
    ],
    [
      "submitted",
      t(
        "Submitted on official portal / police station and acknowledgement saved",
        "आधिकारिक पोर्टल / पुलिस स्टेशन पर जमा किया और पावती सहेजी",
        "ਅਧਿਕਾਰਤ ਪੋਰਟਲ / ਪੁਲਿਸ ਸਟੇਸ਼ਨ ’ਤੇ ਜਮ੍ਹਾਂ ਕੀਤਾ ਅਤੇ ਰਸੀਦ ਸੰਭਾਲੀ",
      ),
    ],
  ];

  return (
    <section className="portal-next-steps" aria-labelledby="submission-guide-title">
      <h2 id="submission-guide-title">
        {t(
          "How and where to use this complaint",
          "इस शिकायत का उपयोग कैसे और कहाँ करें",
          "ਇਸ ਸ਼ਿਕਾਇਤ ਦੀ ਵਰਤੋਂ ਕਿਵੇਂ ਅਤੇ ਕਿੱਥੇ ਕਰਨੀ ਹੈ",
        )}
      </h2>
      <p className="portal-next-intro">
        {t(
          "CyberSahay only prepares your draft — submit it yourself using one of the official channels below:",
          "CyberSahay केवल आपका मसौदा तैयार करता है — इसे नीचे दिए गए आधिकारिक माध्यमों से स्वयं जमा करें:",
          "CyberSahay ਸਿਰਫ਼ ਤੁਹਾਡਾ ਖਰੜਾ ਤਿਆਰ ਕਰਦਾ ਹੈ — ਇਸ ਨੂੰ ਹੇਠਾਂ ਦਿੱਤੇ ਅਧਿਕਾਰਤ ਮਾਧਿਅਮਾਂ ਰਾਹੀਂ ਖੁਦ ਜਮ੍ਹਾਂ ਕਰੋ:",
        )}
      </p>
      <div className="portal-next-grid">
        <div className="portal-next-card">
          <h3>
            <ExternalLink size={16} aria-hidden="true" />
            {t(
              "1. Online at National Cyber Crime Portal",
              "1. राष्ट्रीय साइबर अपराध पोर्टल पर ऑनलाइन",
              "1. ਨੈਸ਼ਨਲ ਸਾਈਬਰ ਕ੍ਰਾਈਮ ਪੋਰਟਲ ’ਤੇ ਆਨਲਾਈਨ",
            )}
          </h3>
          <p>
            {t(
              "Use Copy text to paste details into the form, or upload the downloaded PDF and evidence files.",
              "फॉर्म में विवरण भरने के लिए टेक्स्ट कॉपी करें का उपयोग करें, या डाउनलोड की गई PDF और साक्ष्य फाइलें अपलोड करें।",
              "ਫਾਰਮ ਵਿੱਚ ਵੇਰਵੇ ਭਰਨ ਲਈ ਟੈਕਸਟ ਕਾਪੀ ਕਰੋ ਵਰਤੋਂ, ਜਾਂ ਡਾਊਨਲੋਡ ਕੀਤੀ PDF ਅਤੇ ਸਬੂਤ ਫਾਈਲਾਂ ਅੱਪਲੋਡ ਕਰੋ।",
            )}
          </p>
          <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer">
            {t("Open cybercrime.gov.in", "cybercrime.gov.in खोलें", "cybercrime.gov.in ਖੋਲ੍ਹੋ")}
          </a>
        </div>
        <div className="portal-next-card">
          <h3>
            <PhoneCall size={16} aria-hidden="true" />
            {t(
              "2. Financial fraud: Call 1930 & your bank",
              "2. वित्तीय धोखाधड़ी: 1930 और अपने बैंक को कॉल करें",
              "2. ਵਿੱਤੀ ਧੋਖਾਧੜੀ: 1930 ਅਤੇ ਆਪਣੇ ਬੈਂਕ ਨੂੰ ਕਾਲ ਕਰੋ",
            )}
          </h3>
          <p>
            {t(
              "If you lost money, report immediately with your transaction IDs to help freeze fraudulent transfers.",
              "यदि पैसे खो गए हैं, तो धोखाधड़ी वाले लेनदेन को रोकने के लिए अपनी ट्रांज़ैक्शन आईडी के साथ तुरंत रिपोर्ट करें।",
              "ਜੇ ਪੈਸੇ ਗੁਆਚ ਗਏ ਹਨ, ਤਾਂ ਧੋਖਾਧੜੀ ਵਾਲੇ ਲੈਣ-ਦੇਣ ਨੂੰ ਰੋਕਣ ਲਈ ਆਪਣੀ ਟ੍ਰਾਂਜ਼ੈਕਸ਼ਨ ਆਈਡੀ ਨਾਲ ਤੁਰੰਤ ਰਿਪੋਰਟ ਕਰੋ।",
            )}
          </p>
          <a href="tel:1930">
            {t("Call 1930", "1930 पर कॉल करें", "1930 ’ਤੇ ਕਾਲ ਕਰੋ")}
          </a>
        </div>
        <div className="portal-next-card">
          <h3>
            <Building2 size={16} aria-hidden="true" />
            {t(
              "3. Local Police Station / Cyber Cell",
              "3. स्थानीय पुलिस स्टेशन / साइबर सेल",
              "3. ਸਥਾਨਕ ਪੁਲਿਸ ਸਟੇਸ਼ਨ / ਸਾਈਬਰ ਸੈੱਲ",
            )}
          </h3>
          <p>
            {t(
              "Download or print the PDF along with your original evidence files, and keep the acknowledgement receipt.",
              "अपनी मूल साक्ष्य फाइलों के साथ PDF डाउनलोड या प्रिंट करें, और पावती रसीद संभाल कर रखें।",
              "ਆਪਣੀਆਂ ਅਸਲ ਸਬੂਤ ਫਾਈਲਾਂ ਸਮੇਤ PDF ਡਾਊਨਲੋਡ ਜਾਂ ਪ੍ਰਿੰਟ ਕਰੋ, ਅਤੇ ਰਸੀਦ ਸੰਭਾਲ ਕੇ ਰੱਖੋ।",
            )}
          </p>
        </div>
      </div>

      <div className="portal-recommended-evidence">
        <h3>
          {t(
            "Recommended supporting evidence for this category",
            "इस श्रेणी के लिए अनुशंसित सहायक साक्ष्य",
            "ਇਸ ਸ਼੍ਰੇਣੀ ਲਈ ਸਿਫ਼ਾਰਸ਼ ਕੀਤੇ ਸਹਾਇਕ ਸਬੂਤ",
          )}
        </h3>
        <ul>
          {recommendedEvidence.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {files.length > 0 && (
        <div className="portal-evidence-downloads">
          <p>
            {t(
              "Download original evidence files to upload separately:",
              "अलग से अपलोड करने के लिए मूल साक्ष्य फाइलें डाउनलोड करें:",
              "ਵੱਖਰੇ ਤੌਰ ’ਤੇ ਅੱਪਲੋਡ ਕਰਨ ਲਈ ਅਸਲ ਸਬੂਤ ਫਾਈਲਾਂ ਡਾਊਨਲੋਡ ਕਰੋ:",
            )}
          </p>
          <div className="portal-evidence-chips">
            {files.map((file) => (
              <a
                key={file.id}
                className="portal-secondary"
                href={
                  "/api/complaints/" +
                  encodeURIComponent(complaint.id) +
                  "/evidence/" +
                  encodeURIComponent(file.id)
                }
              >
                <Download size={14} aria-hidden="true" />
                {file.name}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="portal-filing-checklist">
        <h3>
          {t(
            "Documents and steps before you file",
            "शिकायत दर्ज करने से पहले आवश्यक दस्तावेज़ और कदम",
            "ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਲੋੜੀਂਦੇ ਦਸਤਾਵੇਜ਼ ਅਤੇ ਕਦਮ",
          )}
        </h3>
        <ul>
          {checklistItems.map(([key, labelText]) => (
            <li key={key}>
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(checks[key])}
                  onChange={() => toggleCheck(key)}
                />
                <span>{labelText}</span>
              </label>
            </li>
          ))}
        </ul>
        <label className="portal-field portal-ack-field">
          {t(
            "Official Acknowledgement / Complaint Number (saved on this device)",
            "आधिकारिक पावती / शिकायत संख्या (इस डिवाइस पर सहेजा जाएगा)",
            "ਅਧਿਕਾਰਤ ਰਸੀਦ / ਸ਼ਿਕਾਇਤ ਨੰਬਰ (ਇਸ ਡਿਵਾਈਸ ’ਤੇ ਸੰਭਾਲਿਆ ਜਾਵੇਗਾ)",
          )}
          <input
            type="text"
            maxLength={100}
            value={ackNumber}
            onChange={(e) => updateAck(e.target.value)}
            placeholder={t(
              "e.g. 202611300012345 or Station Diary No.",
              "जैसे 202611300012345 या स्टेशन डायरी नंबर",
              "ਜਿਵੇਂ 202611300012345 ਜਾਂ ਸਟੇਸ਼ਨ ਡਾਇਰੀ ਨੰ.",
            )}
          />
        </label>
      </div>
    </section>
  );
}

// Complaint review & preview screen.
// Workflow:
// 1. Loads complaint details and attached evidence via GET /api/complaints/[id].
// 2. Edit form sends PATCH /api/complaints/[id] with updated category, relatedCategories, answers, and narrative.
// 3. Download PDF button sends POST /api/complaints/[id]/generate to generate the formal A4 PDF and mark DOCUMENT_GENERATED.
// 4. FeedSharing card lets the user publish or remove an anonymous summary in the community feed.
export default function Review({ id, preview = false }) {
  const router = useRouter();
  const url = "/api/complaints/" + encodeURIComponent(id);
  const { lang, t, w } = useText();
  const resource = useResource(url);
  const complaint = resource.data?.complaint;
  const [edit, setEdit] = useState(false);
  const [answers, setAnswers] = useState({});
  const [category, setCategory] = useState("other");
  const [relatedCategories, setRelatedCategories] = useState([]);
  const [narrative, setNarrative] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const lastReply = complaint?.messages?.at(-1);
  const showQuestion =
    lastReply?.source &&
    lastReply.language === complaint.language &&
    lastReply.field === nextField(complaint.category, complaint.answers);

  function start() {
    setAnswers({ ...complaint.answers });
    setCategory(complaint.category);
    setRelatedCategories(getRelatedCategories(complaint.answers, complaint.category));
    setNarrative(complaint.answers._narrative || "");
    setEdit(true);
    setNotice("");
  }

  function toggleRelated(cat) {
    setRelatedCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.filter((item) => item !== cat);
      }
      return [...prev, cat];
    });
  }

  async function applyCategory(newCategory) {
    if (busy || conflict || !complaint) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api(url, "PATCH", {
        version: complaint.version,
        category: newCategory,
        regenerateNarrative: true,
      });
      resource.setData({ ...resource.data, ...result });
      setNotice("saved");
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        setConflict(true);
      }
    } finally {
      setBusy(false);
    }
  }

  async function regenerateNarrative() {
    if (busy || conflict || !complaint) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api(url, "PATCH", {
        version: complaint.version,
        regenerateNarrative: true,
      });
      resource.setData({ ...resource.data, ...result });
      setNotice("saved");
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        setConflict(true);
      }
    } finally {
      setBusy(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    if (busy || conflict) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const activeFields = fieldsForComplaint(category, relatedCategories);
      const filtered = Object.fromEntries(
        activeFields.map((k) => [k, answers[k] || ""]),
      );
      const payload = {
        version: complaint.version,
        category,
        relatedCategories: relatedCategories.filter((c) => c !== category),
        answers: filtered,
      };
      // Send manual narrative if edited; otherwise regenerate if answers changed.
      if (narrative.trim() && narrative.trim() !== (complaint.answers._narrative || "")) {
        payload.narrative = narrative.trim();
      } else {
        payload.regenerateNarrative = true;
      }

      const result = await api(url, "PATCH", payload);
      resource.setData({ ...resource.data, ...result });
      setEdit(false);
      setNotice("saved");
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        setConflict(true);
      }
    } finally {
      setBusy(false);
    }
  }

  async function reloadDraft() {
    setBusy(true);
    try {
      resource.setData(await api(url));
      setEdit(false);
      setConflict(false);
      setError("");
      setNotice("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(w("confirmDel"))) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(url, "DELETE");
      router.replace("/complaints");
      router.refresh();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  async function copyComplaint() {
    if (!complaint) {
      return;
    }
    setError("");
    try {
      await navigator.clipboard.writeText(
        formatComplaintText(complaint, resource.data?.files ?? []),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError(
        t(
          "Copy failed. Please copy from the draft below.",
          "कॉपी नहीं हो सका। कृपया नीचे दिए गए मसौदे से कॉपी करें।",
          "ਕਾਪੀ ਨਹੀਂ ਹੋ ਸਕਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਹੇਠਾਂ ਦਿੱਤੇ ਖਰੜੇ ਤੋਂ ਕਾਪੀ ਕਰੋ।",
        ),
      );
    }
  }

  async function download() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url + "/generate", {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) {
        throw Error((await response.json()).error || "offline");
      }
      const href = URL.createObjectURL(await response.blob());
      const downloadLink = document.createElement("a");
      downloadLink.href = href;
      downloadLink.download = "complaint-" + id.slice(-8) + ".pdf";
      downloadLink.click();
      setTimeout(() => URL.revokeObjectURL(href), 10000);
      resource.setData(await api(url));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const editFields = fieldsForComplaint(category, relatedCategories);

  return (
    <Workspace section="complaints">
      <header className="portal-head">
        <div>
          <h1>{w(preview ? "preview" : "review")}</h1>
          <p>{w("note")}</p>
        </div>
      </header>

      <Notice
        error={resource.error || error}
        onRetry={resource.error ? resource.reload : undefined}
      />
      <Notice
        error={conflict ? "editConflict" : ""}
        onRetry={reloadDraft}
        retryLabel="reloadDraft"
        disabled={busy}
      />

      {notice && <p role="status">{w(notice)}</p>}

      {!edit && showQuestion && (
        <p>
          <small>{w(lastReply.source)}</small>
          <br />
          {lastReply.text}
        </p>
      )}

      {!complaint && !resource.error && <p>{w("loading")}</p>}

      {complaint && (
        <>
          {!edit && (
            <div className="portal-actions portal-toolbar">
              <button
                className="portal-primary"
                onClick={download}
                disabled={busy || !complaint.answers.description}
              >
                <Download size={16} />
                {w(busy ? "loading" : "pdf")}
              </button>
              <button
                type="button"
                className="portal-secondary"
                onClick={copyComplaint}
                disabled={busy}
              >
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied
                  ? t("Copied", "कॉपी हो गया", "ਕਾਪੀ ਹੋ ਗਿਆ")
                  : t("Copy text", "टेक्स्ट कॉपी करें", "ਟੈਕਸਟ ਕਾਪੀ ਕਰੋ")}
              </button>
              <button
                type="button"
                className="portal-secondary"
                onClick={() => window.print()}
                disabled={busy}
              >
                <Printer size={16} aria-hidden="true" />
                {t("Print", "प्रिंट करें", "ਪ੍ਰਿੰਟ ਕਰੋ")}
              </button>
              <button
                disabled={busy}
                className="portal-secondary"
                onClick={start}
              >
                <Pencil size={16} />
                {w("edit")}
              </button>
              <button
                type="button"
                disabled={busy || !complaint.answers.description}
                className="portal-secondary"
                onClick={regenerateNarrative}
              >
                <RefreshCw size={15} aria-hidden="true" />
                {t("Refresh narrative", "विवरण पुनः लिखें", "ਵੇਰਵਾ ਮੁੜ ਲਿਖੋ")}
              </button>
              <Link className="portal-secondary" href={"/assistant?id=" + id}>
                {w("resume")}
              </Link>
              <Link
                className="portal-secondary"
                href={"/complaints/" + encodeURIComponent(id) + "/evidence"}
              >
                <Paperclip size={16} aria-hidden="true" />
                {w("manageEvidence")}
              </Link>
              <button
                disabled={busy}
                className="portal-danger"
                onClick={remove}
              >
                <Trash2 size={16} />
                {w("del")}
              </button>
            </div>
          )}

          {!edit && (
            <ConflictCheck
              complaint={complaint}
              onEdit={start}
              onApplyCategory={applyCategory}
              busy={busy}
              t={t}
            />
          )}

          {!edit && <Draft c={complaint} files={resource.data?.files ?? []} />}

          {!edit && (
            <>
              {!preview && (
                <FeedSharing
                  key={complaint.id + complaint.category}
                  complaint={complaint}
                  lang={lang}
                  t={t}
                />
              )}
              <ReadinessCheck
                complaint={complaint}
                files={resource.data?.files ?? []}
                onEdit={start}
                t={t}
              />
              <SubmissionGuide
                complaint={complaint}
                files={resource.data?.files ?? []}
                t={t}
              />
            </>
          )}

          {edit && (
            <form className="portal-card portal-edit" onSubmit={save}>
              <label className="portal-field">
                {w("category")}
                <select
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    setCategory(nextCat);
                    setRelatedCategories((prev) => prev.filter((c) => c !== nextCat));
                  }}
                >
                  {categories.map((k) => (
                    <option key={k} value={k}>
                      {label(k, lang)}
                    </option>
                  ))}
                </select>
              </label>

              <fieldset className="portal-related-categories">
                <legend>
                  {t(
                    "Additional related cybercrime types (optional)",
                    "अन्य संबंधित साइबर अपराध प्रकार (वैकल्पिक)",
                    "ਹੋਰ ਸਬੰਧਤ ਸਾਈਬਰ ਅਪਰਾਧ ਕਿਸਮਾਂ (ਚੋਣਵਾਂ)",
                  )}
                </legend>
                <div className="portal-related-grid">
                  {categories
                    .filter((c) => c !== category && c !== "other")
                    .map((c) => (
                      <label key={c}>
                        <input
                          type="checkbox"
                          checked={relatedCategories.includes(c)}
                          onChange={() => toggleRelated(c)}
                        />
                        <span>{label(c, lang)}</span>
                      </label>
                    ))}
                </div>
              </fieldset>

              <label className="portal-field">
                {t(
                  "Formal complaint narrative (leave blank to auto-generate on save)",
                  "औपचारिक शिकायत विवरण (सहेजने पर स्वतः बनाने के लिए खाली छोड़ें)",
                  "ਰਸਮੀ ਸ਼ਿਕਾਇਤ ਵੇਰਵਾ (ਸੰਭਾਲਣ ’ਤੇ ਆਪਣੇ ਆਪ ਬਣਾਉਣ ਲਈ ਖਾਲੀ ਛੱਡੋ)",
                )}
                <textarea
                  maxLength={4000}
                  rows={4}
                  value={narrative}
                  onChange={(e) => setNarrative(e.target.value)}
                />
              </label>

              {editFields.map((k) => (
                <label key={k} className="portal-field">
                  {label(k, complaint.language)}
                  <textarea
                    maxLength={4000}
                    rows={k === "description" ? 4 : 2}
                    placeholder={label("missing", complaint.language)}
                    value={
                      special.includes(answers[k])
                        ? label(answers[k], complaint.language)
                        : answers[k] || ""
                    }
                    onChange={(e) =>
                      setAnswers({ ...answers, [k]: e.target.value })
                    }
                  />
                </label>
              ))}

              <div className="portal-actions">
                <button className="portal-primary" disabled={busy || conflict}>
                  {w(busy ? "saving" : "save")}
                </button>
                <button
                  className="portal-secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => setEdit(false)}
                >
                  {w("cancel")}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </Workspace>
  );
}
