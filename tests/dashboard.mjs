// Run against an isolated app and its migrated disposable PostgreSQL database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";
import { chromium } from "playwright";
import { portalLanguages } from "../src/config/languages.js";
import { financialFraudHelpline, nationalCybercrimePortal } from "../src/config/reporting.js";
import { label } from "../src/lib/complaints/workflow.js";
import { words } from "../src/locales/portal.js";

const baseURL = process.env.TEST_BASE_URL;
if (!baseURL || !process.env.DATABASE_URL ||
    !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname) ||
    !["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL).hostname)) {
  throw Error("Run this test with an isolated local app and disposable local PostgreSQL database.");
}
const db = new PrismaClient();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const screenshots = "/tmp/cybersahay-dashboard";
await mkdir(screenshots, { recursive: true });
const users = [];
const endpoint = "/api/complaints?view=dashboard";
const errors = [];
const requestHeaders = { Origin: new URL(baseURL).origin };

async function account() {
  const page = await browser.newPage({ baseURL, reducedMotion: "reduce" });
  const email = randomUUID() + "@example.invalid";
  const response = await page.request.post("/api/account", {
    headers: requestHeaders,
    data: { action: "register", name: "Dashboard browser test", email, password: randomUUID() },
  });
  assert.equal(response.status(), 200);
  const { user } = await response.json();
  users.push(user.id);
  // Check the test database belongs to the running app before writing any fixtures.
  assert.equal((await db.user.findUnique({ where: { id: user.id } })).email, email);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" &&
        !(message.location().url.endsWith(endpoint) && message.text().includes("503"))) {
      errors.push(message.location().url + " " + message.text());
    }
  });
  return { page, id: user.id };
}

async function statNumbers(page) {
  return page.locator(".portal-stats a strong").allTextContents();
}

