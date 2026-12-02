// Run against the local dev server: node --env-file=.env tests/design.mjs
// Synthetic account and complaint responses; no database writes.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

function signCookie(data) {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + 43200 * 1000 })).toString("base64url");
  const sig = createHmac("sha256", process.env.AUTH_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

const baseURL = process.env.TEST_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
await mkdir("/tmp/cybersahay-design", { recursive: true });
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ baseURL, viewport: { width, height: 900 }, colorScheme: "light" });
    await context.addCookies([{ name: "portal_session", url: baseURL, value: signCookie({ uid: "design-test", version: 0 }) }]);
    await context.addInitScript(() => localStorage.setItem("theme", "dark"));
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/api/account", (r) => r.fulfill({ json: { user: { name: "Design test", role: "MEMBER" } } }));
    await page.route("**/api/complaints?stats=0&titles=1", (r) => r.fulfill({ json: { complaints: [] } }));
    for (const path of ["/assistant", "/awareness/payment-and-investment-fraud", "/awareness", "/"]) {
      await page.goto(path);
      await page.locator("main h1").waitFor();
      const animatedIntro = page.locator({
        "/assistant": ".chat-introduction",
        "/awareness/payment-and-investment-fraud": ".guide-heading",
        "/awareness": ".library-hero",
        "/": ".hero-copy",
      }[path]);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      assert.equal(await animatedIntro.evaluate((el) => getComputedStyle(el).animationName), path === "/assistant" ? "none" : "enter-content");
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(await animatedIntro.evaluate((el) => getComputedStyle(el).animationName), "none");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      if (path === "/assistant") {
        const workspace = page.locator(".conversation-workspace");
        const reply = page.locator("textarea");
        assert.ok((await workspace.boundingBox()).width >= width - 1);
        const emptyReplyHeight = (await reply.boundingBox()).height;
        assert.equal(await reply.getAttribute("rows"), "1");
        assert.ok(emptyReplyHeight <= 80);
        const input = await reply.boundingBox();
        const send = await page.getByRole("button", { name: "Send" }).boundingBox();
        assert.ok(send.x >= input.x + input.width && send.y < input.y + input.height);
        const counter = page.locator("#chat-length");
        assert.equal(await counter.count(), 0);
        await page.getByRole("button", { name: "A suspicious message" }).click();
        assert.match(await reply.inputValue(), /suspicious message/);
        assert.equal(await counter.count(), 0);
        await reply.press("Shift+Enter");
        assert.ok((await reply.inputValue()).includes("\n"));
        await reply.fill("First line\nSecond line\nThird line\nFourth line");
        assert.ok((await reply.boundingBox()).height > emptyReplyHeight);
        await reply.fill("");
        assert.equal((await reply.boundingBox()).height, emptyReplyHeight);
        const scrollPane = page.locator(".conversation-feed");
        assert.equal(await scrollPane.evaluate((el) => getComputedStyle(el).overflowY), "auto");
        assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight));

        const widthBeforeHistory = (await reply.boundingBox()).width;
        if (width >= 1180) {
          await page.locator(".conversation-controls").getByText("Your saved conversations will appear here.").waitFor();
          const details = page.locator(".incident-sidebar");
          await details.getByText("Describe your incident to build your incident summary.").waitFor();
          assert.equal(await details.getByRole("progressbar").count(), 0);
        } else {
          const history = page.getByRole("dialog", { name: "Chat history" });
          assert.equal(await history.isVisible(), false);
          await page.getByRole("button", { name: "Chat history", exact: true }).click();
          await history.getByText("Your saved conversations will appear here.").waitFor();
          await page.screenshot({ path: `/tmp/cybersahay-design/sidebar-${width}.png`, animations: "disabled" });
          await history.getByRole("button", { name: "Close panel" }).click();
          await history.waitFor({ state: "hidden" });

          const details = page.getByRole("dialog", { name: "Complaint details" });
          await page.getByRole("button", { name: "Complaint details", exact: true }).click();
          await details.getByText("Describe your incident to build your incident summary.").waitFor();
          assert.equal(await details.getByRole("progressbar").count(), 0);
          assert.equal(await details.evaluate((el) => el.open), true);
          await page.keyboard.press("Escape");
          await details.waitFor({ state: "hidden" });
        }
        assert.equal((await reply.boundingBox()).width, widthBeforeHistory);
        assert.equal(await page.locator(".mast").isVisible(), true);
        assert.equal(await page.locator(".foot").isVisible(), false);
        if (width >= 1180) assert.notEqual(
          await workspace.evaluate((el) => getComputedStyle(el).backgroundColor),
          await page.locator(".conversation-controls").evaluate((el) => getComputedStyle(el).backgroundColor),
        );
      }
      if (path === "/") {
        const artwork = page.locator(".hero-art");
        assert.equal(await artwork.evaluate((el) => getComputedStyle(el).animationName), "enter-art");
        assert.equal(await page.locator(".home-starters").getByRole("link", { name: "A suspicious message" }).getAttribute("href"), "/assistant?starter=message");
        await page.emulateMedia({ reducedMotion: "reduce" });
        const measureHero = () => page.locator(".hero").evaluate(async (hero) => {
          await document.fonts.ready;
          const title = getComputedStyle(hero.querySelector("h1"));
          return { font: title.fontSize, line: title.lineHeight, height: hero.offsetHeight };
        });
        const english = await measureHero();
        for (const language of ["hi-Latn", "hi", "pa", "en"]) {
          await page.locator("header select").selectOption(language);
          await page.waitForFunction((value) => document.documentElement.lang === value, language);
          const translated = await measureHero();
          assert.equal(translated.font, english.font);
          assert.equal(translated.line, english.line);
          if (width >= 961) assert.ok(Math.abs(translated.height - english.height) <= 1, language);
        }
        await page.emulateMedia({ reducedMotion: "no-preference" });
        const guides = page.locator(".home-library");
        await guides.evaluate((el) => el.scrollIntoView({ block: "start" }));
        await page.locator(".home-library[data-revealed]").waitFor();
        assert.equal(await guides.evaluate((el) => getComputedStyle(el).animationName), "enter-content");
        await page.emulateMedia({ reducedMotion: "reduce" });
        assert.equal(await guides.evaluate((el) => getComputedStyle(el).animationName), "none");
        await page.emulateMedia({ reducedMotion: "no-preference" });
      }
      if (path.includes("payment-and")) {
        const checklist = page.getByRole("region", { name: "Your action checklist" });
        const boxes = checklist.getByRole("checkbox");
        await boxes.first().check();
        await checklist.getByRole("status").getByText("1 of 3 complete").waitFor();
        await boxes.nth(1).check();
        await boxes.nth(2).check();
        await checklist.getByRole("status").getByText("3 of 3 complete").waitFor();
        await checklist.getByRole("button", { name: "Clear checks" }).click();
        assert.equal(await checklist.getByRole("checkbox", { checked: true }).count(), 0);
        await checklist.getByRole("status").getByText("0 of 3 complete").waitFor();
      }
      for (const preference of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: preference });
        assert.match(await page.locator("html").evaluate((el) => getComputedStyle(el).colorScheme), /light/);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${path} overflows at ${width}`);
      }
      await page.screenshot({ path: `/tmp/cybersahay-design/${path.replaceAll("/", "_")}-${width}-light.png`, fullPage: true, animations: "disabled" });
    }
    await page.goto("/awareness/payment-and-investment-fraud");
    for (const lang of ["hi", "pa"]) {
      await page.locator("header select").selectOption(lang);
      await page.waitForFunction((value) => document.documentElement.lang === value, lang);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    assert.deepEqual(errors, []);
    console.log(`Passed responsive pages, light-only appearance, starter prompts and checklist at ${width}px.`);
    await context.close();
  }
} finally { await browser.close(); }
