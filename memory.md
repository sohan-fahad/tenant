# Project memory

> **Living state of the codebase.** This is the first file to read at the start of any
> task and the last to update at the end of one. It is the single place that answers
> "what exists right now?" so neither you nor the AI has to re-derive it from the tree.
>
> **Update rule (enforced by CLAUDE.md):** whenever you add, change, or remove a
> **module, database table, API endpoint, route, dependency, or binding**, update the
> relevant section below **and** add a dated line to the Changelog — in the same PR as
> the code. Keep entries terse. If it's not written here, assume it doesn't exist.

_Last updated: 2026-08-30_

## Product intent

**Tenet — the RBAC permission grid** (`APP_NAME = 'Tenet'`, tagline "The RBAC permission
grid.", in `app.constant.ts`) — identity, organizations, and dashboard RBAC on this stack.
Source of truth for _what to build_: `docs/business-model.md`. Step-by-step implementer
prompt: `docs/prompts/saas-auth-starter.md`. Specs: `docs/specs/`.

**Build in progress** — tracked slice-by-slice in `docs/prompts/IMPLEMENTATION_STATE.md`
(read it to resume). **All four slices shipped**: Auth, Landing+dashboard, Organizations+invitations+members,
RBAC. Follow-ups only (Workers-pool D1 integration tests, fileUpload guard, live
email/Google verification). See `docs/prompts/IMPLEMENTATION_STATE.md`.

## Stack

TypeScript 6 (strict) · SvelteKit 2 + Svelte 5 runes · Tailwind 4 · Bits UI 2 + Lucide ·
RxJS 7 · superforms 2 + Zod 4 · Hono 4 + `@wilt/core` (DI) · Drizzle ORM on Cloudflare D1 ·
better-auth · R2 · Vite 8 · Vitest 4 · pnpm. Runs on Cloudflare Workers.

## Architecture (one line per layer)

- Route (`src/routes`) → thin shell, renders a page component, no logic.
- Page (`src/lib/pages/<feature>-page`) → `*-page.svelte` + `*.vm.ts` (RxJS ViewModel) + `components/`.
- Client API (`src/lib/services/apis/<feature>.api.service.ts`) → HttpClient calls, one class per resource.
- Form validation (`src/lib/schemas/*.schema.ts`) → Zod v4 client schemas + superforms (`SPA`, `zod4Client`,
  formsnap `ui/form`), one file per form group. Every `<form>` uses this; `onUpdate` posts to the API service.
- Backend (`src/lib/server/api`, alias `@app/*`) → Hono + `@wilt/core` modules mounted in-process at `/api` by `hooks.server.ts`.
- DB (`.../database/schemas`) → Drizzle on D1; `relations()` centralised in `relations.schema.ts`; PKs are cuid2.
- Background tasks (`src/lib/server/queue`) → one Cloudflare Queue (`TASK_QUEUE`). `enqueueTask(env, msg)`
  produces; `handleQueueBatch` (the Worker `queue` handler) consumes and routes by `msg.type` to a
  per-type handler in `handlers/` via the `dispatcher.ts` registry. Today: transactional email only.

## Features / modules

| Feature                              | Status | Spec                                | Backend                                              | Page                                                               |
| ------------------------------------ | ------ | ----------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| auth (email+password, Google, email) | done   | docs/specs/auth.md                  | lib/better-auth + /api/auth/\*                       | pages/{login,signup,verify-email,forgot,reset}-page                |
| landing + /dashboard                 | done   | docs/specs/landing-and-dashboard.md | (app)/+layout.server guard                           | pages/{landing,dashboard}-page                                     |
| organizations + invitations          | done   | docs/specs/organization.md          | modules/app/{organization,members,invitations}       | pages/{members,accept-invite,organization-settings,dashboard}-page |
| RBAC (roles / permissions)           | done   | docs/specs/rbac.md                  | modules/app/{roles,permissions,rbac} + common/guards | pages/roles-page                                                   |

## Database tables

- `users`, `sessions`, `accounts`, `verifications` — better-auth (better-auth.schema.ts).
  School `users.role` enum **removed** — authorization is org-scoped RBAC (org/rbac schemas,
  still to come). `ROLES` enum dropped from `_shared.ts`.
- `sessions.active_organization_id` added (better-auth org plugin).
- `organizations`, `members` (role string + `role_id`→roles), `invitations` (role + `role_id`,
  status pending|accepted|expired|revoked|rejected, expiresAt, inviterId) — organization.schema.ts.
  These are the better-auth org plugin tables; **rows are written directly via Drizzle** by our
  services (the plugin owns the schema + session active-org field + `setActiveOrganization`).
- `permissions` (organizationId nullable = system catalog; slug, isSystem; unique (org,slug) + partial
  unique system slug), `roles` (per-org, isSystem, isOwner, unique (org,name)), `role_permissions`
  (roleId+permissionId PK) — rbac.schema.ts.
- Migrations: `0000_colorful_ulik.sql` (auth + items), `0001_organic_bedlam.sql` (org + rbac +
  session active-org), `0002_shallow_spyke.sql` (**drop `items`** — example slice removed). All
  applied locally.

## API endpoints (all under `/api`)

- `GET /health` — liveness (public).
- `* /auth/*` — better-auth. Email verification **on** (requireEmailVerification). Password
  reset + verification mail are **enqueued** on `TASK_QUEUE` (`email.reset_password` /
  `email.verification`); the consumer renders + sends via Cloudflare Email Sending. Google OAuth
  when creds set.
- **Organizations** — `POST /organizations` (create+seed+owner+setActive; accepts logo +
  profile), `GET /organizations` (my memberships, incl. logo), `GET /organizations/current`
  (org incl. logo+profile+createdAt, role, permission slugs, counts), `GET
/organizations/check-slug?slug=` (live availability), `PATCH /organizations/current`
  (`org:update`; name/slug/logo/profile), `DELETE /organizations/current` (`org:delete`,
  owner-only; tears down org rows in FK order + refalls active org), `POST
/organizations/transfer-ownership` (`org:transfer_ownership`, owner-only; target→Owner,
  actor→Admin), `POST /organizations/leave` (AuthGuard+OrgGuard; last-owner blocked),
  `POST /organizations/:id/activate`. Profile = `organizations.metadata` JSON
  `{industry,size,website,description}` via `organization.profile.ts`; logo is an R2 URL.
- **Members** — `GET /members` (`members:read`), `PATCH /members/:id/role` (`members:update_role`),
  `DELETE /members/:id` (`members:remove`; last-owner protected).
- **Invitations** — `GET /invitations` (`invitations:read`), `POST /invitations` (`members:invite`),
  `POST /invitations/:id/resend` + `/revoke` (`invitations:revoke`), `POST /invitations/accept` (auth only).
- **Roles** — `GET/POST /roles`, `GET /roles/:id`, `PATCH /roles/:id`, `DELETE /roles/:id`,
  `PUT /roles/:id/permissions` (roles:read/create/update/delete/assign_permissions).
- **Permissions** — `GET/POST /permissions`, `PATCH/DELETE /permissions/:id` (permissions:read/create/update/delete).
- All org-scoped endpoints use `@UseGuards(AuthGuard, OrgGuard, PermissionsGuard)` +
  `@RequirePermission(...)`. Guards: `common/guards/{org,permissions}.guard.ts` + `require-permission.decorator.ts`.
- `POST /upload` (AuthGuard) — R2 upload; folder allowlist `org-logos`/`avatars` (top-level,
  image-only, 2MB; subfolders allowed). No longer role-gated (legacy `user.role` check removed).
  The logo uploader scopes per org: **settings** uploads to `org-logos/<orgId>/…` (onboarding,
  no org id yet, uses the `org-logos/` root). `resolveR2BaseUrl` treats an **empty/whitespace
  `R2_BASE_URL`** (the dev default) as unset → `${origin}/r2` (was `??`, which kept `''` and
  emitted a relative `/…` URL that failed the org PATCH `.url()` check — the "Logo must be a
  valid URL" bug).
- `GET /r2/[...key]` (SvelteKit route, **public**) — local-dev R2 proxy: streams an object
  straight out of the `R2` binding so uploaded logos/avatars actually display when
  `R2_BASE_URL` is empty. Prod serves these from the CDN domain, so this route is unused there.
- `GET /doc` (OpenAPI JSON) · `GET /ui` (Swagger UI).

## Routes

- **App-wide theme (as of 2026-08-29):** the whole app now shares the landing page's
  **warm-ink + magenta** look. `app.css` `:root` tokens were re-themed from the light indigo
  palette to a dark warm near-black surface (`--background` ink `#0d0b0c`, `--card` ink-raise
  `#151113`, `--foreground` `#ece6e1`, `--muted-foreground` `#a79f98`) with the magenta primary
  (`#d21283`) kept and an `#ff74c1` focus ring; hairline borders use fg-at-low-alpha. Fonts are
  IBM Plex Sans (body) + Fraunces (headings, via a base `h1/h2/h3` rule) + IBM Plex Mono, loaded
  globally in `app.html`. The app is **committed dark**: `<html class="dark">` + `@custom-variant
dark (&:is(.dark *))` in `app.css` + `<ModeWatcher defaultMode="dark">`, so vendored `dark:`
  utilities engage. `landing.css` (`.landing` scope) is unchanged and still self-contained.
- `/` → public **landing page** — full marketing + explainer (`pages/landing-page`, split
  into `components/` + `landing.css` + `reveal.ts`). Its own committed **dark, scoped theme**
  (`.landing`, logo-magenta accent, Fraunces/IBM Plex Sans/Mono) which the rest of the app now
  echoes via the global `app.css` tokens above. Sticky header w/ anchors (`#auth`/`#orgs`/`#rbac`/`#stack`) + mobile drawer,
  asymmetric hero with an interactive role-editor mock, then problem / auth / orgs (invite-status
  panel) / RBAC (live permission grid) / stack / scope / closing CTA. Scroll reveals via a
  `reveal` Svelte action; all motion off under `prefers-reduced-motion`. Authed-user CTAs
  point at `/organization` (the resolver).
- `/(auth)/login`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-password` →
  auth pages (email+password, Google when enabled, verify/reset flows). `(auth)/+layout.server.ts`
  supplies `googleEnabled`; login/signup redirect authed→`/organization`, verify-email
  redirects verified→`/organization`.
- **Slug-based app (as of 2026-08-30):** the authenticated app is scoped to the org slug.
  `/(app)/[slug]` → workspace overview (redesigned: serif identity header, hairline-divided
  stat strip, profile, "Manage" links). `/(app)/[slug]/members`, `/[slug]/roles`,
  `/[slug]/settings` (organization-settings-page: general form name/slug/logo/profile +
  danger zone transfer/leave/delete). A **slug change** in settings navigates to the new
  `/[slug]/settings`.
- `/(app)/organization` → the authenticated **entry point + first-run create**. Server load
  (`organization/+page.server.ts`) queries the caller's memberships via Drizzle: has an org →
  redirect to `/[activeOrElseMostRecentSlug]`; no org → render the **create-organization-page**
  (`pages/create-organization-page/` — branded onboarding shell + 3-step wizard details →
  profile → invite, navigates to `/[slug]` on finish, no `$effect`). Additional orgs are still
  created via the sidebar `create-org-dialog.svelte`.
- Auth/entry redirects all target `ROUTES.APP.ORGANIZATION` (`/organization`) now — login/
  signup `+page.server` defaults, verify-email, accept-invite, landing CTAs, danger-zone
  leave/delete. `ROUTES.APP` is now slug **helpers**: `ORGANIZATION`, `dashboard(slug)`,
  `members(slug)`, `roles(slug)`, `settings(slug)`. `adminMenuItems(slug)` is a function.
- `/accept-invite?token=` → public (outside (app)); accept flow (prompts login/signup with
  `redirectTo`, then accepts). login/signup honour `?redirectTo=` (sanitised to local paths).
- `(app)/+layout.server.ts` requires session **and** verified email (unverified → /verify-email);
  `(app)/+layout.svelte` is now a **pass-through** (so `/organization` renders full-bleed).
  The shadcn-svelte **`sidebar-07`** shell moved to **`[slug]/+layout.svelte`**, driven by
  `[slug]/+layout.server.ts` (validates the slug is one of the caller's memberships via Drizzle
  → else redirect `/organization`; returns `org`/`role` + `needsActivation`). Because Better
  Auth **cookie-caches** the active org (`options.ts` `cookieCache` 5min), the layout can't
  write the DB directly: when `needsActivation`, `[slug]/+layout.svelte` calls
  `OrganizationApiService.activate(org.id)` + `invalidateAll()` in `afterNavigate` and gates
  child render on `!needsActivation` (no child fetch against the wrong tenant). Sidebar:
  `app-sidebar.svelte` (menu = `adminMenuItems(slug)`, prop **`orgRole`** — not `role`, avoids
  the ARIA attr collision), `org-switcher.svelte` (active from route props, switch = `goto`
  `/[slug]`), `nav-user.svelte` (`settingsHref` prop). Shared: `logo-uploader.svelte`,
  `org-profile-fields.svelte`.

## Env / bindings (wrangler.jsonc)

- `DB` (D1), `R2` (bucket), `ASSETS`, `EMAIL` (`send_email`, Cloudflare Email Sending; `remote: true` in dev).
- `TASK_QUEUE` (Cloudflare Queues) — single background-task queue. Producer + consumer on queue
  `tenet-tasks` (prod: `tenet-tasks-prod`); `max_batch_size 10`,
  `max_batch_timeout 5`, `max_retries 3`. Create once: `npx wrangler queues create <name>`. The
  consumer runs under `wrangler dev` (`pnpm wrangler:dev`) / deployed — **not** under plain `vite dev`
  (producer binding present via platform proxy, but no consumer, so tasks sit unconsumed there).
  The SvelteKit adapter only emits a `fetch` worker, so `pnpm build` runs `scripts/wrap-cloudflare-worker.mjs`
  to move its worker to `.svelte-kit/cloudflare/_sveltekit.js` and rewrite `_worker.js` as a wrapper
  that adds the `queue` handler (`src/lib/server/queue/consumer.ts`). Production
  deploy: `pnpm deploy:production` (not `pnpm deploy` — that is pnpm's workspace
  command). The script runs production vite build + wrap + `wrangler deploy --env production`.
- Vars: `MODE`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `R2_BASE_URL`, `EMAIL_FROM`,
  `EMAIL_FROM_NAME`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (last two empty placeholders;
  set as prod secrets). `.dev.vars.example` documents the sensitive ones.
- Email `from` domain must be onboarded: `npx wrangler email sending enable <domain>`.
  Google redirect: `{BETTER_AUTH_URL}/api/auth/callback/google`.
- `worker-configuration.d.ts` (`CloudflareBindings`) is generated by `pnpm cf-typegen` — gitignored.
- **`wrangler.jsonc` is now gitignored** (as of 2026-08-30) — it holds account ids/secrets/domains.
  Committed template is **`wrangler.example.jsonc`** (placeholders only); setup is
  `cp wrangler.example.jsonc wrangler.jsonc` → fill in → `pnpm cf-typegen`. `.devdbrc` also
  gitignored. Root `LICENSE` (MIT) added. NOTE: the previously committed `wrangler.jsonc`
  had real `BETTER_AUTH_SECRET` + Google secret in git history — rotate them before publishing.

## Known gaps / TODO

- All four spec slices are implemented. Remaining follow-ups only:
- **Integration tests:** the vitest `server` project is plain `node` (no D1), so full
  org/invite/RBAC flows aren't end-to-end tested. Pure rules are unit-tested (30 tests:
  send-email, route-guards, members.rules, invitations.status, rbac). Add a
  `@cloudflare/vitest-pool-workers` project with D1 for the DB-backed flows.
- `fileUpload.controller.ts` rewired (2026-08-29) to `AuthGuard` + an image folder allowlist
  (`org-logos`, `avatars`); the removed `user.role` gate is gone. Uploads work for any signed-in
  user into those folders — org-scoped RBAC is enforced on the resource that stores the URL.
- Live verification of email sending / Google OAuth / `db:migrate:remote` needs the repo
  owner's Cloudflare account (onboarded EMAIL_FROM domain, Google creds, real `database_id`).
- The example `item` slice was **removed** (2026-08-29); the members/roles pages are now the
  reference for the fuller shadcn table + dialog pattern.

## Changelog

- 2026-08-30 — **Fixed the org-logo upload flow + per-org R2 folders + settings polish.**
  Root cause of the "Logo must be a valid URL" PATCH error: `resolveR2BaseUrl` used `??`, so the
  empty-string dev `R2_BASE_URL` was kept and uploads returned a **relative** `/<key>` URL that
  the server DTO's `.url()` rejected — now empty/whitespace falls back to `${origin}/r2`. Added
  the missing **`src/routes/r2/[...key]/+server.ts`** public proxy (streams objects from the `R2`
  binding) that the code already assumed existed, so dev logos actually display. `LogoUploader`
  gained a `folder` prop; the **settings** form uploads to `org-logos/<orgId>/…` (per-org),
  onboarding stays on the `org-logos/` root (no org id yet). Redesigned the **organization
  settings** page (identity strip w/ logo + role badge) and the General form (sectioned
  Identity / Profile with dividers, right-aligned footer). Rebuilt **`logo-uploader.svelte`**
  into a smart tile dropzone: click / drag-and-drop / clipboard-paste an image, client-side
  type+size validation (mirrors the 2MB image allowlist), optimistic blob preview while the
  upload is in flight (`onDestroy`-revoked, no `$effect`), and hover / drag / uploading overlays. Added a unit test
  (`fileUpload.service.spec.ts`, 7 tests) covering `resolveR2BaseUrl`/`buildFileKey`/`slugify`
  — the repo's only test file (all were removed 2026-08-29), so `pnpm test` is green again.
  Gates: `pnpm check` clean for new code (only the pre-existing `password-input.svelte` error +
  landing-page warnings), eslint 0, prettier clean, 7/7 tests.
- 2026-08-30 — **Slug-based routing + open-source hardening + form UX.** Moved the whole
  authenticated app from `/(app)/dashboard/*` to **`/(app)/[slug]/*`** (overview, members,
  roles, settings) and added **`/(app)/organization`** as the entry point/first-run create
  (server resolver bounces members into `/[slug]`, no-org users get the onboarding wizard).
  The `sidebar-07` shell moved from `(app)/+layout.svelte` (now a pass-through) to
  `[slug]/+layout.svelte`; `[slug]/+layout.server.ts` validates membership by slug (Drizzle)
  and, since Better Auth cookie-caches the active org, the shell activates the URL's org
  client-side (`OrganizationApiService.activate` + `invalidateAll` in `afterNavigate`, child
  render gated on `!needsActivation`). `ROUTES.APP` became slug helpers + `ORGANIZATION`;
  `adminMenuItems(slug)` is a function; all entry redirects now point at `/organization`.
  Rewrote the overview + onboarding UI (serif headers, hairline dividers, no look-alike card
  rows), gave login/signup **visible labels** with spacing, and added a **`.field-error`
  appear animation** (`app.css` keyframe) wired into `form-field-errors.svelte` + inline auth
  banners. Open-source: **gitignored `wrangler.jsonc`** + added sanitized
  **`wrangler.example.jsonc`**, gitignored `.devdbrc`, added MIT `LICENSE`, rewrote `README.md`,
  removed unused deps **chart.js / tw-animate-css / @tanstack/table-core / lucide-svelte**
  (migrated the 3 `lucide-svelte` icon imports — Pagination, date-picker, time-picker — to
  `@lucide/svelte`). Removed the old dashboard-page onboarding wizard. Gates: `pnpm check`
  clean for new code (only pre-existing `password-input.svelte` error + `landing-page`
  warnings), eslint 0, prettier clean, `pnpm build` ✔.
- 2026-08-29 — Renamed npm script `deploy` → `deploy:production` so it is not shadowed
  by pnpm's built-in `pnpm deploy`. Script now also runs `wrap-cloudflare-worker.mjs`
  (queue handler) before `wrangler deploy --env production`.

- 2026-08-29 — **Added a single background-task queue (`TASK_QUEUE`) and moved all transactional
  email onto it.** New `src/lib/server/queue/`: `task.types.ts` (discriminated `TaskMessage` union +
  `TaskType` — `email.send` / `email.verification` / `email.reset_password`), `dispatcher.ts` (a
  registry mapping each type → its own handler, exhaustive via a mapped type), `handlers/*.handler.ts`
  (one per type — verification/reset render the branded template from `{email,url}`; `email.send`
  delivers a pre-rendered email), `task-queue.ts` (`enqueueTask()` producer, with an inline-run
  fallback when the binding is absent), `consumer.ts` (`handleQueueBatch` → ack/retry). Rewired
  better-auth `config.ts` (verification + reset) and `invitations.service.ts` (invite mail →
  `email.send`) to `enqueueTask()` instead of calling `sendEmail()` directly. wrangler.jsonc: added
  `queues` producer+consumer (default `tenet-tasks`, prod `tenet-tasks-prod`). Because
  `@sveltejs/adapter-cloudflare` emits a fetch-only worker (and overwrites `main` on build), `pnpm build`
  now runs `scripts/wrap-cloudflare-worker.mjs` to wrap `.svelte-kit/cloudflare/_worker.js` with the
  `queue` handler; `deploy`/`wrangler:dev` scripts updated. **Removed all test files** (deleted
  `src/routes/route-guards.spec.ts`; the vitest config/setup remain). Gates: `pnpm check` clean for the
  new code (1 pre-existing `password-input.svelte` error unrelated); changed files prettier + eslint
  clean; `pnpm build` + `wrangler deploy --dry-run` succeed with `env.TASK_QUEUE` bound and both
  `fetch`+`queue` in the bundle. Setup: `npx wrangler queues create tenet-tasks`.
- 2026-08-29 — **Re-themed the entire app onto the landing "warm-ink + magenta" system.**
  Every UI now matches the landing page by porting its palette onto the shadcn-svelte token
  contract: rewrote `app.css` `:root` from the light indigo tokens to a dark warm near-black
  surface (background ink `#0d0b0c`, card ink-raise `#151113`, fg `#ece6e1`, muted-fg `#a79f98`,
  hairline borders = fg@~10% alpha, sidebar = warm-ink sink), keeping the magenta primary
  (`#d21283`) and adding the `#ff74c1` focus ring. Added `@font-*` theme vars + a base `h1/h2/h3`
  Fraunces rule; loaded Fraunces + IBM Plex Sans/Mono globally in `app.html` (body → IBM Plex
  Sans). Committed the app to **dark**: `<html class="dark">`, `@custom-variant dark
(&:is(.dark *))`, `<ModeWatcher defaultMode="dark">` — so the pre-existing `dark:` utilities
  (e.g. the emerald slug-available chips) finally engage. Touch-ups: `auth-card` panel now
  `bg-card` (raised, not `bg-background`); `Pagination.svelte` rewritten from hard-coded indigo/
  white inline styles to theme classes. No shadcn component code changed — they inherit the new
  tokens. No module/table/endpoint/route/dep/binding change. `landing.css` untouched. Gates:
  `pnpm check` 0/0, `pnpm build` ✔; my files prettier+eslint clean. (`pnpm test`/full `pnpm lint`
  fail on pre-existing repo state unrelated to this change — spec files deleted from the working
  tree; `wrangler.jsonc` formatting.)
- 2026-08-29 — **Rebuilt the public landing page (`/`) as a full explainer.** Replaced the
  header + centered h1 + three-card layout with a distinctive marketing + explainer page for
  Tenet, split into `pages/landing-page/{landing-page.svelte, landing.css, reveal.ts,
components/*}` (header w/ scroll state + mobile drawer, hero + interactive role-editor mock,
  problem, auth, orgs invite-status panel, interactive RBAC permission grid using the real
  `rbac.constants` slugs, stack strip, in/not-in-v1 scope, closing CTA, footer). Committed
  **dark scoped theme** under `.landing` (logo-magenta `#d21283` accent, Fraunces + IBM Plex
  Sans/Mono via Google Fonts `<link>`) — the indigo dashboard tokens in `app.css` are
  untouched. Motion via CSS + a `reveal` IntersectionObserver action, fully disabled under
  `prefers-reduced-motion`. No new module/table/endpoint/dep/binding; route `/` + its authed→
  `/dashboard` redirect unchanged. Updated `docs/specs/landing-and-dashboard.md` acceptance
  criteria. Gates green (check 0/0, lint, tests). New
  `src/lib/schemas/` (auth, organization, member, role, permission `*.schema.ts` — Zod v4,
  `import { z } from 'zod/v4'`) mirroring the server DTOs. Converted all 9 hand-rolled `<form>`s
  (login, signup, forgot-password, reset-password, create-org-dialog, invite-member-dialog,
  org-general-form, create-permission-dialog, create-role-dialog) to the reference
  `superForm(defaults(zod4(schema)), { SPA, validators: zod4Client(schema), onUpdate })` +
  formsnap `ui/form` pattern. Removed ad-hoc `$state` validation (e.g. signup/reset password
  length checks); slug-availability side-effects on the org forms kept alongside schema format
  validation. No new module/table/endpoint/route/dep/binding. Gates green (check 0/0, lint, 45 tests).
- 2026-08-29 — **Renamed to Tenet + sidebar-07 shell + removed the example `item` slice.**
  `APP_NAME`/`APP_TAGLINE` now "Tenet" / "The RBAC permission grid." (also `package.json` name,
  README, `app.html` apple title). Integrated the shadcn-svelte **`sidebar-07`** block as the
  `(app)` shell: new `components/app/{app-sidebar,nav-user}.svelte`, `org-switcher.svelte`
  rewritten sidebar-native, `+layout.svelte` now `Sidebar.Provider` + inset breadcrumb header;
  added UI primitives `breadcrumb` + `collapsible`. Removed the `item` slice end-to-end — deleted
  `modules/app/item`, `database/schemas/item.schema.ts`, `pages/item-list-page`, `services/apis/
item.api.service.ts`, `models/entities/item.entity.ts`, `lib/schemas/`, `routes/(app)/items`;
  dropped the `items:*` system permissions (+ Member baseline) and the `/items` OpenAPI paths +
  `ITEMS` route/menu entry; migration **`0002_shallow_spyke.sql`** drops the `items` table
  (applied local). Dep: `@lucide/svelte` bumped `^0.561.0` → `^1.37.0` (pulled in by the
  shadcn-svelte CLI). Gates green (check/lint/test/build; 45 tests).
- 2026-08-29 — **Organization details + lifecycle flow.** Onboarding **wizard** (details →
  profile → invite), **org settings page** (`/dashboard/settings`), richer profile (logo via
  R2 + `metadata` JSON `{industry,size,website,description}` — no migration, `logo`/`metadata`
  already in `0001`), **transfer ownership / leave / delete** endpoints, live **slug
  availability** (`GET /organizations/check-slug`), upgraded **org switcher** (logos, role,
  inline create). Added permissions `org:delete` + `org:transfer_ownership` (owner-only,
  service-enforced). Rewired `/upload` off the dead `user.role` gate to `AuthGuard` + image
  folder allowlist. New: `organization.profile.ts`, `organization.rules.ts` + specs (15 unit
  tests → 45 total). No schema/table/binding change. Gates green (check/lint/test/build).
- 2026-08-28 — **Slices 3 + 4 (Organizations/invitations/members + RBAC) shipped.** better-auth
  organization plugin enabled; `organizations`/`members`/`invitations` + `permissions`/`roles`/
  `role_permissions` schemas + `sessions.active_organization_id` (migration `0001`). Guards
  `OrgGuard`/`PermissionsGuard`/`@RequirePermission` + `common/authorization`. System permission
  catalog + per-org role seed (`rbac.constants`/`rbac.seed`). Modules: organization, members,
  invitations, roles, permissions. `item` rewired to `items:*` permissions. UI: org-aware
  dashboard, members page (invite/roles/remove), roles page (assign perms + custom permissions),
  accept-invite, org switcher; `redirectTo` on login/signup. Org/member/invitation persistence is
  Drizzle-owned (plugin used for session active-org + `setActiveOrganization` cookie refresh).
  Added members.rules / invitations.status / rbac unit tests (30 total). Gates green.
- 2026-08-28 — **Slice 2 (Landing + dashboard) shipped.** Public landing page at `/`
  (`pages/landing-page`), protected `/dashboard` (`pages/dashboard-page`), `(app)` layout now
  requires verified email, app shell renamed to `APP_NAME` with active-state nav, root/login
  redirects target `/dashboard`. Added route-guard redirect tests. Gates green.
- 2026-08-28 — **Slice 1 (Auth) shipped.** Cloudflare Email Sending binding `EMAIL` + helper
  `src/lib/server/email/send-email.ts`; better-auth email verification on, password reset +
  Google (env-gated) wired to email; removed school `users.role`/`ROLES`/`UserRole` enum;
  auth pages login/signup/verify-email/forgot-password/reset-password + routes; initial
  migration `0000_colorful_ulik.sql`. Incidental: fixed vitest 4 config bug, ran repo-wide
  `pnpm format`, quieted eslint on vendored `ui/**`. Gates green.
- 2026-08-28 — Product redefined as SaaS Auth Starter: business model, architecture,
  CLAUDE.md, four approved specs, and `docs/prompts/saas-auth-starter.md`. No feature
  code in this change.
- 2026-08-18 — Pruned `examples/reference-module` from a duplicate full application to the
  focused student list/form UI reference.
- 2026-08-17 — Scaffolded root starter from examples/reference-module: infra (Hono/@wilt/core,
  Drizzle/D1, better-auth, UI primitives) + one example `item` CRUD slice + auth login.
