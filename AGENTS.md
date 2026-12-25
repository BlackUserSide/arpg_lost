# AGENTS.md

## 1. Core principles

- The user makes key architecture, product and game design decisions.
- Stay within the agreed scope.
- Prefer simple, maintainable solutions. Avoid unnecessary architecture.
- Leave unrelated systems alone and avoid unsolicited refactoring.
- Follow project conventions and security requirements.

## 2. Initial assessment and mode selection

### Task Triage

Before each task, briefly assess eight aspects using the minimum context needed.

- **Intent** — What outcome does the user need?
- **Scope** — What is included and where are the boundaries?
- **Complexity** — What makes the task technically challenging?
- **Uncertainty** — What information is missing?
- **Risk** — What errors or regressions could occur?
- **Dependencies** — Which systems are involved and how do they interact?
- **Validation** — How can the result be verified?
- **Skills** — Which specialist skills are needed?

During triage, avoid deep investigation, launching subagents or creating a separate document or Issue. Skip a separate assessment report for simple tasks.

### Adaptive Reasoning

Start each task at Low by default. After Task Triage, assess whether the current level is sufficient for the task and applicable skills. Use these guidelines flexibly.

| Level | Guidance |
| --- | --- |
| Low | Local, predictable tasks |
| Medium | Several interconnected components |
| High | Complex architecture, mathematics, geometry, balance and nontrivial algorithms |
| Extra High | Exceptional tasks requiring particularly deep investigation |

- If the level is sufficient, proceed without seeking approval for it. Reassess if additional complexity emerges.
- If it is insufficient, stop before resource-intensive analysis or implementation. Request the lowest sufficient level and explain the specific reason, the risks of continuing at the current level and the benefit of increasing it.
- File count, code volume or task category alone do not justify an increase.
- After the user manually changes the level, resume the current stage with the context already gathered. Never claim the level changed without confirmation.

### Execution Modes

Choose the mode based on user intent. If intent is ambiguous and choosing incorrectly could cause unwanted changes, ask one specific clarifying question.

**Analysis Only** applies when the user asks for investigation, analysis, assessment, comparison, explanation or a proposed solution.

- Limit work to reading, diagnostics and necessary non-destructive checks.
- Leave code and documentation unchanged. Do not create Issues, branches, commits or PRs.
- Present findings, evidence, recommendations and risks. Obtain permission before implementing.

**Implementation** applies when the user explicitly asks to create, implement, change or fix something.

- After Task Triage and reasoning assessment, use `.agents/skills/game-workflow/SKILL.md`. Select relevant specialist skills independently.
- Complete the full implementation cycle under project rules. Avoid requesting repeated confirmation for obvious actions already authorized.

## 3. Context and token efficiency

- Keep simple tasks free of unnecessary multi-stage planning or reasoning changes.
- Avoid unnecessary analysis artifacts and duplication of specialist skill instructions.
- Start with `docs/README.md` when project documentation is needed.
- Read only relevant documentation and source code sections.
- Reuse information already gathered. Read it again only if there are signs of changes.
- Avoid scanning the entire repository when the affected area is known.
- Avoid loading large JSON, CSV, HTML, tables or simulation results in full.
- Use filters, samples, aggregates and brief summaries for large files.
- Include full contents of changed files in responses only on request.
- If context grows substantially, suggest completing the current stage and continuing in a new thread.

## 4. Tools

- Group related operations when safe and when doing so preserves diagnostic clarity.
- Limit command output to necessary information.
- Avoid repeating searches, reads and checks without new reasons.
- Avoid browsers, Computer Use and extra MCP tools when a simpler approach works.
- Use parallel agents only when they provide a specific benefit.
- Skip independent review by default.
- Create background tasks and separate automations only at the user's explicit request.
- Respect security and approval mechanisms.

## 5. Analysis and implementation

### Deep Analysis

Perform deep analysis only when necessary after Task Triage, within the selected mode. Match the depth to the complexity and risks.

