import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { buildComplaintDocument } from "./complaint-document";

// Render user input as plain text when inserting it into HTML.
const htmlEntities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escape(value) {
  return String(value).replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

let cachedFontCss = "";

// Embed the three Noto fonts so English, Hindi, and Punjabi print consistently on any host.
async function styles() {
  if (cachedFontCss) {
    return cachedFontCss;
  }

  let css = "";
  for (const name of ["NotoSans", "NotoSansDevanagari", "NotoSansGurmukhi"]) {
    const filename = path.join(process.cwd(), "public", "fonts", name + "-Regular.ttf");
    const font = await readFile(filename, "base64");
    css += `@font-face{font-family:${name};src:url(data:font/ttf;base64,${font})}`;
  }
  cachedFontCss = css;
  return css;
}

// Render the normalized complaint draft and evidence references into an A4 printable PDF.
export async function generatePdf(complaint, files = []) {
  const doc = buildComplaintDocument(complaint, files);

  const recipientHtml = doc.recipient
    .split("\n")
    .map((line) => escape(line))
    .join("<br>");

  const detailRowsHtml = doc.detailRows
    .map((row) => {
      const valueClass = row.missing ? ' class="muted"' : "";
      return `<tr><th>${escape(row.label)}</th><td${valueClass}>${escape(row.value)}</td></tr>`;
    })
    .join("");

  const suspectHtml = doc.suspectText
    ? `<section class="section"><h3>${escape(doc.suspectHeading)}</h3><div class="box">${escape(doc.suspectText)}</div></section>`
    : "";

  let evidenceHtml = "";
  if (doc.uploadedFiles.length > 0 || doc.possessedEvidence) {
    const uploadedItems = doc.uploadedFiles
      .map((file) => {
        const note = file.note ? `<div class="note">${escape(file.note)}</div>` : "";
        return `<li><strong>${escape(file.name)}</strong>${note}</li>`;
      })
      .join("");

    const uploadedPart = doc.uploadedFiles.length > 0
      ? `<div class="sublabel">${escape(doc.uploadedEvidenceLabel)}:</div><ol>${uploadedItems}</ol>`
      : "";

    const possessedPart = doc.possessedEvidence
      ? `<div class="sublabel">${escape(doc.possessedEvidenceLabel)}:</div><p class="evidence-note">${escape(doc.possessedEvidence)}</p>`
      : "";

    evidenceHtml = `<section class="section evidence"><h3>${escape(doc.evidenceHeading)}</h3>${uploadedPart}${possessedPart}</section>`;
  }

  const complainantName = doc.complainantName
    ? escape(doc.complainantName)
    : '<span class="muted">__________________________</span>';
  const complainantContact = doc.complainantContact
    ? escape(doc.complainantContact)
    : '<span class="muted">__________________________</span>';

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    chromiumSandbox: process.env.CHROMIUM_SANDBOX === "true",
  });

  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.setContent(`<html lang="${escape(doc.language)}"><meta charset="utf-8"><style>
${await styles()}
*{box-sizing:border-box}
body{
  font:10.5pt/1.55 NotoSans,NotoSansDevanagari,NotoSansGurmukhi;
  color:#111827;
  background:#ffffff;
  margin:0;
}
.doc-head{
  border-bottom:1.5pt solid #111827;
  padding-bottom:8pt;
  margin-bottom:14pt;
}
.doc-title{
  font-size:12pt;
  font-weight:700;
  text-transform:uppercase;
  letter-spacing:.03em;
  margin:0 0 4pt;
}
.doc-meta{
  display:flex;
  justify-content:space-between;
  gap:12pt;
  font-size:9pt;
  color:#374151;
}
.recipient{
  margin:0 0 12pt;
  font-weight:600;
}
.subject{
  border-left:2.5pt solid #1f2937;
  background:#f9fafb;
  padding:7pt 10pt;
  margin:10pt 0 12pt;
  overflow-wrap:anywhere;
}
.subject-label{
  font-weight:700;
}
.salutation{
  margin:0 0 8pt;
  font-weight:600;
}
.intro{
  margin:0 0 10pt;
}
.section{
  margin:12pt 0;
}
h3{
  font-size:9.5pt;
  text-transform:uppercase;
  letter-spacing:.03em;
  color:#1f2937;
  border-bottom:0.75pt solid #d1d5db;
  padding-bottom:3pt;
  margin:0 0 6pt;
  break-after:avoid;
}
.narrative-box, .box{
  white-space:pre-wrap;
  overflow-wrap:anywhere;
  text-align:justify;
}
table{
  width:100%;
  border-collapse:collapse;
  margin:4pt 0 0;
}
th,td{
  padding:5pt 4pt;
  border-bottom:0.75pt solid #e5e7eb;
  text-align:left;
  vertical-align:top;
  overflow-wrap:anywhere;
}
th{
  width:34%;
  color:#374151;
  font-weight:600;
}
td{
  white-space:pre-wrap;
}
.muted{
  color:#4b5563;
  font-style:italic;
}
.sublabel{
  font-weight:600;
  font-size:9.5pt;
  margin:6pt 0 3pt;
  color:#1f2937;
}
.evidence ol{
  margin:2pt 0 6pt;
  padding-left:16pt;
}
.evidence li{
  margin-bottom:4pt;
  overflow-wrap:anywhere;
  break-inside:avoid;
}
.note, .evidence-note{
  color:#374151;
  font-size:9.5pt;
  margin:2pt 0 0;
  white-space:pre-wrap;
  overflow-wrap:anywhere;
}
.request{
  margin:14pt 0 12pt;
}
.complainant{
  margin:10pt 0;
  break-inside:avoid;
}
.closing{
  margin-top:16pt;
  padding-top:10pt;
  border-top:0.75pt solid #d1d5db;
  break-inside:avoid;
}
.signature-line{
  margin:18pt 0 4pt;
}
.disclaimer{
  margin-top:16pt;
  padding-top:8pt;
  border-top:0.75pt solid #e5e7eb;
  font-size:8.5pt;
  color:#4b5563;
  break-inside:avoid;
}
tr{break-inside:avoid}
</style>
<div class="doc-head">
  <div class="doc-title">${escape(doc.heading)}</div>
  <div class="doc-meta">
    <span>${escape(doc.referenceLabel)}: <strong>${escape(doc.reference)}</strong></span>
    <span>${escape(doc.preparedDateLabel)}: ${escape(doc.preparedDate)}</span>
  </div>
</div>

<p class="recipient">${recipientHtml}</p>

<div class="subject">
  <span class="subject-label">${escape(doc.subjectLabel)}:</span> ${escape(doc.subject)}
</div>

<p class="salutation">${escape(doc.salutation)}</p>
<p class="intro">${escape(doc.intro)}</p>

${doc.narrative ? `<section class="section"><h3>${escape(doc.narrativeHeading)}</h3><div class="narrative-box">${escape(doc.narrative)}</div></section>` : ""}

${detailRowsHtml ? `<section class="section"><h3>${escape(doc.detailsHeading)}</h3><table>${detailRowsHtml}</table></section>` : ""}

${suspectHtml}

${evidenceHtml}

<p class="request">${escape(doc.request)}</p>

<section class="complainant">
  <h3>${escape(doc.complainantHeading)}</h3>
  <table>
    <tr><th>${escape(doc.complainantNameLabel)}</th><td>${complainantName}</td></tr>
    <tr><th>${escape(doc.complainantContactLabel)}</th><td>${complainantContact}</td></tr>
  </table>
</section>

<div class="closing">
  <div>${escape(doc.closing)}</div>
  <div class="signature-line">${escape(doc.signatureLabel)}: __________________________</div>
  ${doc.complainantName ? `<div><strong>${escape(doc.complainantName)}</strong></div>` : ""}
  <div>${escape(doc.preparedDate)}</div>
</div>

<div class="disclaimer">${escape(doc.disclaimer)}</div>
</html>`);

    // Wait for the bundled Noto fonts so English, Hindi, and Punjabi scripts render crisply.
    await page.evaluate(() => document.fonts.ready);
    return await page.pdf({
      format: "A4",
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate:
        '<div style="width:100%;text-align:center;font:9px sans-serif;color:#4b5563">' +
        '<span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      margin: { top: "18mm", bottom: "18mm", left: "18mm", right: "18mm" },
    });
  } finally {
    await browser.close();
  }
}
