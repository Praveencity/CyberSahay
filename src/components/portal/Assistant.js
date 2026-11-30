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
import { api, LanguageSelect, Notice, useResource, useText } from "./shared";
import { Draft, formatComplaintText } from "./Review";
import { handleImagePaste, PendingAttachment } from "./Attachment";
import { maxEvidenceBytes, maxEvidenceFiles } from "../../config/evidence";
import { starters } from "./starters";
import {
  fields,
  progress,
  nextField,
  label,
  question,
  UNKNOWN,
  SKIPPED,
  NOT_APPLICABLE,
  sensitive,
  isRequired,
} from "../../lib/workflow";

const replyLimit = 3500;

function IncomingReply({ text }) {
  const words = text.split(/(?<=\s)(?=\S)/u);
  const interval = Math.min(34, 640 / words.length);
  return words.map((word, index) => (
    <span className="reply-word" key={index} style={{ "--word-delay": index * interval + "ms" }}>{word}</span>
  ));
}

export default function Assistant({ initialId, initialStarter }) {
  const { t, w, lang, setLang } = useText(),
    list = useResource("/api/complaints?stats=0"),
    existing = useResource(
      initialId ? "/api/complaints/" + encodeURIComponent(initialId) : null,
    );
  const [record, setRecord] = useState(null),
    [typedText, setText] = useState(null),
    [starter, setStarter] = useState(initialStarter),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [conflict, setConflict] = useState(false);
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
  const c = record || existing.data?.complaint,
    answers = c?.answers || {},
    cats = c?.category || "other",
    language = c?.language || lang,
    active = nextField(cats, answers);
  const followUp = Boolean(active && active !== "description");
  const lastReply = c?.messages?.at(-1);
  const questionInChat = followUp && lastReply?.role?.toLowerCase() === "assistant"
    && lastReply.field === active && lastReply.language === language && Boolean(lastReply.text);
  const placeholder = followUp ? (questionInChat ? undefined : question(active, language)) : w("composeHint");
  const loadingDraft = Boolean(initialId && !c);
  const messageCount = c?.messages?.length ?? 0;
  const hasMessages = messageCount > 0;
  const starting = !loadingDraft && !hasMessages && !answers.description;
  useEffect(() => {
    const input = composer.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
  }, [text, active, placeholder]);
  const locked = busy || conflict || !list.data || loadingDraft;
  const canChooseStarter = !text.trim() || starters.some(({ prompt }) => text === w(prompt));
  useEffect(() => {
    const log = transcript.current;
    if (messageCount && atLatest.current && log) log.scrollTop = log.scrollHeight;
  }, [messageCount, awaitingReply]);
  useEffect(() => {
    const log = transcript.current;
    if (!hasMessages || !log || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (atLatest.current) log.scrollTop = log.scrollHeight;
    });
    observer.observe(log);
    return () => observer.disconnect();
  }, [hasMessages]);
  function openPreview() {
    if (detailsDialog.current?.open) detailsDialog.current.close();
    setCopiedPreview(false);
    previewDialog.current?.showModal();
  }
  async function copyPreview() {
    if (!c) return;
    try {
      await navigator.clipboard.writeText(formatComplaintText(c, files));
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2500);
    } catch {}
  }
  function trackTranscriptScroll({ currentTarget: log }) {
    const nearBottom = log.scrollHeight - log.clientHeight - log.scrollTop <= 32;
    atLatest.current = nearBottom;
    setReadingHistory(!nearBottom);
  }
  function jumpToLatest() {
    const log = transcript.current;
    log.focus({ preventScroll: true });
    log.scrollTop = log.scrollHeight;
    atLatest.current = true;
    setReadingHistory(false);
  }
  function selectImage(file) {
    if (files.length >= maxEvidenceFiles) return setError("A complaint can have up to 5 evidence files.");
    if (file.size > maxEvidenceBytes) return setError("Each file must be 10 MB or smaller.");
    setError("");
    setAttachment(file);
  }
  async function send(value, skip = false) {
    if (locked || (!attachment && !value.trim())) return;
    if (active === "description" && !value.trim()) {
      setError("Describe the incident first.");
      return;
    }
    if (sensitive(value)) {
      setError("privacy");
      return;
    }
    setShowReplyOptions(false);
    setAwaitingReply(Boolean(value.trim()));
    setBusy(true);
    setError("");
    try {
      if (attachment) {
        const data = new FormData();
        data.set("file", attachment);
        if (c) {
          data.set("version", String(c.version));
          data.set("answer", value.trim());
        } else {
          data.set("fromChat", "1");
          data.set("description", value.trim());
          data.set("language", language);
        }
        const url = c ? "/api/complaints/" + c.id + "/evidence" : "/api/complaints/evidence";
        const result = await api(url, "POST", data);
        if (!c) window.history.replaceState(window.history.state, "", "/assistant?id=" + result.complaint.id);
        if (value.trim()) setNewReplyIndex(result.complaint.messages.length - 1);
        setRecord(result.complaint);
        setSavedFiles(result.files);
        setAttachment(null);
        setText("");
        return;
      }
      let current = c;
      if (!current) {
        current = (await api("/api/complaints", "POST", { language }))
          .complaint;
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
        { text: value.trim(), version: current.version, skip },
      );
      setNewReplyIndex(complaint.messages.length - 1);
      setRecord(complaint);
      setText("");
    } catch (e) {
      setError(e.message);
      if (e.status === 409) setConflict(true);
    } finally {
      setAwaitingReply(false);
      setBusy(false);
    }
  }
  async function reloadDraft() {
    setBusy(true);
    try {
      const result = await api("/api/complaints/" + c.id);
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
  async function changeLanguage(value) {
    if (!c) {
      setLang(value);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api("/api/complaints/" + c.id, "PATCH", {
        language: value,
        version: c.version,
      });
      await setLang(value, () => setRecord(result.complaint));
    } catch (e) {
      setError(e.message);
      if (e.status === 409) setConflict(true);
    } finally {
      setBusy(false);
    }
  }
  const meaningful = (k) =>
    answers[k] && ![UNKNOWN, SKIPPED, NOT_APPLICABLE].includes(answers[k]);
  const all = fields(cats),
    pct = progress(cats, answers);
  const previous = [
    ...(c ? [c] : []),
    ...(list.data?.complaints || []).filter((item) => item.id !== c?.id),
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
          aria-current={item.id === c?.id ? "page" : undefined}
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
      <strong>{c?.answers?.description ? label(cats, language) : "—"}</strong>
      <div className="portal-meter">
        <label htmlFor="completion">
          {w("progress")} · {pct}%
        </label>
        <progress id="completion" value={pct} max="100" />
      </div>
      {[
        ["collected", all.filter(meaningful)],
        ["missing", all.filter((k) => isRequired(k) && !meaningful(k))],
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
      {c && (
        <div className="portal-actions">
          <Link className="portal-secondary" href={"/complaints/" + c.id + "/evidence"}>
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
  function openPreview() {
    if (detailsDialog.current?.open) detailsDialog.current.close();
    setCopiedPreview(false);
    previewDialog.current?.showModal();
  }
  async function copyPreview() {
    if (!c) return;
    try {
      await navigator.clipboard.writeText(formatComplaintText(c, files));
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2500);
    } catch {}
  }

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
              <span>{w("details")}{c && <b className="draft-percent" aria-hidden="true"> {pct}%</b>}</span>
            </button>
            {c?.answers?.description && (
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
          if (e.target === previewDialog.current) previewDialog.current.close();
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
        {c && (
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
                href={"/complaints/" + c.id + "/preview"}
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
              <Draft c={c} files={files} />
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
            {["payment", "investment", "shopping", "job"].includes(cats) && (
              <p className="portal-guidance">
                {w("urgent")} <a href="tel:1930">1930</a> ·{" "}
                <a href="https://cybercrime.gov.in">cybercrime.gov.in</a>
              </p>
            )}
            {["blackmail", "harassment"].includes(cats) && (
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
                {c?.messages?.map((m, i) => {
                  const mine = m.role?.toLowerCase() === "user";
                  const incoming = !mine && i === newReplyIndex;
                  const message = [UNKNOWN, SKIPPED, NOT_APPLICABLE].includes(m.text) ? label(m.text, language) : m.text;
                  function openPreview() {
    if (detailsDialog.current?.open) detailsDialog.current.close();
    setCopiedPreview(false);
    previewDialog.current?.showModal();
  }
  async function copyPreview() {
    if (!c) return;
    try {
      await navigator.clipboard.writeText(formatComplaintText(c, files));
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2500);
    } catch {}
  }

  return (
                    <article key={m.id || i} className={"portal-bubble" + (mine ? " mine" : "")}>
                      <span className="sr-only">{w(mine ? "you" : "assistant")}: </span>
                      <p id={questionInChat && m === lastReply ? "current-chat-question" : undefined}>
                        {incoming ? <IncomingReply text={message} /> : message}
                      </p>
                      {!mine && m.source && <small>{w(m.source)}</small>}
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
              {active ? (
                <div className="composer-title">
                  <label htmlFor="assistant-reply">{w("message")}</label>
                  <span id="chat-length" className={text.length ? undefined : "sr-only"} data-near-limit={text.length >= replyLimit * .95}>
                    <span className="sr-only">{w("characters")} </span>{text.length} / {replyLimit}
                  </span>
                </div>
              ) : <strong>{w("done")}</strong>}
              <LanguageSelect value={language} onChange={changeLanguage} disabled={locked} />
            </div>
            {active ? (
              <form
                className={followUp ? undefined : "composer-inline"}
                onPaste={(event) => { if (!busy) handleImagePaste(event, selectImage, setError); }}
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
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !window.matchMedia("(pointer: coarse)").matches) {
                        e.preventDefault();
                        send(text);
                      }
                    }}
                    required={active === "description" || !attachment}
                    aria-describedby={questionInChat ? "current-chat-question chat-paste chat-length" : "chat-paste chat-length"}
                    maxLength={replyLimit}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                </div>
                <span className="sr-only" id="chat-paste">{w("pasteHint")}</span>
                {attachment && <PendingAttachment file={attachment} remove={() => setAttachment(null)} disabled={busy} w={w} />}
                <div className="portal-actions">
                  <input ref={picker} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                    const file = event.target.files[0];
                    if (file) selectImage(file);
                    event.target.value = "";
                  }} />
                  <button
                    className="portal-secondary conversation-attach"
                    type="button"
                    title={w("attachImage") + " · " + w("pasteHint")}
                    disabled={locked || files.length >= maxEvidenceFiles}
                    onClick={() => picker.current?.click()}
                  >
                    <Paperclip size={16} aria-hidden="true" /><span>{w("attachImage")}</span>
                  </button>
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
                    <Send size={18} aria-hidden="true" /><span>{w(busy ? "saving" : "send")}</span>
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                className="portal-primary"
                onClick={openPreview}
              >
                <FileText size={18} />
                {w("preview")}
              </button>
            )}
            {c && files.length > 0 && (
              <div className="chat-evidence-files" aria-live="polite">
                <strong>{w("evidenceFiles")}</strong>
                {files.map(file => (
                  <a className="portal-link" key={file.id} href={"/api/complaints/" + c.id + "/evidence/" + file.id}>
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
