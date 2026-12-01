# CyberSahay — Code Architecture & Viva Explanation Guide

This guide explains how **CyberSahay** is organized, how data flows from the browser to PostgreSQL and back, and how to explain each core feature during a project viva.

---

## 1. Folder Structure Overview

```text
src/
  app/                          # Next.js App Router pages and API route handlers
    api/
      account/route.js          # Login, register, profile update, password change, delete
      complaints/
        route.js                # List user complaints, create new draft
        evidence/route.js       # Upload image evidence + start draft from chat
        [id]/route.js           # Read, edit (PATCH), delete a complaint
        [id]/chat/route.js      # Handle one chatbot reply and compute next question
        [id]/evidence/route.js  # Attach/list/download evidence on a complaint
        [id]/generate/route.js  # Re-export POST PDF handler + mark DOCUMENT_GENERATED
        [id]/pdf/route.js       # Render formal A4 complaint PDF
        [id]/share/route.js     # Publish/remove anonymous report in community feed
      feed/                     # Public community feed + up/down voting
      editor/route.js           # Guide editor notes (EDITOR / ADMIN only)
      admin/                    # User role management & feed moderation (ADMIN only)
  components/
    account/Account.js          # Sign-in, registration, dashboard, profile settings
    awareness/                  # Cyber safety guides, saved guides, editor UI
    complaints/
      Assistant.js              # Chatbot coordinator
      ChatHistory.js            # History modal drawer
      ChatInput.js              # Textarea composer, attachment picker, skip options
      ChatMessages.js           # Message bubbles, safety notices, starter prompts
      ComplaintProgress.js      # Completion meter & collected/missing field list
      ComplaintPreviewDialog.js # In-chat draft preview modal
      Review.js                 # Full complaint review/preview screen coordinator
      ComplaintPreview.js       # Renders the formal written letter (`Draft`)
      ComplaintEditForm.js      # Edit category, related types, narrative, and fields
      ComplaintConflictCheck.js # Shows contradictions detected in answers
      ComplaintReadiness.js     # Checks if key details and evidence are ready
      SubmissionGuide.js        # Official channels (1930, cybercrime.gov.in) & checklist
    feed/                       # Community feed & sharing toggles
    layout/                     # Shell navigation bar and Language context
    ui/shared.js                # Shared UI helpers (Notice, Workspace, Field, LanguageSelect)
  config/                       # Category schemas, evidence limits, starter prompts, guides
  hooks/
    useResource.js              # Fetches JSON from API routes with loading/error/reload
    useSavedGuides.js           # Saves bookmarked safety guides in localStorage
    useScrollReveal.js          # IntersectionObserver reveal animations
  lib/
    api.js                      # `api(url, method, body)` wrapper around `fetch`
    session.js                  # Signed HMAC cookies (`signSession`/`verifySession`) & `scrypt` hashing
    auth.js                     # Cookie helpers (`setSession`, `clearSession`, `current`) + DB user lookup
    db.js                       # Shared Prisma client instance
    workflow.js                 # Category fields, missing-field detection, credential filter
    complaint-format.js         # Date, time, and Indian Rupee (`₹`) normalization
    complaint-validation.js     # Date/amount/platform/category conflict detection
    complaint-narrative.js      # Template first-person narrative generator (4 languages)
    complaint-document.js       # Combines answers + evidence into formal letter & plain text
    complaints.js               # Database updates & optimistic `version` check (`commit`)
    ai.js                       # OpenAI-compatible AI calls + safe offline fallback
    pdf.js                      # Converts `buildComplaintDocument()` HTML into A4 PDF via Chromium
  locales/                      # UI and formal document translations (en, hi, pa, hi-Latn)
  proxy.js                      # Route guard redirecting signed-out users to `/login?next=...`
```

---

## 2. End-to-End Feature Workflows

### A. Authentication & Protected Routes

```text
User submits Login Form (Account.js)
   │  POST /api/account { action: "login", email, password }
   ▼
src/app/api/account/route.js -> loginUser(data)
   │  1. Validate email & password length
   │  2. db.user.findUnique({ where: { email } }) in PostgreSQL
   │  3. Verify scrypt hash via matches(password, user.passwordHash)
   │  4. Create signed HMAC token (signSession -> base64url(payload).signature)
   ▼
Browser stores HttpOnly cookie `portal_session` -> redirects to `/dashboard`
   │
   ▼  Later request to /assistant, /dashboard, /profile, or /complaints/*
src/proxy.js -> verifySession(cookie)
   │  Checks HMAC signature & `exp > Date.now()`
   ▼
Server routes / API routes call `current()` -> verifies `session.uid` + `session.version` in DB
```

- **Key Security Design**:
  - `AUTH_SECRET` must be present (`>= 16` characters); there is no hardcoded default secret.
  - Session tokens include an expiration timestamp (`exp`, 12 hours) checked server-side on every request.
  - Changing password or clicking log-out-everywhere increments `sessionVersion` in PostgreSQL so old cookies stop matching `current()`.
  - Passwords are salted (`randomBytes(16)`) and hashed with `scrypt`, compared using `timingSafeEqual` in `src/lib/session.js`.

---

### B. Guided AI Chatbot Flow (`Assistant.js`)

