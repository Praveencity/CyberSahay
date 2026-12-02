// Render the real Next.js app with synthetic account, AI, incident, and evidence data.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const baseURL = process.env.TEST_BASE_URL || "http://localhost:3000";
const screenshotDir = process.env.ASSISTANT_SCREENSHOTS || "/tmp/cybersahay-assistant-ui";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
await mkdir(screenshotDir, { recursive: true });

function sessionCookie() {
  const payload = Buffer.from(JSON.stringify({ uid: "workspace-visual-test", version: 0, exp: Date.now() + 3600_000 })).toString("base64url");
  return payload + "." + createHmac("sha256", process.env.AUTH_SECRET).update(payload).digest("base64url");
}

const incident = {
  id: "workspace-visual-incident", category: "payment", language: "en", version: 1,
  createdAt: "2026-11-24T10:00:00Z",
  answers: {
    description: "A fake support caller asked me to approve a payment.",
    date: "24 November 2026", amount: "₹6,400", platform: "Mobile banking",
    evidence: "I kept the transaction receipt.",
    _assistance: {
      stage: "protect", actions: { payment: "urgent" },
      evidence: { "payment:0": { status: "available", fileId: "receipt" }, "payment:1": { status: "unavailable" } },
      timeline: [{ id: "event", date: "24 November 2026", time: "Around 2 PM", description: "The caller contacted me." }],
    },
  },
  messages: [{ role: "user", text: "A fake support caller asked me to approve a payment." }, { role: "assistant",
    text: "### Secure your account\n\n- Contact your bank.\n- Save the receipt.\n\nUse the [official portal](https://cybercrime.gov.in).",
    language: "en", field: "reference", suggestions: ["I have the receipt."] }],
};
const evidence = [{
  id: "receipt", name: "bank-receipt-" + "long".repeat(24) + ".png", size: 5800, mediaType: "image/png",
}];

async function assertFits(page, size) {
  const geometry = await page.evaluate(() => {
    const workspace = document.querySelector(".conversation-workspace");
    const thread = document.querySelector(".conversation-thread");
    const composer = document.querySelector(".portal-compose");
    const sidebar = document.querySelector(".incident-sidebar");
    const feed = document.querySelector(".conversation-feed");
    return {
      pageWidth: document.documentElement.scrollWidth,
      pageHeight: document.documentElement.scrollHeight,
      threadRight: thread.getBoundingClientRect().right,
      sidebarRight: sidebar.getBoundingClientRect().right,
      workspaceBottom: workspace.getBoundingClientRect().bottom,
      composerBottom: composer.getBoundingClientRect().bottom,
      feedWidth: feed.clientWidth, feedScrollWidth: feed.scrollWidth,
      transcriptCanScroll: feed.scrollHeight > feed.clientHeight,
    };
  });
  assert.ok(geometry.pageWidth <= size.width, JSON.stringify({ size, geometry }));
  assert.ok(geometry.pageHeight <= size.height + 1, JSON.stringify({ size, geometry }));
  assert.ok(geometry.threadRight <= size.width && geometry.sidebarRight <= size.width, JSON.stringify(geometry));
  assert.ok(geometry.composerBottom <= size.height + 1 && geometry.workspaceBottom <= size.height + 1, JSON.stringify(geometry));
  assert.equal(geometry.feedScrollWidth, geometry.feedWidth);
  return geometry;
}

