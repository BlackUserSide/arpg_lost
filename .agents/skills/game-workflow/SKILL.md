---
name: game-workflow
description: Manage GitHub issues, project tasks, development status and task handoffs using GitHub CLI.
---

# Game Workflow

## Project

- Repository: BlackUserSide/arpg_lost
- Project owner: BlackUserSide
- Project number: 2
- Use GitHub CLI instead of browser automation.
- Never read, print or request authentication tokens.

## Task lifecycle

- Backlog: unapproved or future work.
- Ready: requirements approved by the user.
- In Progress: implementation started.
- Review: implementation and relevant checks completed.
- Done: accepted and closed by the user.
- Never close issues or mark them Done without user approval.

## Task execution

- Work on one primary issue per thread.
- Read the selected issue before implementation.
- Read only relevant documentation and skills.
- Do not expand task scope without approval.
- Update task status when starting or finishing implementation.
- Do not repeatedly poll GitHub for changes.
- Do not automatically create unrelated issues.
- Do not commit, push or merge without authorization.

## CLI

Fetch required GitHub fields, options and IDs in one compact query where possible. Reuse results throughout the task. Batch field updates where supported by the CLI or `gh api graphql`. Verify final metadata in one query without reading back each change.

Fetch required GitHub fields, options and IDs in one compact query where possible. Reuse results throughout the task. Batch field updates where supported by the CLI or `gh api graphql`. Verify final metadata in one query without reading back each change.

- Read issue:
  gh issue view NUMBER --repo BlackUserSide/arpg_lost --json number,title,body,state,labels

- List project items:
  gh project item-list 2 --owner BlackUserSide --format json

- Read project ID:
  gh project view 2 --owner BlackUserSide --format json

- Read field and option IDs:
  gh project field-list 2 --owner BlackUserSide --format json

- Update a single-select field:
  gh project item-edit --id ITEM_ID --project-id PROJECT_ID --field-id FIELD_ID --single-select-option-id OPTION_ID

- Resolve IDs from actual CLI results. Never guess IDs.
- Filter JSON output to relevant fields whenever practical.
- Reuse resolved IDs within the current task.
- If permissions fail, report the blocker instead of retrying repeatedly.

## Task metadata

Avoid separate Issues for routine bug documentation unless necessary. Classify each new Issue independently. Set all five GitHub Project fields. Size and Area may be preliminary estimates.

- Priority: P0, P1, P2, P3.
- Size: S, M, L, XL.
- Task Type: Feature, Bug, Balance, Refactor, Design, Chore.
- Area: Core, UI, Content, Audio, Platform, Tooling.
- Status: follow the transitions in Task lifecycle.

Apply relevant existing repository labels. Never create labels without permission. Avoid duplicating project fields with labels unless necessary. Set a milestone only when the target release version is known.

## Issue body

Write the title and body in English. Keep the description concise, specific and sufficient for implementation in a new thread. Never invent missing details, bug causes or diagnostic findings.

Use these sections in order for Bug Issues:

- Description
- Environment (if known)
- Actual behavior
- Expected behavior
- Steps to reproduce (if known)
- Acceptance criteria

For all other task types:

- Goal
- Requirements
- Acceptance criteria
- Constraints (if needed)

## Handoff

When continuing in a new thread, preserve only:
- Issue number and goal.
- Current implementation state.
- Relevant files and decisions.
- Completed checks and remaining work.
- Known blockers.

Do not copy the full conversation or raw tool logs.
