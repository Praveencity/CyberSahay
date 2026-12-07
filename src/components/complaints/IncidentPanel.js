"use client";

import { useId, useState } from "react";
import { Check, ClipboardList, Clock3, FileText, Paperclip, ShieldCheck } from "lucide-react";
import { financialFraudHelpline } from "@/config/reporting";
import { useResource } from "@/hooks/useResource";
import { displayFact, hasFact, sortTimeline } from "@/lib/complaints/assistance";
import { normalizeDate } from "@/lib/complaints/formatting";
import { label } from "@/lib/complaints/workflow";

const TABS = [
  ["overview", "overview", ClipboardList],
  ["actions", "actions", ShieldCheck],
  ["evidence", "evidenceTab", Paperclip],
  ["timeline", "timelineTab", Clock3],
];

const SUMMARY_EXCLUDED_FIELDS = ["description", "name", "contact", "actions", "evidence"];

function getReadinessKey(issuesCount, view) {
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

function getEvidenceStatusKey(item, status) {
  if (item.file) {
    return "evidence_uploaded";
  }
  if (status === "notProvided") {
    return "evidenceSuggested";
  }
  return `evidence_${status}`;
}

function TimelineForm({ event, disabled, onSave, onCancel, w }) {
  async function handleSubmit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const saved = await onSave({ type: "timeline", id: event?.id, ...fields });
    if (saved) {
      onCancel();
    }
  }

  return (
    <form className="incident-edit" onSubmit={handleSubmit}>
      <label className="portal-field">
        {w("eventDescription")}
        <textarea name="description" required maxLength={600} defaultValue={event?.description} />
      </label>

      <label className="portal-field">
        {w("eventDate")}
        <input name="date" maxLength={100} defaultValue={event?.date} />
      </label>

      <label className="portal-field">
        {w("eventTime")}
        <input name="time" maxLength={100} defaultValue={event?.time} />
      </label>

      <div className="portal-actions">
        <button className="portal-primary" disabled={disabled}>
          {w("save")}
        </button>
        <button type="button" className="portal-secondary" onClick={onCancel}>
          {w("cancel")}
        </button>
      </div>
    </form>
  );
}

