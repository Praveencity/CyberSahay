"use client";

import { useState } from "react";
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
  const [category, setCategory] = useState(complaint.category);
  const [relatedCategories, setRelatedCategories] = useState(() =>
    getRelatedCategories(complaint.answers, complaint.category),
  );
  const [narrative, setNarrative] = useState(complaint.answers._narrative || "");
  const [answers, setAnswers] = useState(() => ({ ...complaint.answers }));

  const editFields = fieldsForComplaint(category, relatedCategories);

  function toggleRelated(cat) {
    setRelatedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    const filteredAnswers = Object.fromEntries(
      editFields.map((fieldId) => [fieldId, answers[fieldId] || ""]),
    );
    const cleanedRelated = relatedCategories.filter((cat) => cat !== category);
    const trimmedNarrative = narrative.trim();
    const narrativeChanged =
      Boolean(trimmedNarrative) &&
      trimmedNarrative !== (complaint.answers._narrative || "");

    onSave({
      category,
      relatedCategories: cleanedRelated,
      answers: filteredAnswers,
      narrative: narrativeChanged ? trimmedNarrative : "",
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
            onChange={(e) => setAnswers({ ...answers, [k]: e.target.value })}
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
          onClick={onCancel}
        >
          {w("cancel")}
        </button>
      </div>
    </form>
  );
}
