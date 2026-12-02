// Run against the built app. Set MOTION_RECORD=1 for a Chromium screen recording.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, firefox } from "playwright";
import { portalLanguages } from "../src/config/languages.js";

const baseURL = process.env.TEST_BASE_URL || "http://localhost:3000";
const output = "/tmp/cybersahay-motion";
const viewport = { width: 1440, height: 900 };
await mkdir(output, { recursive: true });

async function scrollToDemoProgress(page, progress) {
  await page.evaluate(async (value) => {
    const section = document.querySelector(".home-demo-section");
    const rect = section.getBoundingClientRect();
    const stickyDesktop = matchMedia("(min-width: 960px) and (min-height: 700px)").matches;
    const start = rect.top + scrollY - innerHeight * (stickyDesktop ? 0.78 : 0.85);
    const end = rect.bottom + scrollY - innerHeight * (stickyDesktop ? 0.85 : 0.45);
    scrollTo({ top: start + (end - start) * value, behavior: "instant" });
    const bar = document.querySelector(".story-progress span");
    let stable = 0;
    let prev = "";
    const deadline = performance.now() + 2600;
    await new Promise((done) => {
      function tick() {
        const cur = bar ? getComputedStyle(bar).transform : "";
        if (cur && cur === prev) stable++;
        else {
          stable = 0;
          prev = cur;
        }
        if (stable >= 4 || performance.now() > deadline) done();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }, progress);
}

async function storyState(page) {
  return page.evaluate(() => {
    const hero = document.querySelector(".home-feature");
    const preview = document.querySelector(".hero-preview");
    const demoSection = document.querySelector(".home-demo-section");
    const story = document.querySelector(".home-story");
    const item = (selector) => story.querySelector(selector);
    return {
      heroPosition: getComputedStyle(hero).position,
      heroTop: hero.getBoundingClientRect().top,
      heroBottom: hero.getBoundingClientRect().bottom,
      previewWidth: preview.getBoundingClientRect().width,
      previewTransform: getComputedStyle(preview).transform,
      demoSectionTop: demoSection.getBoundingClientRect().top,
      phase: Number(story.dataset.beat),
      receipt: Number(getComputedStyle(item(".story-evidence")).opacity),
      progress: Number(getComputedStyle(item(".story-progress span")).transform.split("(")[1]?.split(",")[0] || 0),
      chipsInFlight: Array.from(story.querySelectorAll(".story-flight-chip"))
        .filter((node) => Number(getComputedStyle(node).opacity) > 0).length,
      draftOpacity: Number(getComputedStyle(item(".story-paper .assembly-controls")).opacity),
    };
  });
}

async function assertFits(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function runChecks(browser, name) {
  const page = await browser.newPage({ baseURL, viewport, reducedMotion: "no-preference" });
  const errors = [];
  const writes = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (request.method() !== "GET" && new URL(request.url()).pathname.startsWith("/api/complaints")) writes.push(request.method());
  });
  try {
    await page.goto("/");
    await page.locator(".home[data-demo-motion]").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const opening = await storyState(page);
    assert.notEqual(opening.heroPosition, "sticky");
    assert.notEqual(opening.heroPosition, "fixed");
    assert.ok(opening.demoSectionTop >= opening.heroBottom - 2);

    const start = page.locator(".home-hero").getByRole("link", { name: "Start a complaint" });
    await start.focus();
    assert.ok(await start.evaluate((link) => link === document.activeElement && getComputedStyle(link).visibility === "visible"));
    await start.evaluate((link) => link.blur());

    // Natural wheel scroll moves the hero upward without enlarging the hero preview.
    await page.mouse.move(30, viewport.height - 30);
    for (let step = 0; step < 4; step++) {
      await page.mouse.wheel(0, 64);
      await page.waitForFunction((position) => scrollY >= position, (step + 1) * 50);
    }
    const scrolledHero = await storyState(page);
    assert.ok(scrolledHero.heroTop < opening.heroTop);
    assert.equal(Math.round(scrolledHero.previewWidth), Math.round(opening.previewWidth));
    assert.equal(scrolledHero.previewTransform, "none");

    // Dedicated demonstration section progresses smoothly on scroll.
    await scrollToDemoProgress(page, .36);
    const flying = await storyState(page);
    assert.ok(flying.chipsInFlight > 0);
    assert.ok(flying.heroBottom < opening.heroBottom - 200);
    await page.screenshot({ path: `${output}/${name}-facts.png` });

    await scrollToDemoProgress(page, .735);
    const followup = await storyState(page);
    assert.ok(followup.phase >= 2);
    assert.ok(followup.receipt > 0.8);
    assert.ok(followup.heroBottom < 120);
    await page.reload();
    await page.locator(".home[data-demo-motion]").waitFor();
    await page.waitForFunction(() => Number(document.querySelector(".home-demo").dataset.beat) >= 2);

    await scrollToDemoProgress(page, .98);
    const assembled = await storyState(page);
    assert.equal(assembled.phase, 4);
    assert.ok(assembled.draftOpacity > 0.9);
    await page.screenshot({ path: `${output}/${name}-draft.png` });

    // Reverse scroll restores earlier demo state smoothly.
    await scrollToDemoProgress(page, .36);
    const reversed = await storyState(page);
    assert.ok(reversed.progress < assembled.progress);
    assert.ok(reversed.chipsInFlight > 0);

    for (const code of ["hi", "pa", "hi-Latn", "en"]) {
      await page.locator(".mast select").selectOption(code);
      await page.waitForFunction((lang) => document.documentElement.lang === lang, code);
      await page.evaluate(() => document.fonts.ready);
      await scrollToDemoProgress(page, .36);
      await assertFits(page);
    }

    await page.locator(".story-stage-footer .skip-walkthrough").press("Enter");
    await page.waitForURL("**/#how-it-works");
    await page.waitForFunction(() => document.activeElement?.id === "how-it-works");
    const guideTrack = page.locator(".home-guides-viewport");
    await page.getByRole("button", { name: "More guides" }).click();
    await guideTrack.evaluate((element) => new Promise((resolve) => {
      function check() {
        if (element.scrollLeft > 50) resolve();
        else requestAnimationFrame(check);
      }
      check();
    }));
    assert.equal(await guideTrack.locator(".home-guides-layout").evaluate((el) => getComputedStyle(el).transform), "none");
    await page.getByRole("navigation", { name: "Navigation" }).getByRole("link", { name: "Help" }).click();
    await page.waitForURL("**/help");
    await page.goBack();
    await page.locator(".home[data-demo-motion]").waitFor();
    await scrollToDemoProgress(page, .735);
    assert.ok((await storyState(page)).phase >= 2);

    await page.setViewportSize({ width: 768, height: 900 });
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.locator(".home-feature").evaluate((el) => getComputedStyle(el).position), "relative");
    assert.equal(await page.locator(".home-topics-intro").evaluate((el) => getComputedStyle(el).position), "static");
    assert.equal(await page.locator(".hero-preview").evaluate((el) => getComputedStyle(el).transform), "none");
    await assertFits(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".story-pane-draft").waitFor();
    await assertFits(page);
    await page.screenshot({ path: `${output}/${name}-mobile.png` });

    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator(".home[data-demo-motion]").waitFor({ state: "detached" });
    assert.equal(await page.locator(".story-pane-draft").evaluate((el) => getComputedStyle(el).clipPath), "none");
    assert.equal(await page.locator(".lang-phrase-line:visible").count(), Object.keys(portalLanguages).length);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    console.log(name + ": natural scroll, dedicated demo section, reverse, refresh, localization, resize, and reduced motion passed.");
  } finally {
    await page.close();
  }
}

async function record(browser) {
  const context = await browser.newContext({
    baseURL, viewport, reducedMotion: "no-preference",
    recordVideo: { dir: output, size: { width: 1280, height: 800 } },
  });
  const page = await context.newPage();
  const video = page.video();
  try {
    await page.goto("/");
    await page.locator(".home[data-demo-motion]").waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      const mast = document.querySelector(".mast");
      function animate(top, duration) {
        const from = scrollY;
        return new Promise((resolve) => {
          let start;
          function frame(now) {
            start ??= now;
            const progress = Math.min(1, (now - start) / duration);
            scrollTo({ top: from + (top - from) * progress, behavior: "instant" });
            if (progress < 1) requestAnimationFrame(frame);
            else resolve();
          }
          requestAnimationFrame(frame);
        });
      }
      function topOf(selector) {
        return document.querySelector(selector).getBoundingClientRect().top + scrollY - mast.offsetHeight;
      }
      await new Promise((done) => setTimeout(done, 600));
      await animate(topOf(".home-demo-section"), 1800);
      await animate(topOf(".home-process"), 2800);
      await animate(topOf(".home-language"), 2800);
      await animate(topOf(".home-library"), 2200);
      await animate(topOf(".home-assembly"), 2200);
      await animate(document.documentElement.scrollHeight, 1200);
      await new Promise((done) => setTimeout(done, 800));
    });
  } finally {
    await context.close();
  }
  const raw = await video.path();
  const path = `${output}/homepage-scroll.webm`;
  const { rename } = await import("node:fs/promises");
  await rename(raw, path);
  console.log("Recording saved at " + path);
}

for (const [name, engine] of [["Chromium", chromium], ["Firefox", firefox]]) {
  if (process.env.MOTION_BROWSER && name.toLowerCase() !== process.env.MOTION_BROWSER) continue;
  const browser = await engine.launch();
  try {
    await runChecks(browser, name.toLowerCase());
    if (name === "Chromium" && process.env.MOTION_RECORD === "1") await record(browser);
  } finally {
    await browser.close();
  }
}
