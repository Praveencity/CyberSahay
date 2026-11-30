import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { words } from "../components/portal/words";
import { fields, label, SKIPPED, UNKNOWN, NOT_APPLICABLE } from "./workflow";
// Render user input as text when inserting it into the document HTML.
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
// Cache the embedded fonts for subsequent PDF requests in this process.
let fontStyle;
async function styles() {
  if (!fontStyle)
    fontStyle = Promise.all(
      ["NotoSans", "NotoSansDevanagari", "NotoSansGurmukhi"].map(
        async (name) => {
          const font = await readFile(
            path.join(process.cwd(), "public", "fonts", name + "-Regular.ttf"),
          );
          return (
            "@font-face{font-family:" +
            name +
            ";src:url(data:font/ttf;base64," +
            font.toString("base64") +
            ")}"
          );
        },
      ),
    )
      .then((r) => r.join(""))
      .catch((e) => {
        fontStyle = null;
        throw e;
      });
  return fontStyle;
}
// Turn the draft and attachment metadata into downloadable PDF bytes.
export async function generatePdf(c, files = []) {
  const l = (k) => escape(label(k, c.language));
  const isOmitted = (k) => !c.answers[k]?.trim() || c.answers[k] === SKIPPED;
  const isMissing = (k) =>
    !c.answers[k] || [SKIPPED, UNKNOWN, NOT_APPLICABLE].includes(c.answers[k]);
  const value = (k) => {
    const v = c.answers[k];
    return !v
      ? l("missing")
      : [SKIPPED, UNKNOWN, NOT_APPLICABLE].includes(v)
        ? l(v)
        : escape(v);
  };
  const reference = escape(c.id.slice(-8).toUpperCase());
  const dateStr = escape(
    new Intl.DateTimeFormat(c.language + "-IN", {
      dateStyle: "long",
      timeZone: "Asia/Kolkata",
    }).format(new Date()),
  );
  const detailKeys = [
    "name",
    ...fields(c.category).filter((k) => k !== "name" && k !== "description"),
  ].filter((k) => !isOmitted(k));
  const rows = detailKeys
    .map(
      (k) =>
        '<tr><th>' +
        l(k) +
        '</th><td' +
        (isMissing(k) ? ' class="muted"' : "") +
        ">" +
        value(k) +
        "</td></tr>",
    )
    .join("");
  const evidence = files.length
    ? '<section class="evidence"><h3>' +
      escape(words("listOfEvidence", c.language)) +
      "</h3><ol>" +
      files
        .map(
          (file) =>
            "<li><strong>" +
            escape(file.name) +
            "</strong>" +
            (file.note ? '<div class="note">' + escape(file.note) + "</div>" : "") +
            "</li>",
        )
        .join("") +
      "</ol></section>"
    : "";
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    chromiumSandbox: process.env.CHROMIUM_SANDBOX === "true",
  });
  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.setContent(
      '<html lang="' +
        c.language +
        '"><meta charset=utf-8><style>' +
        (await styles()) +
        "body{font:10.5pt/1.6 NotoSans,NotoSansDevanagari,NotoSansGurmukhi;color:#241a37;margin:0}" +
        ".head{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #241a37;padding-bottom:8pt;margin-bottom:14pt}" +
        ".badge{font-size:8.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.04em;background:#ede5ff;color:#382579;padding:2pt 7pt;border-radius:999px}" +
        ".meta{font-size:9pt;color:#534861}" +
        ".to{font-weight:700;margin:0 0 10pt}" +
        ".subject{border-left:3pt solid #5236ad;background:#faf9fc;padding:7pt 10pt;margin:10pt 0 12pt}" +
        ".subject h1{font-size:12pt;margin:0;line-height:1.4}" +
        "table{width:100%;border-collapse:collapse;margin:12pt 0;border-top:1px solid #e1dbe9}" +
        "th,td{padding:6pt 4pt;border-bottom:1px solid #e1dbe9;text-align:left;vertical-align:top}" +
        "th{width:32%;color:#534861;font-weight:600}" +
        "td{white-space:pre-wrap;overflow-wrap:anywhere}" +
        ".muted{color:#534861;font-style:italic}" +
        ".narrative{border:1px solid #e1dbe9;background:#faf9fc;padding:9pt 11pt;border-radius:4pt;margin:12pt 0}" +
        "h3{font-size:9.5pt;text-transform:uppercase;letter-spacing:.03em;color:#382579;margin:0 0 5pt}" +
        ".narrative div{white-space:pre-wrap;overflow-wrap:anywhere}" +
        ".evidence ol{margin:4pt 0 0;padding-left:16pt}" +
        ".evidence li{margin-bottom:4pt}" +
        ".note{color:#534861;font-size:9.5pt}" +
        ".closing{margin-top:16pt;padding-top:10pt;border-top:1px solid #e1dbe9}" +
        "</style>" +
        '<div class="head"><span class="badge">' +
        l("draft") +
        '</span><span class="meta">' +
        escape(words("ref", c.language)) +
        ": <strong>" +
        reference +
        "</strong> &nbsp;·&nbsp; " +
        dateStr +
        "</span></div>" +
        '<p class="to">' +
        l("to") +
        "</p>" +
        '<div class="subject"><h1>' +
        l("subject") +
        " — " +
        l(c.category) +
        "</h1></div>" +
        "<p>" +
        l("greeting") +
        "</p><p>" +
        l("intro") +
        "</p>" +
        (!isOmitted("description")
          ? '<section class="narrative"><h3>' +
            l("description") +
            '</h3><div' +
            (isMissing("description") ? ' class="muted"' : "") +
            ">" +
            value("description") +
            "</div></section>"
          : "") +
        (rows ? "<table>" + rows + "</table>" : "") +
        evidence +
        "<p>" +
        l("request") +
        '</p><div class="closing">' +
        l("closing") +
        (!isOmitted("name") ? "<br><strong>" + value("name") + "</strong>" : "") +
        "<br>" +
        dateStr +
        "</div></html>",
    );
    // Wait for the bundled fonts so the PDF uses the correct script glyphs.
    await page.evaluate(() => document.fonts.ready);
    return await page.pdf({
      format: "A4",
      margin: { top: "18mm", bottom: "18mm", left: "20mm", right: "20mm" },
    });
  // Release Chromium even when rendering the document throws.
  } finally {
    await browser.close();
  }
}
