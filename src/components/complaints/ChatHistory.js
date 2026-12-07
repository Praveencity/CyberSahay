"use client";

import Link from "next/link";
import {
  BookOpen,
  FileStack,
  FolderOpen,
  LayoutDashboard,
  MessageCircle,
  Paperclip,
  Plus,
  X,
} from "lucide-react";
import { LanguageSelect, Notice } from "@/components/ui/PortalUI";
import { hasFact } from "@/lib/complaints/assistance";
import { label } from "@/lib/complaints/workflow";

export default function ChatHistory({
  dialogRef,
  listData,
  listError,
  onReload,
  currentComplaint,
  language,
  onReporting,
  onStartRecord,
  onLanguageChange,
  locked,
  w,
}) {
  // Include the open draft first, even if the history request returned an older copy.
  const recentComplaints = [
    ...(currentComplaint ? [currentComplaint] : []),
    ...(listData?.complaints || []).filter((item) => item.id !== currentComplaint?.id),
  ];

  function getConversationTitle(item) {
    const firstUserMessage = item.messages?.find(({ role }) => role === "user")?.text;
    const description = [item.answers?.description, item.title, firstUserMessage].find(hasFact);

    if (description) {
      return description.replace(/\s+/g, " ").trim().slice(0, 110);
    }
    return item.category !== "other" ? label(item.category, language) : w("untitledConversation");
  }

  function handleOpenReporting() {
    dialogRef.current?.close();
    onReporting();
  }

  function handleStartRecord() {
    dialogRef.current?.close();
    onStartRecord();
  }

  function renderNavigation() {
    return (
      <>
        <a className="portal-primary chat-new" href="/assistant">
          <Plus size={17} aria-hidden="true" />
          {w("newChat")}
        </a>

        {currentComplaint && (
          <div className="chat-language">
            <LanguageSelect
              label={w("conversationLanguage")}
              value={language}
              onChange={onLanguageChange}
              disabled={locked}
            />
          </div>
        )}

        <nav className="chat-recent" aria-label={w("recentChats")}>
          <h3>{w("recentChats")}</h3>
          <Notice error={listError} onRetry={onReload} />

          {!listData && !listError && recentComplaints.length === 0 && (
            <p role="status">{w("loading")}</p>
          )}
          {listData && recentComplaints.length === 0 && <p>{w("historyHint")}</p>}

          {recentComplaints.slice(0, 8).map((item) => (
            <a
              className="chat-history-item"
              key={item.id}
              aria-current={item.id === currentComplaint?.id ? "page" : undefined}
              href={`/assistant?id=${encodeURIComponent(item.id)}`}
            >
              <MessageCircle size={15} aria-hidden="true" />
              <span>{getConversationTitle(item)}</span>
            </a>
          ))}
        </nav>

        <nav className="chat-side-links" aria-label={w("workspaceTitle")}>
          <button type="button" onClick={handleOpenReporting}>
            <BookOpen size={17} aria-hidden="true" />
            {w("reportingGuide")}
          </button>

          {currentComplaint ? (
            <a href={`/complaints/${encodeURIComponent(currentComplaint.id)}/evidence`}>
              <Paperclip size={17} aria-hidden="true" />
              {w("manageEvidence")}
            </a>
          ) : (
            <button type="button" disabled={locked} onClick={handleStartRecord}>
              {w("startRecord")}
            </button>
          )}

          <Link href="/complaints">
            <FileStack size={17} aria-hidden="true" />
            {w("complaints")}
          </Link>
          <Link href="/complaints?filter=drafts">
            <FolderOpen size={17} aria-hidden="true" />
            {w("drafts")}
          </Link>
          <a href="/dashboard">
            <LayoutDashboard size={17} aria-hidden="true" />
            {w("overview")}
          </a>
        </nav>
      </>
    );
  }

  return (
    <>
      <aside className="conversation-controls" aria-labelledby="chat-sidebar-title">
        <header className="workspace-heading">
          <h2 id="chat-sidebar-title">{w("workspaceTitle")}</h2>
        </header>
        <div className="chat-drawer-navigation">{renderNavigation()}</div>
      </aside>

      <dialog
        ref={dialogRef}
        id="chat-history"
        className="conversation-panel conversation-sidebar"
        aria-labelledby="chat-history-title"
      >
        <header className="conversation-panel-heading">
          <h2 id="chat-history-title">{w("chats")}</h2>
          <button
            type="button"
            className="chat-icon"
            onClick={() => dialogRef.current?.close()}
            aria-label={w("closePanel")}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="chat-drawer-navigation">{renderNavigation()}</div>
      </dialog>
    </>
  );
}
