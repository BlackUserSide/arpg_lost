---
name: game-workflow
description: Run the implementation and bug-fix workflow from GitHub Issue through pull request and Review.
---

# Game Workflow

## Project

- Repository: BlackUserSide/arpg_lost
- Project owner: BlackUserSide
- Project number: 2
- Use GitHub CLI (`gh`) for routine GitHub operations. Do not use a browser, MCP or subagents for them. Never poll GitHub or CI in a loop.
- Never read, print or request authentication tokens.

## Task execution

A direct implementation or fix request starts work automatically without Ready approval. Respect system security prompts. Keep one primary thread per Issue. Only the user merges PRs, closes Issues or sets Done.

1. Check `git status --short --branch`. Isolate unrelated uncommitted changes before starting. Never carry them into the task. Stop and report a blocker if safe isolation is impossible.
2. Read the specified Issue or look for a matching one. If the matching project item is a DraftIssue, convert it in place with convertProjectV2DraftIssueItemToIssue and use the returned Issue. Create a new Issue only if neither exists, following Task metadata, Issue body and CLI. Never create extra Issues for routine documentation. Ensure project membership.
3. For deferred work, set project Status to Backlog or to Ready if approved. For immediate or resumed implementation, set In Progress directly, including when returning from Review. Verify the pre-implementation checkpoint before editing.
4. For follow-ups, resume the existing branch and PR. For a new branch, run `git fetch origin main` once, then `git switch --no-track -c <prefix>/<issue-number>-<short-slug> origin/main` only after a successful fetch. Never base new work on the current local branch. Use the prefix below and a short English kebab-case slug. Do not automatically merge or rebase.
5. Select relevant skills, implement and verify per AGENTS.md. Inspect the staged diff before committing.
6. Commit and push the working branch only. Never force push or push to main. Reuse the known PR or check `gh pr list --head BRANCH` before creating one with `gh pr create --base main --head BRANCH`. Include `Refs #NUMBER` in commit messages and the PR body. Avoid closing keywords such as Closes, Fixes and Resolves.
7. Set project Status to Review only after required checks pass and the PR exists. Otherwise keep In Progress and report failed or pending checks.
8. Verify the final checkpoint against the Status required by step 7. Include Issue and PR links in the completion summary.

## Metadata checkpoints

For new and existing Issues, determine GitHub Type and Task Type independently of project Status using the mapping below. At both checkpoints, read back all of the following from GitHub using GraphQL for type and project data and the REST field endpoint for Issue fields:

- System Issue type (issueType.name).
- Custom Task Type (Issue field ID 51924799) and the other required Issue fields.
- Membership in project #2 and the Status of that specific project item.

Compare each value with the expected value for the current stage. For deferred work, verify before handing off. Repair missing or incorrect values using the corresponding CLI operation below, then read back the affected values. Never change Done or reopen closed Issues automatically. If verification or correction is blocked, report the expected and observed values and the blocker. Do not proceed past the checkpoint or claim completion.

## CLI

Fetch required GitHub fields, options and IDs in one compact query where possible. Use gh issue view NUMBER --repo BlackUserSide/arpg_lost --json number,title,body,state,labels to read an Issue.
Batch supported operations, filter output and reuse IDs, metadata and responses. Verify only missing evidence with the fewest requests, never one per field. Report failed operations and missing metadata without repeated retries.

- Use REST via `gh api` for Issues. For PowerShell quoting, pass a temporary UTF-8 JSON file via `--input FILE`.
- Prefer one `gh api --method POST repos/BlackUserSide/arpg_lost/issues --input FILE` with `title`, `body`, `type`, `labels` (names) and `issue_field_values` (array of objects like `{"field_id":51924745,"value":"P2"}`). Use exact option names.
- Retain the returned Issue number. If creation is uncertain, look up the Issue before retrying. If inline fields are unsupported, omit them on creation. For missing or changed fields, use `gh api --method POST repos/BlackUserSide/arpg_lost/issues/NUMBER/issue-field-values --input FILE` with only the nonempty `issue_field_values` array inside the JSON object. Never recreate a partially populated Issue. Update the system GitHub Type separately via gh api --method PATCH repos/BlackUserSide/arpg_lost/issues/NUMBER with only the type property. Preserve unrelated values and labels on updates.
- Check for silently omitted metadata. GET the same field endpoint once per checkpoint for all values. Use the IDs below without rediscovery. Only on schema changes refresh via `gh api user/issue-fields`.
- Manage project membership and Status separately via `gh project` or `gh api graphql`. Resolve unknown project, item, Status and option IDs together where possible. Never guess IDs.

## Task metadata

Infer GitHub Type and all four Issue fields from the requirements. Size and Area may be preliminary estimates. Never invent unknown details.

| Issue field | ID | Options |
| --- | --- | --- |
| Priority | 51924745 | P0, P1, P2, P3 |
| Size | 51924766 | S, M, L, XL |
| Task Type | 51924799 | Balance, Bug, Chore, Design, Feature, Refactor |
| Area | 51924816 | Audio, Content, Core, Platform, Tooling, UI |

| Task Type | GitHub Type | Branch prefix |
| --- | --- | --- |
| Bug | Bug | fix |
| Feature | Feature | feat |
| Balance | Task | balance |
| Chore | Task | chore |
| Design | Task | design |
| Refactor | Task | refactor |

Documentation-only changes override the prefix with `docs`.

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
