import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { guides, guideGroups } from "../src/config/awareness/index.js";
import { awarenessLanguages, guideCopy } from "../src/config/awareness/languages.js";
import { financialFraudHelpline, nationalCybercrimePortal } from "../src/config/reporting.js";

const baseURL = process.env.TEST_BASE_URL;
if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) {
  throw Error("Run against an isolated local app and disposable database.");
}
const screenshots = "/tmp/cybersahay-awareness";
await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
const page = await context.newPage();
const errors = [];
let accountCreated = false;
const password = randomUUID();
const headers = { Origin: new URL(baseURL).origin };
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.location().url + " " + message.text());
});

try {
  const cards = page.locator("main article.library-guide");
  const search = page.locator(".library-hero").getByRole("searchbox");
  const filters = page.locator(".library-filters");
  const collection = page.locator(".library-views");
  const read = (title) => cards.getByRole("link", { name: title, exact: true });

  for (const width of [1920, 1440, 1366, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 930 });
    await page.goto("/awareness");
    await cards.first().waitFor();
    assert.equal(await cards.count(), Object.keys(guides).length);
    assert.equal(await page.locator(".library-hero").getByRole("searchbox").count(), 1);
    assert.equal(await page.locator(".awareness-first-steps li").count(), 3);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px overflow`);
    const [first, second, third] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox(), cards.nth(2).boundingBox()]);
    if (width > 960) assert.ok(first.y === second.y && second.y === third.y);
    else if (width > 720) assert.ok(first.y === second.y && second.y < third.y);
    else assert.ok(first.y < second.y && second.y < third.y);
    assert.equal(await cards.first().getByRole("button", { name: /^Save guide/ }).evaluate((el) => el.offsetHeight >= 44), true);
    if ([1440, 390].includes(width)) {
      await page.screenshot({ path: `${screenshots}/library-${width}.png` });
    }
    console.log(`Awareness library fits and shows the right grid at ${width}px.`);
  }

  await page.goto("/");
  await page.locator(".home-topic-grid a[data-topic=money]").click();
  await page.waitForURL("**/awareness?group=money");
  assert.equal(await cards.count(), Object.values(guideGroups).filter((group) => group === "money").length);
  await search.fill("REFUND upi");
  const paymentGuide = read("Payment and investment fraud");
  await paymentGuide.waitFor();
  await filters.getByRole("link", { name: "Messages & calls" }).click();
  await page.waitForURL("**/awareness?group=messages");
  assert.equal(await search.inputValue(), "REFUND upi");
  assert.equal(await paymentGuide.count(), 0);
  await search.fill("unmatchedxyz");
  await page.getByRole("heading", { name: "No matching topics." }).waitFor();
  await page.getByRole("status").filter({ hasText: "0 guides" }).waitFor();
  await page.getByRole("link", { name: "Show all guides" }).click();
  await page.waitForURL("**/awareness");
  assert.equal(await search.inputValue(), "");
  assert.equal(await cards.count(), Object.keys(guides).length);
  await search.fill("refund");
  await page.getByRole("button", { name: "Clear search" }).click();
  assert.equal(await search.inputValue(), "");
  assert.ok(await search.evaluate((element) => element === document.activeElement));
  await search.fill("refund");
  await search.press("Escape");
  assert.equal(await search.inputValue(), "");

  const first = cards.first();
  const title = await first.locator("h3").innerText();
  const bookmark = page.getByRole("button", { name: "Save guide · " + title, exact: true });
  const otherTab = await context.newPage();
  await otherTab.goto("/awareness?view=saved");
  await otherTab.getByRole("heading", { name: "No saved guides yet" }).waitFor();
  await bookmark.focus();
  await bookmark.press("Space");
  assert.equal(await bookmark.getAttribute("aria-pressed"), "true");
  await otherTab.getByRole("link", { name: title, exact: true }).waitFor();
  await otherTab.close();
  await collection.getByRole("link", { name: "Saved guides" }).click();
  await page.waitForURL("**/awareness?view=saved");
  await read(title).waitFor();
  assert.equal(await cards.count(), 1);
  const savedSlug = (await read(title).getAttribute("href")).split("/").at(-1);
  await page.locator(".awareness-languages select").selectOption("bn");
  await page.waitForURL("**/awareness?lang=bn&view=saved");
  await read(guideCopy(savedSlug, "bn")[0]).waitFor();
  await page.locator(".awareness-languages select").selectOption("en");
  await page.waitForURL("**/awareness?lang=en&view=saved");
  await search.fill("unmatchedxyz");
  await page.getByRole("heading", { name: "No matching topics." }).waitFor();
  await search.press("Escape");
  await read(title).press("Enter");
  await page.getByRole("heading", { level: 1, name: title }).waitFor();
  const articleBookmark = page.getByRole("button", { name: "Save guide", exact: true });
  assert.equal(await articleBookmark.getAttribute("aria-pressed"), "true");
  await articleBookmark.click();
  assert.equal(await articleBookmark.getAttribute("aria-pressed"), "false");
  await page.goto("/awareness?view=saved");
  await page.getByRole("heading", { name: "No saved guides yet" }).waitFor();

  for (const slug of Object.keys(guides)) {
    await page.goto("/awareness");
    await read(guideCopy(slug, "en")[0]).click();
    await page.waitForURL("**/awareness/" + slug);
    await page.getByRole("heading", { name: "Warning signs", level: 2, exact: true }).waitFor();
    const related = page.locator(".guide-sidebar section").filter({ has: page.getByRole("heading", { name: "Related guides" }) });
    const relatedUrls = await related.getByRole("link").evaluateAll((links) => links.map((link) => link.pathname.split("/").at(-1)));
    assert.ok(relatedUrls.length && relatedUrls.every((id) => id !== slug && guideGroups[id] === guideGroups[slug]));
  }

  await page.goto("/awareness?group=messages");
  const guideLanguage = page.locator(".awareness-languages select");
  for (const lang of [...Object.keys(awarenessLanguages).filter((code) => code !== "en"), "en"]) {
    await guideLanguage.selectOption(lang);
    await page.waitForURL("**/awareness?group=messages&lang=" + lang);
    await page.locator(`main[lang=${lang}]`).waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), lang);
  }
  await guideLanguage.selectOption("bn");
  await page.waitForURL("**/awareness?group=messages&lang=bn");
  await search.fill("ডিজিটাল অ্যারেস্ট");
  await read(guideCopy("digital-arrest", "bn")[0]).click();
  await page.waitForURL("**/awareness/digital-arrest?lang=bn");
  await page.getByRole("heading", { name: "সতর্কতার লক্ষণ", exact: true }).waitFor();
  assert.equal(await page.locator(".safety-diagram li").count(), 3);
  await guideLanguage.selectOption("ta");
  await page.waitForURL("**/awareness/digital-arrest?lang=ta");
  await page.getByRole("heading", { name: "எச்சரிக்கை அறிகுறிகள்" }).waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator(".guide-sidebar").getByRole("link", { name: guideCopy("voice-cloning", "ta")[0] }).click();
  await page.waitForURL("**/awareness/voice-cloning?lang=ta");

  await page.goto("/awareness");
  const tabs = page.locator(".awareness-sections");
  await tabs.getByRole("link", { name: "Community feed" }).click();
  await page.waitForURL("**/awareness?view=feed");
  await page.locator(".community-feed .feed-disclosure").waitFor();
  assert.equal(await tabs.getByRole("link", { name: "Community feed" }).getAttribute("aria-current"), "page");
  assert.equal(await page.locator(".library-hero").getByRole("searchbox").count(), 0);
  await tabs.getByRole("link", { name: "Safety guides" }).click();
  await search.waitFor();
  assert.equal(await tabs.getByRole("link", { name: "Safety guides" }).getAttribute("aria-current"), "page");

  for (const width of [1920, 1440, 1366, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 930 });
    await page.goto("/awareness/digital-arrest");
    await page.locator(".guide-content").waitFor();
    assert.equal(await page.locator("#official-reporting a[href^=tel]").getAttribute("href"), "tel:" + financialFraudHelpline);
    assert.equal(await page.locator("#official-reporting a:not([href^=tel])").getAttribute("href"), nationalCybercrimePortal);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + "px article overflow");
    if ([1440, 390].includes(width)) await page.screenshot({ path: `${screenshots}/guide-${width}.png` });
  }
  const assistance = page.getByRole("link", { name: "Get complaint assistance" });
  assert.equal(await assistance.getAttribute("href"), "/assistant?suggest=message");
  await assistance.click();
  await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.get("next") === "/assistant?suggest=message");

  const registration = await page.request.post("/api/account", {
    headers, data: { action: "register", name: "Awareness test", email: randomUUID() + "@example.invalid", password },
  });
  assert.equal(registration.status(), 200);
  accountCreated = true;
  let complaintWrites = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/complaints") && request.method() !== "GET") complaintWrites += 1;
  });
  await page.goto("/awareness/digital-arrest");
  await assistance.click();
  await page.waitForURL("**/assistant?suggest=message");
  const suggestion = page.locator(".chat-starters [data-suggested]");
  await suggestion.waitFor();
  assert.equal(await suggestion.locator("strong").innerText(), "A suspicious message");
  assert.equal(await suggestion.getAttribute("aria-pressed"), "false");
  assert.equal(await page.locator("textarea").inputValue(), "");
  assert.equal(complaintWrites, 0);
  await suggestion.click();
  assert.match(await page.locator("textarea").inputValue(), /suspicious message/);
  assert.equal(complaintWrites, 0);
  await page.goto("/awareness/evidence-timeline");
  assert.equal(await assistance.getAttribute("href"), "/assistant");
  assert.deepEqual(errors, []);
  console.log("Guide search, bookmarks, translations, related links, reporting, feed and assistant handoff passed.");
} finally {
  if (accountCreated) await page.request.post("/api/account", { headers, data: { action: "delete", password } });
  await browser.close();
}
