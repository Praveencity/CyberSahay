"use client";

import { useState } from "react";
import { Building2, Download, ExternalLink, PhoneCall } from "lucide-react";
import { getCategoryConfig } from "@/config/categories";

function readStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

// Displays official submission channels, recommended evidence, and a local filing checklist.
export default function SubmissionGuide({ complaint, files, t }) {
  const checklistStorageKey = "cybersahay:filing:" + complaint.id;
  const ackStorageKey = "cybersahay:ack:" + complaint.id;

  const [checks, setChecks] = useState(() => readStoredJson(checklistStorageKey, {}));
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
