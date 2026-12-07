"use client";

import { useState } from "react";
import { Check, Copy, Download, ExternalLink, Pencil, RefreshCw, X } from "lucide-react";
import { LanguageSelect, Notice } from "@/components/ui/PortalUI";
import { documentLanguageFor } from "@/lib/complaints/assistance";
import { formatComplaintText } from "@/lib/complaints/document";
import { Draft } from "./ComplaintPreview";

// Modal dialog showing the formatted complaint draft inside the chat workspace.
export default function ComplaintPreviewDialog({
  dialogRef,
  open,
  onClose,
  currentComplaint,
  files,
  onSave,
  busy,
  error,
  conflict,
  onReload,
  t,
  w,
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  async function handleCopyPreview() {
    if (!currentComplaint) {
      return;
    }

    setCopyError("");
    try {
      await navigator.clipboard.writeText(formatComplaintText(currentComplaint, files));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(w("offline"));
    }
  }

  function handleBackdropClick(e) {
    // Clicks on the backdrop target the dialog itself.
    if (e.target === dialogRef.current) {
      dialogRef.current.close();
    }
  }

  const complaintIdEncoded = currentComplaint ? encodeURIComponent(currentComplaint.id) : "";

  return (
    <dialog
      ref={dialogRef}
      id="complaint-preview"
      className="conversation-preview-dialog complaint-document-dialog"
      aria-labelledby="complaint-preview-title"
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <header className="conversation-panel-heading">
        <h2 id="complaint-preview-title">{w("preview")}</h2>
        <button
          type="button"
          className="chat-icon"
          onClick={() => dialogRef.current?.close()}
          aria-label={w("closePanel")}
        >
          <X size={21} aria-hidden="true" />
        </button>
      </header>

      {open && currentComplaint && (
        <>
          <div className="conversation-preview-body" tabIndex={0} aria-label={w("preview")}>
            <Notice error={error || copyError} />
            <Notice
              error={conflict ? "editConflict" : ""}
              onRetry={onReload}
              retryLabel="reloadDraft"
            />
            <Draft c={currentComplaint} files={files} />
          </div>

          <footer className="conversation-preview-actions">
            <div className="preview-document-tools">
              <LanguageSelect
                label={w("documentLanguage")}
                value={documentLanguageFor(currentComplaint)}
                disabled={busy}
                menuPlacement="up"
                onChange={(nextLang) => onSave({ documentLanguage: nextLang })}
              />

              <button
                className="portal-secondary"
                type="button"
                disabled={busy}
                onClick={() => onSave({ regenerateNarrative: true })}
              >
                <RefreshCw size={16} aria-hidden="true" />
                {w(busy ? "saving" : "regenerateDraft")}
              </button>

              <a className="portal-link" href={`/complaints/${complaintIdEncoded}?edit=1`}>
                <Pencil size={15} aria-hidden="true" />
                {w("edit")}
              </a>
            </div>

            <div className="preview-document-tools">
              <button
                type="button"
                className="portal-secondary"
                onClick={handleCopyPreview}
                disabled={busy}
              >
                {copied ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Copy size={16} aria-hidden="true" />
                )}
                {copied
                  ? t("Copied", "कॉपी हो गया", "ਕਾਪੀ ਹੋ ਗਿਆ")
                  : t("Copy text", "टेक्स्ट कॉपी करें", "ਟੈਕਸਟ ਕਾਪੀ ਕਰੋ")}
              </button>

              {busy ? (
                <button className="portal-primary" disabled>
                  {w("pdf")}
                </button>
              ) : (
                <a className="portal-primary" href={`/api/complaints/${complaintIdEncoded}/pdf`}>
                  <Download size={16} aria-hidden="true" />
                  {w("pdf")}
                </a>
              )}

              <a className="portal-link" href={`/complaints/${complaintIdEncoded}/preview`}>
                <ExternalLink size={16} aria-hidden="true" />
                {t("Open full review", "पूरी समीक्षा खोलें", "ਪੂਰੀ ਸਮੀਖਿਆ ਖੋਲ੍ਹੋ")}
              </a>
            </div>
          </footer>
        </>
      )}
    </dialog>
  );
}
