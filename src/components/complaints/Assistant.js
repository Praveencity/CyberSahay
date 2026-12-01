"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  MessageCircle,
  Send,
  PanelRightOpen,
  X,
  BookOpen,
  LayoutDashboard,
  FileText,
  Plus,
  ShieldCheck,
  History,
  FolderOpen,
  LockKeyhole,
  Paperclip,
  ClipboardList,
  ChevronDown,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import { api, LanguageSelect, Notice, useResource, useText } from "../ui/shared";
import { Draft, formatComplaintText } from "./Review";
import { handleImagePaste, PendingAttachment } from "./Attachment";
import { maxEvidenceBytes, maxEvidenceFiles } from "@/config/evidence";
import { starters } from "@/config/starters";
import {
  fieldsForComplaint,
  getRelatedCategories,
  progress,
  nextField,
  label,
  question,
  UNKNOWN,
  SKIPPED,
  NOT_APPLICABLE,
  sensitive,
  isRequired,
} from "@/lib/workflow";

const replyLimit = 3500;

// Display the assistant’s newest reply in the transcript.
function IncomingReply({ text }) {
  const words = text.split(/(?<=\s)(?=\S)/u);
  const interval = Math.min(34, 640 / words.length);
  return words.map((word, index) => (
    <span className="reply-word" key={index} style={{ "--word-delay": index * interval + "ms" }}>{word}</span>
  ));
}

