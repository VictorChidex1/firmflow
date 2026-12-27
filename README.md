# FirmFlow

Multi-tenant operations platform for bookkeeping and accounting firms: leads → clients →
onboarding → tasks & follow-ups → dashboard. Built with React + Vite + TypeScript on Firebase
(Hosting, Auth, Firestore, Cloud Functions 2nd gen, App Check; Cloud Storage only when document
upload is approved).

> **Status:** Phase 1 foundation and design system, plus Public Website Phase 1 (the public
> homepage at `/`). Business modules, authentication, Firebase projects/emulators, and Cloud
> Functions arrive in later phases. Placeholder screens contain no fake records.

## Requirements

- **Node.js 22** for parity with the Cloud Functions runtime (`.nvmrc` = `22`). Vite 8 requires a
  modern Node; Node 26 also works for the web toolchain.
- npm (lockfile checked in)

## Getting started

```bash
npm install
cp .env.example .env.local   # optional for the Phase 1 UI; required before Firebase is used
npm run dev
```

`.env.local` is git-ignored. Fill in the public Firebase web app configuration when a Firebase
project exists (Phase 2). Never place service-account keys or provider secrets in `VITE_*`
variables — Vite exposes them to the browser bundle.

## Scripts

| Script                            | Purpose                                                 |
| --------------------------------- | ------------------------------------------------------- |
| `npm run dev`                     | Start the Vite dev server (mode `development`)          |
| `npm run build`                   | Type-check (`tsc -b`) and build production assets       |
| `npm run build:staging`           | Build with `--mode staging` for the staging environment |
| `npm run preview`                 | Preview the built app locally                           |
| `npm run typecheck`               | Strict TypeScript project check                         |
| `npm run lint`                    | Oxlint                                                  |
| `npm run format` / `format:check` | Prettier write / verify                                 |
| `npm test` / `npm run test:watch` | Vitest unit/component tests                             |

## Environments

| Environment | How                                                                 | Notes                                                                                                               |
| ----------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| development | `npm run dev` (mode `development`)                                  | Emulator connection only when `VITE_USE_EMULATORS=true`; badge shown in the top bar                                 |
| staging     | Vercel `firmflow-staging` — auto-deployed from `main`               | Frontend-only preview at `https://firmflow-staging.vercel.app`; no Firebase config; Staging badge in `/app` top bar |
| production  | Firebase Hosting `firmflow-c21a0` — manual deploy (`npm run build`) | Live at `https://firmflow-c21a0.web.app`; no environment badge                                                      |

`VITE_APP_ENV` (development \| staging \| production) can override the mode-derived environment.
`src/lib/env.ts` resolves it; `src/lib/firebase/` reads the `VITE_FIREBASE_*` variables lazily via
`getFirebase()` and never initializes the SDK at import time. When the config is present the app
starts Firebase once via `startFirebaseIfConfigured()` (dynamically imported so public pages stay
light); without config the app still runs.

> **Firebase project:** `firmflow-c21a0` is the **production** Firebase project and the only
> Firebase project used. Local `.env.local` (git-ignored) holds its public web config with
> `VITE_USE_EMULATORS=false`. Local development uses the Emulator Suite via
> `.env.development.local` (`VITE_USE_EMULATORS=true`) and never writes to production.

## Staging on Vercel

Staging is a separate, frontend-only Vercel project (`firmflow-staging`) at
`https://firmflow-staging.vercel.app`, connected to GitHub `main` so every push auto-deploys.

- `vercel.json` runs `npm run build:staging`, serves `dist`, rewrites SPA routes to `/index.html`
  and applies the same security and asset-caching headers as Firebase Hosting.
- `.env.staging` pins `VITE_APP_ENV=staging` and leaves every `VITE_FIREBASE_*` value empty, so
  staging never initializes Firebase or touches `firmflow-c21a0`, even when `.env.local` exists on
  a developer machine.
- Without Firebase config, public pages work normally; contact submission and sign-in show their
  existing unavailable states, and `/app/enquiries` redirects to login.
- Production continues to deploy to Firebase Hosting (`firebase deploy --only hosting -P production`).

## Project structure

```text
src/
  app/            router, providers, layouts (AppShell, SidebarNav, Topbar)
  components/     ui/ (shadcn/ui), common/, feedback/, forms/, tables/, dialogs/
  features/       public-site (layout, home, previews, shared), dashboard, leads, clients,
                  onboarding, tasks, follow-ups, team, settings, not-found
  lib/            firebase/ (single init module), env.ts, navigation.ts, seo.ts, utils.ts
  test/           setup, render helpers, synthetic fixtures, test suites
packages/shared/  contracts, Zod schemas, constants, types shared with Cloud Functions (no React/DOM/Firebase imports)
```

## Routes

