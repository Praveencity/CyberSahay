"use client";

import { buildComplaintDocument } from "@/lib/complaints/document";

// Formal document preview rendered from the same normalized structure used by the PDF.
export function Draft({ c: complaint, files = [] }) {
  const doc = buildComplaintDocument(complaint, files);

  return (
    <article className="portal-paper" lang={doc.language}>
      <header className="paper-header">
        <span className="paper-badge">{doc.heading}</span>
        <div className="paper-meta">
          <span>
            {doc.referenceLabel}: <strong>{doc.reference}</strong>
          </span>
          <span>
            {doc.preparedDateLabel}: {doc.preparedDate}
          </span>
        </div>
      </header>

      <p className="paper-to">{doc.recipient}</p>

      <div className="paper-subject">
        <h2>
          {doc.subjectLabel}: {doc.subject}
        </h2>
      </div>

      <p>{doc.salutation}</p>
      <p>{doc.intro}</p>

      {doc.narrative && (
        <section className="paper-narrative">
          <h3>{doc.narrativeHeading}</h3>
          <p>{doc.narrative}</p>
        </section>
      )}

      {doc.detailRows.length > 0 && (
        <section className="paper-section">
          <h3>{doc.detailsHeading}</h3>
          <dl className="paper-details">
            {doc.detailRows.map((row) => (
              <div key={row.id}>
                <dt>{row.label}</dt>
                <dd data-missing={row.missing || undefined}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {doc.suspectText && (
        <section className="paper-section">
          <h3>{doc.suspectHeading}</h3>
          <p className="paper-block-text">{doc.suspectText}</p>
        </section>
      )}

      {(doc.uploadedFiles.length > 0 || doc.possessedEvidence) && (
        <section className="evidence-list-in-report">
          <h3>{doc.evidenceHeading}</h3>
          {doc.uploadedFiles.length > 0 && (
            <>
              <p className="paper-sublabel">{doc.uploadedEvidenceLabel}:</p>
              <ol>
                {doc.uploadedFiles.map((file) => (
                  <li key={file.id}>
                    <strong>{file.name}</strong>
                    {file.note && <div className="evidence-note">{file.note}</div>}
                  </li>
                ))}
              </ol>
            </>
          )}
          {doc.possessedEvidence && (
            <>
              <p className="paper-sublabel">{doc.possessedEvidenceLabel}:</p>
              <p className="paper-block-text">{doc.possessedEvidence}</p>
            </>
          )}
        </section>
      )}

      <p className="paper-request">{doc.request}</p>

      <section className="paper-complainant">
        <h3>{doc.complainantHeading}</h3>
        <dl className="paper-details">
          <div>
            <dt>{doc.complainantNameLabel}</dt>
            <dd data-missing={!doc.complainantName || undefined}>
              {doc.complainantName || "__________________________"}
            </dd>
          </div>
          <div>
            <dt>{doc.complainantContactLabel}</dt>
            <dd data-missing={!doc.complainantContact || undefined}>
              {doc.complainantContact || "__________________________"}
            </dd>
          </div>
        </dl>
      </section>

      <footer className="paper-closing">
        <span>{doc.closing}</span>
        <span className="paper-signature-line">
          {doc.signatureLabel}: __________________________
        </span>
        {doc.complainantName && <strong>{doc.complainantName}</strong>}
        <span>{doc.preparedDate}</span>
      </footer>

      <p className="paper-disclaimer">{doc.disclaimer}</p>
    </article>
  );
}
