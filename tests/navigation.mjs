// Run against a local production build with a disposable database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { portalLanguages } from "../src/config/languages.js";
import { words } from "../src/locales/portal.js";

const baseURL = process.env.TEST_BASE_URL;
if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) {
  throw Error("Run this test against an isolated local app.");
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const directory = "/tmp/cybersahay-navigation";
await mkdir(directory, { recursive: true });
const screenshots = new Set([1440, 390]);
const password = randomUUID();

async function headerGeometry(page) {
  return page.locator(".mast").evaluate((mast) => {
    const selectors = [".brand", ".lang select", ".mast-account"];
    const nav = mast.querySelector("nav");
    if (getComputedStyle(nav).display !== "none") selectors.push(...["/", "/assistant", "/awareness", "/help"].map((href) => `nav > a[href="${href}"]`));
    const rects = selectors.map((selector) => {
      const { x, y, width, height } = mast.querySelector(selector).getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    });
    const [brand, language, account] = rects;
    const header = mast.getBoundingClientRect();
    const extra = mast.querySelector(".mast-extra");
    const extraBox = extra.getBoundingClientRect();
    const actionsStart = extraBox.width ? extraBox.left : mast.querySelector(".lang").getBoundingClientRect().left;
    return {
      variant: mast.dataset.variant,
      rects,
      height: Math.round(header.height),
      controlsAligned: new Set([brand[1], language[1], account[1]]).size === 1,
      controlsFit: brand[0] + brand[2] < language[0] && account[0] + account[2] <= header.right,
      sidesFit: rects.length === 3 || (brand[0] + brand[2] < rects[3][0] && rects[6][0] + rects[6][2] < actionsStart),
      noOverflow: document.documentElement.scrollWidth <= innerWidth,
    };
  });
}

const guest = await browser.newPage({ baseURL, reducedMotion: "reduce" });
const signedIn = await browser.newPage({ baseURL, reducedMotion: "reduce" });
const browserErrors = [];
for (const page of [guest, signedIn]) {
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.location().url + " " + message.text());
  });
}
try {
  const origin = new URL(baseURL).origin;
  const registration = await signedIn.request.post("/api/account", {
    headers: { Origin: origin },
    data: { action: "register", name: "Navigation test", email: randomUUID() + "@example.invalid", password },
  });
  assert.equal(registration.status(), 200);

  for (const width of [1920, 1440, 1366, 1024, 768, 390, 360]) {
    for (const page of [guest, signedIn]) await page.setViewportSize({ width, height: 900 });
    const baselines = {};
    for (const [page, path, nav, current] of [
      [guest, "/", "/", "page"],
      [guest, "/login", ".mast-account", "page"],
      [guest, "/register", "register", "page"],
      [signedIn, "/", "/", "page"],
      [signedIn, "/assistant", "/assistant", "page"],
      [signedIn, "/dashboard", ".mast-account", "page"],
      [signedIn, "/awareness", "/awareness", "page"],
      [signedIn, "/help", "/help", "page"],
      [signedIn, "/profile", ".mast-account", "location"],
    ]) {
      await page.goto(path);
      const mast = page.locator(".mast");
      await mast.locator(`.mast-account[href="${page === guest ? "/login" : "/dashboard"}"]`).waitFor();
      await mast.getByRole("combobox", { name: words("siteLanguage", "en") }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await mast.getByRole("combobox").count(), 1);
      const geometry = await headerGeometry(page);
      const expectedVariant = /^\/(?:assistant|dashboard|profile)(?:\/|$)/.test(path) ? "workspace" : "public";
      assert.equal(geometry.variant, expectedVariant);
      assert.ok(geometry.height >= 60 && geometry.height <= 68, `${width}px ${path} height ${geometry.height}`);
      assert.ok(geometry.controlsAligned && geometry.controlsFit && geometry.sidesFit && geometry.noOverflow, JSON.stringify({ width, path, geometry }));
      baselines[expectedVariant] ??= geometry.rects;
      assert.deepEqual(geometry.rects, baselines[expectedVariant], `${width}px header shifted on ${path} (${expectedVariant})`);

      const toggle = mast.locator(".mast-toggle");
      if (await toggle.isVisible() && nav !== ".mast-account") {
        await toggle.focus();
        await toggle.press("Enter");
        await page.waitForFunction(() => document.activeElement === document.querySelector("#site-navigation a"));
      }
      const active = nav === "register"
        ? mast.getByRole("link", { name: "Register" }) : mast.locator(nav === ".mast-account" ? nav : `nav a[href="${nav}"]`);
      assert.equal(await active.getAttribute("aria-current"), current);
      if (await toggle.isVisible() && nav !== ".mast-account") {
        await page.keyboard.press("Escape");
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
        assert.ok(await toggle.evaluate((element) => element === document.activeElement && getComputedStyle(element).outlineStyle !== "none"));
      }
      if (path === "/assistant") {
        await page.getByRole("heading", { level: 1, name: "Complaint Assistant" }).waitFor();
        assert.equal(await page.locator(".conversation-workspace select:visible").count(), 0);
        if (width >= 1180) {
          const initialHeights = await page.locator(".workspace-heading:visible").evaluateAll((headers) => headers.map((header) => Math.round(header.getBoundingClientRect().bottom)));
          assert.equal(initialHeights.length, 2);
          assert.equal(new Set(initialHeights).size, 1);
          await page.getByRole("button", { name: "Complaint details", exact: true }).click();
          const openHeights = await page.locator(".workspace-heading:visible").evaluateAll((headers) => headers.map((header) => Math.round(header.getBoundingClientRect().bottom)));
          assert.equal(openHeights.length, 3);
          assert.equal(new Set(openHeights).size, 1);
          await page.getByRole("button", { name: "Hide panel", exact: true }).click();
        }
        for (const lang of Object.keys(portalLanguages)) {
          await mast.locator("select").selectOption(lang);
          await page.locator(`.conversation-workspace[lang="${lang}"]`).waitFor();
          await page.evaluate(() => document.fonts.ready);
          const translated = await headerGeometry(page);
          assert.ok(translated.controlsFit && translated.sidesFit && translated.noOverflow, `${width}px ${lang} ${JSON.stringify(translated)}`);
        }
        await mast.locator("select").selectOption("en");
        await page.locator(".conversation-workspace[lang=en]").waitFor();
      }
      if (screenshots.has(width) && (path === "/" && page === signedIn || path === "/assistant")) {
        await page.evaluate(() => document.activeElement.blur());
        await page.screenshot({ path: `${directory}/${path === "/" ? "home" : "assistant"}-${width}.png` });
      }
    }
    console.log(`Navigation verified across public and signed-in pages at ${width}px.`);
  }
  await guest.setViewportSize({ width: 1201, height: 900 });
  await guest.goto("/");
  for (const lang of Object.keys(portalLanguages)) {
    await guest.locator(".mast select").selectOption(lang);
    await guest.waitForFunction((code) => document.documentElement.lang === code, lang);
    await guest.evaluate(() => document.fonts.ready);
    const geometry = await headerGeometry(guest);
    assert.ok(geometry.controlsAligned && geometry.sidesFit && geometry.noOverflow, `1201px guest ${lang} ${JSON.stringify(geometry)}`);
  }
  await signedIn.setViewportSize({ width: 1440, height: 900 });
  await signedIn.goto("/");
  const nav = signedIn.locator("#site-navigation");
  await nav.getByRole("link", { name: "Complaint Assistant" }).click();
  await signedIn.waitForURL("**/assistant");
  assert.equal(await nav.getByRole("link", { name: "Complaint Assistant" }).getAttribute("aria-current"), "page");
  await signedIn.goto("/awareness/qr-refund");
  assert.equal(await nav.getByRole("link", { name: "Awareness" }).getAttribute("aria-current"), "location");
  assert.deepEqual(browserErrors, []);
} finally {
  await signedIn.request.post("/api/account", {
    headers: { Origin: new URL(baseURL).origin },
    data: { action: "delete", password },
  });
  await browser.close();
}
