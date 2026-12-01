# CyberSahay — Code Architecture & Viva Explanation Guide

This guide documents the **CyberSahay** folder structure, the purpose of each folder and important file, how data flows between React components, Next.js API routes, and PostgreSQL, and key request workflows for explaining the project in a viva.

---

## 1. Final Folder Tree

```text
prisma/
  schema.prisma                    # PostgreSQL models & enums (User, Complaint, EvidenceFile, FeedPost, etc.)
  migrations/                      # SQL migration history

public/
  awareness/                       # Illustrations for awareness guides
  fonts/                           # Noto Sans fonts (Latin, Devanagari, Gurmukhi) for PDF rendering
  complaint-illustration.webp
  shield.svg

src/
  app/                             # Next.js App Router pages and API route handlers
    about/page.js
    admin/page.js
    assistant/page.js
    awareness/
      page.js
      [topic]/page.js
    complaints/
      page.js
      evidence/page.js
      [id]/
        page.js
        evidence/page.js
        preview/page.js
    dashboard/page.js
    editor/page.js
    feed/page.js
    help/page.js
    login/page.js
    privacy/page.js
    profile/page.js
    register/page.js
    terms/page.js
    api/
      account/route.js             # Sign in, register, logout, profile, password, delete account
      admin/
        accounts/route.js          # Lookup account and assign MEMBER / EDITOR roles
        feed/route.js              # Admin moderation of community feed posts
      complaints/
        route.js                   # List user complaints, create new draft
        evidence/route.js          # Start complaint from uploaded evidence
        [id]/
          route.js                 # GET, PATCH (edit), DELETE single complaint
          chat/route.js            # Save user chat answer & generate next AI/fallback question
          evidence/
            route.js               # Upload/list evidence files on an existing complaint
            [fileId]/route.js      # Download or delete an evidence file
          generate/route.js        # Re-export POST PDF handler + set status DOCUMENT_GENERATED
          pdf/route.js             # Render complaint & evidence summary to formal A4 PDF
          share/route.js           # Publish or remove anonymous summary on Community Feed
      editor/route.js              # Read/save editor safety notes on awareness topics
      feed/
        route.js                   # List public Community Feed items
        [id]/vote/route.js         # Upvote / downvote feed posts
    error.js
    globals.css
    icon.svg
    layout.js                      # Root HTML shell with LanguageProvider and SiteShell
    not-found.js
    page.js                        # Public landing page

  components/                      # React client components organized by feature
    account/
      AccountPortal.js             # Login/register (`Auth`), dashboard (`Dashboard`), settings (`Profile`)
    admin/
      AdminFeed.js                 # Community feed post moderation card
      AdminPanel.js                # Role lookup & assignment panel
    awareness/
      AwarenessPages.js            # Awareness guide library, single guide view, Help, About/Privacy/Terms
      GuideEditor.js               # Editor role UI for publishing per-language guide notes
      GuideToolkit.js              # Interactive action checklist inside each awareness guide
      SafetyVisual.js              # Localized safety diagram SVG
    complaints/
      ChatHistory.js               # Recent chats modal drawer
      ChatInput.js                 # Composer textarea, paste/file picker, Skip/Unknown buttons
      ChatMessages.js              # Scrollable chat transcript, notices, starter prompts
      ComplaintAssistant.js        # Chatbot screen coordinator
      ComplaintConflictCheck.js    # Displays detected date/amount/platform/category contradictions
      ComplaintEditForm.js         # Controlled edit form for category, related types, narrative, fields
      ComplaintList.js             # Complaint/draft/chat listing & search
      ComplaintPreview.js          # Renders the formal written complaint paper (`Draft`)
      ComplaintPreviewDialog.js    # In-chat preview modal dialog
      ComplaintProgress.js         # Progress bar and collected/missing field list modal
      ComplaintReadiness.js        # Checks key details and evidence readiness before filing
      ComplaintReview.js           # Full complaint review/preview page coordinator
      EvidenceManager.js           # Evidence upload, preview, download, and deletion screen
      PendingAttachment.js         # Client preview card & clipboard image paste handler
      SubmissionGuide.js           # Official reporting links (1930, cybercrime.gov.in) & local checklist
    feed/
      CommunityFeed.js             # Public community feed + filtering + voting
      FeedSharing.js               # Share/withdraw complaint summary card in ComplaintReview
      feed.css
    layout/
      LanguageProvider.js          # React Context storing portal language (`en`, `hi`, `pa`, `hi-Latn`)
      SiteShell.js                 # Top header navigation (`Header`) and footer (`Footer`)
    ui/
      portal.css
      PortalUI.js                  # Reusable portal UI primitives (`Notice`, `LanguageSelect`, `Workspace`, `Field`)

  config/                          # Static application rules & non-secret configuration
    awareness/                     # Topic catalog, groups, sources, and guide translations
    categories.js                  # 10 cybercrime categories, fields, regex patterns, formal subjects/requests
    evidence.js                    # Accepted MIME types, 10 MB / 5-file limits, paste helper
    feed.js                        # Community feed summary choices
    languages.js                   # Supported portal languages
    starters.js                    # Quick-start chat prompt cards

  hooks/                           # Custom React hooks (`use` prefix)
    useResource.js                 # Fetches JSON data from an API route with loading, error, reload
    useSavedGuides.js              # Persists bookmarked awareness guides in `localStorage`
    useScrollReveal.js             # Reveals cards smoothly via IntersectionObserver
    useText.js                     # Provides `{ lang, setLang, t, w }` translation helpers

  lib/                             # Server & shared business logic
    ai.js                          # OpenAI-compatible AI calls + safe offline fallback
    api.js                         # `api()` fetch helper and `loginPath()` redirect builder
    auth.js                        # Cookie read/write (`setSession`, `clearSession`) & DB session lookup (`current`)
    db.js                          # Shared PrismaClient singleton
    feed.js                        # Feed upvote/downvote tally helper
    session.js                     # Pure HMAC token signing/verification, `scrypt` password hash, validators
    complaints/                    # Modular complaint-domain backend utilities
      document.js                  # Combines answers & evidence into structured draft + plain-text export
      evidence.js                  # File byte-header validation, metadata fields, quota checks
      formatting.js                # Date, time, and Indian Rupee (`₹`) normalization
      narrative.js                 # Rule-based multilingual complaint narrative fallback
      operations.js                # Draft loading, safe answer checks, chat updates, optimistic `commit()`
      pdf.js                       # Generates formal A4 PDFs with local Noto fonts via Playwright Chromium
      validation.js                # Contradiction detection (dates, amounts, platforms, categories)
      workflow.js                  # Question order, next unanswered field, progress %, credential filter

  locales/                         # Static translation dictionaries & portal dictionary lookup
    complaint.js                   # Static formal complaint headings/labels (`documentText`)
    en.js                          # English category/field labels & interview questions
    hi.js                          # Hindi labels & interview questions
    hi-Latn.js                     # Hinglish (Latin script) labels & interview questions
    hinglish-ui.js                 # Extended Hinglish UI phrases
    pa.js                          # Punjabi labels & interview questions
    portal.js                      # Portal UI translation table (`words`, `roleLabelKeys`)

  proxy.js                         # Next.js 16 route guard checking `portal_session` cookie

tests/
  api.mjs                          # End-to-end API CRUD, auth, evidence, PDF text extraction
  auth.test.mjs                    # Unit tests for HMAC sessions, scrypt hashes, AI fallback, redaction
  awareness.mjs                    # Playwright verification of guides, keyboard navigation, responsive layout
  browser.mjs                      # Playwright authenticated user complaint workflow
  conflicts.mjs                    # Playwright 409 edit conflict recovery tests
  design.mjs                       # Playwright layout, starter prompt, and dialog checks
  feed.mjs                         # Community feed sharing, voting, privacy, withdrawal tests
  roles.mjs                        # Admin, Editor, and Member authorization Playwright tests
  workflow.test.mjs                # Unit tests for workflow rules, AI mocking, formatting, document generation
```

