# Architecture & boundaries

Target stack and hard boundaries for every feature. The runnable root `item` slice is the
canonical end-to-end implementation. `examples/reference-module/` is a focused supplement
for richer list/form UI composition.

Product: **SaaS Auth Starter** (`docs/business-model.md`). Full implementation prompt:
`docs/prompts/saas-auth-starter.md`.

## Stack

TypeScript 6 (strict) · SvelteKit 2 + Svelte 5 runes · Tailwind CSS 4 · Bits UI 2 + Lucide
· RxJS 7 · sveltekit-superforms 2 + formsnap + Zod 4 · Hono 4 + `@wilt/core` (NestJS-style
DI) · Drizzle ORM on Cloudflare D1 (SQLite) · **better-auth** (email/password, Google,
organization plugin) · **Cloudflare Email Sending** (`send_email` binding) · R2 for files ·
dayjs · Vite 8 · Vitest 4 · pnpm. Deployed on **Cloudflare Workers** via
`@sveltejs/adapter-cloudflare`.

## Layers & boundaries

```
Route (thin shell)  ->  Page component + ViewModel (RxJS)  ->  Client API service (HttpClient)
                                                                     |
                                                                     v  (in-process, no network hop)
                                             Hono app @ /api  ->  Controller  ->  Service  ->  Drizzle / D1
```

- **Routes** (`src/routes/`) are thin shells — they render a page component and hold no
  logic. `(app)/` = authed app (verified email + session), `(auth)/` = login/signup/reset/
  verify, `/` = public landing.
- **Pages** (`src/lib/pages/<feature>-page/`) hold `<feature>-page.svelte`, a
  `<feature>.vm.ts` ViewModel when the page has server data, and `components/`.
- **ViewModels** own state via RxJS (`BehaviorSubject` + `state$` → `distinctUntilChanged`
  → `debounceTime(300)` → `switchMap(API call)` → `catchError`). VMs are module singletons;
  components subscribe in `onMount` and return a cleanup that unsubscribes. RxJS never
  appears inside `.svelte` files.
- **Backend** lives in `src/lib/server/api` (alias `@app/*`): a `@wilt/core` Hono API
  mounted in-process under `/api` by `hooks.server.ts` — no network hop. NestJS-style
  modules: `<feature>.{module,controller,service,dto}.ts`.
- **Database** — Drizzle on D1, request-scoped (`createDatabase(env.DB)`, never a
  singleton). One `*.schema.ts` per feature; all `relations()` in `relations.schema.ts` to
  keep the import graph acyclic. Migrations in `./migrations`. PKs are cuid2.
- **Auth** — better-auth instance is **request-scoped** (`createAuth(env, origin)`), same
  as D1. `/api/auth/*` is delegated to Better Auth. Organization plugin owns org / member /
  invitation rows; **RBAC** (roles, permissions, role_permissions, member.roleId) is our
  module. Session carries `activeOrganizationId`.
- **Email** — only `env.EMAIL.send()` (Cloudflare Email Sending). Helper under
  `src/lib/server/email/`. Used from Better Auth `sendVerificationEmail`,
  `sendResetPassword`, and `sendInvitationEmail`. No other mail provider.

## Tenancy & authorization

```
User  ──<  Member  >──  Organization
                 │
               Role  ──<  RolePermission  >──  Permission
```

- A user may belong to many organizations. API work runs against the **active** org.
- `users.role` as a global school enum is **forbidden**. Do not add `student` / `teacher`.
- Guards on org-scoped endpoints, in order:

  `@UseGuards(AuthGuard, OrgGuard, PermissionsGuard)` + `@RequirePermission('resource:action')`

- `AuthGuard` — session. `OrgGuard` — active org + membership. `PermissionsGuard` — the
  member’s role includes every listed slug (loaded once per request).
- Last-Owner and “cannot invite Owner” rules live in the service, not only the UI.

## State management

| Scope                          | Tool                                                    |
| ------------------------------ | ------------------------------------------------------- |
| List/filter page + server data | ViewModel (`vm.ts`) + RxJS                              |
| Global persistent state        | `BaseStore<T>` (optional `localStorage` via `cacheKey`) |
| Component-local state          | Svelte 5 runes (`$state`, `$derived`, `$effect`)        |
| Form state                     | sveltekit-superforms (`SPA: true`) + Zod schemas        |
| Auth / org session             | better-auth client (`useSession`, organization plugin)  |

## Conventions (non-negotiable)

- Controllers validate with `@ZodValidate(Dto)` / `@QueryValidate(Dto)`; services return
  `SuccessResponse` / `PaginatedResponse` and throw typed exceptions.
- Product APIs authorize with `@RequirePermission(...)`, not `@Roles('admin', ...)`.
- Internal paths come from `ROUTES` in `src/lib/constants/route.constant.ts`.
- `worker-configuration.d.ts` is generated & gitignored — never commit it (it inlines vars
  as string-literal types and would leak secrets).

## Bindings & env

| Binding / var                               | Role                                    |
| ------------------------------------------- | --------------------------------------- |
| `DB`                                        | D1                                      |
| `R2`                                        | File bucket                             |
| `ASSETS`                                    | Static assets                           |
| `EMAIL`                                     | Cloudflare Email Sending (`send_email`) |
| `EMAIL_FROM` / `EMAIL_FROM_NAME`            | Transactional From                      |
| `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL`    | Auth                                    |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth                            |
| `MODE` / `R2_BASE_URL`                      | App / CDN                               |

Google redirect: `{BETTER_AUTH_URL}/api/auth/callback/google`. Sending domain must be
onboarded (`wrangler email sending enable`).

## Deploy

Cloudflare Workers. `pnpm deploy:production` (build + wrap queue consumer +
`wrangler deploy --env production`). Envs live in `wrangler.jsonc`. No separate
cron Worker in v1.
