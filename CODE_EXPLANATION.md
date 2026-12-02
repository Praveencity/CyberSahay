# CyberSahay code and viva guide

CyberSahay helps people in India respond to cybercrime. Someone can ask whether a message looks suspicious, take urgent protective steps, organize evidence, or prepare a complaint. The same record can be reopened and corrected later. Official reporting is available throughout the process.

---

## Original problem statement

Build a multilingual conversational assistant that guides cybercrime victims through the information needed for an official complaint. Structure that information into a draft the user can review, correct, copy or download before filing it themselves.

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
          chat/route.js            # Validate and save one assistance turn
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
      ComplaintReadiness.js        # Checks key details and evidence readiness before filing
      ComplaintReview.js           # Full complaint review/preview page coordinator
      IncidentPanel.js              # Facts, actions, evidence, timeline and draft readiness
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
    reporting.js                   # Application-owned official reporting contacts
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
      assistance.js                # Validates model proposals and prepares the incident view
      origin.js                    # Browser origin checks on complaint mutations
      document.js                  # Combines answers & evidence into structured draft + plain-text export
      evidence.js                  # File byte-header validation, metadata fields, quota checks
      formatting.js                # Date, time, and Indian Rupee (`₹`) normalization
      narrative.js                 # Rule-based multilingual complaint narrative fallback
      operations.js                # Draft loading, safe answer checks, chat updates, optimistic `commit()`
      pdf.js                       # Generates formal A4 PDFs with local Noto fonts via Playwright Chromium
      validation.js                # Contradiction detection (dates, amounts, platforms, categories)
      workflow.js                  # Existing category fields, localized labels and credential checks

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
  assistance.test.mjs              # Model contract, corrections, privacy, category and outage tests
  workspace.mjs                    # Browser test with the provider disabled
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

### B. Understand, protect, preserve, prepare and report

The objectives can overlap. A user can ask a reporting question while correcting an amount. Someone who just wants to check a suspicious message can stop after receiving advice. If the model identifies a serious risk and supplies a quote from the user's message, the workspace can show an urgent action in the same turn.

```text
Latest message + recent transcript + saved incident + evidence statuses
                              ↓
                  Owner-checked Next.js route
                              ↓
               Structured AI response, with bounded recovery if extraction is sparse
                              ↓
           JavaScript accepts, rejects or flags proposals
                              ↓
       Prisma saves answers and messages together in PostgreSQL
                              ↓
                  Chat and incident panel update
```

1. `ComplaintAssistant.js` creates a private incident record on the first message or attachment. The chat route loads it by owner and checks its version. Version checks prevent a delayed AI response from overwriting a newer edit from another tab.
2. `assistanceTurn()` in `src/lib/ai.js` sends the selected language, a bounded chat window, relevant facts and uncertainties, and evidence statuses. It omits structured contact fields and never sends evidence bytes, names, or notes. The server blocks common credentials and masks recognizable email addresses and mobile numbers. Free-form messages can still contain personal details.
3. The model proposes a category, facts, protective actions, evidence suggestions, timeline events, a reply, and at most one question. JavaScript grounds each value in a matching phrase from the latest user message or a dated recent user message. The source timestamp keeps relative dates stable across sessions. A substantially incomplete opening account can get one extra extraction-only request without changing facts already accepted. JavaScript checks category names and field IDs against the existing configuration. A payment request alone cannot establish a transfer. Uncertain evidence, unavailable details and conflicting values stay visible during review.
4. The model chooses what to ask based on the incident and the user's current intent. JavaScript drops follow-ups about fields that are known, explicitly skipped, unavailable or inapplicable, except when a value needs clarification. Discovery, incident start, occurrence, transfer and reporting dates each have their own field. Short suggested replies appear only in a relevant conversation context.
5. When AI is unavailable, a visible message explains the failure. The fallback uses existing category guidance and explicit labelled details. Users can edit the incident manually, preserve evidence, and prepare a template-based draft.

### C. Actions, evidence and timeline

