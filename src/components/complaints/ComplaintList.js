"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus, FolderOpen, Search, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { useText } from "@/hooks/useText";
import { Notice, Workspace } from "../ui/PortalUI";
import { label } from "@/lib/complaints/workflow";

export default function ComplaintList({ filter }) {
  const { lang, t, w } = useText();
  const query = new URLSearchParams();
  if (["drafts", "generated"].includes(filter)) {
    query.set("filter", filter);
  }
  query.set("stats", "0");
  const resource = useResource("/api/complaints?" + query);
  const [extra, setExtra] = useState([]);
  const [next, setNext] = useState(undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletedRef, setDeletedRef] = useState("");
  const [search, setSearch] = useState("");
  const data = resource.data;
  const section = filter === "chats" ? "chats" : "complaints";
  const activeFilter = ["drafts", "generated"].includes(filter) ? filter : "";
  const heading = activeFilter === "generated" ? "prepared" : activeFilter || section;
  const rows = [...(data?.complaints || []), ...extra];
  // Before loading more, use the cursor from the first page. A null cursor marks the last page.
  const cursor = next === undefined ? data?.nextCursor : next;
  const term = search.trim().toLowerCase();
  const visibleRows = term ? rows.filter((complaint) => {
    const reference = complaint.id.slice(-8).toLowerCase();
    const categoryText = label(complaint.category, lang).toLowerCase();
    const statusText = w(complaint.status).toLowerCase();
    return reference.includes(term) || categoryText.includes(term) || statusText.includes(term);
  }) : rows;

  async function remove(complaint) {
    const reference = complaint.id.slice(-8).toUpperCase();
    if (busy || !window.confirm(reference + " · " + w("confirmDel"))) {
      return;
    }
    setBusy(true);
    setError("");
    setDeletedRef("");
    try {
      await api("/api/complaints/" + encodeURIComponent(complaint.id), "DELETE");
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

  // Keep the loaded rows and continue from the cursor returned by the API.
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
      <header className="portal-head">
        <h1>{w(heading)}</h1>
        <Link className="portal-primary" href="/assistant">
          <Plus size={17} aria-hidden="true" />{w("new")}
        </Link>
      </header>
      {section === "complaints" && (
        <nav className="portal-list-filters" aria-label={w("complaints")}>
          {[
            ["", "dashboardAll", "/complaints"],
            ["drafts", "drafts", "/complaints?filter=drafts"],
            ["generated", "prepared", "/complaints?filter=generated"],
          ].map(([value, title, href]) => (
            <Link key={title} href={href} aria-current={activeFilter === value ? "page" : undefined}>
              {w(title)}
            </Link>
          ))}
        </nav>
      )}
      <Notice
        error={resource.error || error}
        onRetry={resource.error ? resource.reload : undefined}
      />
      {deletedRef && <p role="status">{w("complaintDeleted")} · {deletedRef}</p>}
      {!data && !resource.error && <p role="status">{w("loading")}</p>}
      {data && (
        <section className="portal-report-panel" aria-label={w(heading)}>
          {rows.length > 0 && (
            <div className="portal-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(
                  "Filter by reference or category",
                  "संदर्भ या श्रेणी से खोजें",
                  "ਹਵਾਲੇ ਜਾਂ ਸ਼੍ਰੇਣੀ ਨਾਲ ਖੋਜੋ",
                )}
                aria-label={t(
                  "Filter by reference or category",
                  "संदर्भ या श्रेणी से खोजें",
                  "ਹਵਾਲੇ ਜਾਂ ਸ਼੍ਰੇਣੀ ਨਾਲ ਖੋਜੋ",
                )}
              />
              {search && (
                <button
                  type="button"
                  className="portal-search-clear"
                  onClick={() => setSearch("")}
                  aria-label={t("Clear search", "खोज हटाएँ", "ਖੋਜ ਸਾਫ਼ ਕਰੋ")}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          {visibleRows.length ? (
            <ul className="portal-report-list" role="list">
              {visibleRows.map((complaint) => {
                const reference = complaint.id.slice(-8).toUpperCase();
                return (
                  <li key={complaint.id}>
                    <div>
                      <h3>{label(complaint.category, lang)}</h3>
                      <dl>
                        <div>
                          <dt>{w("ref")}</dt>
                          <dd>{reference}</dd>
                        </div>
                        <div>
                          <dt>{w("created")}</dt>
                          <dd>
                            {new Date(complaint.createdAt).toLocaleDateString(
                              lang === "hi-Latn" ? "en-IN" : `${lang}-IN`
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <span className="portal-pill" data-status={complaint.status}>
                      {w(complaint.status)}
                    </span>
                    <div className="portal-actions">
                      <Link className="portal-secondary" href={`/assistant?id=${complaint.id}`}>
                        {w("resume")}
                      </Link>
                      <Link className="portal-secondary" href={`/complaints/${complaint.id}`}>
                        {w("view")}
                      </Link>
                      <button
                        type="button"
                        className="portal-danger"
                        disabled={busy}
                        aria-label={w("del") + " " + reference}
                        title={w("del") + " " + reference}
                        onClick={() => remove(complaint)}
                      >
                        <Trash2 size={16} aria-hidden="true" />{w("del")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="portal-empty">
              <FolderOpen aria-hidden="true" />
              <p>
                {rows.length && term
                  ? t(
                      "No matching complaints.",
                      "कोई मिलती-जुलती शिकायत नहीं मिली।",
                      "ਕੋਈ ਮੇਲ ਖਾਂਦੀ ਸ਼ਿਕਾਇਤ ਨਹੀਂ ਮਿਲੀ।",
                    )
                  : w("empty")}
              </p>
              {rows.length && term ? (
                <button type="button" className="portal-secondary" onClick={() => setSearch("")}>
                  {t("Clear search", "खोज हटाएँ", "ਖੋਜ ਸਾਫ਼ ਕਰੋ")}
                </button>
              ) : (
                <Link className="portal-secondary" href="/assistant">
                  {w("new")}
                </Link>
              )}
            </div>
          )}
          {cursor && (
            <button
              className="portal-secondary"
              onClick={more}
              disabled={busy}
            >
              {w(busy ? "loading" : "more")}
            </button>
          )}
        </section>
      )}
    </Workspace>
  );
}
