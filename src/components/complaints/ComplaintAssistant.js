"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { History, PanelRightClose, PanelRightOpen, ShieldAlert, X } from "lucide-react";
import { useScopedLanguageTransition } from "@/components/layout/LanguageProvider";
import { Notice } from "@/components/ui/PortalUI";
import { evidenceFilename } from "@/config/evidence";
import { starters } from "@/config/starters";
import { useResource } from "@/hooks/useResource";
import { useText } from "@/hooks/useText";
import { api } from "@/lib/api";
import {
  assistanceView, hasFact, questionNeedsAnswer, quickReplyOptions, replyQuestion,
} from "@/lib/complaints/assistance";
import { isRequired, label, NOT_APPLICABLE, sensitive } from "@/lib/complaints/workflow";
import { words } from "@/locales/portal";
import ChatHistory from "./ChatHistory";
import ChatInput from "./ChatInput";
import ChatMessages from "./ChatMessages";
import ComplaintPreviewDialog from "./ComplaintPreviewDialog";
import IncidentPanel from "./IncidentPanel";
import SubmissionGuide from "./SubmissionGuide";
import "./assistant.css";

// Match the attempted message and attachment against the changes to the saved draft.
function checkDraftHasTurn(result, attempt) {
  if (!attempt || result.complaint.version <= attempt.version) {
    return false;
  }

  const newMessages = result.complaint.messages?.slice(attempt.messageCount) || [];
  const messageSaved =
    !attempt.text ||
    (newMessages[0]?.role === "user" &&
      newMessages[0].text === attempt.text &&
      newMessages[1]?.role === "assistant");

  const fileSaved =
    !attempt.attachment ||
    result.files?.some(
      (file) =>
        !attempt.fileIds.includes(file.id) &&
        file.name === evidenceFilename(attempt.attachment.name) &&
        file.size === attempt.attachment.size
    );

  return messageSaved && fileSaved;
}