| Route                                                                                                                  | Surface                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `/`                                                                                                                    | Public homepage (ten sections under `PublicLayout`)                                     |
| `/product`, `/solutions`, `/pricing`, `/about`, `/demo`, `/contact`, `/privacy`, `/terms`                              | Honest interim "coming in a later phase" pages until Public Website Phase 2 builds them |
| `/login`, `/register`, `/client/login`                                                                                 | Interim account-entry pages until the authentication phases exist                       |
| `/app`, `/app/leads`, `/app/clients`, `/app/onboarding`, `/app/tasks`, `/app/follow-ups`, `/app/team`, `/app/settings` | Firm Workspace shell (moved under `/app`)                                               |
| `*`                                                                                                                    | Not-found page                                                                          |

- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + shadcn/ui primitives in `src/components/ui`.
  The public site and the app share the same FirmFlow design tokens (navy `#031029`, blue
  `#164BFF`, canvas `#F7F9FC`, state families).
- **UI conventions:** `PageHeader` for every app page; `SectionHeading` / `SectionContainer` /
  `PageContainer` for public sections; `EmptyState` / `ErrorState` / `PermissionState` /
  `LoadingState` / `PageSkeleton` for all async states; `FormField` for labelled inputs;
  `DataTable` for bounded tables with loading/error/empty states; `ConfirmDialog` for destructive
  confirmations; toasts via `sonner` (`AppProviders`); status always pairs colour with text
  (`StatusBadge`). Product previews on the homepage are coded, clearly labelled illustrative
  mockups with synthetic data (`ProductPreviewFrame`).
- **Navigation:** Firm Workspace nav: Overview, Leads, Clients, Onboarding, Tasks, Follow-ups,
  Team, Settings (under `/app`). Automation is hidden until Phase 7; Documents is omitted while
  document upload is deferred. Public nav: Product, Solutions, Pricing, About, Sign In,
  Client Login, Explore Live Demo, Start Free Trial.

## Local emulator development (Contact form + protected enquiries inbox)

The public contact form and the protected `/app/enquiries` inbox are backed by Cloud Functions
(`functions/`, 2nd gen, Node 22) and Firestore:

- `submitContactEnquiry` — validates the contact form, applies a honeypot + basic per-IP rate
  limit, and stores the message in the server-only `contactMessages` collection. No email is sent.
- `listContactEnquiries` — requires Firebase Auth **and** a `platformAdmins/{uid}` document; returns
  bounded, newest-first pages for the `/app/enquiries` inbox.
- `firestore.rules` denies all direct client reads/writes (`contactMessages`, `platformAdmins`,
  `contactRateLimits` are Admin-SDK only).

Run everything locally against the Emulator Suite (no Blaze billing required):

```bash
npm run emulators          # Auth 9099, Firestore 8080, Functions 5001, UI http://127.0.0.1:4000
npm run emulators:export   # while running: snapshot Auth + Firestore to .firebase/emulator-data
npm run seed:emulator      # optional on a fresh emulator: synthetic admin/member users + sample enquiries
npm run dev                # .env.development.local sets VITE_USE_EMULATORS=true
```

**Your emulator data persists across restarts:**

- `npm run emulators` imports `.firebase/emulator-data` on startup (if it exists) and automatically
  exports there again on a clean shutdown (`Ctrl-C` once). On a brand-new machine with no export
  directory yet, it starts empty and creates the export when it stops.
- While the emulator is running, `npm run emulators:export` takes a manual snapshot of Auth users
  and Firestore data without stopping the emulator. If a snapshot already exists, the CLI asks for
  confirmation before overwriting it; pass `-- --force` to skip that prompt.
- `.firebase/emulator-data` is git-ignored and contains your local emulator state — never delete
  or "clean" it. To start over deliberately, stop the emulator and move that directory aside first.

Seeded emulator credentials (synthetic, local-only):

- Platform admin: `admin@firmflow.test` / `FirmFlow-Demo-2026!`
- Non-admin user: `member@firmflow.test` / `FirmFlow-Demo-2026!`

**Phase 3 (local emulator):** `/register` creates an email/password account, sends Firebase Auth
email verification, and creates a minimal `users/{uid}` profile through the callable Functions.
Unverified users are sent to `/verify-email`; verified users sign in at `/login` and land on `/app`
(setup screen if they have no firm yet, otherwise Overview). Users create a firm (becoming owner),
invite members via one-time copyable links (`/accept-invite?token=…`, 7-day expiry, no email sent),
switch between firms from the top bar, and manage members/roles on the Team page. Settings provides
role-aware Firm profile (name, timezone, regional format), Contact details (business email, phone,
website, address), Account & security (display name, email verification, password reset, sign out
all sessions), Team & access summary, owner/admin Recent administrative activity, and Danger zone
(non-owner leave firm; owner transfer link). The desktop workspace sidebar stays sticky to the
viewport while content scrolls. All `/app/*` routes require verified authentication;
`/app/enquiries` remains platform-admin only (admins see the full Contact enquiries inbox on
Overview and on `/app` even before they create a firm).

