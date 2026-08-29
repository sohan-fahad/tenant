# Workflows

`claude-review.yml` runs `anthropics/claude-code-action@v1` on every opened/synchronized
PR (docs-only changes are skipped).

## Setup

1. In Claude Code run `/install-github-app` (installs the GitHub app on this repo).
2. Add repo secret `ANTHROPIC_API_KEY` (Settings → Secrets and variables → Actions).

With a `prompt:` set, the action runs in automation mode on every PR. Remove `prompt:` to
have it wait for an `@claude` mention in a comment instead. The action runs the full Claude
Code runtime with a live shell, so it can also _fix_ the PR (commit changes), not just
comment — extend the prompt if you want that.
