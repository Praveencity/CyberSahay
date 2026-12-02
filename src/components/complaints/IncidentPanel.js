"use client";

import { useId, useState } from "react";
import { Check, ClipboardList, Clock3, FileText, Paperclip, ShieldCheck } from "lucide-react";
import { financialFraudHelpline } from "@/config/reporting";
import { useResource } from "@/hooks/useResource";
import { displayFact, hasFact, sortTimeline } from "@/lib/complaints/assistance";
import { normalizeDate } from "@/lib/complaints/formatting";
import { label } from "@/lib/complaints/workflow";

function TimelineForm({ event, disabled, onSave, onCancel, w }) {
  return (
    <form className="incident-edit" onSubmit={async (e) => {
      e.preventDefault();
      const fields = Object.fromEntries(new FormData(e.currentTarget));
      if (await onSave({ type: "timeline", id: event?.id, ...fields })) onCancel();
    }}>
      <label className="portal-field">{w("eventDescription")}
        <textarea name="description" required maxLength={600} defaultValue={event?.description} />
      </label>
      <label className="portal-field">{w("eventDate")}
        <input name="date" maxLength={100} defaultValue={event?.date} />
      </label>
      <label className="portal-field">{w("eventTime")}
        <input name="time" maxLength={100} defaultValue={event?.time} />
      </label>
      <div className="portal-actions">
        <button className="portal-primary" disabled={disabled}>{w("save")}</button>
        <button type="button" className="portal-secondary" onClick={onCancel}>{w("cancel")}</button>
      </div>
    </form>
  );
}

const tabs = [
  ["overview", "overview", ClipboardList],
  ["actions", "actions", ShieldCheck],
  ["evidence", "evidenceTab", Paperclip],
  ["timeline", "timelineTab", Clock3],
];

function ComplainantDetails({ complaint, onSave, disabled, w }) {
  const account = useResource("/api/account");
  const accountName = account.data?.user?.name || "";
  const { answers = {}, language } = complaint;
  const [name, setName] = useState(answers.name || "");
  const [contact, setContact] = useState(answers.contact || "");
  const [authority, setAuthority] = useState(answers.authority || "");
  const [savedNotice, setSavedNotice] = useState(false);

  async function submitDetails(e) {
    e.preventDefault();
    setSavedNotice(false);
    if (await onSave({ answers: { name: name.trim(), contact: contact.trim(), authority: authority.trim() } })) {
      setSavedNotice(true);
    }
  }

  return (
    <details className="incident-more">
      <summary>{w("complainantSection")}</summary>
      <form className="incident-edit" onSubmit={submitDetails}>
        <p className="incident-secondary">{w("complainantOptional")}</p>
        {accountName && (
          <button type="button" className="portal-secondary" disabled={disabled}
            onClick={() => { setName(accountName); setSavedNotice(false); }}>
            {w("useAccountName")}
          </button>
        )}
        <label className="portal-field">
          {label("name", language)}
          <input value={name} maxLength={200} disabled={disabled}
            onChange={(e) => { setName(e.target.value); setSavedNotice(false); }} />
        </label>
        <label className="portal-field">
          {label("contact", language)}
          <input value={contact} maxLength={300} disabled={disabled}
            onChange={(e) => { setContact(e.target.value); setSavedNotice(false); }} />
        </label>
        <label className="portal-field">
          {label("authority", language)}
          <input value={authority} maxLength={300} disabled={disabled}
            onChange={(e) => { setAuthority(e.target.value); setSavedNotice(false); }} />
        </label>
        <div className="portal-actions">
          <button className="portal-secondary" disabled={disabled}>{w("save")}</button>
        </div>
        {savedNotice && <p role="status">{w("saved")}</p>}
      </form>
    </details>
  );
}

