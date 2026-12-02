# CyberSahay

CyberSahay helps people in India understand suspicious incidents, protect their accounts, preserve evidence, and prepare complaints. The private workspace supports English, Hindi, Hinglish, and Punjabi. Users file through official channels themselves.

## Features

- Create, save and edit complaint drafts, then download a PDF to submit through official channels.
- Add image or short video evidence and notes to a complaint.
- Browse 17 cyber-safety guides in English, Hindi, Hinglish, Punjabi, Bengali and Tamil.
- Manage private complaints with an account. Editors can publish language-specific guide notes, and admins can manage Member and Editor roles. Complaint access is restricted to the owner.
- Get context-aware advice and follow-up questions when an AI provider is configured. Manual entry, evidence tools, reporting guidance, and PDF drafts are available during an outage.

## Run locally

Use Node.js 22.12+ or 24, npm, PostgreSQL and a Chromium-compatible Linux or desktop host. Create a database owned by a dedicated application role. In psql as a database administrator:

    CREATE ROLE portal LOGIN;
    \password portal
    CREATE DATABASE portal OWNER portal;

Install and configure from this directory:

    npm ci
    cp .env.example .env
    openssl rand -base64 48

Put the generated value in AUTH_SECRET. Set DATABASE_URL to your PostgreSQL connection URL, URL-encoding special characters in the password. Set APP_ORIGIN to the exact external origin without a trailing slash. Install the browser and initialize the database:

    npx playwright install --with-deps chromium
    npx prisma generate
    npx prisma migrate deploy
    npm run dev

Visit http://localhost:3000. An existing Chromium executable can be selected with CHROMIUM_PATH. Production session cookies require HTTPS.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection URL. |
| `AUTH_SECRET` | Yes | Secret used to seal sessions; generate a unique value with `openssl rand -base64 48`. |
| `APP_ORIGIN` | Recommended in production | Public origin used for request-origin checks, without a trailing slash. |
| `AI_API_KEY` and `AI_MODEL` | No | Set both to enable context-aware AI assistance. |
| `AI_BASE_URL` | No | OpenAI-compatible API base URL; defaults to `https://api.openai.com/v1`. |
| `CHROMIUM_PATH` | No | Path to a system Chromium executable when not using Playwright's installed browser. |
| `CHROMIUM_SANDBOX` | No | Set to `true` to enable Chromium's OS sandbox on compatible hosts. |

## Implementation

- Next.js App Router and Tailwind render the public resources and private workspace. The account and complaint route handlers perform authorization for every record access.
- Prisma stores accounts and complaints in PostgreSQL. Each complaint owns its conversation transcript and structured answers in JSONB. Updates check a version number to prevent lost edits. Account deletion cascades to drafts and conversations.
- Passwords use salted scrypt. A signed HTTP-only cookie identifies a session. Password changes invalidate older sessions. Complaint mutations check request origin and ownership.
- The assistant validates one structured AI response per turn. The workspace shows suggested categories, stated facts, conflicts, urgent actions, evidence availability, a timeline, and draft readiness. User edits resolve conflicts and update the same private record.
- For a configured provider, the server sends recent chat, relevant incident details, and evidence statuses. It filters recognizable credentials, masks common contact details, and omits attachment names and contents. See the privacy page before entering personal details in chat.
- The complaint preview, text copy, and Chromium PDF share the same document formatter. Evidence attachments are held by the complaint and can be downloaded separately by the owner.
- The public privacy page explains stored account and complaint information. Users may remove individual complaints, their entire history, or their account. Deleted data in operator-managed backups follows the operator's retention policy.

## Verification

    npm test
    npm run lint
    npm run build

For the integration checks, run a configured local instance on a disposable database. Tests register temporary accounts and exercise draft creation, updates, authorization, PDF downloads and deletion:

    TEST_ORIGIN=http://localhost:3000 node tests/api.mjs
    TEST_BASE_URL=http://localhost:3000 node tests/browser.mjs
    TEST_ORIGIN=http://localhost:3000 node --env-file=.env tests/workspace.mjs
    TEST_BASE_URL=http://localhost:3000 node --env-file=.env tests/assistant-ui.mjs

Run the workspace browser check with the application’s AI key unset to exercise the fallback. The assistant UI check uses synthetic responses, measures scrolling at six widths, and writes screenshots to `/tmp/cybersahay-assistant-ui`.

The conflict recovery browser regression uses synthetic API responses and does not write to the database. With the development server running and the same local AUTH_SECRET loaded:

    node --env-file=.env tests/conflicts.mjs

The visual regression checks cover light appearance with either system theme, desktop/mobile layouts, starter prompts and guide checklists:

    node --env-file=.env tests/design.mjs

## Deployment

Use a Node.js host that can launch Chromium and reach PostgreSQL. Run npm ci, prisma generate, prisma migrate deploy and npm run build, then npm start. Supply production DATABASE_URL and AUTH_SECRET through the host's secret manager, and set APP_ORIGIN to the public origin. The included Dockerfile installs Playwright Chromium; on other hosts, install it under the runtime account or configure CHROMIUM_PATH. Enable the Chromium OS sandbox with CHROMIUM_SANDBOX=true on compatible hosts. Size worker memory for concurrent PDF requests.

Before handling real complaints, configure HTTPS, database TLS, storage and backup encryption, a backup deletion schedule, and least-privilege database access. Keep request bodies and cookies out of infrastructure logs. Test access controls, PDF rendering and restores after deployment. Review official reporting links periodically and arrange a security and privacy review. The software does not connect to law-enforcement systems.

## Account roles and the awareness library

Visitors can search 17 safety guides and select English, Hindi, Hinglish, Punjabi, Bengali or Tamil in the Cyber Awareness library. Registered members can prepare and manage their own complaints. Editors have the same private workspace plus a Guide editor link to publish or remove a language-specific public note on each guide. Their role grants no access to other accounts’ complaints. The main guide text is maintained in src/config/awareness.js.

New accounts start as members. After applying migrations and regenerating Prisma Client, a database operator can assign a role to an existing account from the project directory:

    npm run role -- registered-email@example.com ADMIN
    npm run role -- registered-email@example.com EDITOR
    npm run role -- registered-email@example.com MEMBER

An admin can open **Admin** in the navigation, look up an account by its exact registered email, and switch it between Member and Guide editor. The operator command manages Admin assignments and revocations. Admin access grants account role management. Guide publishing requires Editor access. Complaint access is restricted to the owner for every role.

Refresh the website after changing a role. The admin and editor APIs check the current database role on every request. Publishing uses version checks to prevent concurrent edits from overwriting each other.

To exercise account roles against a running instance and its disposable database:

    TEST_BASE_URL=http://localhost:3000 node --env-file=.env tests/roles.mjs
