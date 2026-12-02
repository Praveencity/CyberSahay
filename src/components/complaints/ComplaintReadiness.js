"use client";

import Link from "next/link";
import { assistanceView } from "@/lib/complaints/assistance";
import { label } from "@/lib/complaints/workflow";

export default function ComplaintReadiness({ complaint, files, onEdit, w }) {
  const view = assistanceView(complaint, files);
  const issues = [...new Set([...view.conflicts.map(([field]) => field),
    ...(view.state.pending || []).filter((field) => view.fields.includes(field))])];
  const status = issues.length ? "workspaceClarify" : view.state.reviewed && view.ready
    ? "workspaceReviewed" : view.ready ? "workspaceReady" : "workspaceCollecting";

  return (
    <section className="portal-readiness" aria-labelledby="readiness-title">
      <h2 id="readiness-title">{w("draftReadiness")}</h2>
      <p><strong>{w(status)}</strong></p>
      {issues.length > 0 && <p>{issues.map((id) => label(id, complaint.language)).join(", ")}</p>}
      {view.importantMissing.length > 0 && <p><strong>{w("importantMissing")}</strong><br />
        {view.importantMissing.map((id) => label(id, complaint.language)).join(", ")}</p>}
      {view.importantMissing.length > 0 && <p>{w("reviewMissingHelp")}</p>}
      <p>{w(view.ready ? "workspaceDraftAvailable" : "workspaceDraftNeedsDescription")}</p>
      <p>{w("evidenceFiles")} ({files.length})</p>
      <div className="portal-actions">
        <button type="button" className="portal-secondary" onClick={onEdit}>{w("editIncident")}</button>
        <Link className="portal-link" href={"/complaints/" + encodeURIComponent(complaint.id) + "/evidence"}>
          {w("manageEvidence")}
        </Link>
      </div>
    </section>
  );
}
