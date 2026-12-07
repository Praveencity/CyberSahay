"use client";

import Link from "next/link";
import { assistanceView } from "@/lib/complaints/assistance";
import { label } from "@/lib/complaints/workflow";

function getReadinessStatusKey(issuesCount, view) {
  if (issuesCount > 0) {
    return "workspaceClarify";
  }
  if (view.state.reviewed && view.ready) {
    return "workspaceReviewed";
  }
  if (view.ready) {
    return "workspaceReady";
  }
  return "workspaceCollecting";
}

export default function ComplaintReadiness({ complaint, files, onEdit, w }) {
  const view = assistanceView(complaint, files);
  const pendingFields = (view.state.pending || []).filter((field) =>
    view.fields.includes(field)
  );
  // A field can be both pending and conflicting. Show it only once.
  const issues = [
    ...new Set([...view.conflicts.map(([field]) => field), ...pendingFields]),
  ];
  const statusKey = getReadinessStatusKey(issues.length, view);

  return (
    <section className="portal-readiness" aria-labelledby="readiness-title">
      <h2 id="readiness-title">{w("draftReadiness")}</h2>
      <p>
        <strong>{w(statusKey)}</strong>
      </p>

      {issues.length > 0 && (
        <p>{issues.map((id) => label(id, complaint.language)).join(", ")}</p>
      )}

      {view.importantMissing.length > 0 && (
        <>
          <p>
            <strong>{w("importantMissing")}</strong>
            <br />
            {view.importantMissing.map((id) => label(id, complaint.language)).join(", ")}
          </p>
          <p>{w("reviewMissingHelp")}</p>
        </>
      )}

      <p>{w(view.ready ? "workspaceDraftAvailable" : "workspaceDraftNeedsDescription")}</p>
      <p>
        {w("evidenceFiles")} ({files.length})
      </p>

      <div className="portal-actions">
        <button type="button" className="portal-secondary" onClick={onEdit}>
          {w("editIncident")}
        </button>
        <Link
          className="portal-link"
          href={`/complaints/${encodeURIComponent(complaint.id)}/evidence`}
        >
          {w("manageEvidence")}
        </Link>
      </div>
    </section>
  );
}
