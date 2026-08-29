---
description: Break the MVP (or a named epic) into specs and GitHub issues via the planner subagent.
argument-hint: [optional epic/scope, e.g. "attendance module"]
---

Use the **planner** subagent to break down $ARGUMENTS into a phased delivery plan.

If $ARGUMENTS is empty, plan the full MVP from `docs/business-model.md`.

Read `docs/business-model.md`, `docs/architecture.md`, and
`docs/prompts/saas-auth-starter.md`, then produce or refine specs in `docs/specs/` and
GitHub issues with acceptance criteria. MVP specs (auth, landing-and-dashboard,
organization, rbac) already exist — prefer opening issues against those over rewriting
them. Show me the plan and wait for my approval before creating anything (I will run this
in plan mode).
