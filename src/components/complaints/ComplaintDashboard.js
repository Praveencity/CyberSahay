"use client";

import Link from "next/link";
import {
  ArrowRight, ClipboardCheck, Download, FileCheck2, Files, FolderOpen, ListChecks,
  MessageSquareText, PhoneCall, Plus, ShieldCheck,
} from "lucide-react";
import { portalLanguages } from "@/config/languages";
import { financialFraudHelpline, nationalCybercrimePortal } from "@/config/reporting";
import { useResource } from "@/hooks/useResource";
import { useText } from "@/hooks/useText";
import { label } from "@/lib/complaints/workflow";
import { Notice, Workspace } from "../ui/PortalUI";

const summaryCards = [
  ["total", "total", Files, "/complaints"],
  ["drafts", "dashboardInProgress", FolderOpen, "/complaints?filter=drafts"],
  ["generated", "prepared", FileCheck2, "/complaints?filter=generated"],
];
const firstSteps = [
  [MessageSquareText, "dashboardStepDescribe"],
  [ListChecks, "dashboardStepQuestions"],
  [ClipboardCheck, "dashboardStepReview"],
];

function StatusBadge({ complaint, w }) {
  return <span className="portal-pill" data-status={complaint.status}>{w(complaint.status)}</span>;
}

function UpdatedDate({ complaint, lang, w }) {
  const date = new Date(complaint.updatedAt);
  const formattedDate = date.toLocaleDateString(lang, {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  });

  return (
    <div>
      <dt>{w("dashboardUpdated")}</dt>
      <dd>
        <time dateTime={date.toISOString()}>{formattedDate}</time>
      </dd>
    </div>
  );
}

function FirstComplaint({ w }) {
  return (
    <section className="portal-report-panel dashboard-first" aria-labelledby="dashboard-first-title">
      <h2 id="dashboard-first-title">{w("dashboardFirst")}</h2>
      <p>{w("dashboardFirstIntro")}</p>
      <ol role="list">
        {firstSteps.map(([Icon, title]) => (
          <li key={title}>
            <Icon size={19} aria-hidden="true" />
            {w(title)}
          </li>
        ))}
      </ol>
      <Link className="portal-primary" href="/assistant">
        {w("dashboardFirstStart")}
        <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </section>
  );
}

function ResumeComplaint({ complaint, w, lang }) {
  const id = encodeURIComponent(complaint.id);
  // Format missing fields as a single list in the dashboard language.
  const missingLabels = new Intl.ListFormat(lang).format(
    complaint.importantMissing.map((field) => label(field, lang))
  );

  return (
    <section className="dashboard-resume" aria-labelledby="dashboard-resume-title">
      <div>
        <h2 id="dashboard-resume-title">{w("resumeDraft")}</h2>
        <h3>{label(complaint.category, lang)}</h3>
        <div className="dashboard-resume-meta">
          <StatusBadge complaint={complaint} w={w} />
          <dl className="dashboard-details">
            <UpdatedDate complaint={complaint} lang={lang} w={w} />
          </dl>
        </div>
        {complaint.importantMissing.length > 0 && (
          <dl className="dashboard-details dashboard-missing">
            <div>
              <dt>{w("importantMissing")}</dt>
              <dd>{missingLabels}</dd>
            </div>
          </dl>
        )}
      </div>

      <div className="portal-actions">
        <Link className="portal-primary" href={`/assistant?id=${id}`}>
          {w("dashboardContinue")}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
        {complaint.ready && (
          <Link className="portal-secondary" href={`/complaints/${id}`}>
            {w("dashboardReview")}
          </Link>
        )}
      </div>
    </section>
  );
}