function ComplainantDetails({ complaint, onSave, disabled, w }) {
  const account = useResource("/api/account");
  const accountName = account.data?.user?.name || "";
  const { answers = {}, language } = complaint;

  const [name, setName] = useState(answers.name || "");
  const [contact, setContact] = useState(answers.contact || "");
  const [authority, setAuthority] = useState(answers.authority || "");
  const [savedNotice, setSavedNotice] = useState(false);

  async function handleSubmitDetails(e) {
    e.preventDefault();
    setSavedNotice(false);
    const saved = await onSave({
      answers: {
        name: name.trim(),
        contact: contact.trim(),
        authority: authority.trim(),
      },
    });
    if (saved) {
      setSavedNotice(true);
    }
  }

  return (
    <details className="incident-more">
      <summary>{w("complainantSection")}</summary>
      <form className="incident-edit" onSubmit={handleSubmitDetails}>
        <p className="incident-secondary">{w("complainantOptional")}</p>

        {accountName && (
          <button
            type="button"
            className="portal-secondary"
            disabled={disabled}
            onClick={() => {
              setName(accountName);
              setSavedNotice(false);
            }}
          >
            {w("useAccountName")}
          </button>
        )}

        <label className="portal-field">
          {label("name", language)}
          <input
            value={name}
            maxLength={200}
            disabled={disabled}
            onChange={(e) => {
              setName(e.target.value);
              setSavedNotice(false);
            }}
          />
        </label>

        <label className="portal-field">
          {label("contact", language)}
          <input
            value={contact}
            maxLength={300}
            disabled={disabled}
            onChange={(e) => {
              setContact(e.target.value);
              setSavedNotice(false);
            }}
          />
        </label>

        <label className="portal-field">
          {label("authority", language)}
          <input
            value={authority}
            maxLength={300}
            disabled={disabled}
            onChange={(e) => {
              setAuthority(e.target.value);
              setSavedNotice(false);
            }}
          />
        </label>

        <div className="portal-actions">
          <button className="portal-secondary" disabled={disabled}>
            {w("save")}
          </button>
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
        {stages.map(([key, isComplete, isActive], idx) => {
          let stepState = "pending";
          if (isComplete) {
            stepState = "done";
          } else if (isActive) {
            stepState = "active";
          }

          return (
            <li key={key} data-state={stepState}>
              <span className="incident-step-dot" aria-hidden="true">
                {isComplete ? <Check size={12} strokeWidth={2.5} /> : idx + 1}
              </span>
              <span>{w(key)}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function IncidentOverview({ complaint, view, onSave, onPreview, complaintHref, disabled, w }) {
  const { category, language, answers } = complaint;
  const uncertainFields = (view.state.pending || []).filter(
    (field) => view.fields.includes(field) && !view.state.conflicts?.[field]
  );
  const issues = [...view.conflicts, ...uncertainFields.map((field) => [field, ""])];
  const readinessKey = getReadinessKey(issues.length, view);

  const isAnalyzed =
    view.ready ||
    category !== "other" ||
    view.related.length > 0 ||
    view.confirmed.length > 0 ||
    issues.length > 0 ||
    view.state.categoryConfirmed;

  const summaryFields = view.confirmed.filter((field) => !SUMMARY_EXCLUDED_FIELDS.includes(field));

  if (!isAnalyzed) {
    return (
      <>
        <p className="incident-empty">{w("incidentEmptyOverview")}</p>
        <a className="portal-link" href={`${complaintHref}?edit=1`}>
          {w("editIncident")}
        </a>
      </>
    );
  }

  return (
    <>
      <PreparationSteps complaint={complaint} view={view} issuesCount={issues.length} w={w} />

      {(category !== "other" || view.state.categoryConfirmed) && (
        <div className="incident-category">
          <small>{w(view.state.categoryConfirmed ? "confirmedCategory" : "suggestedCategory")}</small>
          <h3>{label(category, language)}</h3>
        </div>
      )}

      {view.related.length > 0 && (
        <p className="incident-secondary">
          {w("relatedIncidentTypes")} {view.related.map((id) => label(id, language)).join(", ")}
        </p>
      )}

      {summaryFields.length > 0 && (
        <dl className="incident-facts">
          {summaryFields.slice(0, 6).map((field) => (
            <div key={field}>
              <dt>{label(field, language)}</dt>
              <dd>{displayFact(field, answers[field], complaint)}</dd>
            </div>
          ))}
        </dl>
      )}

      {(view.confirmed.includes("description") || summaryFields.length > 6) && (
        <details className="incident-more">
          <summary>{w("moreIncidentDetails")}</summary>
          {view.confirmed.includes("description") && <p>{answers.description}</p>}
          {summaryFields.length > 6 && (
            <dl className="incident-facts">
              {summaryFields.slice(6).map((field) => (
                <div key={field}>
                  <dt>{label(field, language)}</dt>
                  <dd>{displayFact(field, answers[field], complaint)}</dd>
                </div>
              ))}
            </dl>
          )}
        </details>
      )}

      {issues.length > 0 && (
        <section>
          <h3>{w("workspaceClarify")}</h3>
          <ul className="incident-issues">
            {issues.map(([field, candidate]) => (
              <li key={field}>
                <strong>{label(field, language)}</strong>
                <p>{[answers[field], candidate].filter(Boolean).join(" / ")}</p>
                <div className="portal-actions">
                  <button
                    type="button"
                    className="portal-secondary"
                    disabled={disabled}
                    onClick={() => onSave({ confirmField: field })}
                  >
                    {w("confirmSavedDetail")}
                  </button>
                  {candidate && (
                    <button
                      type="button"
                      className="portal-secondary"
                      disabled={disabled}
                      onClick={() => onSave({ confirmField: field, useCandidate: true })}
                    >
                      {w("confirmNewDetail")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {view.ready && view.importantMissing.length > 0 && (
        <section>
          <h3>{w("importantMissing")}</h3>
          <p className="incident-secondary">
            {view.importantMissing.slice(0, 5).map((field) => label(field, language)).join(", ")}
          </p>
          {view.importantMissing.length > 5 && (
            <details className="incident-more">
              <summary>{w("moreMissingDetails")}</summary>
              <p className="incident-secondary">
                {view.importantMissing.slice(5).map((field) => label(field, language)).join(", ")}
              </p>
            </details>
          )}
        </section>
      )}

      {view.ready && view.optionalMissing.length > 0 && (
        <details className="incident-more">
          <summary>{w("optionalMissing")}</summary>
          <p className="incident-secondary">
            {view.optionalMissing.map((field) => label(field, language)).join(", ")}
          </p>
        </details>
      )}

      {view.ready && (
        <ComplainantDetails
          key={complaint.version ?? 0}
          complaint={complaint}
          onSave={onSave}
          disabled={disabled}
          w={w}
        />
      )}

      {view.ready && (
        <section className="incident-draft">
          <h3>{w("draftReadiness")}</h3>
          <p>{w(readinessKey)}</p>
          <div className="portal-actions">
            <button type="button" className="portal-primary" onClick={onPreview}>
              <FileText size={16} aria-hidden="true" />
              {w("preview")}
            </button>
            <a className="portal-secondary" href={`/api${complaintHref}/pdf`}>
              {w("pdf")}
            </a>
          </div>
        </section>
      )}

      <a className="portal-link" href={`${complaintHref}?edit=1`}>
        {w("editIncident")}
      </a>
    </>
  );
}

function IncidentActions({ actions, language, onSave, disabled, w }) {
  if (actions.length === 0) {
    return <p className="incident-empty">{w("emptyActions")}</p>;
  }

  const urgentRows = actions.filter((action) => action.priority === "urgent" && !action.completed);
  const regularRows = actions.filter((action) => action.priority !== "urgent" || action.completed);
  const groups = [
    ["priorityUrgent", urgentRows],
    ["actionPlan", regularRows],
  ];

  return groups.map(
    ([groupKey, rows]) =>
      rows.length > 0 && (
        <section
          key={groupKey}
          className={groupKey === "priorityUrgent" ? "incident-urgent-group" : undefined}
        >
          <h3>{w(groupKey)}</h3>
          <ul className="incident-actions">
            {rows.map((action) => (
              <li key={action.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={action.completed}
                    disabled={disabled}
                    onChange={(e) =>
                      onSave({ type: "action", id: action.id, completed: e.target.checked })
                    }
                  />
                  <span>
                    <strong>
                      {action.id === "danger" ? w("personalSafety") : label(action.id, language)}
                    </strong>
                    <span>{action.description || w("danger")}</span>
                  </span>
                </label>
                {action.id === "payment" && (
                  <a href={`tel:${financialFraudHelpline}`}>{w("callFinancialHelpline")}</a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )
  );
}

function IncidentEvidence({ complaint, complaintHref, files, view, onSave, disabled, w }) {
  const hasNoEvidence = !view.evidence.length && !files.length && !view.confirmed.includes("evidence");

  return (
    <>
      <a className="portal-primary" href={`${complaintHref}/evidence`}>
        <Paperclip size={16} aria-hidden="true" />
        {w("uploadEvidence")}
      </a>
      <p className="incident-secondary">{w("safeEvidence")}</p>

      {view.confirmed.includes("evidence") && (
        <section>
          <h3>{w("evidenceMentioned")}</h3>
          <p>{complaint.answers.evidence}</p>
        </section>
      )}

      {files.length > 0 && (
        <section>
          <h3>
            {w("evidenceFiles")} ({files.length})
          </h3>
          <ul className="incident-files">
            {files.map((file) => (
              <li key={file.id}>
                <a href={`/api${complaintHref}/evidence/${encodeURIComponent(file.id)}`}>
                  <Paperclip size={15} aria-hidden="true" />
                  <span>{file.name}</span>
                </a>
                {Number.isFinite(file.size) && (
                  <small>
                    {new Intl.NumberFormat().format(Math.max(1, Math.ceil(file.size / 1024)))} KB
                  </small>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {hasNoEvidence && <p className="incident-empty">{w("incidentEmptyEvidence")}</p>}

      {view.evidence.length > 0 && (
        <section>
          <h3>{w("evidenceChecklist")}</h3>
          <ul className="incident-evidence">
            {view.evidence.map((item) => {
              const status = view.state.evidence?.[item.id]?.status || "notProvided";
              const statusKey = getEvidenceStatusKey(item, status);

              function saveEvidenceStatus(nextStatus, fileId) {
                return onSave({
                  type: "evidence",
                  id: item.id,
                  status: nextStatus,
                  fileId,
                });
              }

              return (
                <li key={item.id}>
                  <details>
                    <summary>
                      <span>{item.title}</span>
                      <small className="incident-status">{w(statusKey)}</small>
                    </summary>

                    <label className="portal-field">
                      {w("evidenceStatus")}
                      <select
                        value={status}
                        disabled={disabled}
                        onChange={(e) => saveEvidenceStatus(e.target.value, item.file?.id)}
                      >
                        {["notProvided", "available", "unavailable", "optional"].map((id) => (
                          <option key={id} value={id}>
                            {w(`evidence_${id}`)}
                          </option>
                        ))}
                      </select>
                    </label>

                    {files.length > 0 && (
                      <label className="portal-field">
                        {w("linkEvidence")}
                        <select
                          value={item.file?.id || ""}
                          disabled={disabled}
                          onChange={(e) => saveEvidenceStatus(status, e.target.value)}
                        >
                          <option value="">{w("noLinkedFile")}</option>
                          {files.map(({ id, name }) => (
                            <option key={id} value={id}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function IncidentTimeline({ events, language, onSave, disabled, w }) {
  const [editingId, setEditingId] = useState(null);

  return (
    <>
      {events.length === 0 && <p className="incident-empty">{w("incidentEmptyTimeline")}</p>}

      {events.length > 0 && (
        <ol className="incident-events">
          {events.map((event) => {
            const eventDate = normalizeDate(event.date, event.anchor, language, event.past);
            const heading = [eventDate, event.time].filter(Boolean).join(" · ") || w("dateUnknown");

            return (
              <li key={event.id}>
                <strong>{heading}</strong>
                <p>{event.description}</p>
                <div className="portal-actions">
                  <button
                    type="button"
                    className="portal-secondary"
                    disabled={disabled}
                    onClick={() => setEditingId(event.id)}
                  >
                    {w("edit")}
                  </button>
                  <button
                    type="button"
                    className="portal-secondary"
                    disabled={disabled}
                    onClick={() => onSave({ type: "timeline", id: event.id, remove: true })}
                  >
                    {w("removeEvent")}
                  </button>
                </div>

                {editingId === event.id && (
                  <TimelineForm
                    event={event}
                    disabled={disabled}
                    onSave={onSave}
                    onCancel={() => setEditingId(null)}
                    w={w}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}

      {editingId === "new" ? (
        <TimelineForm
          disabled={disabled}
          onSave={onSave}
          onCancel={() => setEditingId(null)}
          w={w}
        />
      ) : (
        <button
          type="button"
          className="portal-secondary"
          disabled={disabled}
          onClick={() => setEditingId("new")}
        >
          {w("addEvent")}
        </button>
      )}
    </>
  );
}

export default function IncidentPanel({
  complaint,
  view,
  files,
  tab,
  onTab,
  onSave,
  onPreview,
  disabled,
  w,
}) {
  const panelId = useId();
  const complaintHref = complaint ? `/complaints/${encodeURIComponent(complaint.id)}` : "";

  // Keep the active tab and keyboard focus in sync when navigating the tab list.
  function handleTabKeyDown(e, index) {
    let nextIndex = null;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index + TABS.length - 1) % TABS.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = TABS.length - 1;
    } else {
      return;
    }

    e.preventDefault();
    onTab(TABS[nextIndex][0]);
    e.currentTarget.parentElement.querySelectorAll('[role="tab"]')[nextIndex].focus();
  }

  const language = complaint?.language;
  const hasUrgentAction = view?.actions.some(
    ({ priority, completed }) => priority === "urgent" && !completed
  );
  const hasEvidenceContext = Boolean(
    view &&
      (view.ready ||
        (complaint.category !== "other" && view.state.stage) ||
        Object.keys(view.state.evidence || {}).length > 0 ||
        files.length > 0)
  );

  const activeContent = {
    overview: complaint ? (
      <IncidentOverview
        complaint={complaint}
        view={view}
        onSave={onSave}
        onPreview={onPreview}
        complaintHref={complaintHref}
        disabled={disabled}
        w={w}
      />
    ) : (
      <p className="incident-empty">{w("incidentEmptyOverview")}</p>
    ),
    actions: (
      <IncidentActions
        language={language}
        onSave={onSave}
        disabled={disabled}
        w={w}
        actions={view?.actions || []}
      />
    ),
    evidence: hasEvidenceContext ? (
      <IncidentEvidence
        complaint={complaint}
        complaintHref={complaintHref}
        files={files}
        view={view}
        onSave={onSave}
        disabled={disabled}
        w={w}
      />
    ) : (
      <>
        <p className="incident-empty">{w("incidentEmptyEvidence")}</p>
        {complaint && (
          <a className="portal-primary" href={`${complaintHref}/evidence`}>
            {w("uploadEvidence")}
          </a>
        )}
      </>
    ),
    timeline: complaint ? (
      <IncidentTimeline
        language={language}
        onSave={onSave}
        disabled={disabled}
        w={w}
        events={sortTimeline(view.state.timeline || [])}
      />
    ) : (
      <p className="incident-empty">{w("incidentEmptyTimeline")}</p>
    ),
  };

  return (
    <>
      <div className="incident-tabs" role="tablist" aria-label={w("details")}>
        {TABS.map(([key, titleKey, Icon], index) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`${panelId}-${key}`}
            aria-controls={`${panelId}-panel-${key}`}
            aria-selected={tab === key}
            tabIndex={tab === key ? 0 : -1}
            onClick={() => onTab(key)}
            onKeyDown={(e) => handleTabKeyDown(e, index)}
          >
            <Icon size={14} aria-hidden="true" />
            {w(titleKey)}
            {key === "actions" && hasUrgentAction && (
              <span className="urgent-tab-dot">
                <span className="sr-only">{w("priorityUrgent")}</span>
              </span>
            )}
          </button>
        ))}
      </div>

      {TABS.map(([key]) => (
        <div
          key={key}
          className="incident-tab-content"
          role="tabpanel"
          id={`${panelId}-panel-${key}`}
          aria-labelledby={`${panelId}-${key}`}
          tabIndex={0}
          hidden={tab !== key}
        >
          {tab === key && activeContent[key]}
        </div>
      ))}
    </>
  );
}
