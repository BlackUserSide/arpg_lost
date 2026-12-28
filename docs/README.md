# Project Documentation

This file is the entry point for project documentation.
Read only the documents relevant to the current task.

## Documentation map

| Directory | Purpose | Reading policy |
|---|---|---|
| architecture/ | Technical architecture and platform constraints | Read for architectural and platform changes |
| design/ | Game design and system specifications | Read relevant files only |
| balance/ | Balance analysis, audits and summaries | Read for balance-related tasks |
| simulations/ | Raw simulation data (CSV, JSON) | Never read entirely by default |
| visualizations/ | Generated HTML reports and charts | Open only when needed |
| screenshots/ | UI screenshots and visual references | Inspect relevant images only |
| localization/ | Translation terminology and glossary | Read for localization tasks |
| planning/ | Roadmap, releases and progress | Read for planning tasks |

## Task routing

| Task | Documentation |
|---|---|
| Combat | design/combat.md, design/stats.md |
| Classes and skills | design/classes.md, design/skill-modifiers.md |
| Items and equipment | design/items.md |
| Crafting | design/crafting.md, design/items.md |
| Passive tree | design/passives.md, design/passives-wheel.md |
| Progression | design/progression.md |
| Maps and enemies | design/maps.md, design/mobs.md |
| Campaign story and map writing briefs | [The Last Lord of Tialon](design/campaign-lore.md) |
| Endgame | design/endgame.md |
| UI and UX | design/ui-style.md, design/controls.md |
| First-run tutorial | design/tutorial.md |
| Art and assets | design/art.md |
| Audio | design/sound.md |
| Accounts | design/account.md |
| Closed-beta telemetry | [Gameplay metrics and event contract](design/beta-telemetry.md), [Ingestion, PostgreSQL storage and verification](../supabase/README.md) |
| Localization | localization/i18n-glossary.md |
| Balance | Relevant audit and summary in balance/ |
| Release planning | planning/roadmap.md, planning/release.md |

## Source of truth

- Design documents define intended game behavior.
- Source code defines current implemented behavior.
- Balance reports describe measured behavior at a specific point in time.
- Historical reports are evidence, not current requirements.
- Conflicts between design and implementation must be reported.

## Context management

- Do not recursively read all documentation.
- Start with this index and select relevant documents.
- Do not load raw simulation files into the model context.
- Use scripts to filter and aggregate large datasets.
- Prefer summaries, targeted excerpts and specific metrics.
- Do not regenerate reports unless the task requires it.
- Do not inspect screenshots or HTML reports without a task-related reason.

## Output locations

- Design specifications: design/
- Balance analysis and summaries: balance/
- Raw simulation results: simulations/
- Generated charts and HTML: visualizations/
- Screenshots: screenshots/
- Localization documentation: localization/
- Planning and release documents: planning/

Keep this index updated when documentation is reorganized.
