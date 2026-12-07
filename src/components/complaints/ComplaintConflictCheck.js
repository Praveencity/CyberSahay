"use client";

import { AlertTriangle, Pencil } from "lucide-react";
import { detectConflicts } from "@/lib/complaints/document";
import { label } from "@/lib/complaints/workflow";

// Highlights detected date, amount, platform, or category contradictions before PDF download.
export default function ComplaintConflictCheck({
  complaint,
  onEdit,
  onApplyCategory,
  busy,
  t,
}) {
  const state = complaint.answers?._assistance;
  const savedConflicts = Object.entries(state?.conflicts || {}).map(([field, alternative]) => ({
    id: "saved-" + field,
    message: label(field, complaint.language) + " · " + [complaint.answers[field], alternative].filter(Boolean).join(" / "),
  }));
  // Drafts without an assistance stage also run the document conflict checks.
  const conflicts = state?.stage ? savedConflicts : [...savedConflicts, ...detectConflicts(complaint)];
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