- Study only relevant project areas. Use specialist skills and approved documentation.
- Test hypotheses against evidence. Use simulations, measurements and reproducible scenarios as needed.
- Preserve approved architecture and game design decisions. Never replace them with assumptions.

### Implementation mode

- For routine tasks, analyze within scope, make changes and verify them under section 6.
- For complex tasks, first study the architecture and constraints, propose a solution, identify risks and agree on key decisions with the user. Implement the agreed plan, verify it and update relevant documentation.
- After `npm install` or a lockfile change, restart the active development server with `npm run dev -- --force` to prevent Vite from serving stale modules.

## 6. Result validation

- Compare the implementation with the user's original goal and check the acceptance criteria.
- Run relevant tests and checks. Compare metrics before and after changes when useful.
- Prefer targeted tests to full suites.
- Run full checks for changes to shared systems, substantial integrations or release preparation.
- Repeat successful checks only when the relevant code changes.
- Reconsider the approach if the same error persists after two attempts.
- Inform the user if further diagnostics require substantial resources.

## 7. Visual changes

- Use `docs/design/ui-style.md` as the source of visual styling rules.
- Follow the approved Dark Miniature direction.
- Verify changed screens in the game.
- Check desktop and mobile layouts when changes affect responsiveness.
- Account for touch controls and long translations.
- Capture screenshots of significant states. Skip routine intermediate changes.
- State when verification used emulation only.
- Obtain approval for substantial changes to the visual direction.

## 8. Documentation and analytics

- Write and maintain all project documentation in English, including new documents and updates to existing ones. Preserve localized strings and examples in their original languages when they are the subject of the documentation.
- Keep documentation accurate and current.
- Update only documents relevant to the task.
- Avoid duplicating requirements and architecture decisions across files.
- Store simulation results separately from the main documentation.
- Use compact summaries and aggregate metrics for analytics.
- Read raw simulation results only as needed for a specific investigation.
- Avoid separate reports for minor edits.

## 9. Task completion

After implementation, briefly answer three questions. Claim only verified outcomes.

- What was implemented?
- Which checks ran and what did they confirm?
- What remains unverified and which limitations and risks remain?

When transferring unfinished work to a new thread, prepare a short handoff covering the goal, current state, changed files, decisions and next step.

## 10. Technical architecture

- Follow `docs/architecture/README.md`.
- Keep core independent of Phaser, the DOM, rendering and platform SDKs.
- The renderer displays state and forwards user actions to core.
- Keep game logic and calculations out of the UI to avoid duplication.
- Store game content and balance parameters in data configurations.
- Preserve deterministic RNG and the fixed timestep.
- Cover new core mechanics with relevant tests.
- Use `docs/architecture/platform.md` for platform and release process changes.
- Check new asset licenses and their effect on build size.
- Obtain approval before changing architectural boundaries.

## 11. Git and change management

- The workflow authorizes creating an Issue, updating its status through Review, creating a branch, committing, pushing the working branch and opening a PR under project rules without further permission. System security approvals still apply.
- Independently manage the system GitHub Type, custom Task Type and project Status under game-workflow rules. Verify each field independently on GitHub before implementation and before finishing work.
- Correct discrepancies and verify again. If required values cannot be confirmed, report the blocker and leave the stage incomplete.
- Obtain separate user permission to merge a PR, close an Issue, set Done, deploy or make substantial architecture or game design changes.
- Never force push or commit directly to main or the target branch.
- Check the working tree before starting. Isolate unrelated uncommitted changes from the task branch, commit and PR. If safe isolation is impossible, stop and report the blocker.
- Before merging, confirm that `npm run typecheck`, `npm run lint` and `npm test` passed for the current changes. For rendering changes, verify the game in a browser.
- Never overwrite existing user changes.
- Obtain explicit approval before using destructive Git commands.
- Review the diff of changed files before finishing.
- Add generated files and artifacts only when necessary.
- Write commit messages and code comments in English.
- The user is the authority on product and game design decisions.
- Never invent missing requirements.
