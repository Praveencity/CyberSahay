"use client";
import { useState } from "react";
import Link from "next/link";
import { FileText, Files, FileCheck2, Plus, FolderOpen, Trash2 } from "lucide-react";
import { api, Notice, useResource, useText, Workspace } from "./shared";
import { label } from "../../lib/workflow";
export default function Listing({ overview = false, filter }) {
  const { lang, w } = useText(),
    query = new URLSearchParams(
      ["drafts", "generated"].includes(filter) ? { filter } : {},
    ),
    resource = useResource("/api/complaints?" + query),
    [extra, setExtra] = useState([]),
    [next, setNext] = useState(undefined),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [deletedRef, setDeletedRef] = useState("");
  const data = resource.data,
    section = overview
      ? "overview"
      : filter === "drafts"
        ? "drafts"
        : filter === "chats"
          ? "chats"
          : "complaints";
  const rows = [...(data?.complaints || []), ...extra],
    cursor = next === undefined ? data?.nextCursor : next;
  const latestDraft = rows.find((c) => c.status !== "DOCUMENT_GENERATED");
  async function remove(c) {
    const reference = c.id.slice(-8).toUpperCase();
    if (busy || !window.confirm(reference + " · " + w("confirmDel"))) return;
    setBusy(true);
    setError("");
    setDeletedRef("");
    try {
      await api("/api/complaints/" + encodeURIComponent(c.id), "DELETE");
      setDeletedRef(reference);
      // A removed row may have been the cursor for the next page.
      setExtra([]);
      setNext(undefined);
      resource.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function more() {
    setBusy(true);
    setError("");
    try {
      const page = await api(
        "/api/complaints?" +
          new URLSearchParams([...query, ["cursor", cursor]]),
      );
      setExtra((a) => [...a, ...page.complaints]);
      setNext(page.nextCursor || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Workspace section={section}>
      <header className={overview ? "portal-head dashboard-head" : "portal-head"}>
        <div>
          <h1>
            {w(
              overview
                ? "dashboard"
                : filter === "generated"
                  ? "prepared"
                  : section,
            )}
          </h1>
          {overview && <p>{w("overviewIntro")}</p>}
        </div>
        <Link className="portal-primary" href="/assistant">
          <Plus size={17} aria-hidden="true" />
          {w("new")}
        </Link>
      </header>
      <Notice
        error={resource.error || error}
        onRetry={resource.error ? resource.reload : undefined}
      />
      {deletedRef && <p role="status">{w("complaintDeleted")} · {deletedRef}</p>}
      {!data && !resource.error && <p role="status">{w("loading")}</p>}
      {data && (
        <>
          {overview && (
            <div className="portal-stats">
              {[
                ["total", "total", Files, "/complaints"],
                ["drafts", "drafts", FileText, "/complaints?filter=drafts"],
                [
                  "generated",
                  "prepared",
                  FileCheck2,
                  "/complaints?filter=generated",
                ],
              ].map(([key, title, Icon, href]) => (
                <Link key={key} data-stat={key} href={href}>
                  <span className="portal-stat-icon"><Icon size={20} aria-hidden="true" /></span>
                  <strong>{data.stats[key]}</strong>
                  <span>{w(title)}</span>
                </Link>
              ))}
            </div>
          )}
          {overview && latestDraft && (
            <section className="portal-resume">
              <div>
                <p>{w("resumeDraft")}</p>
                <h2>{label(latestDraft.category, lang)}</h2>
              </div>
              <Link className="portal-secondary" href={"/assistant?id=" + latestDraft.id}>
                {w("resume")}
              </Link>
            </section>
          )}
          <section className={overview ? "portal-report-panel dashboard-activity" : "portal-report-panel"}>
            <header className="portal-report-heading">
              <h2>
                {w(
                  overview
                    ? "recent"
                    : filter === "generated"
                      ? "prepared"
                      : section,
                )}
              </h2>
              {overview && rows.length > 0 && (
                <Link href="/complaints">{w("complaints")}</Link>
              )}
            </header>
            {rows.length ? (
              <ul className="portal-report-list" role="list">
                {(overview ? rows.slice(0, 6) : rows).map((c) => {
                  const reference = c.id.slice(-8).toUpperCase();
                  return (
                    <li key={c.id}>
                      <div>
                        <h3>{label(c.category, lang)}</h3>
                        <dl>
                          <div><dt>{w("ref")}</dt><dd>{reference}</dd></div>
                          <div><dt>{w("created")}</dt><dd>{new Date(c.createdAt).toLocaleDateString(lang + "-IN")}</dd></div>
                        </dl>
                      </div>
                      <span className="portal-pill" data-status={c.status}>{w(c.status)}</span>
                      <div className="portal-actions">
                        <Link className="portal-secondary" href={"/assistant?id=" + c.id}>{w("resume")}</Link>
                        <Link className="portal-secondary" href={"/complaints/" + c.id}>{w("view")}</Link>
                        <button
                          type="button"
                          className="portal-danger"
                          disabled={busy}
                          aria-label={w("del") + " " + reference}
                          title={w("del") + " " + reference}
                          onClick={() => remove(c)}
                        >
                          <Trash2 size={16} aria-hidden="true" />{!overview && w("del")}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="portal-empty">
                <FolderOpen aria-hidden="true" />
                <p>{w("empty")}</p>
              </div>
            )}
            {!overview && cursor && (
              <button
                className="portal-secondary"
                onClick={more}
                disabled={busy}
              >
                {w(busy ? "loading" : "more")}
              </button>
            )}
          </section>
        </>
      )}
    </Workspace>
  );
}