try {
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await context.addCookies([{ name: "portal_session", value: sessionCookie(), url: baseURL }]);
  const page = await context.newPage();
  const runtimeErrors = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  let persisted = structuredClone(incident);
  let fixtureFiles = evidence;
  let gate;
  let delivery = "success";
  let posts = 0;

  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/account") return route.fulfill({ json: { user: { name: "Test member", role: "MEMBER" } } });
    if (path === "/api/complaints" && request.method() === "GET") {
      return route.fulfill({ json: { complaints: [{ id: "previous", category: "phishing", title: "Suspicious message about a delivery" }] } });
    }
    if (path === "/api/complaints") {
      persisted = { ...persisted, answers: {}, messages: [], category: "other", version: 0 };
      fixtureFiles = [];
      return route.fulfill({ json: { complaint: persisted } });
    }
    if (path.endsWith("/chat")) {
      posts++;
      if (gate) await gate;
      if (delivery === "fail") return route.fulfill({ json: { error: "offline" }, status: 503 });
      const { text } = request.postDataJSON();
      const append = [
        { role: "user", text },
        { role: "assistant", language: "en", field: "reference", suggestions: ["I have the receipt."], text:
          "### Secure your account\n\n- Contact your bank.\n- Save the receipt.\n\nUse the [official portal](https://cybercrime.gov.in).\n\n" +
          "Keep your receipt and note when you spoke with your bank.\n\n" +
          "[Unverified](https://unverified.invalid) <em data-unsafe>plain text</em>",
        },
      ];
      persisted = { ...incident, version: persisted.version + 1, messages: [...persisted.messages, ...append] };
      fixtureFiles = evidence;
      if (delivery === "lost") return route.abort();
    }
    if (request.method() === "PATCH") {
      const { conversationLanguage: language } = request.postDataJSON();
      persisted = { ...persisted, language, version: persisted.version + 1 };
    }
    return route.fulfill({ json: { complaint: persisted, files: fixtureFiles } });
  });

  await page.goto("/assistant");
  await page.getByRole("heading", { name: "Tell us what happened." }).waitFor();
  await page.getByText("Suspicious message about a delivery", { exact: true }).filter({ visible: true }).waitFor();
  assert.equal(await page.locator(".incident-sidebar").isVisible(), false);
  await assertFits(page, { width: 1440, height: 900 });
  await page.screenshot({ path: screenshotDir + "/welcome-desktop.png" });

  const input = page.locator("#assistant-reply");
  await page.getByRole("button", { name: "A suspicious message" }).click();
  assert.match(await input.inputValue(), /suspicious message/);
  await input.press("Shift+Enter");
  assert.ok((await input.inputValue()).includes("\n"));
  await input.fill("I received a suspicious message and I kept the receipt.");
  let release;
  gate = new Promise((resolve) => { release = resolve; });
  await input.press("Enter");
  await page.locator("[data-pending]").getByText("I received a suspicious message and I kept the receipt.").waitFor();
  assert.equal(await input.inputValue(), "");
  assert.ok(await input.evaluate((element) => element === document.activeElement));
  assert.equal(await page.getByRole("heading", { name: "Tell us what happened." }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "A suspicious message" }).count(), 0);
  await page.getByText("Preparing a reply", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Send", exact: true }).isDisabled(), true);
  release();
  gate = undefined;
  await page.getByRole("heading", { name: "Secure your account" }).waitFor();
  assert.equal(posts, 1);
  assert.equal(await page.locator(".chat-message-content ul li").count(), 2);
  assert.equal(await page.getByRole("link", { name: "official portal" }).getAttribute("href"), "https://cybercrime.gov.in");
  assert.equal(await page.locator("a[href*=unverified], [data-unsafe]").count(), 0);
  await page.getByRole("button", { name: "I have the receipt." }).waitFor();
  await page.getByText("[Unverified]", { exact: false }).waitFor();
  const added = persisted.messages.at(-1);
  added.text = added.text.split("\n\n[Unverified]")[0];
  await page.reload();
  await page.getByRole("heading", { name: "Secure your account" }).waitFor();
  assert.equal(await page.locator(".incident-sidebar").isVisible(), true);
  await page.locator(".incident-progress").waitFor();
  await page.screenshot({ path: screenshotDir + "/conversation-desktop.png" });

  for (const result of ["fail", "lost"]) {
    delivery = result;
    const message = result === "fail" ? "Please help me organize the evidence." : "How do I find the transaction reference?";
    await input.fill(message);
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.getByRole("button", { name: "Try again", exact: true }).waitFor();
    assert.equal(await input.inputValue(), message);
    const beforeRetry = posts;
    delivery = "success";
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    await page.locator(".chat-message:not([data-pending])").getByText(message, { exact: true }).waitFor();
    await page.getByRole("button", { name: "Try again", exact: true }).waitFor({ state: "hidden" });
    assert.equal(await page.getByRole("log").getByText(message, { exact: true }).count(), 1);
    assert.equal(posts, beforeRetry + Number(result === "fail"));
  }

  persisted.messages = Array.from({ length: 12 }, (_, index) => [
    { role: "user", text: "Follow-up " + index + " " + "x".repeat(900) },
    { role: "assistant", text: "Preserve the receipt and record the important details. ".repeat(28) },
  ]).flat();
  persisted.answers._assistance.timeline.push(...Array.from({ length: 12 }, (_, index) => ({
    id: "extra-" + index, date: "25 November 2026", time: "", description: "I saved another update about the incident.",
  })));
  for (const width of [1920, 1440, 1366, 1024, 768, 390]) {
    const height = width === 390 ? 844 : 900;
    await page.setViewportSize({ width, height });
    await page.reload();
    await page.getByText("Follow-up 11", { exact: false }).waitFor();
    const layout = await assertFits(page, { width, height });
    assert.ok(layout.transcriptCanScroll);
    await page.locator(".conversation-feed").evaluate((element) => { element.scrollTop = 0; });
    await page.getByRole("button", { name: "Latest messages", exact: false }).waitFor();
    await page.getByRole("button", { name: "Latest messages", exact: false }).click();
    await page.getByRole("button", { name: "Latest messages", exact: false }).waitFor({ state: "hidden" });
    assert.equal(await page.locator(".conversation-controls").isVisible(), width >= 1180);
    if (width < 1180) {
      await page.getByRole("button", { name: "Chat history" }).click();
      await page.getByRole("dialog", { name: "Chat history" }).getByText("Suspicious message about a delivery").waitFor();
      await page.keyboard.press("Escape");
    }
    const panel = width >= 1024 ? page.locator(".incident-sidebar") : page.locator("#complaint-details");
    if (width < 1024) await page.getByRole("button", { name: "Complaint details" }).click();
    await panel.getByRole("button", { name: "Preview complaint" }).waitFor();
    await panel.getByRole("tab", { name: "Overview", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await panel.getByRole("checkbox").waitFor();
    assert.equal(await panel.getByRole("link", { name: "Call 1930" }).getAttribute("href"), "tel:1930");
    await panel.getByRole("tab", { name: "Evidence", exact: true }).click();
    await panel.getByText("Evidence you mentioned", { exact: true }).waitFor();
    await panel.getByRole("link", { name: evidence[0].name }).waitFor();
    await panel.getByRole("link", { name: "Upload evidence" }).waitFor();
    await assertFits(page, { width, height });
    await panel.getByRole("tab", { name: "Timeline", exact: true }).click();
    await panel.getByText("The caller contacted me.", { exact: true }).waitFor();
    await panel.getByRole("button", { name: "Edit details" }).first().waitFor();
    assert.ok(await panel.getByRole("tabpanel").evaluate((element) => element.scrollHeight > element.clientHeight));
    if (width === 390) {
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Chat history" }).click();
      const conversationLanguage = page.locator("#chat-history select");
      await conversationLanguage.selectOption("pa");
      await page.locator(".conversation-workspace[lang=pa]").waitFor();
      assert.equal(await page.locator(".mast select").inputValue(), "en");
      await assertFits(page, { width, height });
      await conversationLanguage.selectOption("en");
      await page.locator(".conversation-workspace[lang=en]").waitFor();
      await page.keyboard.press("Escape");
      await page.locator(".mast select").selectOption("hi-Latn");
      await page.waitForFunction(() => document.documentElement.lang === "hi-Latn");
      assert.equal(await page.locator(".conversation-workspace").getAttribute("lang"), "en");
      await page.locator(".mast select").selectOption("en");
      await page.getByRole("heading", { name: "Complaint Assistant", exact: true }).waitFor();
      persisted.messages = incident.messages;
      persisted.answers._assistance.timeline = [
        incident.answers._assistance.timeline[0],
        { id: "second", date: "24 November 2026", time: "Around 3 PM", description: "I contacted my bank and kept the receipt." },
      ];
      await page.reload();
      await page.getByRole("heading", { name: "Secure your account" }).waitFor();
      await page.screenshot({ path: screenshotDir + "/conversation-mobile.png" });
      await page.getByRole("button", { name: "Complaint details" }).click();
      await panel.getByRole("tab", { name: "Timeline", exact: true }).click();
      await panel.getByText("I contacted my bank and kept the receipt.", { exact: true }).waitFor();
      await page.screenshot({ path: screenshotDir + "/timeline-mobile.png" });
      await page.keyboard.press("Escape");
    } else if (width < 1024) {
      await page.keyboard.press("Escape");
    }
    console.log(`Assistant fits ${width}×${height}, with accessible navigation and incident tabs.`);
  }

  await page.setViewportSize({ width: 390, height: 480 });
  await input.fill("wide ".repeat(695));
  assert.ok((await input.boundingBox()).height <= 148);
  await page.locator("#chat-length").waitFor();
  await assertFits(page, { width: 390, height: 480 });
  assert.deepEqual(runtimeErrors, []);
} finally {
  await browser.close();
}
