// Run against a local app. Browser interception supplies account data for layout checks.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { portalLanguages } from "../src/config/languages.js";
import { financialFraudHelpline, nationalCybercrimePortal } from "../src/config/reporting.js";
import { groups } from "../src/config/awareness/groups.js";
import { starters } from "../src/config/starters.js";

const baseURL = process.env.TEST_BASE_URL || "http://localhost:3000";
const screenshots = "/tmp/cybersahay-homepage";
const localizedHeadlines = {
  en: "Prepare a cybercrime complaint",
  hi: "साइबर अपराध की शिकायत तैयार करें",
  "hi-Latn": "Cybercrime complaint taiyar karein",
  pa: "ਸਾਈਬਰ ਅਪਰਾਧ ਦੀ ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰੋ",
};

await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const width of [1920, 1440, 1366, 1024, 768, 390, 360]) {
    const page = await browser.newPage({ baseURL, viewport: { width, height: 900 }, reducedMotion: "reduce" });
    let user = null;
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.route("**/api/account", (route) => route.fulfill({ json: { user } }));
    await page.goto("/");
    const header = page.locator("header");
    const language = header.locator(".lang select");
    const hero = page.locator(".home-hero");
    const example = page.getByRole("region", { name: "From conversation to complaint" });
    assert.equal(await example.getByText("Illustrative example").isVisible(), true);
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
    assert.ok(await page.locator(".home-step-grid > li").count() === 4);

    for (const code of ["hi", "hi-Latn", "pa", "en"]) {
      await language.selectOption(code);
      await page.getByRole("heading", { level: 1, name: localizedHeadlines[code] }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px ${code} overflow`);
      assert.equal(await page.locator(".home-faq details").count(), 7);
    }

    const nav = header.getByRole("navigation");
    const toggle = header.getByRole("button", { name: "Open menu" });
    const hasMenu = await toggle.isVisible();
    if (hasMenu) {
      await toggle.focus();
      const outline = await toggle.evaluate((element) => getComputedStyle(element).outlineStyle);
      assert.notEqual(outline, "none");
      await page.keyboard.press("Enter");
      await nav.getByRole("link", { name: "Complaint Assistant" }).waitFor();
      await nav.getByRole("link", { name: "Help" }).focus();
      await page.keyboard.press("Escape");
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.equal(await toggle.evaluate((element) => element === document.activeElement), true);
      await toggle.click();
    }
    for (const [title, href] of [["Home", "/"], ["Complaint Assistant", "/assistant"], ["Awareness", "/awareness"], ["Help", "/help"]]) {
      assert.equal(await nav.getByRole("link", { name: title, exact: true }).getAttribute("href"), href);
    }
    if (hasMenu) await header.getByRole("button", { name: "Close menu" }).click();

    const urgent = page.locator(".home-urgent");
    assert.equal(await urgent.getByRole("link", { name: "Official reporting portal" }).getAttribute("href"), nationalCybercrimePortal);
    assert.equal(await urgent.getByRole("link", { name: "Call " + financialFraudHelpline }).getAttribute("href"), "tel:" + financialFraudHelpline);
    await hero.getByRole("link", { name: "See how it works" }).click();
    await page.waitForURL("**/#how-it-works");
    assert.equal(await page.locator("#how-it-works").evaluate((el) => el === document.activeElement), true);
    const questions = await page.locator(".home-faq details").all();
    for (const question of questions) {
      const summary = question.locator("summary");
      await summary.focus();
      await page.keyboard.press("Enter");
      assert.equal(await question.evaluate((element) => element.open), true);
      assert.equal(await question.locator("p").isVisible(), true);
      await page.keyboard.press("Space");
      assert.equal(await question.evaluate((element) => element.open), false);
    }
    assert.deepEqual(await page.locator(".home-topic-grid a").evaluateAll((links) => links.map((link) => link.getAttribute("href"))), Object.keys(groups).map((id) => "/awareness?group=" + id));
    assert.deepEqual(await page.locator(".home-starters a").evaluateAll((links) => links.map((link) => link.getAttribute("href"))), starters.map(({ id }) => "/assistant?starter=" + id));
    assert.deepEqual(await page.locator(".home-language-links a").allTextContents(), Object.values(portalLanguages));
    assert.ok((await page.getByRole("contentinfo").getByText(/independent platform/i).count()) === 1);
    assert.equal(await page.locator(".home-start").count(), 2);

    if ([1440, 390].includes(width)) {
      await page.mouse.move(0, 0);
      await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
      await page.screenshot({ path: `${screenshots}/hero-${width}.png` });
      await page.screenshot({ path: `${screenshots}/page-${width}.png`, fullPage: true });
      await hero.getByRole("link", { name: "Start a complaint" }).click();
      await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.get("next") === "/assistant");
      await page.goto("/");
      await page.locator(".home-language-links").getByRole("link", { name: portalLanguages.pa }).click();
      await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.get("next") === "/assistant?lang=pa");
      await page.waitForFunction(() => document.documentElement.lang === "pa");

      user = { role: "MEMBER" };
      await page.goto("/");
      await language.selectOption("en");
      const resume = hero.getByRole("link", { name: "Resume a draft" });
      await resume.waitFor();
      assert.equal(await resume.getAttribute("href"), "/complaints?filter=drafts");

      await page.locator(".home-topic-grid [data-topic=money]").click();
      await page.waitForURL("**/awareness?group=money");
      await page.getByRole("heading", { level: 1 }).waitFor();
      await page.goto("/");
      await page.locator(".home-library a[href='/awareness/qr-refund']").click();
      await page.waitForURL("**/awareness/qr-refund");
      await page.getByRole("heading", { level: 1 }).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(`Homepage verified at ${width}px in all four languages.`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
