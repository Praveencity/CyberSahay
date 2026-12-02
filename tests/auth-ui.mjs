// Run against a local app connected to a disposable database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { portalLanguages } from "../src/config/languages.js";
import { words } from "../src/locales/portal.js";
import { accountLimits } from "../src/lib/account-validation.js";
import { financialFraudHelpline, nationalCybercrimePortal } from "../src/config/reporting.js";

const baseURL = process.env.TEST_BASE_URL;
if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) {
  throw Error("Use an isolated local app and disposable database.");
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
const page = await context.newPage();
const directory = "/tmp/cybersahay-auth";
await mkdir(directory, { recursive: true });
const errors = [];
const consoleErrors = [];
const emailAddress = randomUUID() + "@example.invalid";
const passwordValue = randomUUID();
let accountCreated = false;
const headers = { Origin: new URL(baseURL).origin };
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") {
    const request = message.location().url;
    // The suite intentionally exercises error responses and offline submission.
    if (request.endsWith("/api/account") &&
        /(401|403|409|503|ERR_FAILED)/.test(message.text())) return;
    consoleErrors.push(request + " " + message.text());
  }
});

try {
  const form = page.locator(".portal-auth form");
  const email = form.getByLabel("Email address", { exact: true });
  const password = form.getByLabel("Password", { exact: true });
  const confirm = form.getByLabel("Confirm password", { exact: true });
  const fullName = form.getByLabel("Full name", { exact: true });
  const submit = form.locator("button[type=submit]");

  for (const width of [1920, 1440, 1366, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: width <= 390 ? 700 : 900 });
    for (const [route, title] of [["login", "welcome"], ["register", "join"]]) {
      await page.goto("/" + route);
      const heading = page.getByRole("heading", { level: 1, name: words(title, "en") });
      await heading.waitFor();
      assert.equal(await page.locator(".auth-overview").isVisible(), width > 800);
      assert.equal(await form.getByRole("alert").count(), 0);
      assert.equal(await page.locator("footer.foot .foot-brand").isVisible(), true);
      assert.ok(await page.locator("footer.foot").evaluate((el) => el.getBoundingClientRect().bottom >= window.innerHeight - 1));
      assert.equal(await page.getByRole("contentinfo").getByRole("link", { name: "Official reporting portal" }).getAttribute("href"), nationalCybercrimePortal);
      assert.equal(await page.getByRole("contentinfo").getByRole("link", { name: "Call " + financialFraudHelpline }).getAttribute("href"), "tel:" + financialFraudHelpline);
      assert.equal(await email.getAttribute("autocomplete"), route === "register" ? "email" : "username");
      assert.equal(await password.getAttribute("autocomplete"), route === "register" ? "new-password" : "current-password");
      assert.ok(await email.evaluate((element) => element.offsetHeight >= 48));
      for (const lang of Object.keys(portalLanguages)) {
        await page.locator(".mast select").selectOption(lang);
        await page.getByRole("heading", { level: 1, name: words(title, lang) }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + " " + width + "px " + lang);
      }
      await page.locator(".mast select").selectOption("en");
      await heading.waitFor();
      if ([1440, 390].includes(width)) {
        await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
        await page.screenshot({ path: `${directory}/${route}-${width}.png`, fullPage: true });
      }
    }
  }

  await page.goto("/login");
  await submit.click();
  await form.getByRole("alert").getByText("Enter your email address.").waitFor();
  await form.getByRole("alert").getByText("Enter your password.").waitFor();
  assert.equal(await email.getAttribute("aria-invalid"), "true");
  assert.equal(await email.getAttribute("aria-describedby"), "auth-feedback-email");
  assert.ok(await email.evaluate((input) => input === document.activeElement && getComputedStyle(input).outlineStyle !== "none"));
  await email.press("Tab");
  assert.ok(await password.evaluate((input) => input === document.activeElement));
  await password.press("Tab");
  const showPassword = form.getByRole("button", { name: "Show password", exact: true });
  assert.ok(await showPassword.evaluate((button) => button === document.activeElement));
  await page.keyboard.press("Space");
  assert.equal(await password.getAttribute("type"), "text");
  await form.getByRole("button", { name: "Hide password", exact: true }).click();
  assert.equal(await password.getAttribute("type"), "password");

  const destination = "/assistant?suggest=message&lang=pa";
  await page.goto(destination);
  await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.get("next") === destination);
  await page.locator(".mast select").selectOption("hi-Latn");
  await page.locator(".auth-account-links").getByRole("link", { name: words("register", "hi-Latn") }).click();
  await page.waitForURL((url) => url.pathname === "/register" && url.searchParams.get("next") === destination);
  await page.getByRole("heading", { level: 1, name: words("join", "hi-Latn") }).waitFor();
  await page.locator(".mast select").selectOption("en");
  await fullName.waitFor();
  await submit.click();
  await form.getByRole("alert").getByText("Enter your full name", { exact: false }).waitFor();
  assert.equal(await form.getByRole("alert").count(), 4);

  await fullName.fill("Disposable auth test");
  await email.fill("invalid-email");
  await password.fill("short");
  await confirm.fill("does not match");
  await submit.click();
  await form.getByRole("alert").getByText("Invalid email address.").waitFor();
  await form.getByRole("alert").getByText(`Use ${accountLimits.passwordMin} to ${accountLimits.passwordMax} characters.`).waitFor();
  await form.getByRole("alert").getByText("Passwords must match.").waitFor();
  await form.getByRole("button", { name: "Show confirmation password" }).click();
  assert.equal(await confirm.getAttribute("type"), "text");
  await form.getByRole("button", { name: "Hide confirmation password" }).click();

  await email.fill(emailAddress);
  await password.fill(passwordValue);
  await confirm.fill(passwordValue);
  await form.getByText("Length requirement met.", { exact: false }).waitFor();
  await form.getByText("Passwords match.", { exact: true }).waitFor();
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  let posts = 0;
  const gateSubmit = async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    posts += 1;
    await gate;
    return route.continue();
  };
  await page.route("**/api/account", gateSubmit);
  await submit.click();
  await form.getByRole("button", { name: "Creating account…" }).waitFor();
  assert.equal(await submit.isDisabled(), true);
  assert.equal(await form.getAttribute("aria-busy"), "true");
  await form.evaluate((element) => element.requestSubmit());
  release();
  await page.waitForURL("**" + destination);
  await page.unroute("**/api/account", gateSubmit);
  accountCreated = true;
  assert.equal(posts, 1);
  await page.locator(".conversation-workspace[lang=pa]").waitFor();
  assert.equal(await page.locator(".chat-starters [data-suggested]").count(), 1);

  await page.request.post("/api/account", { headers, data: { action: "logout" } });
  await page.goto("/register");
  await page.locator(".mast select").selectOption("en");
  await fullName.fill("Disposable auth test");
  await email.fill(emailAddress);
  await password.fill(passwordValue);
  await confirm.fill(passwordValue);
  await submit.click();
  await form.getByRole("alert").getByText("An account already exists for this email.").waitFor();
  assert.equal(await email.inputValue(), emailAddress);
  assert.equal(await email.getAttribute("aria-invalid"), "true");

  await page.goto("/login?next=" + encodeURIComponent("//example.invalid/assistant"));
  await email.fill(emailAddress);
  await password.fill("Incorrect-password");
  const abortPost = (route) => route.request().method() === "POST" ? route.abort() : route.continue();
  await page.route("**/api/account", abortPost);
  await submit.click();
  await form.getByRole("alert").getByText("We couldn’t connect.", { exact: false }).waitFor();
  assert.equal(await email.inputValue(), emailAddress);
  await page.unroute("**/api/account", abortPost);
  const unavailable = (route) => route.request().method() === "POST"
    ? route.fulfill({ status: 503, json: { error: "Private server exception for fixture" } })
    : route.continue();
  await page.route("**/api/account", unavailable);
  await submit.click();
  await form.getByRole("alert").getByText("The account service is temporarily unavailable.", { exact: false }).waitFor();
  assert.equal(await form.getByText("Private server exception", { exact: false }).count(), 0);
  await page.unroute("**/api/account", unavailable);
  await submit.click();
  await form.getByRole("alert").getByText("Invalid email or password.").waitFor();

  // Simulate browser-populated values without input events. Submission must read the DOM.
  await form.evaluate((element, values) => {
    for (const [field, value] of Object.entries(values)) element.elements.namedItem(field).value = value;
  }, { email: emailAddress, password: passwordValue });
  let releaseLogin;
  const loginGate = new Promise((resolve) => { releaseLogin = resolve; });
  const deferLogin = async (route) => {
    if (route.request().method() === "POST") await loginGate;
    return route.continue();
  };
  await page.route("**/api/account", deferLogin);
  await submit.click();
  await form.getByRole("button", { name: "Signing in…" }).waitFor();
  assert.equal(await submit.isDisabled(), true);
  releaseLogin();
  await page.waitForURL("**/dashboard");
  await page.unroute("**/api/account", deferLogin);
  assert.deepEqual(errors, []);
  assert.deepEqual(consoleErrors, []);
  console.log("Authentication layouts, validation, autofill-style submission, redirects, failures and real signup/login passed.");
} finally {
  if (accountCreated) await page.request.post("/api/account", { headers, data: { action: "delete", password: passwordValue } });
  await browser.close();
}