function PreparationSteps({ complaint, view, issuesCount, w }) {
  const hasDescription = hasFact(complaint?.answers?.description);
  const detailsDone = Boolean(view?.ready && view.importantMissing.length === 0 && issuesCount === 0);
  const reviewed = Boolean(view?.state?.reviewed || complaint?.status === "DOCUMENT_GENERATED");
  const downloaded = complaint?.status === "DOCUMENT_GENERATED";
  const stages = [
    ["describeStep", hasDescription, !hasDescription],
    ["collectStep", detailsDone, hasDescription && !detailsDone],
    ["reviewStep", reviewed, Boolean(view?.ready && !reviewed)],
    ["downloadStep", downloaded, Boolean(reviewed && !downloaded)],
  ];
  return (
    <section className="incident-progress" aria-label={w("draftFlow")}>
      <ol>
        {stages.map(([key, complete, active], idx) => (
          <li key={key} data-state={complete ? "done" : active ? "active" : "pending"}>
            <span className="incident-step-dot" aria-hidden="true">
              {complete ? <Check size={12} strokeWidth={2.5} /> : idx + 1}
            </span>
            <span>{w(key)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function IncidentOverview({ complaint, view, onSave, onPreview, complaintHref, disabled, w }) {
  const { category, language, answers } = complaint;
  const uncertain = (view.state.pending || []).filter((field) => view.fields.includes(field) && !view.state.conflicts?.[field]);
  const issues = [...view.conflicts, ...uncertain.map((field) => [field, ""])];
  const readiness = issues.length ? "workspaceClarify" : view.state.reviewed && view.ready
    ? "workspaceReviewed" : view.ready ? "workspaceReady" : "workspaceCollecting";
  const analyzed = view.ready || category !== "other" || view.related.length > 0 ||
    view.confirmed.length > 0 || issues.length > 0 || view.state.categoryConfirmed;
  const summaryFields = view.confirmed.filter((field) => !["description", "name", "contact", "actions", "evidence"].includes(field));

  if (!analyzed) return (
    <>
      <p className="incident-empty">{w("incidentEmptyOverview")}</p>
      <a className="portal-link" href={complaintHref + "?edit=1"}>{w("editIncident")}</a>
    </>
  );

  return (
    <>
      <PreparationSteps complaint={complaint} view={view} issuesCount={issues.length} w={w} />
      {(category !== "other" || view.state.categoryConfirmed) && <div className="incident-category">
        <small>{w(view.state.categoryConfirmed ? "confirmedCategory" : "suggestedCategory")}</small>
        <h3>{label(category, language)}</h3>
      </div>}
      {view.related.length > 0 && <p className="incident-secondary">
        {w("relatedIncidentTypes")} {view.related.map((id) => label(id, language)).join(", ")}
      </p>}
      {summaryFields.length > 0 && <dl className="incident-facts">
        {summaryFields.slice(0, 6).map((field) => (
          <div key={field}><dt>{label(field, language)}</dt><dd>{displayFact(field, answers[field], complaint)}</dd></div>
        ))}
      </dl>}
      {(view.confirmed.includes("description") || summaryFields.length > 6) && <details className="incident-more">
        <summary>{w("moreIncidentDetails")}</summary>
        {view.confirmed.includes("description") && <p>{answers.description}</p>}
        {summaryFields.length > 6 && <dl className="incident-facts">
          {summaryFields.slice(6).map((field) => <div key={field}>
            <dt>{label(field, language)}</dt><dd>{displayFact(field, answers[field], complaint)}</dd>
          </div>)}
        </dl>}
      </details>}
      {issues.length > 0 && <section>
        <h3>{w("workspaceClarify")}</h3>
        <ul className="incident-issues">
          {issues.map(([field, candidate]) => (
            <li key={field}>
              <strong>{label(field, language)}</strong>
              <p>{[answers[field], candidate].filter(Boolean).join(" / ")}</p>
              <div className="portal-actions">
                <button type="button" className="portal-secondary" disabled={disabled}
                  onClick={() => onSave({ confirmField: field })}>{w("confirmSavedDetail")}</button>
                {candidate && <button type="button" className="portal-secondary" disabled={disabled}
                  onClick={() => onSave({ confirmField: field, useCandidate: true })}>{w("confirmNewDetail")}</button>}
              </div>
            </li>
          ))}
        </ul>
      </section>}
      {view.ready && view.importantMissing.length > 0 && <section>
        <h3>{w("importantMissing")}</h3>
        <p className="incident-secondary">{view.importantMissing.slice(0, 5).map((field) => label(field, language)).join(", ")}</p>
        {view.importantMissing.length > 5 && <details className="incident-more">
          <summary>{w("moreMissingDetails")}</summary>
          <p className="incident-secondary">{view.importantMissing.slice(5).map((field) => label(field, language)).join(", ")}</p>
        </details>}
      </section>}
      {view.ready && view.optionalMissing.length > 0 && <details className="incident-more">
        <summary>{w("optionalMissing")}</summary>
        <p className="incident-secondary">{view.optionalMissing.map((field) => label(field, language)).join(", ")}</p>
      </details>}
      {view.ready && <ComplainantDetails key={complaint.version ?? 0} complaint={complaint} onSave={onSave} disabled={disabled} w={w} />}
      {view.ready && <section className="incident-draft">
        <h3>{w("draftReadiness")}</h3>
        <p>{w(readiness)}</p>
        <div className="portal-actions">
          <button type="button" className="portal-primary" onClick={onPreview}>
            <FileText size={16} aria-hidden="true" />{w("preview")}
          </button>
          <a className="portal-secondary" href={"/api" + complaintHref + "/pdf"}>{w("pdf")}</a>
        </div>
      </section>}
      <a className="portal-link" href={complaintHref + "?edit=1"}>{w("editIncident")}</a>
    </>
  );
}

function IncidentActions({ actions, language, onSave, disabled, w }) {
  if (!actions.length) return <p className="incident-empty">{w("emptyActions")}</p>;
  const groups = [
    ["priorityUrgent", actions.filter((action) => action.priority === "urgent" && !action.completed)],
    ["actionPlan", actions.filter((action) => action.priority !== "urgent" || action.completed)],
  ];

  return groups.map(([key, rows]) => rows.length > 0 && (
    <section key={key} className={key === "priorityUrgent" ? "incident-urgent-group" : undefined}>
      <h3>{w(key)}</h3>
      <ul className="incident-actions">
        {rows.map((action) => (
          <li key={action.id}>
            <label>
              <input type="checkbox" checked={action.completed} disabled={disabled}
                onChange={(e) => onSave({ type: "action", id: action.id, completed: e.target.checked })} />
              <span><strong>{action.id === "danger" ? w("personalSafety") : label(action.id, language)}</strong>
                <span>{action.description || w("danger")}</span>
              </span>
            </label>
            {action.id === "payment" && <a href={"tel:" + financialFraudHelpline}>{w("callFinancialHelpline")}</a>}
          </li>
        ))}
      </ul>
    </section>
  ));
}

function IncidentEvidence({ complaint, complaintHref, files, view, onSave, disabled, w }) {
  return (
    <>
      <a className="portal-primary" href={complaintHref + "/evidence"}><Paperclip size={16} aria-hidden="true" />{w("uploadEvidence")}</a>
      <p className="incident-secondary">{w("safeEvidence")}</p>
      {view.confirmed.includes("evidence") && <section><h3>{w("evidenceMentioned")}</h3><p>{complaint.answers.evidence}</p></section>}
      {files.length > 0 && <section>
        <h3>{w("evidenceFiles")} ({files.length})</h3>
        <ul className="incident-files">
          {files.map((file) => <li key={file.id}>
            <a href={"/api" + complaintHref + "/evidence/" + encodeURIComponent(file.id)}>
              <Paperclip size={15} aria-hidden="true" /><span>{file.name}</span>
            </a>
            {Number.isFinite(file.size) && <small>{new Intl.NumberFormat().format(Math.max(1, Math.ceil(file.size / 1024)))} KB</small>}
          </li>)}
        </ul>
      </section>}
      {!view.evidence.length && !files.length && !view.confirmed.includes("evidence") && <p className="incident-empty">{w("incidentEmptyEvidence")}</p>}
      {view.evidence.length > 0 && <section>
        <h3>{w("evidenceChecklist")}</h3>
        <ul className="incident-evidence">
          {view.evidence.map((item) => {
            const status = view.state.evidence?.[item.id]?.status || "notProvided";
            function save(value, fileId) {
              return onSave({ type: "evidence", id: item.id, status: value, fileId });
            }
            return (
              <li key={item.id}>
                <details>
                  <summary>
                    <span>{item.title}</span>
                    <small className="incident-status">{w(item.file ? "evidence_uploaded" : status === "notProvided" ? "evidenceSuggested" : "evidence_" + status)}</small>
                  </summary>
                  <label className="portal-field">
                    {w("evidenceStatus")}
                    <select value={status} disabled={disabled} onChange={(e) => save(e.target.value, item.file?.id)}>
                      {["notProvided", "available", "unavailable", "optional"].map((id) => (
                        <option key={id} value={id}>{w("evidence_" + id)}</option>
                      ))}
                    </select>
                  </label>
                  {files.length > 0 && <label className="portal-field">{w("linkEvidence")}
                    <select value={item.file?.id || ""} disabled={disabled} onChange={(e) => save(status, e.target.value)}>
                      <option value="">{w("noLinkedFile")}</option>
                      {files.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                    </select>
                  </label>}
                </details>
              </li>
            );
          })}
        </ul>
      </section>}
    </>
  );
}

function IncidentTimeline({ events, language, onSave, disabled, w }) {
  const [editing, setEditing] = useState(null);
  return (
    <>
      {!events.length && <p className="incident-empty">{w("incidentEmptyTimeline")}</p>}
      {events.length > 0 && <ol className="incident-events">
        {events.map((event) => (
          <li key={event.id}>
            <strong>{[normalizeDate(event.date, event.anchor, language, event.past), event.time].filter(Boolean).join(" · ") || w("dateUnknown")}</strong>
            <p>{event.description}</p>
            <div className="portal-actions">
              <button type="button" className="portal-secondary" disabled={disabled} onClick={() => setEditing(event.id)}>{w("edit")}</button>
              <button type="button" className="portal-secondary" disabled={disabled} onClick={() => onSave({ type: "timeline", id: event.id, remove: true })}>{w("removeEvent")}</button>
            </div>
            {editing === event.id && <TimelineForm event={event} disabled={disabled} onSave={onSave} onCancel={() => setEditing(null)} w={w} />}
          </li>
        ))}
      </ol>}
      {editing === "new"
        ? <TimelineForm disabled={disabled} onSave={onSave} onCancel={() => setEditing(null)} w={w} />
        : <button type="button" className="portal-secondary" disabled={disabled} onClick={() => setEditing("new")}>{w("addEvent")}</button>}
    </>
  );
}

export default function IncidentPanel({ complaint, view, files, tab, onTab, onSave, onPreview, disabled, w }) {
  const id = useId();
  const complaintHref = complaint ? "/complaints/" + encodeURIComponent(complaint.id) : "";

  function navigateTabs(e, index) {
    let next;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    onTab(tabs[next][0]);
    e.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next].focus();
  }

  const language = complaint?.language;
  const urgent = view?.actions.some(({ priority, completed }) => priority === "urgent" && !completed);
  const hasEvidenceContext = Boolean(view && (view.ready || (complaint.category !== "other" && view.state.stage) ||
    Object.keys(view.state.evidence || {}).length || files.length));
  const activeContent = {
    overview: complaint ? <IncidentOverview {...{ complaint, view, onSave, onPreview, complaintHref, disabled, w }} />
      : <p className="incident-empty">{w("incidentEmptyOverview")}</p>,
    actions: <IncidentActions {...{ language, onSave, disabled, w }} actions={view?.actions || []} />,
    evidence: hasEvidenceContext ? <IncidentEvidence {...{ complaint, complaintHref, files, view, onSave, disabled, w }} />
      : <><p className="incident-empty">{w("incidentEmptyEvidence")}</p>
        {complaint && <a className="portal-primary" href={complaintHref + "/evidence"}>{w("uploadEvidence")}</a>}</>,
    timeline: complaint ? <IncidentTimeline {...{ language, onSave, disabled, w }} events={sortTimeline(view.state.timeline || [])} />
      : <p className="incident-empty">{w("incidentEmptyTimeline")}</p>,
  };

  return (
    <>
      <div className="incident-tabs" role="tablist" aria-label={w("details")}>
        {tabs.map(([key, title, Icon], index) => (
          <button key={key} type="button" role="tab" id={id + "-" + key}
            aria-controls={id + "-panel-" + key} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1}
            onClick={() => onTab(key)} onKeyDown={(e) => navigateTabs(e, index)}>
            <Icon size={14} aria-hidden="true" />
            {w(title)}
            {key === "actions" && urgent && <span className="urgent-tab-dot"><span className="sr-only">{w("priorityUrgent")}</span></span>}
          </button>
        ))}
      </div>
      {tabs.map(([key]) => (
        <div key={key} className="incident-tab-content" role="tabpanel" id={id + "-panel-" + key}
          aria-labelledby={id + "-" + key} tabIndex={0} hidden={tab !== key}>
          {tab === key && activeContent[key]}
        </div>
      ))}
    </>
  );
}
