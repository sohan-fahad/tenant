---
description: Implement a GitHub issue end-to-end and open a PR.
argument-hint: <issue number>
---

Use the **implementer** subagent to implement issue #$ARGUMENTS.

Follow its spec in `docs/specs/`, mirror the root `item` slice, use
`examples/reference-module/` only for richer list/form UI, write tests, and open a PR only
when `pnpm check`, `pnpm lint`, and `pnpm test` are all green. Branch:
`feat/$ARGUMENTS-<slug>`. If the spec is ambiguous, raise it in the PR — do not guess.
