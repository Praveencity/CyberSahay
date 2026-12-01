"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import { formatComplaintText } from "@/lib/complaints/document";
import { Draft } from "./ComplaintPreview";

// Modal dialog showing the formatted complaint draft inside the chat workspace.
export default function ComplaintPreviewDialog({
  dialogRef,
  currentComplaint,
  files,
  t,
  w,
}) {
  const [copied, setCopied] = useState(false);

  async function copyPreview() {
    if (!currentComplaint) {
      return;
    }
    try {
      await navigator.clipboard.writeText(formatComplaintText(currentComplaint, files));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  return (
    <dialog
      ref={dialogRef}
      id="complaint-preview"
      className="conversation-preview-dialog"
      aria-labelledby="complaint-preview-title"
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          dialogRef.current.close();
        }
      }}
    >
      <header className="conversation-panel-heading">
        <h2 id="complaint-preview-title">{w("preview")}</h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label={w("closePanel")}
        >
          <X size={21} aria-hidden="true" />
        </button>
      </header>

      {currentComplaint && (
        <>
          <div className="portal-actions conversation-preview-actions">
            <button type="button" className="portal-secondary" onClick={copyPreview}>
              {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              {copied
                ? t("Copied", "कॉपी हो गया", "ਕਾਪੀ ਹੋ ਗਿਆ")
                : t("Copy text", "टेक्स्ट कॉपी करें", "ਟੈਕਸਟ ਕਾਪੀ ਕਰੋ")}
            </button>
            <Link
              className="portal-primary"
              href={"/complaints/" + currentComplaint.id + "/preview"}
              onClick={() => dialogRef.current?.close()}
            >
              <ExternalLink size={16} aria-hidden="true" />
              {t(
                "Open full review & submit",
                "पूरी समीक्षा और जमा विकल्प खोलें",
                "ਪੂਰੀ ਸਮੀਖਿਆ ਅਤੇ ਜਮ੍ਹਾਂ ਵਿਕਲਪ ਖੋਲ੍ਹੋ",
              )}
            </Link>
          </div>
          <div className="conversation-preview-body">
            <Draft c={currentComplaint} files={files} />
          </div>
        </>
      )}
    </dialog>
  );
}
