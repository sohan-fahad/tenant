# Tenet — SaaS auth & RBAC starter

A production-shaped, multi-tenant SaaS foundation for **SvelteKit on Cloudflare Workers**.
It ships the parts every SaaS re-implements — authentication, organizations, invitations,
and role-based access control — so you can clone it and start on your actual product.

- **Authentication** — email + password with verification, password reset, and Google
  OAuth (via [Better Auth](https://better-auth.com)).
- **Organizations** — each user works inside an organization; the app is scoped to the
  organization slug (`/acme`, `/acme/members`, …). Users can belong to many and switch
  between them.
- **Invitations** — invite teammates by email, assign a role, resend or revoke.
- **RBAC** — create roles and permissions per organization and assign them; every product
  API is guarded by `resource:action` permission checks.
- **Transactional email** — verification, reset, and invite mail through Cloudflare Email
  Sending, delivered off a background queue.
- **Storage** — organization logos and avatars on R2.

Everything runs on one Cloudflare Worker: SvelteKit for the UI, plus a
[Hono](https://hono.dev) + [`@wilt/core`](https://www.npmjs.com/package/@wilt/core)
(NestJS-style DI) API mounted in-process at `/api`, and Drizzle ORM on D1.

## Stack

TypeScript 6 (strict) · SvelteKit 2 + Svelte 5 runes · Tailwind CSS 4 · Bits UI 2 +
Lucide · RxJS 7 · sveltekit-superforms 2 + Zod 4 · Hono 4 + `@wilt/core` · Drizzle ORM on
Cloudflare D1 · Better Auth (email/password, Google, organization plugin) · Cloudflare
Email Sending · R2 · Vite 8 · Vitest 4 · pnpm.

## Quick start

Prerequisites: Node 20+, pnpm, a Cloudflare account, and `wrangler` (bundled).

```sh
pnpm install

# 1. Create your local config from the template and fill in the values.
cp wrangler.example.jsonc wrangler.jsonc

# 2. Create a D1 database and paste the returned id into wrangler.jsonc (database_id).
npx wrangler d1 create tenet-db

# 3. Generate the Cloudflare binding types.
pnpm cf-typegen

# 4. Generate + apply the database migrations to your local D1.
pnpm db:gen
pnpm db:migrate

# 5. Run it.
pnpm dev            # http://localhost:5173
```

`pnpm dev` runs Vite with the Wrangler platform proxy, so D1 and R2 are available. The
background queue consumer only runs under `pnpm wrangler:dev` (or when deployed), so use
that if you want verification / invite email to actually send in development.

Sign up at `/signup`. Email verification is on by default — the verification link is sent
through Cloudflare Email Sending, so configure email (below) or check the queue logs for
the link during local development.

### Configuration

Secrets and account-specific values live in `wrangler.jsonc` (gitignored). Fill in:

| Key                                         | What it is                                                                |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| `d1_databases[].database_id`                | Your D1 database id (`npx wrangler d1 create`).                           |
| `BETTER_AUTH_SECRET`                        | Random 32-byte string — `openssl rand -base64 32`.                        |
| `BETTER_AUTH_URL`                           | The app's base URL (`http://localhost:5173` in dev).                      |
| `EMAIL_FROM` / `EMAIL_FROM_NAME`            | Transactional sender. The domain must be onboarded (see below).           |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional. Empty → the Google button is hidden.                            |
| `R2_BASE_URL`                               | Public base URL for R2 assets (empty → falls back to the request origin). |
| `GITHUB_URL`                                | Optional. Shown as the "GitHub" link on the landing page.                 |

For production, set the sensitive ones as Wrangler secrets instead of committing them:

```sh
npx wrangler secret put BETTER_AUTH_SECRET --env production
npx wrangler secret put GOOGLE_CLIENT_SECRET --env production
```

**Email:** the `EMAIL_FROM` domain must be onboarded with Cloudflare Email Sending:
`npx wrangler email sending enable yourdomain.com`. **Google OAuth** redirect URL:
`{BETTER_AUTH_URL}/api/auth/callback/google`.

## Routing

The public and authenticated areas are split into route groups:

- `/` — public landing page.
- `/(auth)` — `login`, `signup`, `verify-email`, `forgot-password`, `reset-password`.
- `/organization` — the authenticated entry point. If you belong to a workspace it bounces
  you into it; if you have none, it shows the create-your-first-organization flow.
- `/[slug]` — a workspace, scoped to its organization slug: the overview, plus
  `/[slug]/members`, `/[slug]/roles`, and `/[slug]/settings`. Visiting a slug you belong to
  activates it; visiting one you don't returns you to `/organization`.

After sign-in a user lands on `/organization`, which resolves to their active workspace.

API docs are served at `/api/ui` (Swagger UI), `/api/doc` (OpenAPI JSON), and `/api/health`.

## Project structure

```
src/
├── routes/                     # thin SvelteKit route shells (no logic)
│   ├── (auth)/                 # login / signup / verify / reset
│   └── (app)/
│       ├── organization/       # create / resolve the caller's workspace
│       └── [slug]/             # the workspace shell: overview, members, roles, settings
├── lib/
│   ├── pages/<feature>-page/   # page component + RxJS ViewModel + components
│   ├── components/             # UI primitives (shadcn-svelte) + app-shell components
│   ├── services/apis/          # typed HTTP clients, one per resource
│   ├── schemas/                # Zod form schemas (superforms)
│   ├── constants/              # routes, menu, app constants
│   └── server/
│       ├── api/                # Hono + @wilt/core modules, guards, Drizzle schemas
│       └── queue/              # background-task queue (transactional email today)
├── migrations/                 # Drizzle-generated D1 migrations
└── docs/                       # architecture, specs, business model
```

## Scripts

| Command                  | What it does                                              |
| ------------------------ | --------------------------------------------------------- |
| `pnpm dev`               | Vite dev server with the Wrangler platform proxy.         |
| `pnpm wrangler:dev`      | Build + run under Wrangler (includes the queue consumer). |
| `pnpm build`             | Production build.                                         |
| `pnpm check`             | `svelte-check` type check.                                |
| `pnpm lint`              | Prettier + ESLint.                                        |
| `pnpm test`              | Vitest.                                                   |
| `pnpm db:gen`            | Generate a Drizzle migration from the schema.             |
| `pnpm db:migrate`        | Apply migrations to local D1.                             |
| `pnpm cf-typegen`        | Regenerate `worker-configuration.d.ts` from wrangler.     |
| `pnpm deploy:production` | Build + `wrangler deploy --env production`.               |

## Deployment

```sh
npx wrangler d1 create tenet-db-prod          # paste the id into the production env
npx wrangler queues create tenet-tasks-prod
pnpm db:migrate:remote                        # apply migrations to the remote D1
pnpm deploy:production
```

The SvelteKit Cloudflare adapter emits a fetch-only Worker, so `pnpm build` runs
`scripts/wrap-cloudflare-worker.mjs` to add the queue (`queue`) handler to the bundle.

## Adding a feature

The `roles` and `members` slices (`src/lib/server/api/modules/app/{roles,members}` +
`src/lib/pages/{roles,members}-page`) are the canonical end-to-end reference — mirror their
structure. `examples/reference-module/` supplements them with a richer list/form UI
pattern. The full workflow lives in [`CLAUDE.md`](./CLAUDE.md), and
[`memory.md`](./memory.md) tracks the current shape of the app (modules, tables, endpoints,
routes).

This repository is also set up to be built and maintained with [Claude
Code](https://claude.com/claude-code): `CLAUDE.md` is the project constitution, `docs/`
holds the specs, and `.claude/` defines planner / implementer / reviewer agents and the
`/plan`, `/breakdown`, `/ship` commands. None of that is required to run the app — it's how
the starter itself is developed.

## License

MIT — see [LICENSE](./LICENSE).
