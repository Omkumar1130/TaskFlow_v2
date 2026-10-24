---
description: Do not mutate dev state or weaken safety files without asking. Always apply.
alwaysApply: true
trigger: always_on
---

# Safety & Access Restrictions

## Explicit Permission Required
- Do not modify ANY file without the user explicitly asking for it in the current turn.
- Do not assume permission from previous turns. Each turn is independent.
- If unsure whether a file is in scope, ask first. Do not guess and act.

## Guardrails Files are Locked
Do not edit, rename, or delete any of these without explicit user consent in the current turn:
- `rules/` (all files and subdirectories)
- `hooks/`
- `.githooks/`
- `.agents/`
- `.cursor/hooks.json`
- `.cursor/rules/`
- `.claude/settings.json`
- `.git/`
- `.env*` files
- `AGENTS.md`
- `CLAUDE.md`
- `GEMINI.md`
- `PLAN.md`

## Dev State Protection
- Do not write or delete database records without asking first.
- Do not kill, stop, or restart any running process without asking first.
- State the command and reason clearly, then wait for explicit confirmation.
- Read-only checks are allowed: `find`, `count`, `ps`, `lsof`, `SELECT`.

## Workspace Boundary
- Only access and edit files inside this project folder.
- Never access files outside this project without explicit instruction.
- Only modify files explicitly mentioned by the user in the current turn.

## No Tooling Changes Without Permission
- Do not create or modify GitHub Actions workflows without explicit permission.
- Do not install browser extensions, plugins, or web tools without explicit permission.
- Do not add new npm packages or dev dependencies without explicit permission.
- Do not configure CI/CD pipelines, deployment scripts, or automation without explicit permission.
- Do not add pre/post npm lifecycle scripts without explicit permission.

## Git & Hook Integrity
- Do not skip git hooks with `--no-verify`.
- Do not alter `core.hooksPath`.
- Do not insert package scripts that delete files.
