"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  Paperclip,
  Pencil,
  Printer,
  RefreshCw,
  Trash2,
} from "lucide-react";
import FeedSharing from "@/components/feed/FeedSharing";
import { LanguageSelect, Notice, Workspace } from "@/components/ui/PortalUI";
import { useResource } from "@/hooks/useResource";
import { useText } from "@/hooks/useText";
import { api } from "@/lib/api";
import { assistanceView, documentLanguageFor } from "@/lib/complaints/assistance";
import { formatComplaintText } from "@/lib/complaints/document";
import { words } from "@/locales/portal";
import ComplaintConflictCheck from "./ComplaintConflictCheck";
import ComplaintEditForm from "./ComplaintEditForm";
import { Draft } from "./ComplaintPreview";
import ComplaintReadiness from "./ComplaintReadiness";
import SubmissionGuide from "./SubmissionGuide";

export { Draft, formatComplaintText };

// Complaint review & preview screen.
// Coordinates fetching the complaint, editing fields, saving updates, downloading the PDF,
// checking conflicts/readiness, and sharing anonymous summaries.
export default function ComplaintReview({ id, preview = false, initialEdit = false }) {
  const router = useRouter();
  const url = "/api/complaints/" + encodeURIComponent(id);
  const { lang, t: translate } = useText();
  const resource = useResource(url);
  const complaint = resource.data?.complaint;
  const files = resource.data?.files ?? [];

  const language = complaint?.language || lang;
  const w = (key) => words(key, language);
  const t = (en, hi, pa) => translate(en, hi, pa, language);
  const view = complaint && assistanceView(complaint, files);
  const [edit, setEdit] = useState(initialEdit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  // Shared PATCH helper with 409 optimistic-concurrency handling.
  async function saveUpdate(payload, closeEditForm = false) {
    if (busy || conflict || !complaint) {
      return false;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api(url, "PATCH", {
        version: complaint.version,
        ...payload,
      });
      resource.setData({ ...resource.data, ...result });
      if (closeEditForm) {
        setEdit(false);
      }
      setNotice("saved");
      return true;
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        setConflict(true);
      }
      return false;
    } finally {
      setBusy(false);
    }
  }

  function handleSaveForm({
    category,
    relatedCategories,
    answers,
    narrative,
    regenerateNarrative,
    confirmCategory,
  }) {
    const payload = {
      category,
      relatedCategories,
      answers,
      confirmCategory,
      ...(narrative !== undefined && { narrative }),
      ...(regenerateNarrative && { regenerateNarrative: true }),
    };
    saveUpdate(payload, true);
  }

  async function reloadDraft() {
    setBusy(true);
    try {
      resource.setData(await api(url));
      setEdit(false);
      setConflict(false);
      setError("");
      setNotice("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(w("confirmDel"))) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(url, "DELETE");
      router.replace("/complaints");
      router.refresh();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  async function copyComplaint() {
    if (!complaint) {
      return;
    }
    setError("");
    try {
      await navigator.clipboard.writeText(formatComplaintText(complaint, files));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError(
        t(
          "Copy failed. Please copy from the draft below.",
          "कॉपी नहीं हो सका। कृपया नीचे दिए गए मसौदे से कॉपी करें।",
          "ਕਾਪੀ ਨਹੀਂ ਹੋ ਸਕਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਹੇਠਾਂ ਦਿੱਤੇ ਖਰੜੇ ਤੋਂ ਕਾਪੀ ਕਰੋ।",
        ),
      );
    }
  }

  async function download() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url + "/generate", {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) {
        throw Error((await response.json()).error || "offline");
      }
      const href = URL.createObjectURL(await response.blob());
      const downloadLink = document.createElement("a");
      downloadLink.href = href;
      downloadLink.download = "complaint-" + id.slice(-8) + ".pdf";
      downloadLink.click();
      // Give the browser time to start the download before releasing the PDF URL.
      setTimeout(() => URL.revokeObjectURL(href), 10000);
      resource.setData(await api(url));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Workspace section="complaints">
      <header className="portal-head">
        <div>
          <h1>{w(preview ? "preview" : "review")}</h1>
          <p>{w("note")}</p>
        </div>
      </header>

      <Notice
        error={resource.error || error}
        onRetry={resource.error ? resource.reload : undefined}
      />
      <Notice
        error={conflict ? "editConflict" : ""}
        onRetry={reloadDraft}
        retryLabel="reloadDraft"
        disabled={busy}
      />

      {notice && <p role="status">{w(notice)}</p>}

      {!complaint && !resource.error && <p>{w("loading")}</p>}

      {complaint && !edit && (
        <>
          <div className="portal-actions portal-toolbar">
            <LanguageSelect
              label={w("documentLanguage")}
              value={documentLanguageFor(complaint)}
              disabled={busy || conflict}
              onChange={(nextLang) => saveUpdate({ documentLanguage: nextLang })}
            />
            <button
              className="portal-primary"
              onClick={download}
              disabled={busy || !view.ready}
            >
              <Download size={16} />
              {w(busy ? "loading" : "pdf")}
            </button>
            <button
              type="button"
              className="portal-secondary"
              onClick={copyComplaint}
              disabled={busy || !view.ready}
            >
              {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              {copied
                ? t("Copied", "कॉपी हो गया", "ਕਾਪੀ ਹੋ ਗਿਆ")
                : t("Copy text", "टेक्स्ट कॉपी करें", "ਟੈਕਸਟ ਕਾਪੀ ਕਰੋ")}
            </button>
            <button
              type="button"
              className="portal-secondary"
              onClick={() => window.print()}
              disabled={busy}
            >
              <Printer size={16} aria-hidden="true" />
              {t("Print", "प्रिंट करें", "ਪ੍ਰਿੰਟ ਕਰੋ")}
            </button>
            <button
              disabled={busy}
              className="portal-secondary"
              onClick={() => {
                setEdit(true);
                setNotice("");
              }}
            >
              <Pencil size={16} />
              {w("edit")}
            </button>
            <button
              type="button"
              disabled={busy || !view.ready}
              className="portal-secondary"
              onClick={() => saveUpdate({ regenerateNarrative: true })}
            >
              <RefreshCw size={15} aria-hidden="true" />
              {t("Refresh narrative", "विवरण पुनः लिखें", "ਵੇਰਵਾ ਮੁੜ ਲਿਖੋ")}
            </button>
            <Link className="portal-secondary" href={"/assistant?id=" + id}>
              {w("resume")}
            </Link>
            <Link
              className="portal-secondary"
              href={"/complaints/" + encodeURIComponent(id) + "/evidence"}
            >
              <Paperclip size={16} aria-hidden="true" />
              {w("manageEvidence")}
            </Link>
            <button disabled={busy} className="portal-danger" onClick={remove}>
              <Trash2 size={16} />
              {w("del")}
            </button>
          </div>

          <ComplaintConflictCheck
            complaint={complaint}
            onEdit={() => {
              setEdit(true);
              setNotice("");
            }}
            onApplyCategory={(newCategory) =>
              saveUpdate({ category: newCategory, regenerateNarrative: true })
            }
            busy={busy}
            t={t}
          />

          {view.ready && <Draft c={complaint} files={files} />}
          {view.ready && (
            <label className="portal-field">
              <span>
                <input
                  type="checkbox"
                  checked={Boolean(view.state.reviewed)}
                  disabled={busy || conflict}
                  onChange={(e) =>
                    saveUpdate({ workspace: { type: "review", reviewed: e.target.checked } })
                  }
                />{" "}
                {w("reviewedByYou")}
              </span>
            </label>
          )}

          {!preview && (
            <FeedSharing
              key={complaint.id + complaint.category}
              complaint={complaint}
              lang={lang}
              t={t}
            />
          )}

          <ComplaintReadiness
            complaint={complaint}
            files={files}
            onEdit={() => {
              setEdit(true);
              setNotice("");
            }}
            w={w}
          />

          <SubmissionGuide
            complaint={complaint}
            files={files}
            t={t}
            w={w}
            disabled={busy || conflict}
            onReport={(workspace) => saveUpdate({ workspace })}
          />
        </>
      )}

      {complaint && edit && (
        <ComplaintEditForm
          key={complaint.version}
          complaint={complaint}
          busy={busy}
          conflict={conflict}
          lang={complaint.language}
          t={t}
          w={w}
          onSave={handleSaveForm}
          onCancel={() => setEdit(false)}
        />
      )}
    </Workspace>
  );
}
