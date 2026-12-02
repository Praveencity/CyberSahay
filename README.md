# CyberSahay

CyberSahay helps people in India understand suspicious incidents, protect their accounts, preserve evidence, and prepare cybercrime complaints. Users review their drafts and file through official reporting channels themselves.

## Features

- Save and edit private complaint drafts in English, Hindi, Hinglish, or Punjabi. Review the incident timeline and draft readiness, then copy the complaint text or download a PDF.
- Attach up to five JPEG, PNG, WebP, MP4, MOV, or WebM files per complaint, each up to 10 MB, and add notes to the evidence.
- Get incident-specific guidance and follow-up questions when an AI provider is configured. Manual entry, evidence tools, reporting guidance, and PDF export work without an AI provider.
- Find reporting instructions and answers about using the workspace in the Help Centre. Search and bookmark 17 cyber-safety guides in English, Hindi, Hinglish, Punjabi, Bengali, and Tamil.
- Browse the public Community Feed, filter posts by category, and sign in to vote. Complaint owners can publish or withdraw a preset summary from the review screen. Shared summaries contain the category and preset text, while drafts, chat, and attachments stay private.

## Run locally

Use Node.js 22.12+ or 24, npm, PostgreSQL, and a host that can run Chromium. Create a database owned by a dedicated application role. Run these commands in `psql` as a database administrator.

```sql
CREATE ROLE portal LOGIN;
\password portal
CREATE DATABASE portal OWNER portal;
```

From the repository root, install dependencies, copy the environment template, and generate a session secret.

```sh
npm ci
cp .env.example .env
openssl rand -base64 48
```

In `.env`, put the generated value in `AUTH_SECRET`. Set `DATABASE_URL` to your PostgreSQL connection URL and percent-encode special characters in the password. Keep `APP_ORIGIN=http://localhost:3000` for the default local setup. Install Chromium on Linux, apply the database migrations, and start Next.js.

```sh
npx playwright install --with-deps chromium
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Open <http://localhost:3000>. On macOS or Windows, use `npx playwright install chromium`. To use an existing Chromium executable, set `CHROMIUM_PATH`.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection URL. |
| `AUTH_SECRET` | Yes | Signs session tokens. Generate a unique value with `openssl rand -base64 48`. |
| `APP_ORIGIN` | Recommended in production | Public origin used for request-origin checks, without a trailing slash. |
| `AI_API_KEY` and `AI_MODEL` | No | Set both to enable context-aware AI assistance. |
| `AI_BASE_URL` | No | OpenAI-compatible base URL without `/chat/completions`. The code defaults to `https://api.openai.com/v1` when unset. The template points to Groq. |
| `CHROMIUM_PATH` | No | Path to a system Chromium executable when not using Playwright's installed browser. |
| `CHROMIUM_SANDBOX` | No | Set to `true` to enable Chromium's OS sandbox on compatible hosts. |

## Implementation

- Next.js App Router and Tailwind render the public resources and private workspace. The account and complaint route handlers perform authorization for every record access.
- Prisma stores accounts and complaints in PostgreSQL. Each complaint owns its conversation transcript and structured answers in JSONB. Updates check a version number to prevent lost edits. Account deletion cascades to drafts and conversations.
- Passwords use salted scrypt. A signed HTTP-only cookie identifies a session. Password changes invalidate older sessions. Complaint mutations check request origin and ownership. Admin account lookups, role changes, and feed writes use PostgreSQL-backed rate limits.
- The assistant validates one structured AI response per turn. The workspace shows suggested categories, stated facts, conflicts, urgent actions, evidence availability, a timeline, and draft readiness. User edits resolve conflicts and update the same private record.
- For a configured provider, the server sends recent chat, relevant incident details, and evidence statuses. It filters recognizable credentials, masks common contact details, and omits attachment names and contents. See the privacy page before entering personal details in chat.
- The complaint preview, text copy, and Chromium PDF share the same document formatter. Evidence attachments are held by the complaint and can be downloaded separately by the owner.
- The public privacy page explains stored account and complaint information. Users may remove individual complaints, their entire history, or their account. Deleted data in operator-managed backups follows the operator's retention policy.

## Verification

```sh
npm test
npm run lint
npm run build
```

For the integration checks, run a configured local instance on a disposable database. Tests register temporary accounts and cover draft creation, updates, authorization, PDF downloads, deletion, feed sharing, and voting. The feed check also exercises admin publishing when `.env` supplies the instance's database URL.

```sh
TEST_ORIGIN=http://localhost:3000 node tests/api.mjs
TEST_BASE_URL=http://localhost:3000 node tests/browser.mjs
TEST_ORIGIN=http://localhost:3000 node --env-file=.env tests/workspace.mjs
TEST_BASE_URL=http://localhost:3000 node --env-file=.env tests/assistant-ui.mjs
TEST_ORIGIN=http://localhost:3000 node --env-file=.env tests/feed.mjs
```

Run the workspace browser check with the application’s AI key unset to exercise the fallback. The assistant UI check uses synthetic responses, measures scrolling at six widths, and writes screenshots to `/tmp/cybersahay-assistant-ui`.

Run the conflict recovery check against the development server with the same local `AUTH_SECRET`. It uses synthetic API responses.

```sh
node --env-file=.env tests/conflicts.mjs
```

The visual regression checks cover light appearance with either system theme, desktop and mobile layouts, starter prompts, and guide checklists.

```sh
node --env-file=.env tests/design.mjs
```

## Deployment

Use a Node.js host that can launch Chromium and reach PostgreSQL. Run `npm ci`, `npm run build`, and `npx prisma migrate deploy`, then start the server with `npm start`. The build generates Prisma Client. Supply production `DATABASE_URL` and `AUTH_SECRET` through the host's secret manager, and set `APP_ORIGIN` to the public HTTPS origin. Production session cookies require HTTPS.

The container image includes Playwright's headless Chromium and runs migrations at startup. On other hosts, install Chromium under the runtime account or configure `CHROMIUM_PATH`. Enable the Chromium OS sandbox with `CHROMIUM_SANDBOX=true` on compatible hosts. Size worker memory for concurrent PDF requests. [Dockerfile](Dockerfile)

Before handling real complaints, configure HTTPS, database TLS, storage and backup encryption, a backup deletion schedule, and least-privilege database access. Keep request bodies and cookies out of infrastructure logs. Test access controls, PDF rendering and restores after deployment. Review official reporting links periodically and arrange a security and privacy review.

## Account roles and publishing

- **Member** accounts can prepare and manage their own complaints, share preset summaries, and vote in the Community Feed.
- **Guide editors** can also use **Guide editor** to publish or remove a language-specific public note on a guide. [Guide catalog](src/config/awareness/)
- **Admins** can use **Admin** to look up Members and Guide editors by exact email, switch accounts between those two roles, and publish, edit, or delete their own public awareness posts.

Complaint drafts and evidence are accessible only to their owner, regardless of role. Admin and guide editor APIs check the current database role on every request. Role changes and guide note updates check the expected state to prevent overwriting concurrent edits.

New accounts start as Members. After applying migrations and generating Prisma Client, a database operator can assign any role to an existing account with `npm run role`. Use this command to grant or revoke Admin access.

```sh
npm run role -- registered-email@example.com ADMIN
npm run role -- registered-email@example.com EDITOR
npm run role -- registered-email@example.com MEMBER
```

Refresh the website after changing a role to update the navigation.

Run the account roles check against a local instance with a disposable database.

```sh
TEST_BASE_URL=http://localhost:3000 node --env-file=.env tests/roles.mjs
```
