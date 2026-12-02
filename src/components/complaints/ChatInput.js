"use client";

import { useLayoutEffect, useRef } from "react";
import { LockKeyhole, Paperclip, Send } from "lucide-react";
import { evidenceAccept, maxEvidenceBytes, maxEvidenceFiles } from "@/config/evidence";
import { Notice } from "../ui/PortalUI";
import { handleImagePaste, PendingAttachment } from "./PendingAttachment";

const replyLimit = 3500;

export default function ChatInput({
  composerRef, text, onChangeText, files, attachment, onAttachment, busy, locked, conflict,
  error, failed, onError, onReloadDraft, onSend, onRetry, w,
}) {
  const pickerRef = useRef(null);

  useLayoutEffect(() => {
    const input = composerRef.current;
    if (!input) return;

    function resize() {
      input.style.height = "auto";
      input.style.height = input.scrollHeight + "px";
    }

    resize();
    let width = input.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width !== input.clientWidth) {
        width = input.clientWidth;
        resize();
      }
    });
    observer.observe(input);
    return () => observer.disconnect();
  }, [composerRef, text]);

  function selectFile(file) {
    if (locked) return;
    if (files.length >= maxEvidenceFiles) {
      onError("A complaint can have up to 5 evidence files.");
      return;
    }
    if (file.size > maxEvidenceBytes) {
      onError("Each file must be 10 MB or smaller.");
      return;
    }
    onError("");
    onAttachment(file);
  }

  return (
    <div className="portal-compose">
      <Notice error={error} onRetry={failed && !conflict ? onRetry : undefined} disabled={busy} />
      <Notice error={conflict ? "chatConflict" : ""} onRetry={onReloadDraft} retryLabel="reloadDraft" disabled={busy} />
      <form onSubmit={(e) => {
        e.preventDefault();
        onSend(text, { attachment });
      }} onPaste={(e) => {
        if (!locked) handleImagePaste(e, selectFile, onError);
      }}>
        {attachment && <PendingAttachment file={attachment} remove={() => onAttachment(null)} disabled={locked} w={w} />}
        <div className="chat-compose-row">
          <input ref={pickerRef} type="file" hidden accept={evidenceAccept} onChange={(e) => {
            if (e.target.files[0]) selectFile(e.target.files[0]);
            e.target.value = "";
          }} />
          <button className="chat-icon conversation-attach" type="button" aria-label={w("attachEvidence")}
            title={w("attachEvidence")} disabled={locked || files.length >= maxEvidenceFiles}
            onClick={() => pickerRef.current?.click()}>
            <Paperclip size={19} aria-hidden="true" />
          </button>
          <label className="sr-only" htmlFor="assistant-reply">{w("message")}</label>
          <textarea id="assistant-reply" ref={composerRef} readOnly={locked} rows={1}
            placeholder={w("workspaceCompose")} maxLength={replyLimit} value={text}
            aria-describedby="chat-privacy"
            onChange={(e) => onChangeText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing &&
                e.keyCode !== 229 && !window.matchMedia("(pointer: coarse)").matches) {
                e.preventDefault();
                onSend(text, { attachment });
              }
            }} />
          <button className="portal-primary conversation-send" type="submit" aria-label={w("send")}
            title={w("send")} disabled={locked || (!text.trim() && !attachment)}>
            <Send size={17} aria-hidden="true" />
          </button>
        </div>
      </form>
      <div className="chat-composer-meta">
        <small id="chat-privacy"><LockKeyhole size={13} aria-hidden="true" />{w("workspacePrivacy")}</small>
        {text.length >= replyLimit * .9 && <span id="chat-length">{text.length} / {replyLimit}</span>}
      </div>
    </div>
  );
}