---

## 2. Purpose of Each Folder

- **`src/app/`**: Defines URL pages (`page.js`) and REST API endpoints (`route.js`) following Next.js App Router conventions. Pages keep rendering clean by delegating interactive UI to `src/components/`.
- **`src/components/`**: Holds client components grouped by domain (`account`, `admin`, `awareness`, `complaints`, `feed`, `layout`, `ui`), so each feature keeps its own components together.
- **`src/config/`**: Holds declarative app configuration (cybercrime category definitions, upload size rules, feed tags, language list, starter cards).
- **`src/hooks/`**: Holds reusable React hooks (`useResource`, `useSavedGuides`, `useScrollReveal`, `useText`).
- **`src/lib/`**: Holds reusable TypeScript/JavaScript application logic separated from React JSX. Complaint-specific backend files live cleanly together in `src/lib/complaints/`.
- **`src/locales/`**: Holds static translation data (`complaint.js`, `en.js`, `hi.js`, `pa.js`, `hi-Latn.js`, `portal.js`) separated from executable document/PDF generation logic.
- **`prisma/`** & **`public/`**: Database schema/migrations and static assets/fonts.
- **`tests/`**: Node unit tests (`*.test.mjs`) and Playwright integration tests (`*.mjs`).

---

## 3. Frontend-to-Backend Data Flow

