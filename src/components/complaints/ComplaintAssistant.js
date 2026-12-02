"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { History, PanelRightClose, PanelRightOpen, ShieldAlert, X } from "lucide-react";
import { evidenceFilename } from "@/config/evidence";
import { starters } from "@/config/starters";
import { useResource } from "@/hooks/useResource";
import { api } from "@/lib/api";
import { sensitive, isRequired, label, NOT_APPLICABLE } from "@/lib/complaints/workflow";
import { useScopedLanguageTransition } from "@/components/layout/LanguageProvider";
import { useText } from "@/hooks/useText";
import ChatHistory from "./ChatHistory";
import ChatInput from "./ChatInput";
import ChatMessages from "./ChatMessages";
import ComplaintPreviewDialog from "./ComplaintPreviewDialog";
import IncidentPanel from "./IncidentPanel";
import SubmissionGuide from "./SubmissionGuide";
import { hasFact, assistanceView } from "@/lib/complaints/assistance";
import { words } from "@/locales/portal";
import { Notice } from "../ui/PortalUI";
import "./assistant.css";

export default function ComplaintAssistant({ initialId, initialStarter, suggestedStarter }) {
  const router = useRouter();
  const { t: translate, lang } = useText();
  const { scopedPhase, runScopedTransition } = useScopedLanguageTransition();
  const list = useResource("/api/complaints?stats=0&titles=1");
  const existing = useResource(
    initialId ? "/api/complaints/" + encodeURIComponent(initialId) : null,
  );

  const [typedText, setTypedText] = useState(null);
  const [starter, setStarter] = useState(initialStarter);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [started, setStarted] = useState(false);
  const [pending, setPending] = useState(null);
  const [failed, setFailed] = useState(null);
  const [attachment, setAttachment] = useState(null);
  const [tab, setTab] = useState("overview");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [reportingOpen, setReportingOpen] = useState(false);

  const detailsDialog = useRef(null);
  const reportingDialog = useRef(null);
  const historyDialog = useRef(null);
  const previewDialog = useRef(null);
  const composerRef = useRef(null);
  const incidentPanelRef = useRef(null);
  const sending = useRef(false);
  const lastAttempt = useRef(null);

  const currentComplaint = existing.data?.complaint || null;
  const files = existing.data?.files ?? [];
  const answers = currentComplaint?.answers || {};
  const language = currentComplaint?.language || lang;
  const w = (key) => words(key, language);
  const t = (en, hi, pa) => translate(en, hi, pa, language);
  const view = currentComplaint ? assistanceView(currentComplaint, files) : null;
  const urgent = view?.actions.filter(({ priority, completed }) => priority === "urgent" && !completed) || [];
  const lastReply = currentComplaint?.messages?.at(-1);
  const matchingReply = lastReply?.role === "assistant" && lastReply.language === language;
  const text = typedText ?? (starter ? w(starter) : "");
  const loadingDraft = Boolean(initialId && !currentComplaint);
  const starting = !loadingDraft && !started && !pending && !currentComplaint?.messages?.length && !answers.description;
  const locked = busy || conflict || loadingDraft;
  const canChooseStarter = !text.trim() || starters.some(({ prompt }) => text === w(prompt));

  const draftKey = currentComplaint?.id || "new";
  const [panelPreference, setPanelPreference] = useState({ key: draftKey, open: null });
  const hasUsefulIncidentInfo = Boolean(
    currentComplaint && view && (
      view.ready ||
      hasFact(answers.description) ||
      currentComplaint.category !== "other" ||
      view.related.length > 0 ||
      view.confirmed.length > 0 ||
      view.conflicts.length > 0 ||
      view.state.categoryConfirmed ||
      view.actions.length > 0 ||
      files.length > 0 ||
      (view.state.timeline?.length > 0) ||
      (view.state.pending?.length > 0)
    ),
  );
  const panelOpen = (panelPreference.key === draftKey ? panelPreference.open : null) ?? hasUsefulIncidentInfo;

  function openReporting() {
    setReportingOpen(true);
    reportingDialog.current?.showModal();
  }

  function openDetails(nextTab = tab) {
    setTab(nextTab);
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setPanelPreference({ key: draftKey, open: true });
      requestAnimationFrame(() => incidentPanelRef.current?.querySelector('[aria-selected="true"]')?.focus());
      return;
    }
    setDetailsOpen(true);
    detailsDialog.current?.showModal();
  }

  function toggleDetails() {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      const nextOpen = !panelOpen;
      setPanelPreference({ key: draftKey, open: nextOpen });
      if (nextOpen) {
        requestAnimationFrame(() => incidentPanelRef.current?.querySelector('[aria-selected="true"]')?.focus());
      }
      return;
    }
    setDetailsOpen(true);
    detailsDialog.current?.showModal();
  }

  function openPreview() {
    detailsDialog.current?.close();
    setPreviewOpen(true);
    previewDialog.current?.showModal();
  }

  function rememberDraft(id) {
    // Keep this composer mounted while giving a browser reload an incident to resume.
    window.history.replaceState(null, "", "/assistant?id=" + encodeURIComponent(id));
  }

  function updateStoredComplaint(complaint, updatedFiles) {
    existing.setData((prev) => ({
      complaint,
      files: updatedFiles ?? prev?.files ?? [],
    }));
  }

  function finishSend() {
    lastAttempt.current = null;
    setTypedText("");
    setAttachment(null);
    setFailed(null);
    setError("");
    setConflict(false);
  }

  function draftHasTurn(result, attempt) {
    if (!attempt || result.complaint.version <= attempt.version) return false;
    const messages = result.complaint.messages?.slice(attempt.messageCount) || [];
    const messageSaved = !attempt.text ||
      (messages[0]?.role === "user" && messages[0].text === attempt.text && messages[1]?.role === "assistant");
    const fileSaved = !attempt.attachment || result.files?.some((file) =>
      !attempt.fileIds.includes(file.id) && file.name === evidenceFilename(attempt.attachment.name) && file.size === attempt.attachment.size,
    );
    return messageSaved && fileSaved;
  }

  async function send(value, { attachment: file = null } = {}) {
    const answer = value.trim();
    if (sending.current || locked || (!file && !answer)) return;
    if (sensitive(value)) {
      setError("privacy");
      return;
    }

    sending.current = true;
    setStarted(true);
    setPending({ text: answer, attachment: file });
    setTypedText("");
    setAttachment(null);
    setFailed(null);
    setBusy(true);
    setError("");

    try {
      let draft = currentComplaint;
      let draftFiles = files;
      const previous = lastAttempt.current;
      if (draft && previous) {
        // A response can be lost after the server commits. Check the saved turn before using a newer version.
        const latest = await api("/api/complaints/" + draft.id);
        const sameTurn = previous.text === answer && previous.attachment === file;
        if (draftHasTurn(latest, previous)) {
          updateStoredComplaint(latest.complaint, latest.files);
          if (sameTurn) {
            finishSend();
            return;
          }
        } else if (latest.complaint.version !== previous.version) {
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
        rememberDraft(draft.id);
      }

      lastAttempt.current = {
        text: answer, attachment: file, version: draft.version,
        messageCount: draft.messages?.length || 0, fileIds: draftFiles.map(({ id }) => id),
      };
      const endpoint = "/api/complaints/" + draft.id;
      let result;
      if (file) {
        const form = new FormData();
        form.set("file", file);
        form.set("version", String(draft.version));
        form.set("answer", answer);
        result = await api(endpoint + "/evidence", "POST", form);
      } else {
        result = await api(endpoint + "/chat", "POST", { text: answer, version: draft.version });
      }
      updateStoredComplaint(result.complaint, result.files);
      finishSend();
    } catch (e) {
      setTypedText(value);
      setAttachment(file);
      setFailed({ text: value, attachment: file });
      setError(e.message);
      if (e.status === 409) setConflict(true);
    } finally {
      setPending(null);
      setBusy(false);
      sending.current = false;
    }
  }

  async function reloadDraft() {
    if (!currentComplaint) return;
    setBusy(true);
    try {
      const result = await api("/api/complaints/" + currentComplaint.id);
      updateStoredComplaint(result.complaint, result.files);
      const attempt = lastAttempt.current;
      if (draftHasTurn(result, attempt) && text.trim() === attempt.text && attachment === attempt.attachment) {
        finishSend();
      }
      lastAttempt.current = null;
      setConflict(false);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function updateText(value) {
    setTypedText(value);
    setFailed(null);
    if (!conflict) setError("");
  }

  function updateAttachment(file) {
    setAttachment(file);
    setFailed(null);
    if (!conflict) setError("");
  }

  async function saveWorkspace(edit) {
    if (locked || !currentComplaint) return false;
    setBusy(true);
    setError("");
    try {
      const { complaint } = await api("/api/complaints/" + currentComplaint.id, "PATCH", {
        version: currentComplaint.version,
        ...(edit.type ? { workspace: edit } : edit),
      });
      updateStoredComplaint(complaint);
      return true;
    } catch (e) {
      setError(e.message);
      if (e.status === 409) setConflict(true);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function startRecord() {
    if (locked) return;
    setBusy(true);
    setError("");
    try {
      const { complaint } = await api("/api/complaints", "POST", { language });
      router.push("/complaints/" + complaint.id + "?edit=1");
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  async function changeConversationLanguage(value) {
    if (locked || !currentComplaint || value === currentComplaint.language) return;
    await runScopedTransition(async () => {
      setBusy(true);
      setError("");
      try {
        const result = await api("/api/complaints/" + currentComplaint.id, "PATCH", {
          conversationLanguage: value,
          version: currentComplaint.version,
        });
        updateStoredComplaint(result.complaint);
      } catch (e) {
        setError(e.message);
        if (e.status === 409) {
          setConflict(true);
        }
      } finally {
        setBusy(false);
      }
    });
  }

  const incidentProps = {
    complaint: currentComplaint, view, files, tab, onTab: setTab, onSave: saveWorkspace,
    onPreview: openPreview, disabled: locked, w,
  };

  const customComplaintLang = Boolean(currentComplaint?.language);

  return (
    <main
      className="conversation-workspace"
      data-state={starting ? "initial" : "active"}
      data-incident-open={panelOpen ? "true" : "false"}
      data-custom-lang={customComplaintLang ? "true" : undefined}
      data-workspace-lang-phase={scopedPhase !== "idle" ? scopedPhase : undefined}
      lang={language}
    >
      <ChatHistory dialogRef={historyDialog} listData={list.data} listError={list.error}
        onReload={list.reload} currentComplaint={currentComplaint} language={language}
        onReporting={openReporting} onStartRecord={startRecord} onLanguageChange={changeConversationLanguage} locked={locked} w={w} />

      <div className="conversation-thread">
        <header className="workspace-heading chat-header">
          <button className="chat-icon chat-nav-trigger" type="button" aria-label={w("chats")}
            aria-haspopup="dialog" aria-controls="chat-history" onClick={() => historyDialog.current?.showModal()}>
            <History size={20} aria-hidden="true" />
          </button>
          <div className="chat-header-title">
            <h1>{w("homeNavAssistant")}</h1>
            <p>{w("chatAiDisclosure")}</p>
          </div>
          <button type="button" className="chat-icon incident-mobile-trigger" aria-label={w("details")}
            aria-expanded={panelOpen} aria-controls="complaint-details" onClick={toggleDetails}>
            {panelOpen ? <PanelRightClose size={20} aria-hidden="true" /> : <PanelRightOpen size={20} aria-hidden="true" />}
          </button>
        </header>
        {urgent.length > 0 && <div className="chat-urgent">
          <ShieldAlert size={18} aria-hidden="true" />
          <button type="button" onClick={() => openDetails("actions")}>{w("viewUrgentActions")}</button>
        </div>}

        <ChatMessages conversationKey={draftKey} loadingDraft={loadingDraft} loadError={existing.error} onRetryLoad={existing.reload}
          starting={starting} messages={currentComplaint?.messages} pending={pending} language={language}
          text={text} canChooseStarter={canChooseStarter} locked={locked}
          suggestedStarter={suggestedStarter} onReporting={openReporting}
          onSelectStarter={(prompt) => {
            setStarter(prompt);
            setTypedText(null);
            composerRef.current?.focus({ preventScroll: true });
          }}
          suggestions={matchingReply && !attachment ? lastReply.suggestions : undefined}
          canSkip={Boolean(matchingReply && !attachment && lastReply.field)}
          notApplicableLabel={matchingReply && !attachment && lastReply.field && !isRequired(lastReply.field) ? label(NOT_APPLICABLE, language) : ""}
          onSend={send} w={w} />

        <ChatInput composerRef={composerRef} text={text} onChangeText={updateText} files={files}
          attachment={attachment} onAttachment={updateAttachment} busy={busy} locked={locked} conflict={conflict}
          error={error} failed={failed} onError={setError} onReloadDraft={reloadDraft}
          onRetry={() => send(failed.text, { attachment: failed.attachment })} onSend={send} w={w} />
      </div>

      <aside className="incident-sidebar" ref={incidentPanelRef} hidden={!panelOpen} aria-labelledby="incident-sidebar-title">
        <header className="workspace-heading incident-sidebar-header">
          <h2 id="incident-sidebar-title">{w("details")}</h2>
          <button type="button" className="chat-icon incident-collapse-btn"
            onClick={() => setPanelPreference({ key: draftKey, open: false })} aria-label={w("hideDetails")}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <IncidentPanel {...incidentProps} />
      </aside>

      <dialog ref={detailsDialog} id="complaint-details" className="conversation-panel incident-drawer"
        onClose={() => setDetailsOpen(false)} aria-labelledby="incident-drawer-title">
        <header className="conversation-panel-heading">
          <h2 id="incident-drawer-title">{w("details")}</h2>
          <button type="button" className="chat-icon" onClick={() => detailsDialog.current?.close()} aria-label={w("closePanel")}><X size={20} aria-hidden="true" /></button>
        </header>
        {detailsOpen && <>
          <Notice error={error} />
          <Notice error={conflict ? "chatConflict" : ""} onRetry={reloadDraft} retryLabel="reloadDraft" />
          <IncidentPanel {...incidentProps} />
        </>}
      </dialog>

      <dialog ref={reportingDialog} className="conversation-preview-dialog"
        onClose={() => setReportingOpen(false)} aria-labelledby="reporting-title">
        <header className="conversation-panel-heading">
          <h2 id="reporting-title">{w("reportingGuide")}</h2>
          <button type="button" className="chat-icon" onClick={() => reportingDialog.current?.close()} aria-label={w("closePanel")}><X size={20} aria-hidden="true" /></button>
        </header>
        {reportingOpen && <div className="conversation-preview-body">
          <Notice error={error} />
          <Notice error={conflict ? "chatConflict" : ""} onRetry={reloadDraft} retryLabel="reloadDraft" />
          {view?.ready && <button type="button" className="portal-secondary" onClick={() => {
            reportingDialog.current?.close();
            openPreview();
          }}>{w("preview")}</button>}
          <SubmissionGuide key={currentComplaint?.id || "general"} complaint={currentComplaint} files={files}
            t={t} w={w} onReport={saveWorkspace} disabled={locked} />
        </div>}
      </dialog>

      <ComplaintPreviewDialog dialogRef={previewDialog} open={previewOpen} onClose={() => setPreviewOpen(false)} currentComplaint={currentComplaint} files={files}
        onSave={saveWorkspace} busy={locked} error={error} conflict={conflict} onReload={reloadDraft} t={t} w={w} />
    </main>
  );
}
