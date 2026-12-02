import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";

// Run against a disposable Next.js instance with the AI provider disabled.
const origin = process.env.TEST_ORIGIN || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const context = await browser.newContext({ baseURL: origin, viewport: { width: 1440, height: 900 } });
const request = context.request;
const page = await context.newPage();
let registered = false;
const password = randomUUID();

async function patch(id, data) {
  const endpoint = "/api/complaints/" + id;
  const current = await (await request.get(endpoint)).json();
  const response = await request.patch(endpoint, { data: { version: current.complaint.version, ...data } });
  assert.equal(response.status(), 200);
  return response.json();
}

try {
  const register = await request.post("/api/account", {
    data: { action: "register", name: "Workspace test", email: randomUUID() + "@example.invalid", password },
  });
  assert.equal(register.status(), 200);
  registered = true;

  await page.goto("/assistant");
  await page.getByRole("textbox", { name: "Your reply", exact: true }).fill(
    "A fraudulent payment was debited through my mobile banking app yesterday.",
  );
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await page.getByText("AI assistance is temporarily unavailable.", { exact: false }).waitFor();
  await page.locator(".incident-sidebar").waitFor();
  await page.waitForURL((url) => url.searchParams.has("id"));
  const id = new URL(page.url()).searchParams.get("id");
  assert.ok(id);

  const list = await (await request.get("/api/complaints?stats=0&titles=1")).json();
  const row = list.complaints.find((entry) => entry.id === id);
  assert.match(row.title, /fraudulent payment/);
  assert.equal(row.answers, undefined);

  const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2UAAAAASUVORK5CYII=", "base64");
  await page.locator('.portal-compose input[type="file"]').setInputFiles({ name: "synthetic-receipt.png", mimeType: "image/png", buffer: image });
  await page.getByText("synthetic-receipt.png", { exact: true }).waitFor();
  const uploaded = page.waitForResponse((response) => response.url().endsWith("/evidence") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  assert.equal((await uploaded).status(), 200);
  await page.locator("[data-pending]").waitFor({ state: "hidden" });

  const panel = page.locator(".incident-sidebar");
  await panel.getByRole("tab", { name: "Evidence", exact: true }).click();
  const file = panel.getByRole("link", { name: "synthetic-receipt.png" });
  await file.waitFor();
  assert.deepEqual(await (await request.get(await file.getAttribute("href"))).body(), image);
  await panel.getByRole("tab", { name: /^Actions/ }).click();
  const action = panel.getByRole("checkbox").first();
  await action.click();
  await panel.locator("input[type=checkbox]:checked").waitFor();

  await panel.getByRole("tab", { name: "Timeline", exact: true }).click();
  await panel.getByRole("button", { name: "Add event" }).click();
  await panel.getByLabel("What happened").fill("The bank opened a dispute");
  await panel.getByLabel("Date or estimate").fill("2026-10-18");
  await panel.getByRole("button", { name: "Save changes", exact: true }).click();
  await panel.getByText("The bank opened a dispute", { exact: true }).waitFor();

  await page.getByRole("button", { name: "Reporting guide" }).click();
  const report = page.getByRole("dialog", { name: "Reporting guide" });
  assert.equal(await report.getByRole("link", { name: "Open cybercrime.gov.in" }).getAttribute("href"), "https://cybercrime.gov.in");
  await report.getByLabel("Official acknowledgement number (entered by you)").fill("20000000000000");
  await report.getByLabel("I reported this incident through an official channel").check();
  const reportSaved = page.waitForResponse((response) => response.url().endsWith("/api/complaints/" + id) && response.request().method() === "PATCH");
  await report.getByRole("button", { name: "Save changes", exact: true }).click();
  assert.equal((await reportSaved).status(), 200);
  await report.getByRole("button", { name: "Close", exact: false }).click();

  await patch(id, { language: "pa" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.locator(".incident-mobile-trigger").click();
  const drawer = page.locator("#complaint-details");
  await drawer.getByRole("tab", { name: "ਸਮਾਂ-ਰੇਖਾ", exact: true }).click();
  await drawer.getByText("The bank opened a dispute", { exact: true }).waitFor();
  const reopened = await (await request.get("/api/complaints/" + id)).json();
  assert.deepEqual(reopened.complaint.answers._assistance.completed, ["payment"]);
  assert.equal(reopened.complaint.answers._assistance.report.acknowledgement, "20000000000000");
  assert.equal(reopened.complaint.answers._assistance.report.reported, true);
  assert.equal(reopened.complaint.answers._assistance.timeline.length, 1);
  assert.equal(reopened.complaint.language, "pa");

  const cross = await request.patch("/api/complaints/" + id, {
    headers: { origin: "https://unrelated.example.invalid" },
    data: { version: reopened.complaint.version, language: "en" },
  });
  assert.equal(cross.status(), 403);
  console.log("Workspace browser checks passed (offline, desktop, mobile, saved progress and origin protection).");
} finally {
  if (registered) await request.post("/api/account", { data: { action: "delete", password } });
  await browser.close();
}