export default function ComplaintAssistant({ initialId, initialStarter, suggestedStarter }) {
  const router = useRouter();
  const { t: translate, lang } = useText();
  const { scopedPhase, runScopedTransition } = useScopedLanguageTransition();

  const complaintList = useResource("/api/complaints?stats=0&titles=1");
  const existingComplaint = useResource(
    initialId ? "/api/complaints/" + encodeURIComponent(initialId) : null
  );

  const [typedText, setTypedText] = useState(null);
  const [starter, setStarter] = useState(initialStarter);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [hasConflict, setHasConflict] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [pendingMessage, setPendingMessage] = useState(null);
  const [failedAttempt, setFailedAttempt] = useState(null);
  const [attachment, setAttachment] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isReportingOpen, setIsReportingOpen] = useState(false);

  const detailsDialogRef = useRef(null);
  const reportingDialogRef = useRef(null);
  const historyDialogRef = useRef(null);
  const previewDialogRef = useRef(null);
  const composerRef = useRef(null);
  const incidentPanelRef = useRef(null);
  const isSendingRef = useRef(false);
  const lastAttemptRef = useRef(null);

  const currentComplaint = existingComplaint.data?.complaint || null;
  const files = existingComplaint.data?.files ?? [];
  const answers = currentComplaint?.answers || {};
  // Existing conversations use their saved language. New drafts start in the portal language.
  const language = currentComplaint?.language || lang;
  const w = (key) => words(key, language);
  const t = (en, hi, pa) => translate(en, hi, pa, language);

  const view = currentComplaint ? assistanceView(currentComplaint, files) : null;
  const urgentActions =
    view?.actions.filter(({ priority, completed }) => priority === "urgent" && !completed) || [];
  const lastReply = currentComplaint?.messages?.at(-1);
  const hasMatchingReply = lastReply?.role === "assistant" && lastReply.language === language;

  const text = typedText ?? (starter ? w(starter) : "");
  const isLoadingDraft = Boolean(initialId && !currentComplaint);
  const isStarting =
    !isLoadingDraft &&
    !hasStarted &&
    !pendingMessage &&
    !currentComplaint?.messages?.length &&
    !answers.description;
  const isLocked = isBusy || hasConflict || isLoadingDraft;
  const canChooseStarter = !text.trim() || starters.some(({ prompt }) => text === w(prompt));

  const draftKey = currentComplaint?.id || "new";
  const [panelPreference, setPanelPreference] = useState({ key: draftKey, open: null });

  const hasUsefulIncidentInfo = Boolean(
    currentComplaint &&
      view &&
      (view.ready ||
        hasFact(answers.description) ||
        currentComplaint.category !== "other" ||
        view.related.length > 0 ||
        view.confirmed.length > 0 ||
        view.conflicts.length > 0 ||
        view.state.categoryConfirmed ||
        view.actions.length > 0 ||
        files.length > 0 ||
        view.state.timeline?.length > 0 ||
        view.state.pending?.length > 0)
  );
  // Keep the manual panel preference scoped to the draft it was set on.
  const savedPreference = panelPreference.key === draftKey ? panelPreference.open : null;
  const isPanelOpen = savedPreference ?? hasUsefulIncidentInfo;

  function openReportingGuide() {
    setIsReportingOpen(true);
    reportingDialogRef.current?.showModal();
  }

  function openDetailsPanel(nextTab = activeTab) {
    setActiveTab(nextTab);
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setPanelPreference({ key: draftKey, open: true });
      requestAnimationFrame(() => {
        incidentPanelRef.current?.querySelector('[aria-selected="true"]')?.focus();
      });
      return;
    }

    setIsDetailsOpen(true);
    detailsDialogRef.current?.showModal();
  }

  function handleToggleDetails() {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      const nextOpen = !isPanelOpen;
      setPanelPreference({ key: draftKey, open: nextOpen });
      if (nextOpen) {
        requestAnimationFrame(() => {
          incidentPanelRef.current?.querySelector('[aria-selected="true"]')?.focus();
        });
      }
      return;
    }

    setIsDetailsOpen(true);
    detailsDialogRef.current?.showModal();
  }

  function openPreviewDialog() {
    detailsDialogRef.current?.close();
    setIsPreviewOpen(true);
    previewDialogRef.current?.showModal();
  }

  function rememberDraftInUrl(complaintId) {
    // Keep this composer mounted while giving a browser reload an incident to resume.
    window.history.replaceState(null, "", "/assistant?id=" + encodeURIComponent(complaintId));
  }

  function updateStoredComplaint(complaint, updatedFiles) {
    existingComplaint.setData((prev) => ({
      complaint,
      files: updatedFiles ?? prev?.files ?? [],
    }));
  }

  function resetComposerAfterSend() {
    lastAttemptRef.current = null;
    setTypedText("");
    setAttachment(null);
    setFailedAttempt(null);
    setError("");
    setHasConflict(false);
  }

  async function handleSend(value, { attachment: file = null } = {}) {
    const answer = value.trim();
    if (isSendingRef.current || isLocked || (!file && !answer)) {
      return;
    }
    if (sensitive(value)) {
      setError("privacy");
      return;
    }

    isSendingRef.current = true;
    setHasStarted(true);
    setPendingMessage({ text: answer, attachment: file });
    setTypedText("");
    setAttachment(null);
    setFailedAttempt(null);
    setIsBusy(true);
    setError("");

    try {
      let draft = currentComplaint;
      let draftFiles = files;
      const previousAttempt = lastAttemptRef.current;

      if (draft && previousAttempt) {
        // A response can be lost after the server commits. Check the saved turn before retrying.
        const latest = await api(`/api/complaints/${draft.id}`);
        const isSameTurn =
          previousAttempt.text === answer && previousAttempt.attachment === file;

        if (checkDraftHasTurn(latest, previousAttempt)) {
          updateStoredComplaint(latest.complaint, latest.files);
          if (isSameTurn) {
            resetComposerAfterSend();
            return;
          }
        } else if (latest.complaint.version !== previousAttempt.version) {
          const changed = new Error("This draft changed. Reload before continuing.");
          changed.status = 409;
          throw changed;
        }

        draft = latest.complaint;
        draftFiles = latest.files || [];
      }

      if (!draft) {
        const created = await api("/api/complaints", "POST", { language });
        draft = created.complaint;
        updateStoredComplaint(draft, []);
        rememberDraftInUrl(draft.id);
      }

      // Record the draft before sending so a later retry can check what was saved.
      lastAttemptRef.current = {
        text: answer,
        attachment: file,
        version: draft.version,
        messageCount: draft.messages?.length || 0,
        fileIds: draftFiles.map(({ id }) => id),
      };

      const endpoint = `/api/complaints/${draft.id}`;
      let result;

      if (file) {
        const form = new FormData();
        form.set("file", file);
        form.set("version", String(draft.version));
        form.set("answer", answer);
        result = await api(`${endpoint}/evidence`, "POST", form);
      } else {
        result = await api(`${endpoint}/chat`, "POST", {
          text: answer,
          version: draft.version,
        });
      }

      updateStoredComplaint(result.complaint, result.files);
      resetComposerAfterSend();
    } catch (err) {
      setTypedText(value);
      setAttachment(file);
      setFailedAttempt({ text: value, attachment: file });
      setError(err.message);
      if (err.status === 409) {
        setHasConflict(true);
      }
    } finally {
      setPendingMessage(null);
      setIsBusy(false);
      isSendingRef.current = false;
    }
  }

  async function handleReloadDraft() {
    if (!currentComplaint) {
      return;
    }

    setIsBusy(true);
    try {
      const result = await api(`/api/complaints/${currentComplaint.id}`);
      updateStoredComplaint(result.complaint, result.files);

      const attempt = lastAttemptRef.current;
      if (
        checkDraftHasTurn(result, attempt) &&
        text.trim() === attempt.text &&
        attachment === attempt.attachment
      ) {
        resetComposerAfterSend();
      }

      lastAttemptRef.current = null;
      setHasConflict(false);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsBusy(false);
    }
  }

  function handleUpdateText(value) {
    setTypedText(value);
    setFailedAttempt(null);
    if (!hasConflict) {
      setError("");
    }
  }

  function handleUpdateAttachment(file) {
    setAttachment(file);
    setFailedAttempt(null);
    if (!hasConflict) {
      setError("");
    }
  }

  async function handleSaveWorkspace(edit) {
    if (isLocked || !currentComplaint) {
      return false;
    }

    setIsBusy(true);
    setError("");
    try {
      // Wrap incident panel actions in workspace and send direct draft edits as top-level fields.
      const payload = edit.type ? { workspace: edit } : edit;
      const { complaint } = await api(`/api/complaints/${currentComplaint.id}`, "PATCH", {
        version: currentComplaint.version,
        ...payload,
      });
      updateStoredComplaint(complaint);
      return true;
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        setHasConflict(true);
      }
      return false;
    } finally {
      setIsBusy(false);
    }
  }

  async function handleStartRecord() {
    if (isLocked) {
      return;
    }

    setIsBusy(true);
    setError("");
    try {
      const { complaint } = await api("/api/complaints", "POST", { language });
      router.push(`/complaints/${complaint.id}?edit=1`);
    } catch (err) {
      setError(err.message);
      setIsBusy(false);
    }
  }

  async function handleChangeConversationLanguage(value) {
    if (isLocked || !currentComplaint || value === currentComplaint.language) {
      return;
    }

    await runScopedTransition(async () => {
      setIsBusy(true);
      setError("");
      try {
        const result = await api(`/api/complaints/${currentComplaint.id}`, "PATCH", {
          conversationLanguage: value,
          version: currentComplaint.version,
        });
        updateStoredComplaint(result.complaint);
      } catch (err) {
        setError(err.message);
        if (err.status === 409) {
          setHasConflict(true);
        }
      } finally {
        setIsBusy(false);
      }
    });
  }

  function handleSelectStarter(prompt) {
    setStarter(prompt);
    setTypedText(null);
    composerRef.current?.focus({ preventScroll: true });
  }

  const incidentProps = {
    complaint: currentComplaint,
    view,
    files,
    tab: activeTab,
    onTab: setActiveTab,
    onSave: handleSaveWorkspace,
    onPreview: openPreviewDialog,
    disabled: isLocked,
    w,
  };

  const hasCurrentQuestion = hasMatchingReply && !attachment &&
    (!lastReply.field || questionNeedsAnswer(lastReply.field, view, answers, files.length > 0));
  const canSkipField = Boolean(hasCurrentQuestion && lastReply.field);
  const notApplicableLabel =
    canSkipField && !isRequired(lastReply.field) ? label(NOT_APPLICABLE, language) : "";
  const suggestions = hasCurrentQuestion
    ? quickReplyOptions(lastReply.suggestions, replyQuestion(lastReply), lastReply.field, language)
    : undefined;

  return (
    <main
      className="conversation-workspace"
      data-state={isStarting ? "initial" : "active"}
      data-incident-open={isPanelOpen ? "true" : "false"}
      data-custom-lang={currentComplaint?.language ? "true" : undefined}
      data-workspace-lang-phase={scopedPhase !== "idle" ? scopedPhase : undefined}
      lang={language}
    >
      <ChatHistory
        dialogRef={historyDialogRef}
        listData={complaintList.data}
        listError={complaintList.error}
        onReload={complaintList.reload}
        currentComplaint={currentComplaint}
        language={language}
        onReporting={openReportingGuide}
        onStartRecord={handleStartRecord}
        onLanguageChange={handleChangeConversationLanguage}
        locked={isLocked}
        w={w}
      />

      <div className="conversation-thread">
        <header className="workspace-heading chat-header">
          <button
            className="chat-icon chat-nav-trigger"
            type="button"
            aria-label={w("chats")}
            aria-haspopup="dialog"
            aria-controls="chat-history"
            onClick={() => historyDialogRef.current?.showModal()}
          >
            <History size={20} aria-hidden="true" />
          </button>

          <div className="chat-header-title">
            <h1>{w("homeNavAssistant")}</h1>
            <p>{w("chatAiDisclosure")}</p>
          </div>

          <button
            type="button"
            className="chat-icon incident-mobile-trigger"
            aria-label={w("details")}
            aria-expanded={isPanelOpen}
            aria-controls="complaint-details"
            onClick={handleToggleDetails}
          >
            {isPanelOpen ? (
              <PanelRightClose size={20} aria-hidden="true" />
            ) : (
              <PanelRightOpen size={20} aria-hidden="true" />
            )}
          </button>
        </header>

        {urgentActions.length > 0 && (
          <div className="chat-urgent">
            <ShieldAlert size={18} aria-hidden="true" />
            <button type="button" onClick={() => openDetailsPanel("actions")}>
              {w("viewUrgentActions")}
            </button>
          </div>
        )}

        <ChatMessages
          conversationKey={draftKey}
          loadingDraft={isLoadingDraft}
          loadError={existingComplaint.error}
          onRetryLoad={existingComplaint.reload}
          starting={isStarting}
          messages={currentComplaint?.messages}
          pending={pendingMessage}
          language={language}
          text={text}
          canChooseStarter={canChooseStarter}
          locked={isLocked}
          suggestedStarter={suggestedStarter}
          onReporting={openReportingGuide}
          onSelectStarter={handleSelectStarter}
          suggestions={suggestions}
          canSkip={canSkipField}
          notApplicableLabel={notApplicableLabel}
          onSend={handleSend}
          w={w}
        />

        <ChatInput
          composerRef={composerRef}
          text={text}
          onChangeText={handleUpdateText}
          files={files}
          attachment={attachment}
          onAttachment={handleUpdateAttachment}
          busy={isBusy}
          locked={isLocked}
          conflict={hasConflict}
          error={error}
          failed={failedAttempt}
          onError={setError}
          onReloadDraft={handleReloadDraft}
          onRetry={() => handleSend(failedAttempt.text, { attachment: failedAttempt.attachment })}
          onSend={handleSend}
          w={w}
        />
      </div>

      <aside
        className="incident-sidebar"
        ref={incidentPanelRef}
        hidden={!isPanelOpen}
        aria-labelledby="incident-sidebar-title"
      >
        <header className="workspace-heading incident-sidebar-header">
          <h2 id="incident-sidebar-title">{w("details")}</h2>
          <button
            type="button"
            className="chat-icon incident-collapse-btn"
            onClick={() => setPanelPreference({ key: draftKey, open: false })}
            aria-label={w("hideDetails")}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <IncidentPanel {...incidentProps} />
      </aside>

      <dialog
        ref={detailsDialogRef}
        id="complaint-details"
        className="conversation-panel incident-drawer"
        onClose={() => setIsDetailsOpen(false)}
        aria-labelledby="incident-drawer-title"
      >
        <header className="conversation-panel-heading">
          <h2 id="incident-drawer-title">{w("details")}</h2>
          <button
            type="button"
            className="chat-icon"
            onClick={() => detailsDialogRef.current?.close()}
            aria-label={w("closePanel")}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {isDetailsOpen && (
          <>
            <Notice error={error} />
            <Notice
              error={hasConflict ? "chatConflict" : ""}
              onRetry={handleReloadDraft}
              retryLabel="reloadDraft"
            />
            <IncidentPanel {...incidentProps} />
          </>
        )}
      </dialog>

      <dialog
        ref={reportingDialogRef}
        className="conversation-preview-dialog"
        onClose={() => setIsReportingOpen(false)}
        aria-labelledby="reporting-title"
      >
        <header className="conversation-panel-heading">
          <h2 id="reporting-title">{w("reportingGuide")}</h2>
          <button
            type="button"
            className="chat-icon"
            onClick={() => reportingDialogRef.current?.close()}
            aria-label={w("closePanel")}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {isReportingOpen && (
          <div className="conversation-preview-body">
            <Notice error={error} />
            <Notice
              error={hasConflict ? "chatConflict" : ""}
              onRetry={handleReloadDraft}
              retryLabel="reloadDraft"
            />
            {view?.ready && (
              <button
                type="button"
                className="portal-secondary"
                onClick={() => {
                  reportingDialogRef.current?.close();
                  openPreviewDialog();
                }}
              >
                {w("preview")}
              </button>
            )}
            <SubmissionGuide
              key={currentComplaint?.id || "general"}
              complaint={currentComplaint}
              files={files}
              t={t}
              w={w}
              onReport={handleSaveWorkspace}
              disabled={isLocked}
            />
          </div>
        )}
      </dialog>

      <ComplaintPreviewDialog
        dialogRef={previewDialogRef}
        open={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        currentComplaint={currentComplaint}
        files={files}
        onSave={handleSaveWorkspace}
        busy={isLocked}
        error={error}
        conflict={hasConflict}
        onReload={handleReloadDraft}
        t={t}
        w={w}
      />
    </main>
  );
}
