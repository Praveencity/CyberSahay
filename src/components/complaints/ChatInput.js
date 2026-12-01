"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, LockKeyhole, Paperclip, Send } from "lucide-react";
import { maxEvidenceBytes, maxEvidenceFiles } from "@/config/evidence";
import { label, NOT_APPLICABLE, SKIPPED, UNKNOWN } from "@/lib/complaints/workflow";
import { LanguageSelect, Notice } from "../ui/PortalUI";
import { handleImagePaste, PendingAttachment } from "./PendingAttachment";

const replyLimit = 3500;

// Chat composer form: owns textarea auto-sizing, image attachment selection, paste handling, and skip buttons.
export default function ChatInput({
  composerRef,
  text,
  onChangeText,
  active,
  followUp,
  questionInChat,
  placeholder,
  language,
  onChangeLanguage,
  files,
  currentComplaint,
  busy,
  locked,
  conflict,
  error,
  onError,
  onReloadDraft,
  onSend,
  onOpenPreview,
  w,
}) {
  const pickerRef = useRef(null);
  const [attachment, setAttachment] = useState(null);
  const [showReplyOptions, setShowReplyOptions] = useState(false);

  useEffect(() => {
    const input = composerRef.current;
    if (!input) {
      return;
    }
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
  }, [composerRef, text, active, placeholder]);

  function selectImage(file) {
    if (files.length >= maxEvidenceFiles) {
      onError("A complaint can have up to 5 evidence files.");
      return;
    }
    if (file.size > maxEvidenceBytes) {
      onError("Each file must be 10 MB or smaller.");
      return;
    }
    onError("");
    setAttachment(file);
  }

  async function submitAnswer(value, skip = false) {
    setShowReplyOptions(false);
    const sent = await onSend(value, {
      skip,
      attachment,
      clearAttachment: () => setAttachment(null),
    });
    if (sent) {
      setAttachment(null);
    }
  }

  return (
    <div className="portal-compose">
      <Notice error={error} />
      <Notice
        error={conflict ? "chatConflict" : ""}
        onRetry={onReloadDraft}
        retryLabel="reloadDraft"
        disabled={busy}
      />

      <div className="composer-heading">
        <div className="composer-title">
          <label htmlFor="assistant-reply">{active ? w("message") : w("done")}</label>
          <span
            id="chat-length"
            className={text.length ? undefined : "sr-only"}
            data-near-limit={text.length >= replyLimit * 0.95}
          >
            <span className="sr-only">{w("characters")} </span>
            {text.length} / {replyLimit}
          </span>
        </div>
        {!active && (
          <button type="button" className="portal-primary" onClick={onOpenPreview}>
            <FileText size={16} aria-hidden="true" />
            {w("preview")}
          </button>
        )}
        <LanguageSelect value={language} onChange={onChangeLanguage} disabled={locked} />
      </div>

      <form
        className={followUp || !active ? undefined : "composer-inline"}
        onPaste={(event) => {
          if (!busy) {
            handleImagePaste(event, selectImage, onError);
          }
        }}
        onSubmit={(e) => {
          e.preventDefault();
          submitAnswer(text);
        }}
      >
        <div className="portal-field">
          <textarea
            id="assistant-reply"
            ref={composerRef}
            disabled={busy}
            placeholder={placeholder}
            rows={1}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                !window.matchMedia("(pointer: coarse)").matches
              ) {
                e.preventDefault();
                submitAnswer(text);
              }
            }}
            required={active === "description" || !attachment}
            aria-describedby={
              questionInChat ? "current-chat-question chat-paste chat-length" : "chat-paste chat-length"
            }
            maxLength={replyLimit}
            value={text}
            onChange={(e) => onChangeText(e.target.value)}
          />
        </div>

        <span className="sr-only" id="chat-paste">
          {w("pasteHint")}
        </span>

        {attachment && (
          <PendingAttachment
            file={attachment}
            remove={() => setAttachment(null)}
            disabled={busy}
            w={w}
          />
        )}

        <div className="portal-actions">
          <input
            ref={pickerRef}
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files[0];
              if (file) {
                selectImage(file);
              }
              event.target.value = "";
            }}
          />

          {active && (
            <button
              className="portal-secondary conversation-attach"
              type="button"
              title={w("attachImage") + " · " + w("pasteHint")}
              disabled={locked || files.length >= maxEvidenceFiles}
              onClick={() => pickerRef.current?.click()}
            >
              <Paperclip size={16} aria-hidden="true" />
              <span>{w("attachImage")}</span>
            </button>
          )}

          {followUp && !attachment && (
            <>
              <button
                className="portal-secondary reply-options-toggle"
                type="button"
                aria-expanded={showReplyOptions}
                aria-controls="reply-options"
                onClick={() => setShowReplyOptions(!showReplyOptions)}
              >
                {w("replyOptions")}
              </button>
              <div id="reply-options" className="reply-options" data-open={showReplyOptions}>
                <button
                  className="portal-secondary"
                  type="button"
                  disabled={locked}
                  onClick={() => submitAnswer(SKIPPED, true)}
                >
                  {w("skip")}
                </button>
                <button
                  className="portal-secondary"
                  type="button"
                  disabled={locked}
                  onClick={() => submitAnswer(UNKNOWN)}
                >
                  {w("unknown")}
                </button>
                <button
                  className="portal-secondary"
                  type="button"
                  disabled={locked}
                  onClick={() => submitAnswer(NOT_APPLICABLE)}
                >
                  {label(NOT_APPLICABLE, language)}
                </button>
              </div>
            </>
          )}

          <button
            className="portal-primary conversation-send"
            aria-label={w(busy ? "saving" : "send")}
            title={w(busy ? "saving" : "send")}
            disabled={locked || (!text.trim() && (!attachment || active === "description"))}
          >
            <Send size={18} aria-hidden="true" />
            <span>{w(busy ? "saving" : "send")}</span>
          </button>
        </div>
      </form>

      {currentComplaint && files.length > 0 && (
        <div className="chat-evidence-files" aria-live="polite">
          <strong>{w("evidenceFiles")}</strong>
          {files.map((file) => (
            <a
              className="portal-link"
              key={file.id}
              href={"/api/complaints/" + currentComplaint.id + "/evidence/" + file.id}
            >
              <Paperclip size={15} aria-hidden="true" />
              {file.name}
            </a>
          ))}
        </div>
      )}

      <small>
        <LockKeyhole size={15} aria-hidden="true" />
        {w("privacy")}
      </small>
    </div>
  );
}
