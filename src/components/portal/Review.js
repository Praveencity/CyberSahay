"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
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
  Trash2,
} from "lucide-react";
import FeedSharing from "../FeedSharing";
import { words } from "./words";
import { api, Notice, useResource, useText, Workspace } from "./shared";
import {
  categories,
  fields,
  isRequired,
  nextField,
  label,
  UNKNOWN,
  SKIPPED,
  NOT_APPLICABLE,
} from "../../lib/workflow";
const special = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

function prepareComplaintData(c) {
  const l = (id) => label(id, c.language);
  const isOmitted = (id) => !c.answers[id]?.trim() || c.answers[id] === SKIPPED;
  const v = (id) =>
    c.answers[id]
      ? special.includes(c.answers[id])
        ? l(c.answers[id])
        : c.answers[id]
      : l("missing");
  const isMissing = (id) => !c.answers[id] || special.includes(c.answers[id]);
  const reference = c.id.slice(-8).toUpperCase();
  const dateStr = new Intl.DateTimeFormat(c.language + "-IN", {
    dateStyle: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const detailFields = [
    "name",
    ...fields(c.category).filter((k) => k !== "name" && k !== "description"),
  ].filter((k) => !isOmitted(k));
  return { l, v, isMissing, isOmitted, reference, dateStr, detailFields };
}

export function formatComplaintText(c, files) {
  const { l, v, isOmitted, reference, dateStr, detailFields } = prepareComplaintData(c);
  const divider = "----------------------------------------";

  const lines = [
    `${l("draft").toUpperCase()}  |  ${words("ref", c.language)}: ${reference}  |  ${dateStr}`,
    divider,
    "",
    l("to"),
    "",
    `${l("subject")} — ${l(c.category)}`,
    "",
    l("greeting"),
    l("intro"),
  ];

  if (!isOmitted("description")) {
    lines.push("", `${l("description")}:`, v("description"));
  }

  if (detailFields.length > 0) {
    lines.push("", divider, ...detailFields.map((k) => `${l(k)}: ${v(k)}`), divider);
  }

  if (files.length > 0) {
    lines.push("", `${words("listOfEvidence", c.language)}:`);
    files.forEach((file, index) => {
      lines.push(`${index + 1}. ${file.name}${file.note ? ` (${file.note})` : ""}`);
    });
  }

  lines.push("", l("request"), "", l("closing"));
  if (!isOmitted("name")) lines.push(v("name"));
  lines.push(dateStr);
  return lines.join("\n");
}

export function Draft({ c, files }) {
  const { l, v, isMissing, isOmitted, reference, dateStr, detailFields } =
    prepareComplaintData(c);
  return (
    <article className="portal-paper" lang={c.language}>
      <header className="paper-header">
        <span className="paper-badge">{l("draft")}</span>
        <div className="paper-meta">
          <span>
            {words("ref", c.language)}: <strong>{reference}</strong>
          </span>
          <span>{dateStr}</span>
        </div>
      </header>
      <p className="paper-to">{l("to")}</p>
      <div className="paper-subject">
        <h2>
          {l("subject")} — {l(c.category)}
        </h2>
      </div>
      <p>{l("greeting")}</p>
      <p>{l("intro")}</p>
      {!isOmitted("description") && (
        <section className="paper-narrative">
          <h3>{l("description")}</h3>
          <p data-missing={isMissing("description") || undefined}>
            {v("description")}
          </p>
        </section>
      )}
      {detailFields.length > 0 && (
        <dl className="paper-details">
          {detailFields.map((k) => (
            <div key={k}>
              <dt>{l(k)}</dt>
              <dd>{v(k)}</dd>
            </div>
          ))}
        </dl>
      )}
      {files.length > 0 && (
        <section className="evidence-list-in-report">
          <h3>{words("listOfEvidence", c.language)}</h3>
          <ol>
            {files.map((file) => (
              <li key={file.id}>
                <strong>{file.name}</strong>
                {file.note && <div className="evidence-note">{file.note}</div>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <p className="paper-request">{l("request")}</p>
      <footer className="paper-closing">
        <span>{l("closing")}</span>
        {!isOmitted("name") && <strong>{v("name")}</strong>}
        <span>{dateStr}</span>
      </footer>
    </article>
  );
}
function ReadinessCheck({ c, files, onEdit, t }) {
  const keysToCheck = [
    ...new Set([...fields(c.category).filter(isRequired), "name", "contact"]),
  ];
  const missing = keysToCheck.filter(
    (k) => !c.answers[k]?.trim() || special.includes(c.answers[k]),
  );
  const allReady = missing.length === 0 && files.length > 0;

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
          ({files.length > 0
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
        <>
          <p>
            {t(
              "Some helpful details are still missing:",
              "कुछ उपयोगी विवरण अभी भी अधूरे हैं:",
              "ਕੁਝ ਲਾਭਦਾਇਕ ਵੇਰਵੇ ਅਜੇ ਵੀ ਗੁੰਮ ਹਨ:",
            )}{" "}
            <strong>
              {missing.map((k) => label(k, c.language)).join(", ")}
            </strong>
          </p>
        </>
      )}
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
              href={"/complaints/" + encodeURIComponent(c.id) + "/evidence"}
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

function SubmissionGuide({ c, files, t }) {
  const checklistStorageKey = "cybersahay:filing:" + c.id;
  const ackStorageKey = "cybersahay:ack:" + c.id;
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
      "utrDetails",
      t(
        "Bank / UPI transaction IDs (UTR) and dates noted (if money was involved)",
        "बैंक / यूपीआई ट्रांज़ैक्शन आईडी (UTR) और तिथियाँ नोट की गईं (यदि पैसे शामिल थे)",
        "ਬੈਂਕ / ਯੂਪੀਆਈ ਟ੍ਰਾਂਜ਼ੈਕਸ਼ਨ ਆਈਡੀ (UTR) ਅਤੇ ਤਰੀਕਾਂ ਨੋਟ ਕੀਤੀਆਂ (ਜੇ ਪੈਸੇ ਸ਼ਾਮਲ ਸਨ)",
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
                href={"/api/complaints/" + encodeURIComponent(c.id) + "/evidence/" + encodeURIComponent(file.id)}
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

export default function Review({ id, preview = false }) {
  const router = useRouter();
  const url = "/api/complaints/" + encodeURIComponent(id);
  const { lang, t, w } = useText();
  const resource = useResource(url);
  const c = resource.data?.complaint;
  const [edit, setEdit] = useState(false),
    [answers, setAnswers] = useState({}),
    [category, setCategory] = useState("other"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [conflict, setConflict] = useState(false),
    [notice, setNotice] = useState(""),
    [copied, setCopied] = useState(false);
  const lastReply = c?.messages?.at(-1);
  const showQuestion = lastReply?.source && lastReply.language === c.language &&
    lastReply.field === nextField(c.category, c.answers);
  function start() {
    setAnswers({ ...c.answers });
    setCategory(c.category);
    setEdit(true);
    setNotice("");
  }
  async function save(e) {
    e.preventDefault();
    if (busy || conflict) return;
    setBusy(true);
    setError("");
    try {
      // Submit fields from the active category and the version being edited.
      const filtered = Object.fromEntries(
        fields(category).map((k) => [k, answers[k] || ""]),
      );
      const result = await api(url, "PATCH", {
        version: c.version,
        category,
        answers: filtered,
      });
      resource.setData({ ...resource.data, ...result });
      setEdit(false);
      setNotice("saved");
    } catch (err) {
      setError(err.message);
      if (err.status === 409) setConflict(true);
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
    if (!window.confirm(w("confirmDel"))) return;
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
    if (!c) return;
    setError("");
    try {
      await navigator.clipboard.writeText(
        formatComplaintText(c, resource.data?.files ?? []),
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
      // POST generates the PDF and records its status on the draft.
      const response = await fetch(url + "/generate", {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) throw Error((await response.json()).error || "offline");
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
        <p><small>{w(lastReply.source)}</small><br />{lastReply.text}</p>
      )}
      {!c && !resource.error && <p>{w("loading")}</p>}
      {c && (
        <>
          {!edit && (
            <div className="portal-actions portal-toolbar">
              <button
                className="portal-primary"
                onClick={download}
                disabled={busy || !c.answers.description}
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
              <Link className="portal-secondary" href={"/assistant?id=" + id}>
                {w("resume")}
              </Link>
              <Link className="portal-secondary" href={"/complaints/" + encodeURIComponent(id) + "/evidence"}>
                <Paperclip size={16} aria-hidden="true" />{w("manageEvidence")}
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
          {!edit && <Draft c={c} files={resource.data?.files ?? []} />}
          {!edit && (
            <>
              {!preview && <FeedSharing key={c.id + c.category} complaint={c} lang={lang} t={t} />}
              <ReadinessCheck
                c={c}
                files={resource.data?.files ?? []}
                onEdit={start}
                t={t}
              />
              <SubmissionGuide
                c={c}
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
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {categories.map((k) => (
                    <option key={k} value={k}>
                      {label(k, lang)}
                    </option>
                  ))}
                </select>
              </label>
              {fields(category).map((k) => (
                <label key={k} className="portal-field">
                  {label(k, c.language)}
                  <textarea
                    maxLength={4000}
                    rows={k === "description" ? 4 : 2}
                    placeholder={label("missing", c.language)}
                    value={
                      special.includes(answers[k])
                        ? label(answers[k], c.language)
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
          <Link className="portal-link" href="/help">
            {w("official")}
          </Link>
        </>
      )}
    </Workspace>
  );
}
