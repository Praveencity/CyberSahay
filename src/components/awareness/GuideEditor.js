"use client";

import { useState } from "react";
import Link from "next/link";
import { portalLanguages } from "@/config/languages";
import { guideCopy } from "@/config/awareness/languages";
import { guides } from "@/config/awareness";
import { useLanguage } from "../layout/LanguageProvider";
import { useResource } from "@/hooks/useResource";
import { api } from "@/lib/api";

// Guide editor screen for users with the EDITOR role.
// Lets the editor select a guide topic and language, then edit its public safety note.
export default function GuideEditor() {
  const { t, lang } = useLanguage();
  const [topic, setTopic] = useState(Object.keys(guides)[0]);
  const [language, setLanguage] = useState(lang);

  return (
    <main className="container editorial">
      <h1>{t("Guide editor", "मार्गदर्शिका संपादक", "ਗਾਈਡ ਸੰਪਾਦਕ")}</h1>
      <p>
        {t(
          "Publish a local safety note on a guide. Readers see it in the selected language.",
          "मार्गदर्शिका पर सुरक्षा नोट प्रकाशित करें। पाठक इसे चुनी गई भाषा में देखेंगे।",
          "ਗਾਈਡ ਉੱਤੇ ਸੁਰੱਖਿਆ ਨੋਟ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ। ਪਾਠਕ ਇਸਨੂੰ ਚੁਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਵੇਖਣਗੇ।",
        )}
      </p>

      <label className="field">
        {t("Guide", "मार्गदर्शिका", "ਗਾਈਡ")}
        <select value={topic} onChange={(e) => setTopic(e.target.value)}>
          {Object.keys(guides).map((slug) => (
            <option value={slug} key={slug}>
              {guideCopy(slug, lang)[0]}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        {t("Note language", "नोट की भाषा", "ਨੋਟ ਦੀ ਭਾਸ਼ਾ")}
        <select value={language} onChange={(e) => setLanguage(e.target.value)}>
          {Object.entries(portalLanguages).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>

      {/* Give each topic and language its own form state. */}
      <Note key={topic + language} topic={topic} language={language} />

      <Link href={"/awareness/" + topic}>
        {t("View guide", "मार्गदर्शिका देखें", "ਗਾਈਡ ਵੇਖੋ")}
      </Link>
    </main>
  );
}

// Form for loading and saving one safety note.
// Workflow:
// 1. Loads current note text + version via GET /api/editor?topic=...&language=...
// 2. On submit, sends PUT /api/editor with the edited text and version number.
function Note({ topic, language }) {
  const { t } = useLanguage();
  const resource = useResource("/api/editor?" + new URLSearchParams({ topic, language }));
  // Null means the editor is showing the saved note. An empty string is an edit that removes it.
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const data = await api("/api/editor", "PUT", {
        topic,
        language,
        version: resource.data.version,
        text: draft,
      });
      resource.setData(data);
      setDraft(null);
      setMessage(t("Published.", "प्रकाशित हुआ।", "ਪ੍ਰਕਾਸ਼ਿਤ ਹੋਇਆ।"));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <label className="field">
        {t("Public safety note", "सार्वजनिक सुरक्षा नोट", "ਜਨਤਕ ਸੁਰੱਖਿਆ ਨੋਟ")}
        <textarea
          rows="6"
          maxLength="2400"
          disabled={!resource.data || busy}
          value={draft ?? resource.data?.text ?? ""}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>

      <small>
        {t(
          "Publish an empty note to remove it from the guide.",
          "नोट हटाने के लिए खाली नोट प्रकाशित करें।",
          "ਨੋਟ ਹਟਾਉਣ ਲਈ ਖਾਲੀ ਨੋਟ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ।",
        )}
      </small>

      <div className="actions">
        <button className="btn" disabled={!resource.data || draft === null || busy}>
          {t("Publish note", "नोट प्रकाशित करें", "ਨੋਟ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ")}
        </button>
        <button
          className="btn secondary"
          type="button"
          disabled={busy}
          onClick={() => {
            resource.reload();
            setDraft(null);
            setMessage("");
          }}
        >
          {t("Reload saved note", "सहेजा नोट खोलें", "ਸੰਭਾਲਿਆ ਨੋਟ ਖੋਲ੍ਹੋ")}
        </button>
      </div>

      <p role="status">{resource.error || message}</p>
    </form>
  );
}