try {
  const guest = await browser.newPage({ baseURL });
  assert.equal((await guest.request.get(endpoint)).status(), 401);
  await guest.goto("/dashboard");
  assert.equal(new URL(guest.url()).pathname, "/login");
  assert.equal(new URL(guest.url()).searchParams.get("next"), "/dashboard");
  await guest.close();

  const { page, id } = await account();
  const { page: secondPage, id: secondId } = await account();
  const privateDetails = "Sensitive test description " + randomUUID();
  await db.complaint.create({
    data: { userId: secondId, category: "social", language: "en", status: "DRAFT_READY", answers: { description: privateDetails } },
  });

  let releaseRequest;
  const delayed = new Promise((resolve) => { releaseRequest = resolve; });
  const pattern = "**/api/complaints?view=dashboard";
  await page.route(pattern, async (route) => { await delayed; await route.continue(); }, { times: 1 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");
  await page.getByRole("status").getByText(words("dashboardLoading", "en")).waitFor();
  assert.deepEqual(await statNumbers(page), []);
  releaseRequest();
  await page.getByRole("heading", { name: words("dashboardFirst", "en") }).waitFor();
  assert.deepEqual(await statNumbers(page), ["0", "0", "0"]);
  assert.equal(await page.locator(".dashboard-first ol > li").count(), 3);
  assert.equal(await page.locator(".dashboard-resume").count(), 0);
  assert.equal(await page.getByRole("link", { name: words("dashboardFirstStart", "en") }).getAttribute("href"), "/assistant");
  await page.screenshot({ path: screenshots + "/first-1440.png", fullPage: true });
  const zero = await (await page.request.get(endpoint)).json();
  assert.deepEqual(zero, { complaints: [], latestDraft: null, stats: { total: 0, generated: 0, drafts: 0 } });

  await page.route(pattern, (route) => route.fulfill({ status: 503, json: { error: "Internal test error" } }), { times: 1 });
  await page.reload();
  const failure = page.getByRole("alert");
  await failure.getByText(words("dashboardFailed", "en")).waitFor();
  assert.deepEqual(await statNumbers(page), []);
  assert.equal(await page.locator(".dashboard-first").count(), 0);
  await failure.getByRole("button", { name: words("retry", "en") }).click();
  await page.locator(".dashboard-first").waitFor();

  const incomplete = await db.complaint.create({ data: { userId: id, category: "blackmail", language: "hi", answers: {} } });
  await page.reload();
  const resume = page.locator(".dashboard-resume");
  await resume.getByText(words("importantMissing", "en"), { exact: true }).waitFor();
  assert.deepEqual(await statNumbers(page), ["1", "1", "0"]);
  assert.equal(await resume.getByRole("link", { name: words("dashboardReview", "en") }).count(), 0);
  await resume.getByRole("link", { name: words("dashboardContinue", "en") }).click();
  await page.waitForURL("**/assistant?id=" + incomplete.id);

  // Newer documents with newer creation dates leave the unfinished draft outside the recent five.
  const now = Date.now();
  await db.complaint.update({ where: { id: incomplete.id }, data: { updatedAt: new Date(now - 60_000) } });
  const ready = await db.complaint.create({
    data: { userId: id, category: "harassment", language: "pa", status: "DRAFT_READY",
      createdAt: new Date(now - 600_000), updatedAt: new Date(now - 30_000), answers: { description: privateDetails } },
  });
  await db.complaint.createMany({
    data: ["social", "shopping", "investment", "identity", "payment", "blackmail"].map((category, index) => ({
      userId: id, category, language: index % 2 ? "hi-Latn" : "en", status: "DOCUMENT_GENERATED",
      createdAt: new Date(now + 1000 + index), updatedAt: new Date(now + 1000 + index),
      answers: { description: privateDetails },
    })),
  });
  const response = await page.request.get(endpoint);
  assert.match(response.headers()["cache-control"], /private, no-store/);
  const summary = await response.json();
  assert.equal(summary.latestDraft.id, ready.id);
  assert.equal(summary.latestDraft.ready, true);
  assert.equal(summary.complaints.length, 5);
  assert.equal(summary.complaints.every((complaint) => complaint.status === "DOCUMENT_GENERATED"), true);
  assert.doesNotMatch(JSON.stringify(summary), new RegExp(privateDetails));
  assert.equal((await secondPage.request.get("/api/complaints/" + ready.id)).status(), 404);
  await secondPage.close();

  for (const width of [1920, 1440, 1366, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/dashboard");
    await page.locator(".dashboard-recent").waitFor();
    assert.equal(await page.locator(".dashboard-recent li").count(), 5);
    assert.deepEqual(await statNumbers(page), ["8", "2", "6"]);
    assert.equal(await resume.getByRole("link", { name: words("dashboardReview", "en") }).getAttribute("href"), "/complaints/" + ready.id);
    const area = page.locator(".dashboard-content");
    assert.equal(await area.getByText(privateDetails).count(), 0);
    assert.equal(await area.getByRole("link", { name: words("homeOfficial", "en") }).getAttribute("href"), nationalCybercrimePortal);
    assert.equal(await area.getByRole("link", { name: words("homeCall", "en") + " " + financialFraudHelpline }).getAttribute("href"), "tel:" + financialFraudHelpline);
    const footer = page.locator("footer.foot");
    assert.equal(await footer.locator(".foot-brand").isVisible(), true);
    assert.ok(await footer.getByRole("button", { name: words("backToTop", "en") }).isVisible());
    assert.ok(await footer.evaluate((el) => el.getBoundingClientRect().bottom >= window.innerHeight - 1));

    const nav = page.locator("#portal-navigation");
    if (width <= 960) {
      const toggle = page.getByRole("button", { name: words("dashboardNavigation", "en") });
      assert.equal(await nav.isVisible(), false);
      await toggle.focus();
      assert.notEqual(await toggle.evaluate((element) => getComputedStyle(element).outlineStyle), "none");
      await page.keyboard.press("Enter");
      await nav.getByRole("link", { name: words("reportingGuide", "en") }).focus();
      await page.keyboard.press("Escape");
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.equal(await toggle.evaluate((element) => element === document.activeElement), true);
      await toggle.click();
    }
    assert.equal(await nav.getByRole("link", { name: words("overview", "en") }).getAttribute("aria-current"), "page");
    assert.equal(await nav.getByRole("link", { name: words("reportingGuide", "en") }).getAttribute("href"), "/help#official-reporting");
    if (width <= 960) await page.locator(".portal-rail-toggle").click();

    for (const lang of Object.keys(portalLanguages)) {
      await page.locator(".mast select").selectOption(lang);
      await page.getByRole("heading", { level: 1, name: words("dashboard", lang) }).waitFor();
      await resume.getByText(label("harassment", lang), { exact: true }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px ${lang} overflow`);
    }
    await page.locator(".mast select").selectOption("en");
    await page.locator(".dashboard-recent").getByRole("heading", { name: words("dashboardRecent", "en") }).waitFor();
    if (width === 1440 || width === 390) {
      await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
      await page.screenshot({ path: screenshots + "/complaints-" + width + ".png", fullPage: true });
    }
  }

  await page.locator(".portal-rail-toggle").click();
  await page.locator("#portal-navigation").getByRole("link", { name: words("reportingGuide", "en") }).click();
  await page.waitForURL("**/help#official-reporting");
  await page.locator("#official-reporting").waitFor();
  await page.goto("/dashboard");

  const recentPDF = page.locator(".dashboard-recent").getByRole("link", { name: words("pdf", "en") }).first();
  const pdf = await page.request.get(await recentPDF.getAttribute("href"));
  assert.equal(pdf.status(), 200);
  assert.equal((await pdf.body()).subarray(0, 5).toString(), "%PDF-");
  await page.locator(".dashboard-recent").getByRole("link", { name: words("dashboardViewDocument", "en") }).first().click();
  await page.waitForURL("**/complaints/*");
  await page.getByRole("button", { name: words("pdf", summary.complaints[0].language), exact: true }).waitFor();
  await page.goto("/dashboard");
  await page.locator(".portal-stats [data-stat=drafts]").click();
  await page.waitForURL("**/complaints?filter=drafts");
  await page.locator(".portal-report-list li").first().waitFor();
  assert.equal(await page.locator(".portal-report-list li").count(), 2);
  await page.locator(".portal-list-filters").getByRole("link", { name: words("prepared", "en") }).click();
  await page.waitForURL("**/complaints?filter=generated");
  await page.locator(".portal-report-list li").first().waitFor();
  assert.equal(await page.locator(".portal-report-list li").count(), 6);

  await db.complaint.updateMany({ where: { userId: id }, data: { status: "DOCUMENT_GENERATED" } });
  await page.goto("/dashboard");
  await page.locator(".dashboard-recent").waitFor();
  assert.equal(await page.locator(".dashboard-resume").count(), 0);
  await page.locator(".portal-rail-toggle").click();
  await page.locator("#portal-navigation").getByRole("button", { name: words("logout", "en") }).click();
  await page.waitForURL(baseURL + "/");
  await page.goto("/dashboard");
  await page.waitForURL("**/login?**");
  assert.deepEqual(errors, []);
  console.log("Dashboard states, permissions, filters, PDF, languages and all seven widths passed.");
} finally {
  await browser.close();
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.$disconnect();
}
