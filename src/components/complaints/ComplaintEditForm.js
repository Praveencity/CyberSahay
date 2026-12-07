"use client";

import { useState } from "react";
import { useResource } from "@/hooks/useResource";
import { displayFact, documentLanguageFor, hasFact } from "@/lib/complaints/assistance";
import {
  categories,
  fieldsForComplaint,
  getRelatedCategories,
  label,
  NOT_APPLICABLE,
  SKIPPED,
  UNKNOWN,
} from "@/lib/complaints/workflow";

const special = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

// Controlled form for editing complaint category, related types, narrative, and structured fields.
export default function ComplaintEditForm({
  complaint,
  busy,
  conflict,
  lang,
  t,
  w,
  onSave,
  onCancel,
}) {
  const account = useResource("/api/account");
  const accountName = account.data?.user?.name;
  const [category, setCategory] = useState(complaint.category);
  const [relatedCategories, setRelatedCategories] = useState(() =>
    getRelatedCategories(complaint.answers, complaint.category),
  );
  const [confirmCategory, setConfirmCategory] = useState(
    Boolean(complaint.answers._assistance?.categoryConfirmed)
  );
  const currentNarrativeLang = complaint.answers._narrativeLanguage || complaint.language;
  const visibleNarrative =
    currentNarrativeLang === documentLanguageFor(complaint)
      ? complaint.answers._narrative || ""
      : "";
  const [narrative, setNarrative] = useState(visibleNarrative);
  const [answers, setAnswers] = useState(() => ({ ...complaint.answers }));
  const conflicts = complaint.answers._assistance?.conflicts || {};
  const pendingFields = new Set(complaint.answers._assistance?.pending || []);

  const editFields = fieldsForComplaint(category, relatedCategories);

  function toggleRelated(cat) {
    setRelatedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    // Submit only fields relevant to the currently selected complaint categories.
    const filteredAnswers = Object.fromEntries(
      editFields.filter((id) => answers[id] !== undefined).map((id) => [id, answers[id]]),
    );
    const cleanedRelated = relatedCategories.filter((cat) => cat !== category);
    const trimmedNarrative = narrative.trim();
    const narrativeChanged =
      trimmedNarrative !== visibleNarrative;
    // Clearing a custom narrative asks the server to regenerate it from the complaint details.
    const clearedNarrative = narrativeChanged && !trimmedNarrative;

    onSave({
      category,
      relatedCategories: cleanedRelated,
      answers: filteredAnswers,
      narrative: narrativeChanged && !clearedNarrative ? trimmedNarrative : undefined,
      regenerateNarrative: clearedNarrative || undefined,
      confirmCategory,
    });
  }

  return (
    <form className="portal-card portal-edit" onSubmit={handleSubmit}>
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

      <label>
        <input
          type="checkbox"
          checked={confirmCategory}
          onChange={(e) => setConfirmCategory(e.target.checked)}
        />{" "}
        {w("confirmCategory")}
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

      <div>
        <p>{w("complainantOptional")}</p>
        {accountName && (
          <button
            type="button"
            className="portal-secondary"
            disabled={busy || conflict}
            onClick={() => setAnswers({ ...answers, name: accountName })}
          >
            {w("useAccountName")}
          </button>
        )}
      </div>
      {editFields.map((k) => {
        const conflictCandidate = conflicts[k];
        const isPending = pendingFields.has(k);
        const resolvedValue = hasFact(answers[k]) ? displayFact(k, answers[k], complaint) : "";
        return (
          <div key={k} className="portal-field">
            <label htmlFor={"complaint-field-" + k}>{label(k, complaint.language)}</label>
            <textarea
              id={"complaint-field-" + k}
              maxLength={4000}
              rows={k === "description" ? 4 : 2}
              placeholder={special.includes(answers[k]) ? label(answers[k], complaint.language) : label("missing", complaint.language)}
              value={
                special.includes(answers[k])
                  ? ""
                  : answers[k] || ""
              }
              onChange={(e) => setAnswers({ ...answers, [k]: e.target.value })}
            />
            {resolvedValue && resolvedValue !== answers[k] && (
              <small className="portal-hint">{resolvedValue}</small>
            )}
            {conflictCandidate && (
              <small className="portal-hint">
                {w("confirmNewDetail")}: {conflictCandidate}{" "}
                <button
                  type="button"
                  className="portal-link"
                  onClick={() => setAnswers({ ...answers, [k]: conflictCandidate })}
                >
                  {w("confirmNewDetail")}
                </button>
              </small>
            )}
            {!conflictCandidate && isPending && (
              <small className="portal-hint">{w("uncertainDetail")}</small>
            )}
          </div>
        );
      })}

      <div className="portal-actions">
        <button className="portal-primary" disabled={busy || conflict}>
          {w(busy ? "saving" : "save")}
        </button>
        <button
          className="portal-secondary"
          type="button"
          disabled={busy}
          onClick={onCancel}
        >
          {w("cancel")}
        </button>
      </div>
    </form>
  );
}
