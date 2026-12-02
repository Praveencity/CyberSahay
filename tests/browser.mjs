// Run against a disposable, migrated PostgreSQL-backed application.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";

const baseURL = process.env.TEST_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  for (const [width, locale, heading] of [
    [1366, "hi", "साइबर अपराध की शिकायत तैयार करें"],
    [390, "pa", "ਸਾਈਬਰ ਅਪਰਾਧ ਦੀ ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰੋ"],
  ]) {
    const context = await browser.newContext({
      baseURL,
      viewport: { width, height: 850 },
    });
    const page = await context.newPage();
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const password = randomUUID();
    const email = "browser-" + randomUUID() + "@example.invalid";
    const runtimeErrors = [];
    page.on("pageerror", (error) => runtimeErrors.push(error.message));
    try {
      await page.goto("/");
      await page.locator("header select").selectOption(locale);
      await page.getByRole("heading", { name: heading }).waitFor();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.locator("header select").selectOption("en");
      await page.locator(".home-hero")
        .getByRole("link", { name: "Start a complaint", exact: true })
        .click();
      await page.waitForURL("**/login?**");
      await page.getByRole("link", { name: "Create account" }).click();
      await page.locator("[name=name]").fill("Browser test");
      await page.locator("[name=email]").fill(email);
      await page.locator("[name=password]").fill(password);
      await page.locator("[name=confirm]").fill("deliberate mismatch");
      await page.getByRole("button", { name: "Create account" }).click();
      await page
        .getByRole("alert")
        .getByText("Passwords must match.")
        .waitFor();
      await page.locator("[name=confirm]").fill(password);
      await page.getByRole("button", { name: "Create account" }).click();
      await page.waitForURL("**/assistant");
      const description =
        "I received a phishing email asking me to verify my account.";
      const send = async (value) => {
        await page.locator("textarea").fill(value);
        const saved = page.waitForResponse(
          (r) => r.url().endsWith("/chat") && r.request().method() === "POST",
        );
        await page.getByRole("button", { name: "Send", exact: true }).click();
        assert.equal((await saved).status(), 200);
        await page.getByRole("log").getByText(value, { exact: true }).waitFor();
        await page.locator("[data-pending]").waitFor({ state: "hidden" });
      };
      await send(description);
      await send("Yesterday afternoon");
      await page.reload();
      await page
        .getByRole("log")
        .getByText(description, { exact: true })
        .waitFor();
      const draftUrl = page.url();
      await page.goto("/");
      await page.locator(".home-hero").getByRole("link", { name: "Resume a draft" }).click();
      await page.waitForURL("**/complaints?filter=drafts");
      await page.locator(".portal-report-list").getByRole("link", { name: "Continue" }).first().waitFor();
      await page.goto(draftUrl);
      const previewArea = width < 600
        ? page.getByRole("dialog", { name: "Complaint details" })
        : page.locator(".incident-sidebar");
      if (width < 600) {
        await page.getByRole("button", { name: "Complaint details" }).click();
      }
      await previewArea.getByRole("button", { name: "Preview complaint", exact: true }).click();
      const preview = page.getByRole("dialog", { name: "Preview complaint" });
      const documentLanguage = preview.getByLabel("Document language");
      await documentLanguage.selectOption("hi");
      await preview.locator("[lang=hi]").first().waitFor();
      assert.equal(await page.locator(".mast select").inputValue(), "en");
      assert.equal(await page.locator(".conversation-workspace").getAttribute("lang"), "en");
      await documentLanguage.selectOption("en");
      await preview.locator("[lang=en]").first().waitFor();
      await preview.getByRole("button", { name: "Copy text", exact: true }).click();
      await preview.getByRole("button", { name: "Copied", exact: true }).waitFor();
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      assert.match(copied, /phishing email.*verify my account/i);
      const dialogLayout = await preview.evaluate((dialog) => {
        const body = dialog.querySelector(".conversation-preview-body");
        const footer = dialog.querySelector(".conversation-preview-actions");
        const before = footer.getBoundingClientRect().bottom;
        body.scrollTop = 300;
        return { overflow: getComputedStyle(body).overflowY, moved: footer.getBoundingClientRect().bottom !== before, width: dialog.scrollWidth, client: dialog.clientWidth };
      });
      assert.equal(dialogLayout.overflow, "auto");
      assert.equal(dialogLayout.moved, false);
      assert.equal(dialogLayout.width, dialogLayout.client);
      await mkdir("/tmp/cybersahay-complaint-preview", { recursive: true });
      await page.screenshot({ path: `/tmp/cybersahay-complaint-preview/${width}.png` });
      await preview.getByRole("link", { name: "Open full review" }).click();
      await page.locator(".paper-narrative p").waitFor();
      await page.getByRole("button", { name: "Edit details" }).click();
      await page.getByRole("button", { name: "Use my account name" }).click();
      assert.equal(await page.getByLabel("Complainant name", { exact: true }).inputValue(), "Browser test");
      await page
        .getByLabel("Incident description")
        .fill(description + " I kept the message.");
      await page.getByRole("button", { name: "Save changes" }).click();
      await page.getByText("Changes saved.", { exact: true }).waitFor();
      await page.locator(".paper-narrative p").waitFor();
      const downloading = page.waitForEvent("download");
      await page
        .getByText("Download PDF", { exact: true })
        .filter({ visible: true })
        .first()
        .click();
      const download = await downloading;
      assert.equal(await download.failure(), null);
      const bytes = await readFile(await download.path());
      assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
      if (process.env.CHECK_PDF_TEXT) {
        const extracted = spawnSync("pdftotext", ["-", "-"], { input: bytes, encoding: "utf8" });
        assert.equal(extracted.status, 0);
        assert.match(extracted.stdout.replace(/\s+/g, " "), /I kept the message\.|retained the (?:message|email)/i);
        assert.match(extracted.stdout, /Browser test/);
      }
      await page.goto("/dashboard");
      await page
        .getByText("Document generated", { exact: true })
        .first()
        .waitFor();
      await page.locator(".portal-stats a[href*=generated]").click();
      await page.waitForURL("**/complaints?filter=generated");
      await page.locator(".portal-report-list").getByText("Document generated").waitFor();
      if (width <= 960) {
        await page.getByRole("button", { name: "Workspace navigation" }).click();
      }
      await page.getByRole("link", { name: "Profile", exact: true }).click();
      await page.getByLabel("Full name").fill("Updated browser test");
      await page.getByRole("button", { name: "Save changes" }).click();
      await page.getByText("Changes saved.", { exact: true }).waitFor();
      await context.request.post("/api/account", {
        headers: { Origin: new URL(baseURL).origin },
        data: { action: "logout" },
      });
      await page.goto("/");
      await page.locator(".home-language-links a[lang=pa]").click();
      await page.waitForURL("**/login?**");
      await page.getByRole("heading", { level: 1 }).waitFor();
      await page.locator("[name=email]").fill(email);
      await page.locator("[name=password]").fill(password);
      await page.locator("form button.portal-primary").click();
      await page.waitForURL("**/assistant?lang=pa");
      await page.waitForFunction(() => document.querySelector(".conversation-workspace")?.lang === "pa");
      assert.equal(await page.locator(".mast select").inputValue(), "pa");
      assert.deepEqual(runtimeErrors, []);
      console.log("Passed authenticated complaint journey at " + width + "px");
    } finally {
      // Only this context's newly registered synthetic account is removed.
      await context.request.post("/api/account", {
        headers: { Origin: new URL(baseURL).origin },
        data: { action: "delete", password },
      });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
