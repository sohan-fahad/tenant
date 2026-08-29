# Product: SaaS Auth Starter

The build constitution. Claude Code reads this file on every run, so these rules apply
automatically instead of being re-typed into each prompt.

## Source of truth

- **Living state: `memory.md`** — the current shape of the app (modules, tables, endpoints,
  routes, env). **Read it first** on every task; **update it** at the end of any code change.
- Business model & scope: `docs/business-model.md`
- Architecture & boundaries: `docs/architecture.md`
- Full implementation prompt: `docs/prompts/saas-auth-starter.md`
- Feature specs (one file per epic): `docs/specs/<feature>.md`
- Code format: **mirror the existing code** — the **roles / members slices**
  (`modules/app/{roles,members}` + `pages/{roles,members}-page`) are the canonical
  end-to-end implementation. `examples/reference-module/` only supplements them with a
  richer list/form UI pattern. Copy their shape (structure, naming, error handling, DI,
  ViewModel pattern, test layout). _(The old `item` example slice was removed 2026-08-29.)_

## Stack (do not deviate without a spec)

TypeScript 6 (strict) · SvelteKit 2 + Svelte 5 runes · Tailwind CSS 4 · Bits UI 2 + Lucide
· RxJS 7 · sveltekit-superforms 2 + formsnap + Zod 4 · Hono 4 + `@wilt/core` (NestJS-style
DI) · Drizzle ORM on Cloudflare D1 · better-auth (email/password, Google, organization
plugin) · Cloudflare Email Sending · R2 · Vite 8 · Vitest 4 · pnpm.
Runs on **Cloudflare Workers**.

## Golden path for a new feature (mirror the roles / members slices)

1. **Spec first** — write `docs/specs/<feature>.md` from `docs/specs/_template.md`; get it
   approved before code.
2. **Backend** — `pnpm wilt generate module <feature>`, then fill
   `<feature>.{module,controller,service,dto}.ts` under `src/lib/server/api/modules/app/`,
   and register the module in `src/lib/server/api/app.module.ts`.
3. **Schema** — add `<feature>.schema.ts` under `.../database/schemas/`, export it from
   `schemas/index.ts`, put every `relations()` in `relations.schema.ts`. PKs are cuid2
   (`id()` + `auditCols()`). Then `pnpm db:gen` → `pnpm db:migrate`.
4. **Client API** — `src/lib/services/apis/<feature>.api.service.ts` (+ export from
   `apis/index.ts`); entity types in `src/lib/models/entities/`.
5. **Page** — `src/lib/pages/<feature>-page/` with `<feature>-page.svelte` +
   `<feature>.vm.ts` (RxJS ViewModel) + `components/`.
6. **Route** — a thin `src/routes/(app)/<feature>/+page.svelte`, plus `ROUTES` +
   `adminMenuItems` entries in `src/lib/constants/`.
7. **Tests** — Vitest. Nothing merges without green `pnpm check`, `pnpm lint`, `pnpm test`.
8. **Update `memory.md`** — record the new module/table/endpoints/routes and add a Changelog line.

## Hard rules

- Every feature starts as a spec in `docs/specs/` before any code.
- **Update `memory.md` in the same PR** whenever you add/change/remove a module, table,
  endpoint, route, dependency, or binding. If it's not in `memory.md`, it doesn't exist.
- One task = one branch = one PR. Branch: `feat/<issue-number>-<slug>`.
- Tests required. No PR without passing `pnpm check`, `pnpm lint`, and `pnpm test`.
- Controllers validate with `@ZodValidate(Dto)` / `@QueryValidate(Dto)` and read
  `c.get('validatedData' | 'validatedQuery')`.
- Services return `SuccessResponse(c, ...)` / `PaginatedResponse(c, ...)` and throw
  `NotFoundException` etc. — never hand-build a raw `c.json` envelope.
- **Authorisation** on product APIs: `@UseGuards(AuthGuard, OrgGuard, PermissionsGuard)` +
  `@RequirePermission('resource:action')`. Do not gate org features on a global
  `users.role` or school-era `@Roles('admin', 'super_admin', ...)`.
- Transactional email **only** via `env.EMAIL.send()` (Cloudflare Email Sending).
- RxJS lives in the service / ViewModel layer only — never inside `.svelte` files.
- Route files are thin; all page logic lives in `src/lib/pages/<feature>-page/`.
- Internal links come from `ROUTES` in `src/lib/constants/route.constant.ts`.
- **Never invent business rules.** If a spec is ambiguous, open a question in the PR.

## Commands

`pnpm dev` · `pnpm build` · `pnpm check` · `pnpm lint` · `pnpm test` · `pnpm db:gen` ·
`pnpm db:migrate` · `pnpm cf-typegen` · `pnpm wilt generate module <name>` ·
`pnpm deploy:production`

API docs at `/api/ui` (Swagger) · `/api/doc` (OpenAPI) · `/api/health`.
The focused list/form UI notes live in `examples/reference-module/CLAUDE.md`.