```text
User types message & clicks Send (ChatInput.js -> Assistant.js)
   │
   ├─ First message? -> POST /api/complaints (creates empty Complaint row)
   │
   ▼  POST /api/complaints/[id]/chat { text, version, skip }
src/app/api/complaints/[id]/chat/route.js
   │  1. current() verifies owner; getComplaint(user.id, id) loads draft
   │  2. chatChanges(complaint, answer) -> calls draftReply() in src/lib/ai.js
   │       ├─ Builds structured prompt + categorySchemas
   │       ├─ Sends JSON request to configured AI provider (with 18s timeout)
   │       ├─ Filters out unsafe/invalid outputs and secrets (OTP/PIN/password)
   │       └─ Falls back cleanly to rule-based classify() + extractFacts() + nextField()
   │  3. commit(complaint, edits.data) updates DB only if `version` matches
   ▼
Returns { complaint } -> Assistant calls existing.setData(...) -> React updates chat log & progress %
```

- Notice how state ownership was simplified in `Assistant.js`:
  - `existing` (`useResource`) holds the single copy of `{ complaint, files }` instead of duplicating `record` and `savedFiles`.
  - Scroll position & `ResizeObserver` live inside `ChatMessages.js`.
  - Attachment picker, paste handling, auto-resizing, and Skip/Unknown buttons live inside `ChatInput.js`.
  - History, progress breakdown, and quick preview live in their own dialog components (`ChatHistory.js`, `ComplaintProgress.js`, `ComplaintPreviewDialog.js`).

---

### C. Complaint Review, Conflict Detection, Editing & PDF Generation (`Review.js`)

```text
User opens /complaints/[id] or /complaints/[id]/preview (Review.js)
   │  useResource("/api/complaints/[id]") -> loads complaint & EvidenceFile list
   │
   ├── Renders formal draft via ComplaintPreview.js (`Draft` -> `buildComplaintDocument()`)
   ├── Detects contradictions via ComplaintConflictCheck.js (`detectConflicts()`)
   ├── Checks missing critical details via ComplaintReadiness.js
   ├── Displays 1930 / cybercrime.gov.in checklist via SubmissionGuide.js
   │
   ├── Edit Flow:
   │     Click Edit -> ComplaintEditForm.js manages local draft inputs
   │     Submit -> saveUpdate() -> PATCH /api/complaints/[id] with `version`
   │     409 Conflict? -> shows Reload draft prompt so two tabs cannot overwrite silently
   │
   └── Download PDF Flow:
         Click Download PDF -> POST /api/complaints/[id]/generate (-> pdf/route.js)
           1. Generates formal AI narrative if `_narrative` is blank (or template fallback)
           2. Calls `generatePdf(complaint, files)` in `src/lib/pdf.js`
              using the exact same `buildComplaintDocument()` output as website preview
           3. Marks status = DOCUMENT_GENERATED in DB and returns `application/pdf`
```

---

### D. Language Switching & Saved Guides (`Language.js`, `useSavedGuides.js`)

- `Language.js`: Uses standard React Context (`LanguageContext`) + `useState` + `useEffect`. Reads saved preference (`en`, `hi`, `pa`, `hi-Latn`) from `localStorage` or browser cookie, applies `<html lang="...">`, and provides `{ lang, setLang, t }` to all components.
- `useSavedGuides.js`: Uses `useState(null)` + `useEffect` so server-rendered HTML matches initial client render (preventing hydration mismatch), then loads saved guide slugs from `localStorage` under `"cybersahay.saved-guides"` and listens for `"storage"` (cross-tab) and `"cybersahay-saved-guides-updated"` (same-tab) events.

---

## 3. Concepts to Be Ready to Explain in Your Viva

Even in beginner-friendly production code, a few Node/browser APIs remain because they solve real security, correctness, or layout problems:

1. **Optimistic Concurrency Control (`version` column + `409 Conflict`)**:
   - Every edit sends the `version` number the user last loaded. `commit()` updates only `where: { id, userId, version }` and increments `version` by 1. If another browser tab already saved newer changes, `updateMany` updates 0 rows and returns HTTP `409` instead of silently overwriting data.
2. **`crypto.scrypt` + `timingSafeEqual` (`src/lib/session.js`)**:
   - Passwords are never stored in plain text or fast hashes like MD5/SHA-256. Each password gets a random 16-byte salt and slow `scrypt` key derivation. `timingSafeEqual` compares hashes/HMAC signatures in constant time so attackers cannot guess bytes by measuring response timing.
3. **`HttpOnly` Signed Session Cookie (`portal_session`)**:
   - JavaScript in the page (`document.cookie`) cannot read an `HttpOnly` cookie, protecting users if XSS is ever attempted. The server signs the payload (`uid`, `version`, `exp`) with HMAC-SHA256.
4. **Playwright Headless Chromium PDF (`src/lib/pdf.js`)**:
   - Browser `window.print()` varies across devices and lacks bundled Devanagari/Gurmukhi fonts on some machines. Rendering clean HTML with local Noto fonts inside headless Chromium produces identical, crisp A4 PDFs with multi-language text every time.
5. **`ResizeObserver` in `ChatMessages.js` & `AbortController` / `AbortSignal.timeout`**:
   - `ResizeObserver` watches the message list height so smooth word-reveal replies automatically stay scrolled to the bottom without jerking while the user is reading older messages above (`atLatestRef`).
   - `AbortSignal.timeout(18000)` in `src/lib/ai.js` aborts hung AI provider HTTP calls after 18 seconds so the app falls back to deterministic question flow instead of hanging forever.
