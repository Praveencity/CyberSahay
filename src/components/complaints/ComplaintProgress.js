"use client";

import Link from "next/link";
import { X } from "lucide-react";
import {
  fieldsForComplaint,
  getRelatedCategories,
  isRequired,
  label,
  NOT_APPLICABLE,
  progress,
  SKIPPED,
  UNKNOWN,
} from "@/lib/complaints/workflow";

const special = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

// Modal drawer displaying category progress, collected vs missing fields, and preview shortcut.
export default function ComplaintProgress({
  dialogRef,
  currentComplaint,
  category,
  answers,
  language,
  onOpenPreview,
  w,
}) {
  const relatedCategories = getRelatedCategories(answers, category);
  const categoryFields = fieldsForComplaint(category, relatedCategories);
  const completionPercent = progress(category, answers);
  const hasAnswer = (key) => answers[key] && !special.includes(answers[key]);

  const sections = [
    ["collected", categoryFields.filter(hasAnswer)],
    ["missing", categoryFields.filter((key) => isRequired(key) && !hasAnswer(key))],
  ];

  return (
    <dialog
      ref={dialogRef}
      id="complaint-details"
      className="conversation-panel conversation-details"
      aria-labelledby="complaint-details-title"
    >
      <header className="conversation-panel-heading">
        <h2 id="complaint-details-title">{w("details")}</h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label={w("closePanel")}
        >
          <X size={21} aria-hidden="true" />
        </button>
      </header>

      <p>{w("category")}</p>
      <strong>{currentComplaint?.answers?.description ? label(category, language) : "—"}</strong>

      <div className="portal-meter">
        <label htmlFor="completion">
          {w("progress")} · {completionPercent}%
        </label>
        <progress id="completion" value={completionPercent} max="100" />
      </div>

      {sections.map(([heading, keys]) => (
        <div key={heading}>
          <h3>{w(heading)}</h3>
          <ul>
            {keys.map((k) => (
              <li key={k}>{label(k, language)}</li>
            ))}
          </ul>
          {!keys.length && <p>{w("none")}</p>}
        </div>
      ))}

      <div className="chat-preparation">
        <h3>{w("keepReady")}</h3>
        <p>{w("keepReadyBody")}</p>
      </div>

      {currentComplaint && (
        <div className="portal-actions">
          <Link
            className="portal-secondary"
            href={"/complaints/" + currentComplaint.id + "/evidence"}
          >
            {w("manageEvidence")}
          </Link>
          <button type="button" className="portal-secondary" onClick={onOpenPreview}>
            {w("preview")}
          </button>
        </div>
      )}
    </dialog>
  );
}