Run the isolated emulator tenancy suite (no dependency on a running emulator; never touches your
emulator data):

```bash
npm run test:emulator
```

It verifies rules isolation between two synthetic firms, role permissions, invitation security,
suspended/removed member revocation, cross-firm callable denial, ownership transfer, and audit
events. See `docs/DATA_MODEL.md` for the tenancy model/role matrix and production deploy runbook.

**Phase 4 — Leads (local emulator):** `/app/leads` provides a bounded, firm-scoped lead
pipeline with stage summary counts, follow-up focus views (overdue, due today, no next
action), search, status/owner/source filters and cursor pagination. `/app/leads/:leadId`
shows contact details, validated status transitions (closed statuses are terminal; lost/
disqualified require a reason), next-action date/time in the firm timezone, owner
assignment, notes, and paginated activity history. Creating/editing checks firm-scoped
duplicates (normalized email, phone, name + company) and requires either opening an
existing lead or explicit acknowledgement before saving — no automatic merge. Owner/Admin/
Manager manage all leads; Staff can view all firm leads, edit/status-update only assigned
leads, add notes there, and create leads auto-assigned to themselves.

**Phase 5 — Clients & Onboarding (local emulator):** qualified, proposal, or won leads can be
converted to clients from the lead detail page. Conversion is an atomic, idempotent server
transaction that creates exactly one client, snapshots the selected firm-approved onboarding
template into separate step documents, links the source lead, and preserves lead history.
`/app/clients` lists client records with search/status/relationship-owner filters and cursor
pagination; `/app/clients/:clientId` shows client details, the onboarding checklist (assignment,
due dates, blockers, waivers, pause/resume/cancel with recorded reasons), linked source lead,
read-only Phase 6 task/follow-up sections, and activity history. `/app/onboarding` lists
onboarding instances and provides owner/admin template management (1–20 steps, at least one
required, archive/restore, no hard delete). Required steps gate completion: onboarding completes
and the client becomes active only when every required step is completed or explicitly waived.

**Client Portal (local emulator + Storage emulator):** firms invite clients from Client Detail
through one-time copyable links (`/client/accept-invite?token=…`, 7-day expiry), with separate
client login at `/client/login` and a client-facing `/client` workspace. Clients only see
explicitly shared onboarding steps, document requests, deadlines, and their own uploaded files;
they never see internal notes, leads, team, or other clients. Onboarding templates and existing
steps can mark steps visible to clients and optionally require a client response; client
submissions do not auto-complete internal onboarding (firm staff still verify/complete steps).
Firm staff can create document requests, review uploads (accept or needs attention), and download
files. Uploads use private Cloud Storage paths with Storage rules scoped to active firm membership
or the matching portal grant, 5 MB size limit, and restricted file types. `npm run emulators` now
includes the Storage emulator on port 9199; restart the emulator to load the new portal Functions
and Storage rules.

**Production bootstrap (requires Blaze + approval):** enable Email/Password in Firebase Auth,
deploy Functions + Firestore rules/indexes, create the admin user and `platformAdmins/{uid}`
document. Staging on Vercel remains frontend-only, so Phase 3 works on the local emulator until
the production backend is deployed.

## Deploying to Firebase Hosting

Hosting is configured in `firebase.json` (SPA rewrites to `/index.html`, immutable caching for
`/assets/**`, no-cache + security headers for HTML) and targets the production project through the
explicit `production` alias in `.firebaserc`.

```bash
npm run build
firebase deploy --only hosting -P production
# rollback to the previous Hosting release:
firebase hosting:rollback -P production
```

Live URL: https://firmflow-c21a0.web.app — only Hosting is deployed; Firestore rules, indexes,
Functions, and Storage must be deployed separately in their own phases with approval.
Builds read the public Firebase config from the local git-ignored `.env.local`.

## Testing conventions

- Vitest runs in `jsdom` with Testing Library; setup lives in `src/test/setup.ts`.
- `renderApp(path)` mounts the real route table with a memory router; `renderWithProviders(ui)`
  wraps single components.
- **Synthetic fixtures only** (`src/test/fixtures/synthetic.ts`): invented names, `*.example.invalid`
  emails, clearly labelled. Never use real customer, prospect, or client data in tests or fixtures.

## Documentation

Product/engineering docs live in the local-only, git-ignored `docs/` folder and are never pushed
to the remote. Tracked setup information belongs in this README.

The `npm run test:emulator` script builds no data in your working emulator: it starts a throwaway
demo-project Emulator Suite on random free ports and imports no snapshot.
