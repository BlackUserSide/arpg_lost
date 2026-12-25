---
name: game-balance
description: Analyze game balance, progression, economy and simulation results.
---

# Game Balance

- Read relevant design rules and balance summaries.
- Reuse existing simulators in tools/sim/.
- Import formulas from src/core/ directly. Report missing calculations instead of reimplementing them.
- Define metrics before running experiments.
- Use reproducible seeds and comparable scenarios.
- Start with small experiments.
- Aggregate CSV and JSON using scripts.
- Never load entire raw datasets into context.
- Do not change balance values without approval.
- Save analysis to docs/balance/.
- Save raw data to docs/simulations/.
- Save charts to docs/visualizations/.
- Report formulas, inputs, results, limitations and recommendations. Justify sample sizes for random outcomes and flag deviations from the intended run duration including the boss.