// Guided AI interview screen for building a complaint draft step-by-step.
// Workflow:
// 1. Loads existing draft (if ?id=... is present) and recent drafts for the history drawer.
// 2. When the user submits an answer:
//    - If no draft exists yet, POST /api/complaints creates an empty draft first.
//    - POST /api/complaints/[id]/chat saves the answer, extracts facts, and gets the next question.
//    - If a file is attached, POST /api/complaints/evidence or /api/complaints/[id]/evidence saves both file and answer together.
export default function Assistant({ initialId, initialStarter }) {
  const { t, w, lang, setLang } = useText();
  const list = useResource("/api/complaints?stats=0");
  const existing = useResource(
    initialId ? "/api/complaints/" + encodeURIComponent(initialId) : null,
  );
  const [record, setRecord] = useState(null);
  const [typedText, setText] = useState(null);
  const [starter, setStarter] = useState(initialStarter);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [newReplyIndex, setNewReplyIndex] = useState(null);
  const [awaitingReply, setAwaitingReply] = useState(false);
  const [readingHistory, setReadingHistory] = useState(false);
  const [showReplyOptions, setShowReplyOptions] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [savedFiles, setSavedFiles] = useState(null);
  const files = savedFiles ?? existing.data?.files ?? [];
  const picker = useRef(null);
  const text = typedText ?? (starter ? w(starter) : "");
  const detailsDialog = useRef(null);
  const historyDialog = useRef(null);
  const previewDialog = useRef(null);
  const [copiedPreview, setCopiedPreview] = useState(false);
  const transcript = useRef(null);
  const atLatest = useRef(true);
  const composer = useRef(null);
  const currentComplaint = record || existing.data?.complaint;
  const answers = currentComplaint?.answers || {};
  const category = currentComplaint?.category || "other";
  const language = currentComplaint?.language || lang;
  const active = nextField(category, answers);
  const followUp = Boolean(active && active !== "description");
  const lastReply = currentComplaint?.messages?.at(-1);
  const questionInChat = followUp && lastReply?.role?.toLowerCase() === "assistant"
    && lastReply.field === active && lastReply.language === language && Boolean(lastReply.text);
  const placeholder = active
    ? followUp
      ? questionInChat
        ? undefined
        : question(active, language)
      : w("composeHint")
    : t(
        "Ask a follow-up question (e.g. how to file on cybercrime.gov.in or block bank access)...",
        "कोई अगला सवाल पूछें (जैसे cybercrime.gov.in पर शिकायत कैसे दर्ज करें)...",
        "ਅਗਲਾ ਸਵਾਲ ਪੁੱਛੋ (ਜਿਵੇਂ cybercrime.gov.in ਉੱਤੇ ਸ਼ਿਕਾਇਤ ਕਿਵੇਂ ਦਰਜ ਕਰੀਏ)...",
      );
  const loadingDraft = Boolean(initialId && !currentComplaint);
  const messageCount = currentComplaint?.messages?.length ?? 0;
  const hasMessages = messageCount > 0;
  const starting = !loadingDraft && !hasMessages && !answers.description;
  useEffect(() => {
    const input = composer.current;
    if (!input) {
      return;
    }
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
  }, [text, active, placeholder]);
  const locked = busy || conflict || loadingDraft;
  const canChooseStarter = !text.trim() || starters.some(({ prompt }) => text === w(prompt));
  useEffect(() => {
    const log = transcript.current;
    if (messageCount && atLatest.current && log) {
      log.scrollTop = log.scrollHeight;
    }
  }, [messageCount, awaitingReply]);
  useEffect(() => {
    const log = transcript.current;
    const inner = log?.firstElementChild;
    if (!hasMessages || !log || !inner || typeof ResizeObserver === "undefined") {
      return;
    }
    // Observe the inner message list so newly typed/animated replies scroll cleanly to the bottom.
    const observer = new ResizeObserver(() => {
      if (atLatest.current) {
        log.scrollTop = log.scrollHeight;
        setReadingHistory(false);
      }
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, [hasMessages]);

  // Show the current draft as a complaint letter.
  function openPreview() {
    if (detailsDialog.current?.open) {
      detailsDialog.current.close();
    }
    setCopiedPreview(false);
    previewDialog.current?.showModal();
  }

  // Copy the draft as plain text.
  async function copyPreview() {
    if (!currentComplaint) {
      return;
    }
    try {
      await navigator.clipboard.writeText(formatComplaintText(currentComplaint, files));
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2500);
    } catch {}
  }

  // Remember when the reader scrolls up to an older answer.
  function trackTranscriptScroll({ currentTarget: log }) {
    const nearBottom = log.scrollHeight - log.clientHeight - log.scrollTop <= 32;
    atLatest.current = nearBottom;
    setReadingHistory(!nearBottom);
  }

  // Move the transcript to its most recent message.
  function jumpToLatest() {
    const log = transcript.current;
    log.focus({ preventScroll: true });
    log.scrollTop = log.scrollHeight;
    atLatest.current = true;
    setReadingHistory(false);
  }

  // Check the selected file before adding it to the next message.
  function selectImage(file) {
    if (files.length >= maxEvidenceFiles) {
      setError("A complaint can have up to 5 evidence files.");
      return;
    }
    if (file.size > maxEvidenceBytes) {
      setError("Each file must be 10 MB or smaller.");
      return;
    }
    setError("");
    setAttachment(file);
  }

  // Save the answer or attachment and display the updated conversation.
  async function send(value, skip = false) {
    const answer = value.trim();
    if (locked || (!attachment && !answer)) {
      return;
    }
    if (active === "description" && !answer) {
      setError("Describe the incident first.");
      return;
    }
    if (sensitive(value)) {
      setError("privacy");
      return;
    }
    setShowReplyOptions(false);
    setAwaitingReply(Boolean(answer));
    setBusy(true);
    setError("");
    try {
      if (attachment) {
        // Evidence uploads carry the file and, when present, the chat answer.
        const data = new FormData();
        data.set("file", attachment);
        if (currentComplaint) {
          data.set("version", String(currentComplaint.version));
          data.set("answer", answer);
        } else {
          data.set("fromChat", "1");
          data.set("description", answer);
          data.set("language", language);
        }
        const url = currentComplaint
          ? "/api/complaints/" + currentComplaint.id + "/evidence"
          : "/api/complaints/evidence";
        const result = await api(url, "POST", data);
        if (!currentComplaint) {
          window.history.replaceState(
            window.history.state,
            "",
            "/assistant?id=" + result.complaint.id,
          );
        }
        if (answer) {
          setNewReplyIndex(result.complaint.messages.length - 1);
        }
        setRecord(result.complaint);
        setSavedFiles(result.files);
        setAttachment(null);
        setText("");
        return;
      }
      // The first text-only turn needs a saved draft ID before it can send an answer.
      let current = currentComplaint;
      if (!current) {
        const result = await api("/api/complaints", "POST", { language });
        current = result.complaint;
        setRecord(current);
        window.history.replaceState(
          window.history.state,
          "",
          "/assistant?id=" + current.id,
        );
      }
      const { complaint } = await api(
        "/api/complaints/" + current.id + "/chat",
        "POST",
        { text: answer, version: current.version, skip },
      );
      setNewReplyIndex(complaint.messages.length - 1);
      setRecord(complaint);
      setText("");
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        setConflict(true);
      }
    } finally {
      setAwaitingReply(false);
      setBusy(false);
    }
  }

  // Replace the saved record while keeping the unsent answer in the composer.
  async function reloadDraft() {
    setBusy(true);
    try {
      const result = await api("/api/complaints/" + currentComplaint.id);
      setRecord(result.complaint);
      setSavedFiles(result.files);
      setConflict(false);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Save the selected language for this draft.
  async function changeLanguage(value) {
    if (!currentComplaint) {
      setLang(value);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api("/api/complaints/" + currentComplaint.id, "PATCH", {
        language: value,
        version: currentComplaint.version,
      });
      await setLang(value, () => setRecord(result.complaint));
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        setConflict(true);
      }
    } finally {
      setBusy(false);
    }
  }
  const meaningful = (k) =>
    answers[k] && ![UNKNOWN, SKIPPED, NOT_APPLICABLE].includes(answers[k]);
  const relatedCategories = getRelatedCategories(answers, category);
  const categoryFields = fieldsForComplaint(category, relatedCategories);
  const completionPercent = progress(category, answers);
  const previous = [
    ...(currentComplaint ? [currentComplaint] : []),
    ...(list.data?.complaints || []).filter((item) => item.id !== currentComplaint?.id),
  ];
  const history = (
    <>
      <a className="portal-primary" href="/assistant">
        <Plus size={16} />
        {w("newChat")}
      </a>
      {previous.length > 0 && <h3>{w("recentChats")}</h3>}
      {!list.data && !list.error && <p className="chat-history-empty" role="status">{w("loading")}</p>}
      {list.data && !previous.length && (
        <div className="chat-history-empty"><MessageCircle size={20} aria-hidden="true" /><p>{w("historyHint")}</p></div>
      )}
      {previous.slice(0, 8).map((item) => (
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
    </>
  );
  const details = (
    <>
      <p>{w("category")}</p>
      <strong>{currentComplaint?.answers?.description ? label(category, language) : "—"}</strong>
      <div className="portal-meter">
        <label htmlFor="completion">
          {w("progress")} · {completionPercent}%
        </label>
        <progress id="completion" value={completionPercent} max="100" />
      </div>
      {[
        ["collected", categoryFields.filter(meaningful)],
        ["missing", categoryFields.filter((k) => isRequired(k) && !meaningful(k))],
      ].map(([heading, keys]) => (
        <div key={heading}>
          <h3>{w(heading)}</h3>
          <ul>
            {keys.map((k) => (
              <li key={k}>{label(k, language)}</li>
            ))}
          </ul>
          {!keys.length && <p>{w("none")}</p>}
        </div>
      ))}
      <div className="chat-preparation"><h3>{w("keepReady")}</h3><p>{w("keepReadyBody")}</p></div>
      {currentComplaint && (
        <div className="portal-actions">
          <Link className="portal-secondary" href={"/complaints/" + currentComplaint.id + "/evidence"}>
            {w("manageEvidence")}
          </Link>
          <button
            type="button"
            className="portal-secondary"
            onClick={openPreview}
          >
            {w("preview")}
          </button>
        </div>
      )}
    </>
  );

  return (
    <main className="conversation-workspace">
      <aside className="conversation-controls" aria-labelledby="conversation-heading">
        <div className="conversation-toolbar">
          <h1 id="conversation-heading"><span><MessageCircle size={22} aria-hidden="true" /></span>{w("assistant")}</h1>
          <div className="conversation-tools">
            <button
              type="button"
              onClick={() => historyDialog.current?.showModal()}
              aria-haspopup="dialog"
              aria-controls="chat-history"
            >
              <History size={18} aria-hidden="true" />
              <span>{w("chats")}</span>
            </button>
            <button
              type="button"
              onClick={() => detailsDialog.current?.showModal()}
              aria-label={w("details")}
              aria-haspopup="dialog"
              aria-controls="complaint-details"
            >
              <PanelRightOpen size={18} aria-hidden="true" />
              <span>{w("details")}{currentComplaint && <b className="draft-percent" aria-hidden="true"> {completionPercent}%</b>}</span>
            </button>
            {currentComplaint?.answers?.description && (
              <button
                type="button"
                className="conversation-review"
                onClick={openPreview}
                aria-haspopup="dialog"
                aria-controls="complaint-preview"
              >
                <FileText size={18} aria-hidden="true" />
                <span>{w("preview")}</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      <dialog ref={historyDialog} id="chat-history" className="conversation-panel conversation-sidebar" aria-labelledby="chat-history-title">
        <header className="conversation-panel-heading">
          <h2 id="chat-history-title">{w("chats")}</h2>
          <button type="button" onClick={() => historyDialog.current?.close()} aria-label={w("closePanel")}>
            <X size={21} aria-hidden="true" />
          </button>
        </header>
        <div className="conversation-history">{history}</div>
        <nav className="conversation-sidebar-links">
          <Link href="/dashboard"><LayoutDashboard size={19} aria-hidden="true" />{w("overview")}</Link>
          <Link href="/awareness"><BookOpen size={19} aria-hidden="true" />{w("awareness")}</Link>
        </nav>
      </dialog>
      <dialog ref={detailsDialog} id="complaint-details" className="conversation-panel conversation-details" aria-labelledby="complaint-details-title">
        <header className="conversation-panel-heading">
          <h2 id="complaint-details-title">{w("details")}</h2>
          <button type="button" onClick={() => detailsDialog.current?.close()} aria-label={w("closePanel")}>
            <X size={21} aria-hidden="true" />
          </button>
        </header>
        {details}
      </dialog>
      <dialog
        ref={previewDialog}
        id="complaint-preview"
        className="conversation-preview-dialog"
        aria-labelledby="complaint-preview-title"
        onClick={(e) => {
          if (e.target === previewDialog.current) {
            previewDialog.current.close();
          }
        }}
      >
        <header className="conversation-panel-heading">
          <h2 id="complaint-preview-title">{w("preview")}</h2>
          <button
            type="button"
            onClick={() => previewDialog.current?.close()}
            aria-label={w("closePanel")}
          >
            <X size={21} aria-hidden="true" />
          </button>
        </header>
        {currentComplaint && (
          <>
            <div className="portal-actions conversation-preview-actions">
              <button
                type="button"
                className="portal-secondary"
                onClick={copyPreview}
              >
                {copiedPreview ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copiedPreview
                  ? t("Copied", "कॉपी हो गया", "ਕਾਪੀ ਹੋ ਗਿਆ")
                  : t("Copy text", "टेक्स्ट कॉपी करें", "ਟੈਕਸਟ ਕਾਪੀ ਕਰੋ")}
              </button>
              <Link
                className="portal-primary"
                href={"/complaints/" + currentComplaint.id + "/preview"}
                onClick={() => previewDialog.current?.close()}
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

      <div className={"conversation-body" + (starting ? " is-new" : "")}>
        <div className="conversation-thread">
          <div className="conversation-notices">
            <Notice
              error={existing.error || list.error}
              onRetry={() => {
                existing.reload();
                list.reload();
              }}
            />
            {["payment", "investment", "shopping", "job"].includes(category) && (
              <p className="portal-guidance">
                {w("urgent")} <a href="tel:1930">1930</a> ·{" "}
                <a href="https://cybercrime.gov.in">cybercrime.gov.in</a>
              </p>
            )}
            {["blackmail", "harassment"].includes(category) && (
              <p className="portal-guidance">{w("danger")}</p>
            )}
          </div>
          <div className="conversation-message-area">
            <div
              ref={transcript}
              className="conversation-feed"
              role="region"
              aria-label={w("transcript")}
              tabIndex={0}
              onScroll={trackTranscriptScroll}
            >
              <div className="portal-log" role="log" aria-live="polite">
                {loadingDraft ? (
                  !existing.error && <p role="status">{w("loading")}</p>
                ) : starting ? (
                  <div className="chat-introduction">
                    <h2>{w("incidentWelcome")}</h2>
                    <p>{w("welcomeBody")}</p>
                  </div>
                ) : (
                  <article className="portal-bubble">
                    <span className="sr-only">{w("assistant")}: </span>
                    <p>{w("intro")}</p>
                  </article>
                )}
                {currentComplaint?.messages?.map((messageEntry, index) => {
                  const mine = messageEntry.role?.toLowerCase() === "user";
                  const incoming = !mine && index === newReplyIndex;
                  const message = [UNKNOWN, SKIPPED, NOT_APPLICABLE].includes(messageEntry.text) ? label(messageEntry.text, language) : messageEntry.text;
                  return (
                    <article key={messageEntry.id || index} className={"portal-bubble" + (mine ? " mine" : "")}>
                      <span className="sr-only">{w(mine ? "you" : "assistant")}: </span>
                      <p id={questionInChat && messageEntry === lastReply ? "current-chat-question" : undefined}>
                        {incoming ? <IncomingReply text={message} /> : message}
                      </p>
                      {!mine && messageEntry.source && <small>{w(messageEntry.source)}</small>}
                    </article>
                  );
                })}
                {awaitingReply && (
                  <div className="portal-bubble reply-pending">
                    <ShieldCheck size={16} aria-hidden="true" />
                    <span>{w("preparingReply")}</span>
                    <span className="typing-dots" aria-hidden="true"><i /><i /><i /></span>
                  </div>
                )}
              </div>
            </div>
            {starting && (
              <aside className="chat-quick-start" aria-labelledby="starter-title">
                <h2 id="starter-title">{w("startWithPrompt")}</h2>
                <div className="chat-starters">
                  {starters.map(({ id, topic, Icon, title, prompt }) => (
                    <button
                      type="button"
                      key={id}
                      data-topic={topic}
                      aria-pressed={text === w(prompt)}
                      disabled={locked || !canChooseStarter}
                      onClick={() => {
                        setStarter(prompt);
                        setText(null);
                        composer.current?.focus({ preventScroll: true });
                      }}
                    >
                      <span className="chat-starter-icon"><Icon size={19} aria-hidden="true" /></span>
                      <span>{w(title)}</span>
                    </button>
                  ))}
                </div>
                <div className="chat-preparation">
                  <h3><ClipboardList size={18} aria-hidden="true" />{w("keepReady")}</h3>
                  <p>{w("keepReadyBody")}</p>
                </div>
              </aside>
            )}
            {readingHistory && (
              <button type="button" className="conversation-latest" onClick={jumpToLatest}>
                <ChevronDown size={16} aria-hidden="true" />{w("latestMessages")}
              </button>
            )}
          </div>
          <div className="portal-compose">
            <Notice error={error} />
            <Notice
              error={conflict ? "chatConflict" : ""}
              onRetry={reloadDraft}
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
                <button
                  type="button"
                  className="portal-primary"
                  onClick={openPreview}
                >
                  <FileText size={16} aria-hidden="true" />
                  {w("preview")}
                </button>
              )}
              <LanguageSelect value={language} onChange={changeLanguage} disabled={locked} />
            </div>
            <form
              className={followUp || !active ? undefined : "composer-inline"}
              onPaste={(event) => {
                if (!busy) {
                  handleImagePaste(event, selectImage, setError);
                }
              }}
              onSubmit={(e) => {
                e.preventDefault();
                send(text);
              }}
            >
              <div className="portal-field">
                <textarea
                  id="assistant-reply"
                  ref={composer}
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
                      send(text);
                    }
                  }}
                  required={active === "description" || !attachment}
                  aria-describedby={
                    questionInChat ? "current-chat-question chat-paste chat-length" : "chat-paste chat-length"
                  }
                  maxLength={replyLimit}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>
              <span className="sr-only" id="chat-paste">{w("pasteHint")}</span>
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
                  ref={picker}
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
                    onClick={() => picker.current?.click()}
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
                        onClick={() => send(SKIPPED, true)}
                      >
                        {w("skip")}
                      </button>
                      <button
                        className="portal-secondary"
                        type="button"
                        disabled={locked}
                        onClick={() => send(UNKNOWN)}
                      >
                        {w("unknown")}
                      </button>
                      <button
                        className="portal-secondary"
                        type="button"
                        disabled={locked}
                        onClick={() => send(NOT_APPLICABLE)}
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
                {files.map(file => (
                  <a className="portal-link" key={file.id} href={"/api/complaints/" + currentComplaint.id + "/evidence/" + file.id}>
                    <Paperclip size={15} aria-hidden="true" />{file.name}
                  </a>
                ))}
              </div>
            )}
            <small><LockKeyhole size={15} aria-hidden="true" />{w("privacy")}</small>
          </div>
        </div>
      </div>
    </main>
  );
}
