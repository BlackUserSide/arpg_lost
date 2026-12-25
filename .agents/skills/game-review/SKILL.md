---
name: game-review
description: Perform a read-only review of game changes when the user requests a review or pre-commit audit.
---

# Game Review

- Review in the current session. Do not edit files, stage changes or run commands that write artifacts.
- Use the requested scope. Otherwise inspect `git diff`, `git diff --staged` and relevant untracked files from `git status --short`.
- Check affected layers against docs/architecture/README.md and platform changes against docs/architecture/platform.md.
- Look for duplicated rules, hidden randomness, mutated shared configs, incorrect modifier stacking or tags, tier boundaries, empty pools and zero or negative inputs.
- Check regression coverage, save migrations and, for render changes, touch, resize and allocation risks.
- Report actionable findings in descending severity. Use `BLOCKER` for merge blockers, `ISSUE` for other defects and `NIT` for minor improvements. Give `file:line`, impact and a concrete fix for each.
- If no defects are found, say so briefly. End with available test and typecheck results and any verification gaps.
