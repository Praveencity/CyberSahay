"use client";

import { useRef, useState } from "react";
import { FileText, History, MessageCircle, PanelRightOpen } from "lucide-react";
import { starters } from "@/config/starters";
import { useResource } from "@/hooks/useResource";
import { api } from "@/lib/api";
import { nextField, progress, question, sensitive } from "@/lib/complaints/workflow";
import { useText } from "@/hooks/useText";
import ChatHistory from "./ChatHistory";
import ChatInput from "./ChatInput";
import ChatMessages from "./ChatMessages";
import ComplaintPreviewDialog from "./ComplaintPreviewDialog";
import ComplaintProgress from "./ComplaintProgress";

// Guided AI interview coordinator for building a complaint draft step-by-step.
// Workflow:
// 1. Loads an existing draft (when ?id=... is provided) and recent drafts for history.
// 2. When the user submits an answer or image attachment:
//    - Creates a new draft first if one does not exist yet.
//    - Sends the answer/attachment to the backend API and updates the draft in place.
// 3. Coordinates child dialogs for History, Details/Progress, and Live Complaint Preview.
export default function ComplaintAssistant({ initialId, initialStarter }) {
  const { t, w, lang, setLang } = useText();
  const list = useResource("/api/complaints?stats=0");
  const existing = useResource(
    initialId ? "/api/complaints/" + encodeURIComponent(initialId) : null,
  );

  const [typedText, setTypedText] = useState(null);
  const [starter, setStarter] = useState(initialStarter);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [newReplyIndex, setNewReplyIndex] = useState(null);
  const [awaitingReply, setAwaitingReply] = useState(false);

  const detailsDialog = useRef(null);
  const historyDialog = useRef(null);
  const previewDialog = useRef(null);
  const composerRef = useRef(null);

  const currentComplaint = existing.data?.complaint || null;
  const files = existing.data?.files ?? [];
  const answers = currentComplaint?.answers || {};
  const category = currentComplaint?.category || "other";
  const language = currentComplaint?.language || lang;
  const completionPercent = progress(category, answers);

  const active = nextField(category, answers);
  const followUp = Boolean(active && active !== "description");
  const lastReply = currentComplaint?.messages?.at(-1);
  const questionInChat =
    followUp &&
    lastReply?.role?.toLowerCase() === "assistant" &&
    lastReply.field === active &&
    lastReply.language === language &&
    Boolean(lastReply.text);

  const text = typedText ?? (starter ? w(starter) : "");
  const loadingDraft = Boolean(initialId && !currentComplaint);
  const hasMessages = (currentComplaint?.messages?.length ?? 0) > 0;
  const starting = !loadingDraft && !hasMessages && !answers.description;
  const locked = busy || conflict || loadingDraft;
  const canChooseStarter = !text.trim() || starters.some(({ prompt }) => text === w(prompt));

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

  function openPreview() {
    if (detailsDialog.current?.open) {
      detailsDialog.current.close();
    }
    previewDialog.current?.showModal();
  }

  function updateStoredComplaint(complaint, updatedFiles) {
    existing.setData((prev) => ({
      complaint,
      files: updatedFiles ?? prev?.files ?? [],
    }));
  }

  async function sendWithAttachment(answer, attachment) {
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
    updateStoredComplaint(result.complaint, result.files);
  }

  async function sendTextAnswer(answer, skip) {
    let draft = currentComplaint;
    if (!draft) {
      const created = await api("/api/complaints", "POST", { language });
      draft = created.complaint;
      updateStoredComplaint(draft, []);
      window.history.replaceState(window.history.state, "", "/assistant?id=" + draft.id);
    }

    const { complaint } = await api("/api/complaints/" + draft.id + "/chat", "POST", {
      text: answer,
      version: draft.version,
      skip,
    });
    setNewReplyIndex(complaint.messages.length - 1);
    updateStoredComplaint(complaint);
  }

  async function send(value, { skip = false, attachment = null } = {}) {
    const answer = value.trim();
    if (locked || (!attachment && !answer)) {
      return false;
    }
    if (active === "description" && !answer) {
      setError("Describe the incident first.");
      return false;
    }
    if (sensitive(value)) {
      setError("privacy");
      return false;
    }

    setAwaitingReply(Boolean(answer));
    setBusy(true);
    setError("");
    try {
      if (attachment) {
        await sendWithAttachment(answer, attachment);
      } else {
        await sendTextAnswer(answer, skip);
      }
      setTypedText("");
      return true;
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        setConflict(true);
      }
      return false;
    } finally {
      setAwaitingReply(false);
      setBusy(false);
    }
  }

  async function reloadDraft() {
    setBusy(true);
    try {
      const result = await api("/api/complaints/" + currentComplaint.id);
      updateStoredComplaint(result.complaint, result.files);
      setConflict(false);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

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
      await setLang(value, () => updateStoredComplaint(result.complaint));
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        setConflict(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="conversation-workspace">
      <aside className="conversation-controls" aria-labelledby="conversation-heading">
        <div className="conversation-toolbar">
          <h1 id="conversation-heading">
            <span>
              <MessageCircle size={22} aria-hidden="true" />
            </span>
            {w("assistant")}
          </h1>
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
              <span>
                {w("details")}
                {currentComplaint && (
                  <b className="draft-percent" aria-hidden="true">
                    {" "}
                    {completionPercent}%
                  </b>
                )}
              </span>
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

      <ChatHistory
        dialogRef={historyDialog}
        listData={list.data}
        listError={list.error}
        currentComplaint={currentComplaint}
        lang={lang}
        w={w}
      />

      <ComplaintProgress
        dialogRef={detailsDialog}
        currentComplaint={currentComplaint}
        category={category}
        answers={answers}
        language={language}
        onOpenPreview={openPreview}
        w={w}
      />

      <ComplaintPreviewDialog
        dialogRef={previewDialog}
        currentComplaint={currentComplaint}
        files={files}
        t={t}
        w={w}
      />

      <div className={"conversation-body" + (starting ? " is-new" : "")}>
        <div className="conversation-thread">
          <ChatMessages
            category={category}
            loadingDraft={loadingDraft}
            loadError={existing.error || list.error}
            onRetryLoad={() => {
              existing.reload();
              list.reload();
            }}
            starting={starting}
            messages={currentComplaint?.messages}
            newReplyIndex={newReplyIndex}
            awaitingReply={awaitingReply}
            questionInChat={questionInChat}
            lastReply={lastReply}
            language={language}
            text={text}
            canChooseStarter={canChooseStarter}
            locked={locked}
            onSelectStarter={(prompt) => {
              setStarter(prompt);
              setTypedText(null);
              composerRef.current?.focus({ preventScroll: true });
            }}
            w={w}
          />

          <ChatInput
            composerRef={composerRef}
            text={text}
            onChangeText={setTypedText}
            active={active}
            followUp={followUp}
            questionInChat={questionInChat}
            placeholder={placeholder}
            language={language}
            onChangeLanguage={changeLanguage}
            files={files}
            currentComplaint={currentComplaint}
            busy={busy}
            locked={locked}
            conflict={conflict}
            error={error}
            onError={setError}
            onReloadDraft={reloadDraft}
            onSend={send}
            onOpenPreview={openPreview}
            w={w}
          />
        </div>
      </div>
    </main>
  );
}
