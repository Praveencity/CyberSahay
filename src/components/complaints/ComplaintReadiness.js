"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle2, Paperclip, Pencil } from "lucide-react";
import { getCategoryConfig } from "@/config/categories";
import {
  fieldsForComplaint,
  getRelatedCategories,
  isRequired,
  label,
  NOT_APPLICABLE,
  SKIPPED,
  UNKNOWN,
} from "@/lib/complaints/workflow";

const special = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

// Checks whether key complaint details and evidence are ready before official filing.
export default function ComplaintReadiness({ complaint, files, onEdit, t }) {
  const related = getRelatedCategories(complaint.answers, complaint.category);
  const config = getCategoryConfig(complaint.category);
  const keysToCheck = [
    ...new Set([
      ...(config.importantFields || []),
      ...fieldsForComplaint(complaint.category, related).filter(isRequired),
      "name",
      "contact",
    ]),
  ];
  const missing = keysToCheck.filter(
    (k) => !complaint.answers[k]?.trim() || special.includes(complaint.answers[k]),
  );
  const hasAnyEvidence =
    files.length > 0 ||
    (complaint.answers.evidence && !special.includes(complaint.answers.evidence));
  const allReady = missing.length === 0 && hasAnyEvidence;

  return (
    <section
      className="portal-readiness"
      data-ready={allReady || undefined}
      aria-labelledby="readiness-title"
    >
      <div className="portal-readiness-head">
        {allReady ? (
          <CheckCircle2 size={18} aria-hidden="true" />
        ) : (
          <AlertCircle size={18} aria-hidden="true" />
        )}
        <h2 id="readiness-title">
          {t(
            "Filing readiness check",
            "शिकायत दर्ज करने की तैयारी",
            "ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਨ ਦੀ ਤਿਆਰੀ",
          )}
        </h2>
      </div>

      {missing.length === 0 ? (
        <p>
          {t(
            "All key details look ready for filing.",
            "सभी मुख्य विवरण शिकायत दर्ज करने के लिए तैयार दिख रहे हैं।",
            "ਸਾਰੇ ਮੁੱਖ ਵੇਰਵੇ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰਨ ਲਈ ਤਿਆਰ ਜਾਪਦੇ ਹਨ।",
          )}{" "}
          (
          {files.length > 0
            ? t(
                "Evidence files attached",
                "साक्ष्य फाइलें संलग्न हैं",
                "ਸਬੂਤ ਫਾਈਲਾਂ ਨੱਥੀ ਹਨ",
              )
            : t(
                "No evidence files attached yet",
                "अभी कोई साक्ष्य फाइल संलग्न नहीं है",
                "ਅਜੇ ਕੋਈ ਸਬੂਤ ਫਾਈਲ ਨੱਥੀ ਨਹੀਂ ਹੈ",
              )}
          )
        </p>
      ) : (
        <p>
          {t(
            "Some helpful details are still missing:",
            "कुछ उपयोगी विवरण अभी भी अधूरे हैं:",
            "ਕੁਝ ਲਾਭਦਾਇਕ ਵੇਰਵੇ ਅਜੇ ਵੀ ਗੁੰਮ ਹਨ:",
          )}{" "}
          <strong>
            {missing.map((k) => label(k, complaint.language)).join(", ")}
          </strong>
        </p>
      )}

      <p className="portal-safety-tip">
        {config.safetyGuidance[complaint.language] || config.safetyGuidance.en}
      </p>

      {(missing.length > 0 || files.length === 0) && (
        <div className="portal-actions">
          {missing.length > 0 && (
            <button type="button" className="portal-secondary" onClick={onEdit}>
              <Pencil size={15} aria-hidden="true" />
              {t(
                "Fill missing details",
                "अधूरे विवरण भरें",
                "ਅਧੂਰੇ ਵੇਰਵੇ ਭਰੋ",
              )}
            </button>
          )}
          {files.length === 0 && (
            <Link
              className="portal-secondary"
              href={"/complaints/" + encodeURIComponent(complaint.id) + "/evidence"}
            >
              <Paperclip size={15} aria-hidden="true" />
              {t(
                "Add evidence files",
                "साक्ष्य फाइलें जोड़ें",
                "ਸਬੂਤ ਫਾਈਲਾਂ ਸ਼ਾਮਲ ਕਰੋ",
              )}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
