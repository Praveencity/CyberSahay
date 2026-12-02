// Run against the built app. Set MOTION_RECORD=1 for a Chromium screen recording.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, firefox } from "playwright";
import { portalLanguages } from "../src/config/languages.js";

const baseURL = process.env.TEST_BASE_URL || "http://localhost:3000";
const output = "/tmp/cybersahay-motion";
const viewport = { width: 1440, height: 900 };
await mkdir(output, { recursive: true });

async function scrollToProgress(page, progress) {
  await page.evaluate(async (value) => {
    const runway = document.querySelector(".story-runway");
    const journey = document.querySelector(".home-journey");
    const mast = document.querySelector(".mast");
    const start = journey.getBoundingClientRect().top + scrollY - mast.offsetHeight;
    scrollTo({ top: start + runway.offsetHeight * value, behavior: "instant" });
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, progress);
}

async function storyState(page) {
  return page.locator(".home-story").evaluate((story) => {
    const item = (selector) => story.querySelector(selector);
    const demo = story.getBoundingClientRect();
    const hero = story.closest(".home-hero").getBoundingClientRect();
    return {
      phase: Number(story.dataset.beat),
      centerOffset: Math.abs(demo.left + demo.width / 2 - (hero.left + hero.width / 2)),
      demoWidth: demo.width,
      clip: getComputedStyle(item(".story-pane-draft")).clipPath,
      receipt: Number(getComputedStyle(item(".story-evidence")).opacity),
      progress: Number(getComputedStyle(item(".story-progress span")).transform.split("(")[1]?.split(",")[0] || 0),
      chipsInFlight: Array.from(story.querySelectorAll(".story-flight-chip"))
        .filter((node) => Number(getComputedStyle(node).opacity) > 0).length,
      insideViewport: demo.top >= 0 && demo.bottom <= innerHeight,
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
    await page.locator(".home[data-story-motion]").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const opening = await storyState(page);
    const start = page.locator(".home-hero").getByRole("link", { name: "Start a complaint" });
    await start.focus();
    assert.ok(await start.evaluate((link) => link === document.activeElement && getComputedStyle(link).visibility === "visible"));
    await start.evaluate((link) => link.blur());

    // Small native wheel gestures exercise the sticky handoff before sampling the timeline.
    await page.mouse.move(30, viewport.height - 30);
    for (let step = 0; step < 4; step++) {
      await page.mouse.wheel(0, 48);
      await page.waitForFunction((position) => scrollY >= position, (step + 1) * 41);
    }
    await scrollToProgress(page, .315);
    const flying = await storyState(page);
    assert.ok(flying.centerOffset < opening.centerOffset / 5 && flying.demoWidth > opening.demoWidth);
    assert.ok(flying.chipsInFlight > 0 && flying.insideViewport);
    await page.screenshot({ path: `${output}/${name}-facts.png` });

    await scrollToProgress(page, .608);
    const followup = await storyState(page);
    assert.equal(followup.phase, 2);
    assert.equal(followup.receipt, 1);
    await page.reload();
    await page.locator(".home[data-story-motion]").waitFor();
    await page.waitForFunction(() => Number(document.querySelector(".home-demo").dataset.beat) === 2);

    // A large, immediate move skips directly to the last readable frame.
    await scrollToProgress(page, .96);
    const assembled = await storyState(page);
    assert.equal(assembled.phase, 4);
    assert.match(assembled.clip, /^inset\((?:0(?:px|%)(?: |\)))+$/);
    await page.screenshot({ path: `${output}/${name}-draft.png` });
    await scrollToProgress(page, .315);
    const reversed = await storyState(page);
    assert.equal(reversed.phase, flying.phase);
    assert.ok(Math.abs(reversed.progress - flying.progress) < .02);
    assert.ok(reversed.chipsInFlight > 0);

    for (const code of ["hi", "pa", "hi-Latn", "en"]) {
      await page.locator(".mast select").selectOption(code);
      await page.waitForFunction((lang) => document.documentElement.lang === lang, code);
      await page.evaluate(() => document.fonts.ready);
      await scrollToProgress(page, .35);
      assert.ok((await storyState(page)).insideViewport, code + " stage clipped");
      await assertFits(page);
    }

    await page.getByRole("link", { name: "Skip walkthrough" }).press("Enter");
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
    await page.locator(".home[data-story-motion]").waitFor();
    await scrollToProgress(page, .608);
    assert.equal((await storyState(page)).phase, 2);

    await page.setViewportSize({ width: 768, height: 900 });
    await page.locator(".home[data-story-motion]").waitFor({ state: "detached" });
    assert.equal(await page.locator(".home-feature").evaluate((el) => getComputedStyle(el).position), "static");
    assert.equal(await page.locator(".home-demo").evaluate((el) => el.style.transform), "");
    await assertFits(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".story-pane-draft").waitFor();
    await assertFits(page);
    await page.screenshot({ path: `${output}/${name}-mobile.png` });

    await page.setViewportSize(viewport);
    await page.locator(".home[data-story-motion]").waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator(".home[data-story-motion]").waitFor({ state: "detached" });
    assert.equal(await page.locator(".story-runway").isVisible(), false);
    assert.equal(await page.locator(".story-pane-draft").evaluate((el) => getComputedStyle(el).clipPath), "none");
    assert.equal(await page.locator(".lang-phrase-line:visible").count(), Object.keys(portalLanguages).length);
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    console.log(name + ": native scroll, reverse, refresh, route return, localization, resize, skip and reduced motion passed.");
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
    await page.locator(".home[data-story-motion]").waitFor();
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
      const journey = topOf(".home-journey");
      const runway = document.querySelector(".story-runway").offsetHeight;
      await animate(journey + runway, 6600);
      await new Promise((done) => setTimeout(done, 450));
      await animate(journey + runway * .25, 2000);
      await animate(journey + runway, 2600);
      await animate(topOf(".home-language"), 3400);
      await animate(topOf(".home-library"), 2500);
      const guides = document.querySelector(".home-guides-viewport");
      guides.scrollBy({ left: 540, behavior: "smooth" });
      await new Promise((done) => setTimeout(done, 700));
      await animate(topOf(".home-assembly"), 1700);
      await animate(document.documentElement.scrollHeight, 1100);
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
