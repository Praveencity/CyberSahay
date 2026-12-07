"use client";

import { useState } from "react";
import { Building2, Download, ExternalLink, PhoneCall } from "lucide-react";
import {
  financialFraudHelpline,
  nationalCybercrimePortal,
  trackCybercrimeReport,
} from "@/config/reporting";
import { evidenceOptions } from "@/lib/complaints/assistance";
import { getRelatedCategories } from "@/lib/complaints/workflow";

function readStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function legacyAcknowledgement(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

// Displays official submission channels, recommended evidence, and a local filing checklist.
export default function SubmissionGuide({ complaint, files, t, w, onReport, disabled }) {
  const checklistStorageKey = "cybersahay:filing:" + complaint?.id;
  const ackStorageKey = "cybersahay:ack:" + complaint?.id;

  const [checks, setChecks] = useState(() => readStoredJson(checklistStorageKey, {}));
  const [reportSaved, setReportSaved] = useState(false);

  function toggleCheck(key) {
    setChecks((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors in restricted browser modes.
      }
      return next;
    });
  }

  async function handleSubmitReport(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const saved = await onReport({
      type: "report",
      acknowledgement: form.get("acknowledgement"),
      reported: form.has("reported"),
    });

    // Keep the older local acknowledgement until the change is saved to the complaint.
    if (saved) {
      try {
        localStorage.removeItem(ackStorageKey);
      } catch {
        // Ignore storage cleanup errors.
      }
      setReportSaved(true);
    }
  }

  const language = complaint?.language || "en";
  const related = complaint ? getRelatedCategories(complaint.answers, complaint.category) : [];
  const recommendedEvidence = complaint
    ? [...new Set(evidenceOptions(complaint.category, related, language).map((item) => item.title))]
    : [];
  const report = complaint?.answers?._assistance?.report;

  const checklistItems = [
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
          "You can report directly through the official channels below, even while you prepare your draft.",
          "मसौदा तैयार करते समय भी नीचे दिए गए आधिकारिक माध्यमों से सीधे रिपोर्ट कर सकते हैं।",
          "ਖਰੜਾ ਤਿਆਰ ਕਰਦਿਆਂ ਵੀ ਹੇਠਲੇ ਅਧਿਕਾਰਤ ਚੈਨਲਾਂ ਰਾਹੀਂ ਸਿੱਧੀ ਰਿਪੋਰਟ ਕਰ ਸਕਦੇ ਹੋ।",
        )}
      </p>

      <div className="portal-next-grid">
        <div className="portal-next-card">
          <h3>
            <ExternalLink size={16} aria-hidden="true" />
            {t(
              "Online at National Cyber Crime Portal",
              "राष्ट्रीय साइबर अपराध पोर्टल पर ऑनलाइन",
              "ਨੈਸ਼ਨਲ ਸਾਈਬਰ ਕ੍ਰਾਈਮ ਪੋਰਟਲ ’ਤੇ ਆਨਲਾਈਨ",
            )}
          </h3>
          <p>
            {t(
              "Use Copy text to paste details into the form. Follow the portal prompts for supporting files.",
              "फॉर्म में विवरण भरने के लिए टेक्स्ट कॉपी करें। सहायक फ़ाइलों के लिए पोर्टल के निर्देश देखें।",
              "ਫਾਰਮ ਵਿੱਚ ਵੇਰਵੇ ਭਰਨ ਲਈ ਟੈਕਸਟ ਕਾਪੀ ਕਰੋ ਵਰਤੋਂ। ਸਬੂਤ ਫ਼ਾਈਲਾਂ ਲਈ ਪੋਰਟਲ ਦੇ ਨਿਰਦੇਸ਼ ਵੇਖੋ।",
            )}
          </p>
          <a href={nationalCybercrimePortal} target="_blank" rel="noopener noreferrer">
            {t("Open cybercrime.gov.in", "cybercrime.gov.in खोलें", "cybercrime.gov.in ਖੋਲ੍ਹੋ")}
          </a>
        </div>

        <div className="portal-next-card">
          <h3>
            <PhoneCall size={16} aria-hidden="true" />
            {t(
              "Financial fraud: Call 1930 & your bank",
              "वित्तीय धोखाधड़ी: 1930 और अपने बैंक को कॉल करें",
              "ਵਿੱਤੀ ਧੋਖਾਧੜੀ: 1930 ਅਤੇ ਆਪਣੇ ਬੈਂਕ ਨੂੰ ਕਾਲ ਕਰੋ",
            )}
          </h3>
          <p>
            {t(
              "If you lost money, report immediately with your transaction IDs to help freeze fraudulent transfers.",
              "यदि पैसे खो गए हैं, तो धोखाधड़ी वाले लेनदेन को रोकने के लिए अपनी ट्रांज़ैक्शन आईडी के साथ तुरंत रिपोर्ट करें।",
              "ਜੇ ਪੈਸੇ ਗੁਆਚ ਗਏ ਹਨ, ਤਾਂ ਧੋਖਾਧੜੀ ਵਾਲੇ ਲੈਣ-ਦੇਣ ਨੂੰ ਰੋਕਣ ਲਈ ਆਪਣੀ ਟ੍ਰਾਂਜ਼ੈਕਸ਼ਨ ਆਈਡੀ ਨਾਲ ਤੁਰੰਤ ਰਿਪੋਰਟ ਕਰੋ।",
            )}
          </p>
          <a href={"tel:" + financialFraudHelpline}>
            {t("Call 1930", "1930 पर कॉल करें", "1930 ’ਤੇ ਕਾਲ ਕਰੋ")}
          </a>
        </div>

        <div className="portal-next-card">
          <h3>
            <Building2 size={16} aria-hidden="true" />
            {t(
              "Local Police Station / Cyber Cell",
              "स्थानीय पुलिस स्टेशन / साइबर सेल",
              "ਸਥਾਨਕ ਪੁਲਿਸ ਸਟੇਸ਼ਨ / ਸਾਈਬਰ ਸੈੱਲ",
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

      {complaint && (
        <div className="portal-recommended-evidence">
          <h3>
            {t(
              "Recommended supporting evidence for this category",
              "इस श्रेणी के लिए अनुशंसित सहायक साक्ष्य",
              "ਇਸ ਸ਼੍ਰੇਣੀ ਲਈ ਸਿਫ਼ਾਰਸ਼ ਕੀਤੇ ਸਹਾਇਕ ਸਬੂਤ"
            )}
          </h3>
          <ul>
            {recommendedEvidence.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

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

      <p>{w("postReport")}</p>
      <a className="portal-link" href={trackCybercrimeReport} target="_blank" rel="noopener noreferrer">
        {w("trackOfficialReport")}
      </a>
      {complaint && (
        <div className="portal-filing-checklist">
          <h3>
            {t(
              "Documents and steps before you file",
              "शिकायत दर्ज करने से पहले आवश्यक दस्तावेज़ और कदम",
              "ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਲੋੜੀਂਦੇ ਦਸਤਾਵੇਜ਼ ਅਤੇ ਕਦਮ"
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

          {onReport && (
            <form
              key={JSON.stringify(report)}
              onChange={() => setReportSaved(false)}
              onSubmit={handleSubmitReport}
            >
              <label className="portal-field portal-ack-field">
                {w("ackByYou")}
                <input
                  type="text"
                  name="acknowledgement"
                  maxLength={100}
                  defaultValue={report?.acknowledgement ?? legacyAcknowledgement(ackStorageKey)}
                />
              </label>

              <label>
                <input
                  type="checkbox"
                  name="reported"
                  defaultChecked={report?.reported ?? Boolean(checks.submitted)}
                />{" "}
                {w("reportedByYou")}
              </label>

              <div className="portal-actions">
                <button type="submit" className="portal-secondary" disabled={disabled}>
                  {w("save")}
                </button>
              </div>

              {reportSaved && <p role="status">{w("saved")}</p>}
            </form>
          )}
        </div>
      )}
    </section>
  );
}