- **Protective actions.** The model selects known category actions or identifies a risk using a quote. JavaScript supplies the localized advice from the category config and puts urgent unfinished actions first. The user controls the completion checkbox.
- **Evidence.** The category config supplies possible types. The model can narrow the suggestions and record that evidence was mentioned. The user can change availability and link an existing upload. The panel only shows **Uploaded** when it finds the linked file in the incident's actual attachment list. File validation and owner-only downloads use the same evidence routes as before.
- **Timeline.** Proposed event text, dates, and times must come from the user's message. Dates such as “yesterday” use the date of that turn in India. The panel sorts comparable dates and times and leaves unknown or approximate wording visible. The user can add, edit, or remove an event. Duplicate entries are rejected.
- **Readiness.** The workspace gets important and optional details from the applicable category configuration and shows disputed or uncertain facts separately. A usable description opens the draft even when other fields remain missing. The user can explicitly mark a draft reviewed.

### D. Draft and official reporting

```text
Stated and confirmed incident information + actual evidence metadata
                                ↓
                     buildComplaintDocument()
          ┌─────────────────────┼─────────────────────┐
          ↓                     ↓                     ↓
      Web preview         Copyable text        Chromium PDF
```

The formatter selects fields and formal wording from the active category and verified related categories. It omits empty optional rows and keeps confirmed facts, relevant unknowns and the complainant placeholders. A stated evidence description is separate from the uploaded attachments.

The document language can differ from the conversation language. After a language change or an explicit regeneration, the server can ask AI to rewrite a minimized, confirmed account in the document language. It filters unsupported numbers, URLs, out-of-language text and unsupported payment or account-takeover claims. If AI is unavailable or its draft fails validation, the fallback keeps the reported account and resolved dates. Its original-language prose may still need the user's translation. Both paths use the shared formatter for preview, copied text and PDF. Users can enter their own recipient and contact details or explicitly choose their account name during editing.

The database keeps the selected document language and saved narrative in the complaint JSON. A fact or category correction invalidates a stale narrative and updates matching unedited timeline entries. User-supplied original messages stay in the transcript.

