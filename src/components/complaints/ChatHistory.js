"use client";

import Link from "next/link";
import { BookOpen, FolderOpen, LayoutDashboard, MessageCircle, Plus, X } from "lucide-react";
import { label } from "@/lib/complaints/workflow";

// Modal drawer showing recent complaint chats and navigation shortcuts.
export default function ChatHistory({
  dialogRef,
  listData,
  listError,
  currentComplaint,
  lang,
  w,
}) {
  const recentComplaints = [
    ...(currentComplaint ? [currentComplaint] : []),
    ...(listData?.complaints || []).filter((item) => item.id !== currentComplaint?.id),
  ];

  return (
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
          onClick={() => dialogRef.current?.close()}
          aria-label={w("closePanel")}
        >
          <X size={21} aria-hidden="true" />
        </button>
      </header>

      <div className="conversation-history">
        <a className="portal-primary" href="/assistant">
          <Plus size={16} />
          {w("newChat")}
        </a>

        {recentComplaints.length > 0 && <h3>{w("recentChats")}</h3>}

        {!listData && !listError && (
          <p className="chat-history-empty" role="status">
            {w("loading")}
          </p>
        )}

        {listData && !recentComplaints.length && (
          <div className="chat-history-empty">
            <MessageCircle size={20} aria-hidden="true" />
            <p>{w("historyHint")}</p>
          </div>
        )}

        {recentComplaints.slice(0, 8).map((item) => (
          <a
            className="portal-history"
            key={item.id}
            aria-current={item.id === currentComplaint?.id ? "page" : undefined}
            href={"/assistant?id=" + item.id}
          >
            <MessageCircle size={15} />
            <span>{item.answers?.description || label(item.category, lang)}</span>
          </a>
        ))}

        <Link className="portal-link" href="/complaints?filter=drafts">
          <FolderOpen size={17} />
          {w("drafts")}
        </Link>
      </div>

      <nav className="conversation-sidebar-links">
        <Link href="/dashboard">
          <LayoutDashboard size={19} aria-hidden="true" />
          {w("overview")}
        </Link>
        <Link href="/awareness">
          <BookOpen size={19} aria-hidden="true" />
          {w("awareness")}
        </Link>
      </nav>
    </dialog>
  );
}
