---
description: Break a single epic or spec into one-PR-sized issues.
argument-hint: <epic name or docs/specs/<feature>.md>
---

Use the **planner** subagent to break down $ARGUMENTS into small, dependency-ordered,
one-PR-sized GitHub issues.

If $ARGUMENTS points to an existing spec, refine/split it; otherwise draft the spec first
from `docs/business-model.md` using `docs/specs/_template.md`. Create the issues with
`gh issue create`, each linking its spec and listing acceptance criteria. Finish with the
recommended build order.