The reporting guide provides the National Cyber Crime Reporting Portal, India’s financial fraud helpline, and local police guidance. The user can copy a draft, download a PDF, or retrieve original attachments from the evidence page. After filing, the user can save the acknowledgement and mark the incident as reported. CyberSahay displays this as user-entered information and advises checking updates through the official channel used for filing. [Official status tracker](https://cybercrime.gov.in/Webform/chkackstatus.aspx) · [Ministry of Home Affairs reporting channels](https://www.mha.gov.in/MHA1/Par2017/pdfs/par2026-pdfs/RS11032026/2161.pdf#page=3)

### E. Storage and responsibility

| Component | Responsibility |
| --- | --- |
| AI | Understand language, propose categories and incident facts, explain immediate actions, and suggest the most useful next question. |
| JavaScript | Verify session, owner, request origin and draft version. Validate facts and IDs, handle conflicts, choose trusted reporting links, and format the complaint. |
| PostgreSQL | Keep the conversation in `Complaint.messages`, structured details in `Complaint.answers`, and actual attachments in `EvidenceFile`. |
| React | Keep the conversation and assistance panel in sync and provide controls for review, evidence, and user actions. |

There is no Prisma migration. Existing complaint fields stay where they are. `Complaint.answers._assistance` stores stage, field clarification markers, date anchors, timeline, evidence choices, protective action progress, and user-entered reporting details. Older records load with an empty workspace state until new information arrives. The existing `version` column protects both chat and manual edits.

### Viva answer

“CyberSahay reads a free-form message alongside relevant information from the incident. The language model proposes facts and gives advice. JavaScript asks whether each new detail actually appears in the user's message. JavaScript also checks whether a date refers to discovery or to the incident itself, and whether the report describes an actual payment. It stores contradictions for the user to resolve and uses configured resources for official reporting. The same private record powers the timeline, evidence checklist, web preview, and PDF. The user files any complaint themselves.”

## Sample conversations from the configured provider

These excerpts came from running the assistant with fictional input. The IDs and details exist only in the checks and this guide.

**Financial fraud with several facts in one message**

> **User:** I lost ₹4,800 through my mobile banking app yesterday at 3 PM after a caller pretended to be my electricity provider. What should I do right now?
>
> **Assistant excerpt:** “I’m sorry this happened. Immediately call the 1930 helpline and inform your bank to block or flag the transaction.”
>
> **Follow-up:** “Do you have a transaction receipt, UTR or screenshot of the transfer?”

The saved incident had category `payment`, amount `₹4,800`, platform `mobile banking app`, date `yesterday`, and time `3 PM`. The action plan marked the financial recommendation urgent and the complaint draft was available.

**A correction on a saved incident**

This check started from a private test record with `₹4,800` already saved.

> **User:** Correction: I lost ₹4,300. I checked the receipt. Where can I report the scam?
>
> **Assistant excerpt:** “You can also file an online complaint at https://cybercrime.gov.in.”

The turn stored `₹4,300` as the amount, updated its single occurrence in the saved incident account, and cleared the amount conflict.

**Advice about a job offer**

> **User:** How can I safely check whether an unexpected job offer is real? I only want advice.
>
> **Assistant excerpt:** “It’s wise to verify any unexpected job offer before sharing personal details or paying money.”
>
> **Follow-up:** “Did the recruiter ask you to pay any registration, training, or security fee for the job?”

The model identified the job-offer category and left the incident description empty. The user could receive advice without preparing a complaint.

**If the provider is unavailable**

During a live job-offer check, the provider reached its quota. The application displayed “AI assistance is temporarily unavailable. You can edit incident details, preserve evidence, or open the reporting guide.” It kept the job-offer safety guidance available and left the complaint description empty.

## Implementation file list

| Change | File |
| --- | --- |
| Modified | `CODE_EXPLANATION.md` |
| Modified | `README.md` |
| Modified | `package.json` |
| Modified | `src/app/api/complaints/[id]/chat/route.js` |
| Modified | `src/app/api/complaints/[id]/evidence/[fileId]/route.js` |
| Modified | `src/app/api/complaints/[id]/evidence/route.js` |
| Modified | `src/app/api/complaints/[id]/pdf/route.js` |
| Modified | `src/app/api/complaints/[id]/route.js` |
| Modified | `src/app/api/complaints/[id]/share/route.js` |
| Modified | `src/app/api/complaints/evidence/route.js` |
| Modified | `src/app/api/complaints/route.js` |
| Modified | `src/app/complaints/[id]/page.js` |
| Modified | `src/components/awareness/AwarenessPages.js` |
| Modified | `src/components/complaints/ChatInput.js` |
| Modified | `src/components/complaints/ChatMessages.js` |
| Modified | `src/components/complaints/ComplaintAssistant.js` |
| Modified | `src/components/complaints/ComplaintEditForm.js` |
| Modified | `src/components/complaints/ComplaintPreviewDialog.js` |
| Removed | `src/components/complaints/ComplaintProgress.js` |
| Modified | `src/components/complaints/ComplaintReadiness.js` |
| Modified | `src/components/complaints/ComplaintReview.js` |
| New | `src/components/complaints/IncidentPanel.js` |
| Modified | `src/components/complaints/SubmissionGuide.js` |
| Modified | `src/components/layout/LanguageProvider.js` |
| Modified | `src/components/ui/portal.css` |
| New | `src/config/reporting.js` |
| Modified | `src/lib/ai.js` |
| New | `src/lib/complaints/assistance.js` |
| Modified | `src/lib/complaints/document.js` |
| Modified | `src/lib/complaints/evidence.js` |
| Modified | `src/lib/complaints/narrative.js` |
| Modified | `src/lib/complaints/operations.js` |
| New | `src/lib/complaints/origin.js` |
| Modified | `src/locales/hinglish-ui.js` |
| Modified | `src/locales/portal.js` |
| New | `tests/assistance.test.mjs` |
| Modified | `tests/browser.mjs` |
| Modified | `tests/design.mjs` |
| New | `tests/workspace.mjs` |

## Final complaint review pass

| Observed problem | Root cause | Correction |
| --- | --- | --- |
| The impersonation draft saved the platform and missed other facts | Missing discovery and profile fields, strict verbatim-only proposals, and sparse AI responses | Category-specific fields, source quotes, dated earlier turns, and bounded recovery for sparse opening accounts |
| Discovery appeared as the incident date | The initial schema lacked a separate field and the model sometimes chose the wrong one after it was added | Separate date fields and a check for wording that ties a date to discovery |
| Asking for money could introduce a payment category | Safety risks could populate related complaint categories | An actual movement of money or established loss is required for an automated payment categorization |
| Refreshing the narrative kept returning generic wording | The review route cleared the old narrative without calling the generator | The route validates and saves the rewrite for preview, copy and PDF. A correction invalidates stale prose. |
| The draft printed fields with no information | Category importance was treated as a rule to print blank rows | The document prints known facts, relevant explicit unknowns, and fields that need confirmation |
| Language switching affected chat and documents together | Both views used the same complaint language field | The document language has its own JSON setting |
| Preview actions could scroll away | The dialog, paper and controls shared one scroll container | A fixed header and action footer frame an independently scrollable paper view |

### Before and after on the same fictional report

> Someone created a fake Instagram account using my name and profile picture. They are messaging my friends and asking them for money. I discovered this yesterday when one of my friends informed me.

In the earlier provider run, the assistant asked “Do you have any screenshots of the fake Instagram profile or the messages?” The extract contained the description and Instagram. The original formatter printed “Not provided” for incident date, identity misuse and discovery method.

In the new provider run, the assistant asked “Do you have any screenshots of the fake profile or the messages asking for money?” In that run the record captured the use of the name and photograph, the money requests, and how the complainant learned about the incident. With a source message dated 2 December 2026 in India, discovery was shown as **1 December 2026**. The incident start, fake profile identifier and actual financial loss were left unestablished. The regression suite also verifies a profile-specific follow-up when the model proposes a less useful incident-date question.

**Earlier complaint excerpt**

> I experienced an incident of identity theft involving Instagram. As recorded in my account of events: Someone created a fake Instagram account using my name and profile picture.

**Newly generated complaint excerpt**

> I wish to report that an unknown individual created a fraudulent Instagram account using my name and my profile picture. The fake account began messaging my friends and requesting money from them. I became aware of this activity on 1 December 2026 when a friend informed me about the messages they had received from the impostor account.

The new document uses “Complaint regarding suspected impersonation”, a neutral recipient, and name and contact lines that the complainant can fill in.

### Corrected payment example

In a configured-provider check, the user reported a PhonePe transfer of ₹18,500 after somebody claimed to be an SBI employee. The accepted extraction kept the platform, amount, time and impersonation method. On the next turn the provider returned a quota error. The user’s explicit correction, “Actually, the amount was ₹16,500,” still updated the subject and factual narrative through the bounded correction fallback. The regression suite also checks that the corrected amount reaches the incident summary and timeline and that a combined relative date and clock time stays anchored to its source turn.

### Files changed in this pass

- Extraction, validation and storage in `src/lib/ai.js` and `src/lib/complaints/{assistance,formatting,operations,workflow}.js`.
- Draft construction in `src/lib/complaints/{document,narrative}.js` and the complaint and evidence-start API routes.
- Category and language configuration in `src/config/categories.js` and `src/locales/{en,hi,hi-Latn,pa,complaint,portal,hinglish-ui}.js`.
- Review controls in `src/components/complaints/{ComplaintAssistant,ComplaintConflictCheck,ComplaintEditForm,ComplaintList,ComplaintPreviewDialog,ComplaintReadiness,ComplaintReview,IncidentPanel,SubmissionGuide}.js` and `assistant.css`.
- Regression coverage in `tests/{assistance.test,assistant-ui,browser}.mjs` and this guide.

---

## 5. Step-by-Step Viva Reference (AI vs. JavaScript)

- **How a user message reaches the backend:** `ComplaintAssistant.js` sends the user's message and current draft `version` to `POST /api/complaints/[id]/chat` (or `/evidence` when a file is attached). The route checks the signed `portal_session` cookie (`current()`), origin headers (`invalidComplaintOrigin()`), ownership (`getComplaint()`), and credential safety (`safeAnswer()`), then calls `assistanceTurn()`.
- **How CyberSahay identifies the cybercrime category:** AI proposes a primary `category` and optional `relatedCategories` with supporting quotes from `src/config/categories.js`. JavaScript validates that every ID exists in `categories.js`, checks that `payment` is only assigned when money actually moved (`describesPayment()`), and checks that `phishing` has deceptive link/credential evidence (`describesPhishing()`). When AI is offline, `classify()` uses static keyword patterns as a suggestion.
- **How information extraction works:** `assistanceTurn()` sends a redacted conversation window (masking emails and phone numbers in `forProvider`) plus allowed field IDs for the active categories. AI returns `facts` with exact `quote` strings and `kind` (`stated`, `uncertain`, `correction`, `confirmation`, `unknown`). JavaScript's `mergeAssistance()` grounds every value against the user's actual message (`quoted()` / `groundedFactValue()`), distinguishes `discoveryDate` from `date`/`startDate`/`transactionDate`/`reportDate` via `discoveryContext()`, and resolves relative dates against the original message timestamp in `Asia/Kolkata` (`normalizeDate()`).
- **How adaptive questions are selected:** AI looks at `importantMissing`, unresolved `conflicts`, and the user's current intent (answering advice questions in `reply` first). JavaScript rejects follow-ups for fields that are already answered, skipped, or marked `unknown` / `notApplicable`, prioritizes missing category-important fields over generic dates, and falls back to localized questions (`src/locales/*.js`) if AI output is unusable.
- **How corrections and conflicts are handled:** If a new message states a different value without an explicit correction, JavaScript stores the new value in `answers._assistance.conflicts` and flags it in `IncidentPanel.js` and `ComplaintConflictCheck.js` while withholding the disputed detail from the formal complaint (`confirmedComplaint()`). Explicit corrections (`kind: "correction"` or editing in `ComplaintEditForm.js`) run `applyFactCorrection()` to update the field, matching description occurrences, unedited timeline entries, and invalidate stale `_narrative` text.
- **How incident data is saved:** `commit()` uses Prisma `updateManyAndReturn` with `{ id, userId, version }` and increments `version` atomically so concurrent tabs or delayed requests cannot overwrite newer edits (returning HTTP `409`). Structured facts live in `Complaint.answers`, chat messages in `Complaint.messages`, and uploaded attachments in `EvidenceFile`.
- **How multilingual conversation works:** `Complaint.language` controls the chat UI and AI response language (`en`, `hi`, `pa`, `hi-Latn`), while `answers._documentLanguage` independently controls the formal complaint document language. All four languages share one AI pipeline and static locale dictionaries (`src/locales/`), keeping names, handles, URLs, and reference IDs untranslated.
- **How the complaint narrative is generated:** When facts or `documentLanguage` change or the user clicks Regenerate, `PATCH /api/complaints/[id]` calls `generateFormalNarrative()`, which sends redacted, confirmed details to AI and validates the result with `safeGeneratedNarrative()` (rejecting wrong language, URLs, legal citations, or invented numbers/transfers/account takeovers). If AI is unavailable or rejected, `buildTemplateNarrative()` builds a factual fallback from the user's description and resolved dates.
- **How category-specific fields are selected:** `src/config/categories.js` and `fieldsForComplaint()` define each category's fields and `importantFields`. `buildDetailRows()` in `src/lib/complaints/document.js` includes confirmed relevant facts, important unknowns when explicitly unknown, and fields needing confirmation, while omitting empty optional fields, unrelated fields, and `notApplicable` entries.
- **How preview and PDF generation share the same data:** Web preview (`ComplaintPreview.js`), plain-text export (`formatComplaintText()`), and A4 PDF generation (`src/lib/complaints/pdf.js` using Playwright Chromium and bundled Noto fonts) all read from one shared `buildComplaintDocument(complaint, files)` function.
