"use client";

import { useLayoutEffect, useRef } from "react";
import { LockKeyhole, Paperclip, Send } from "lucide-react";
import { Notice } from "@/components/ui/PortalUI";
import { evidenceAccept, maxEvidenceBytes, maxEvidenceFiles } from "@/config/evidence";
import { handleImagePaste, PendingAttachment } from "./PendingAttachment";

const REPLY_LIMIT = 3500;

export default function ChatInput({
  composerRef,
  text,
  onChangeText,
  files,
  attachment,
  onAttachment,
  busy,
  locked,
  conflict,
  error,
  failed,
  onError,
  onReloadDraft,
  onSend,
  onRetry,
  w,
}) {
  const pickerRef = useRef(null);

  useLayoutEffect(() => {
    const input = composerRef.current;
    if (!input) {
      return undefined;
    }

    function resizeInput() {
      input.style.height = "auto";
      input.style.height = `${input.scrollHeight}px`;
    }

    resizeInput();
    let width = input.clientWidth;

    // Recalculate after width changes because wrapping can change the required height.
    const observer = new ResizeObserver(() => {
      if (width !== input.clientWidth) {
        width = input.clientWidth;
        resizeInput();
      }
    });
    observer.observe(input);

    return () => observer.disconnect();
  }, [composerRef, text]);

  function handleSelectFile(file) {
    if (locked) {
      return;
    }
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

  function handleSubmit(e) {
    e.preventDefault();
    onSend(text, { attachment });
  }

  function handlePaste(e) {
    if (!locked) {
      handleImagePaste(e, handleSelectFile, onError);
    }
  }

  function handleFileChange(e) {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      handleSelectFile(selectedFile);
    }
    // Reset the picker so choosing the same file again fires a change event.
    e.target.value = "";
  }

  function handleKeyDown(e) {
    // Keep Enter available for text composition and multiline typing on touch devices.
    const isPlainEnter = e.key === "Enter" && !e.shiftKey;
    const isComposing = e.nativeEvent.isComposing || e.keyCode === 229;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

    if (isPlainEnter && !isComposing && !isCoarsePointer) {
      e.preventDefault();
      onSend(text, { attachment });
    }
  }

  const canSend = !locked && (Boolean(text.trim()) || Boolean(attachment));
  const showCharacterCount = text.length >= REPLY_LIMIT * 0.9;

  return (
    <div className="portal-compose">
      <Notice
        error={error}
        onRetry={failed && !conflict ? onRetry : undefined}
        disabled={busy}
      />
      <Notice
        error={conflict ? "chatConflict" : ""}
        onRetry={onReloadDraft}
        retryLabel="reloadDraft"
        disabled={busy}
      />

      <form onSubmit={handleSubmit} onPaste={handlePaste}>
        {attachment && (
          <PendingAttachment
            file={attachment}
            remove={() => onAttachment(null)}
            disabled={locked}
            w={w}
          />
        )}

        <div className="chat-compose-row">
          <input
            ref={pickerRef}
            type="file"
            hidden
            accept={evidenceAccept}
            onChange={handleFileChange}
          />

          <button
            className="chat-icon conversation-attach"
            type="button"
            aria-label={w("attachEvidence")}
            title={w("attachEvidence")}
            disabled={locked || files.length >= maxEvidenceFiles}
            onClick={() => pickerRef.current?.click()}
          >
            <Paperclip size={19} aria-hidden="true" />
          </button>

          <label className="sr-only" htmlFor="assistant-reply">
            {w("message")}
          </label>
          <textarea
            id="assistant-reply"
            ref={composerRef}
            readOnly={locked}
            rows={1}
            placeholder={w("workspaceCompose")}
            maxLength={REPLY_LIMIT}
            value={text}
            aria-describedby="chat-privacy"
            onChange={(e) => onChangeText(e.target.value)}
            onKeyDown={handleKeyDown}
          />

          <button
            className="portal-primary conversation-send"
            type="submit"
            aria-label={w("send")}
            title={w("send")}
            disabled={!canSend}
          >
            <Send size={17} aria-hidden="true" />
          </button>
        </div>
      </form>

      <div className="chat-composer-meta">
        <small id="chat-privacy">
          <LockKeyhole size={13} aria-hidden="true" />
          {w("workspacePrivacy")}
        </small>
        {showCharacterCount && (
          <span id="chat-length">
            {text.length} / {REPLY_LIMIT}
          </span>
        )}
      </div>
    </div>
  );
}