```text
React Component (src/components/...)
   │  uses hooks (useResource / useText) + lib/api.js (`api(url, method, body)`)
   ▼
Next.js App Router API Route (src/app/api/.../route.js)
   │  1. Calls current() in src/lib/auth.js (verifies HMAC cookie + DB sessionVersion)
   │  2. Validates input / calls helpers in src/lib/complaints/ or src/lib/ai.js
   │  3. Queries or updates PostgreSQL via Prisma (src/lib/db.js)
   ▼
JSON or PDF Response -> Component updates React state & re-renders UI
```

---

## 4. Example Request Workflows

### A. Login & Route Protection
1. Visitor submits email and password in `AccountPortal.js` (`Auth`).
2. `api("/api/account", "POST", { action: "login", ... })` hits `src/app/api/account/route.js` -> `loginUser()`.
3. `matches()` in `src/lib/session.js` verifies the `scrypt` password hash with `timingSafeEqual`.
4. `setSession()` creates an `HttpOnly` cookie signed by `signSession()` with `uid`, `sessionVersion`, and 12-hour `exp`.
5. When visiting `/assistant`, `/dashboard`, `/profile`, or `/complaints/*`, `src/proxy.js` runs `verifySession(cookie)` and redirects invalid/expired visitors to `/login?next=...`.

### B. Chatbot Turn (`POST /api/complaints/[id]/chat`)
1. User sends an answer in `ChatInput.js`, handled by `ComplaintAssistant.js`.
2. If no draft exists yet, `ComplaintAssistant.js` calls `POST /api/complaints` first, then sends `POST /api/complaints/[id]/chat` with `{ text, version, skip }`.
3. `src/app/api/complaints/[id]/chat/route.js` checks ownership via `getComplaint(user.id, complaintId)`, then calls `chatChanges()` (`src/lib/complaints/operations.js`) -> `draftReply()` (`src/lib/ai.js`).
4. `draftReply()` sends sanitized incident context to the configured AI model (or falls back to rule-based `classify()`, `extractFacts()`, and `nextField()` in `src/lib/complaints/workflow.js`), checks contradictions with `detectConflicts()` (`src/lib/complaints/validation.js`), and blocks secrets (`sensitive()`).
5. `commit()` performs an optimistic-concurrency update (`where: { id, userId, version }`), returning `409 Conflict` if another tab modified the draft; otherwise returns `{ complaint }` to `ComplaintAssistant.js`.

### C. Review, Edit & PDF Export (`POST /api/complaints/[id]/generate`)
1. `ComplaintReview.js` loads `/api/complaints/[id]` via `useResource` and renders the formal letter using `ComplaintPreview.js` (`Draft` -> `buildComplaintDocument()` in `src/lib/complaints/document.js`).
2. Contradictions appear in `ComplaintConflictCheck.js`, missing items in `ComplaintReadiness.js`, and filing guidance in `SubmissionGuide.js`.
3. Clicking **Edit** mounts `ComplaintEditForm.js`, which submits `PATCH /api/complaints/[id]` (`changes()` + `commit()`).
4. Clicking **Download PDF** calls `POST /api/complaints/[id]/generate` (re-exporting `pdf/route.js`), which generates a formal narrative if missing (`generateFormalNarrative()` / `buildTemplateNarrative()`), converts `buildComplaintDocument()` output into a crisp A4 PDF via headless Chromium in `src/lib/complaints/pdf.js`, and marks the complaint `DOCUMENT_GENERATED`.