function RecentComplaints({ complaints, w, lang }) {
  return (
    <section className="portal-report-panel dashboard-recent" aria-labelledby="dashboard-recent-title">
      <header>
        <h2 id="dashboard-recent-title">{w("dashboardRecent")}</h2>
        <Link href="/complaints">{w("dashboardViewAll")}<ArrowRight size={16} aria-hidden="true" /></Link>
      </header>
      <ul className="portal-report-list" role="list">
        {complaints.map((complaint) => {
          const id = encodeURIComponent(complaint.id);
          const generated = complaint.status === "DOCUMENT_GENERATED";
          const draftReady = complaint.status === "DRAFT_READY";
          return (
            <li key={complaint.id}>
              <div>
                <h3>{label(complaint.category, lang)}</h3>
                <dl className="dashboard-details">
                  <div><dt>{w("ref")}</dt><dd>{complaint.id.slice(-8).toUpperCase()}</dd></div>
                  <UpdatedDate complaint={complaint} lang={lang} w={w} />
                  {Object.hasOwn(portalLanguages, complaint.language) && (
                    <div><dt>{w("lang")}</dt><dd lang={complaint.language}>{portalLanguages[complaint.language]}</dd></div>
                  )}
                </dl>
              </div>
              <StatusBadge complaint={complaint} w={w} />
              <div className="portal-actions">
                {generated || draftReady ? (
                  <Link href={"/complaints/" + id}>{w(generated ? "dashboardViewDocument" : "dashboardReview")}</Link>
                ) : (
                  <Link href={"/assistant?id=" + id}>{w("resume")}</Link>
                )}
                {generated && <a href={`/api/complaints/${id}/pdf`}><Download size={16} aria-hidden="true" />{w("pdf")}</a>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ReportingGuidance({ w }) {
  return (
    <section className="dashboard-reporting" aria-labelledby="dashboard-reporting-title">
      <ShieldCheck size={23} aria-hidden="true" />
      <div>
        <h2 id="dashboard-reporting-title">{w("dashboardReporting")}</h2>
        <p>{w("dashboardReportingBody")}</p>
        <p>{w("dashboardReportingBank")}</p>
        <div className="portal-actions">
          <a href={nationalCybercrimePortal} target="_blank" rel="noopener noreferrer">
            {w("homeOfficial")}
          </a>
          <a href={`tel:${financialFraudHelpline}`}>
            <PhoneCall size={16} aria-hidden="true" />
            {w("homeCall")} {financialFraudHelpline}
          </a>
        </div>
      </div>
    </section>
  );
}

export default function ComplaintDashboard() {
  const { w, lang } = useText();
  // One dashboard response supplies the totals, the draft to resume, and recent complaints.
  const { data, error, reload } = useResource("/api/complaints?view=dashboard");
  const loading = !data && !error;
  const signInRequired = error === "Please sign in.";

  return (
    <Workspace section="overview">
      <div className="dashboard-content">
        <header className="dashboard-head">
          <div>
            <h1>{w("dashboard")}</h1>
            <p>{w("overviewIntro")}</p>
          </div>
          {data?.stats.total !== 0 && (
            <Link className="portal-primary" href="/assistant"><Plus size={19} aria-hidden="true" />{w("new")}</Link>
          )}
        </header>

        {loading && (
          <div className="dashboard-loading" role="status">
            <p>{w("dashboardLoading")}</p>
            <div className="portal-stats" aria-hidden="true">
              {summaryCards.map(([key]) => <div className="dashboard-skeleton" key={key} />)}
            </div>
          </div>
        )}
        {signInRequired ? (
          <div className="portal-alert" role="alert">
            {w(error)} <Link href="/login?next=%2Fdashboard">{w("login")}</Link>
          </div>
        ) : (
          <Notice error={error ? "dashboardFailed" : ""} onRetry={error ? reload : undefined} />
        )}

        {data && (
          <>
            <div className="portal-stats">
              {summaryCards.map(([key, title, Icon, href]) => (
                <Link key={key} data-stat={key} href={href}>
                  <span className="portal-stat-icon">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span className="dashboard-stat-copy">
                    <span>{w(title)}</span>
                    <strong>{new Intl.NumberFormat(lang).format(data.stats[key])}</strong>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ))}
            </div>
            {data.latestDraft && <ResumeComplaint complaint={data.latestDraft} w={w} lang={lang} />}
            {data.complaints.length > 0
              ? <RecentComplaints complaints={data.complaints} w={w} lang={lang} />
              : <FirstComplaint w={w} />}
          </>
        )}
        <ReportingGuidance w={w} />
      </div>
    </Workspace>
  );
}
