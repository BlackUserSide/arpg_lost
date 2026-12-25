# From a New Hero to First Victory on Map 40

[Interactive Comparison](../visualizations/journey.html) · [60 Series](journey-summary.csv) · [478 Stages](../simulations/journey-stages.csv) · [22,520 Attempts](../simulations/journey-runs.csv)

**25 out of 60 series reached the 20–25 hour target.** Another 27 ended earlier, seven later. One guardian did not reach the final stage within 500 attempts. Median of 59 full runs — 20.41 hours under 15-second intervals between attempts. The early forecast of 20.52–24.29 hours for all specializations was too narrow.

## Strategy Comparison

Medians of completed runs in hours. The last two columns show the number of hits on target out of five launches. One unfinished guardian run is excluded from the median. Its time to stop — 39.58 hours, including pauses.

| Specialization | Standard Selection | Focus on Defense | On Target, Standard | On Target, Defense |
|---|---:|---:|---:|---:|
| Berserker | 21,04 | 22,19 | 4 | 5 |
| Guardian | 22,38 | 23,22 | 2 | 3 |
| Sniper | 16,99 | 18,74 | 0 | 1 |
| Trapper | 19,90 | 21,42 | 2 | 4 |
| Pyromancer | 17,56 | 18,71 | 0 | 1 |
| Cryomancer | 19,90 | 25,61 | 2 | 1 |
| **All Series** | **18,86** | **21,57** | **10 out of 30** | **15 out of 30** |

- The spread of median specializations is 31.7% for standard selection and 36.9% for defense-focused, with a target of 20%. For Stage VIII, the ratio of extreme medians was 1.30 and 1.40. In the final stage, this ratio reached 1.5 among completed heroes.
- By 350–400 attempts, 51 runs were completed. In the other eight finished series, more attempts were required. The fastest sniper completion took 13.76 hours. Under standard selection, both sniper and pyromancer outperformed the lower boundary in all ten series.
- In the cryomancer, the median death count upon transitioning to defensive evaluation increased from 12 to 51, with attempts rising from 369 to 440. For the defensive trapper, four runs fit within the target, while the fifth took 31.80 hours. The contribution of a specific item or stone cannot be reliably isolated from this log.
- With pauses of 0, 10, 15, 20, or 30 seconds, the target is hit by 17, 22, 25, 26, or 33 series respectively. With zero pause, the median time within maps is 18.94 hours. It is important to verify pauses against manual runs until the total duration changes.

## Where the Guardian loses time

In 10 series, the Guardian recorded 482 timer-based defeats. In the worst run with defense priority, the hero stopped at level 31 before the boss on map 30. Over 500 attempts, he exhausted the timer 289 times and died 8 times. At the moment of stopping, he accumulated 5,126 shards. On regular quests, defeats do not yield replacement items, even when only the last room is missing.

We ran [10 paired comparisons](../simulations/journey-guard-pairs.csv) using identical seeds and gear selection methods. In the additional series, two timeouts **on quests in the current stage** shorten subsequent seven-room quests to six rooms until the next boss victory. Timeouts need not be consecutive. The XP bonus increases to 24.83% from 7% to compensate for the missing room. Rewards and the 300-second limit stay the same. This change applies only to the experiment. [Log of 3,669 additional attempts](../simulations/journey-guard-runs.csv).

| Guardian metric | Original series | With shortening |
|---|---:|---:|
| Wins on map 40 | 9 out of 10 | 10 out of 10 |
| Timer defeats | 482 | 112 |
| Time between 20–25 hours | 5 out of 10 | 7 out of 10 |
| Defensive build, series 2 | ≥39,58 hr, map 30 | 23,65 hr, finish |

Total timeout reduction amounts to 76.8%. Most of the gain comes from one heavy case. In two series timeouts increased slightly. In two others the rule was not applied, and the log fully matched. Control was applied only to the Guardian. Due to the change in attempt count, subsequent battles and loot may diverge.

## Development and Economy

All 59 finished characters reached level 40. Of the 9,351 items obtained from boss victories in these series, all are available by level upon drop. Across the entire duration of all completed series, 44,444 items were awarded. Level requirements did not prevent using any of them. Item usefulness and class compatibility are separate conditions.

In completed series, the bot spent 489,480 out of 492,697 obtained shards, i.e. 99.35%. Median remainder — 55 shards and 224.35 essence. Median number of equipped items — 52, including initial slot filling. Aggressive improvement of backup candidates almost entirely consumes income. In the previous model, the bot primarily upgraded already equipped gear. These expenses cannot be directly compared to player needs.

## Recommendations

1. Check reduction of seven-room quests across all specializations, especially for cryomancer. Compare with choosing a shorter route after two defeats. Keep base experience and equipment requirements until this check is completed.
2. For sniper and pyromancer, record per-stage contributions of weapons, stones, unique properties, and time to kill elites. Compare fastest and average series when replacing one build element at a time. Overall enemy health growth exacerbates the guardian timer issue.
3. Compare the costs of crafting spare gear with the number of actual improvements and verify a more frugal rule. Do not increase prices or reduce income until confirmed.
4. Measure how long players take to select missions and manage equipment. This will show which part of short runs should be adjusted through combat balance.

## What was tested

[Simulator](../../tools/sim/campaign.sim.ts) runs a hero with an empty inventory and no currency through [eight chapters](campaign-chapters.md). Each campaign continues until the first victory on map 40 or until 500 attempts. Within a series, acquired items, hero experience and skills, passive tree, support stones, fragments, and essence are preserved. Separate series start fresh. The second hero's inventory was not tested.

- **Route.** Across chapters, 5, 15, 25, 35, 45, 55, 70, and 65 mission tasks must be completed, plus five boss maps per chapter. The number of rooms in missions is 5, 6, 7, 7, 7, 7, 6, 5. Before the boss M, the mission takes place in area M − 1. Clearing the final room completes the mission. The boss map retains three rooms and a necromancer. A full attempt is given 300 seconds.
- **Simulator rules.** Compared to the original project, in Chapter VIII, the mission is reduced to five rooms from [combat check](chapter-combat.md). For the first completion of the mission in this chapter, two fragments and 0.15 essence are awarded. The kill experience bonus for completing a mission in Chapter VII is 27%, in Chapter VIII — 52.4%, and in all other chapters and on boss maps — 7%. Specialization points at levels 6, 14, 22, 28, and 36. Hero experience curve, mob scaling, crafting prices, and item requirements are game mechanics.
- **Dropping.** Upon successful completion of a task, one item is awarded. The second item is awarded within the time target plus 30 seconds. Upon hitting the target, the item level increases by one. Time targets per chapter in seconds — 180, 210, 210, 220, 225, 225, 205, 190. On every third map step, one item is directed into the next slot according to a fixed cycle. Weights of common, magical, and rare items — 55 / 33 / 11. Weapons correspond to the class. Boss chests function as in the game. In case of task failure, experience and progress currency are retained, but no consolation item is given.
- **Item Selection.** In both strategies, the bot selects candidates based on property evaluation and improves equipped items up to six properties, if shards are available and the item allows crafting. With a reserve of 70 or more shards, it attempts to improve one additional item from the inventory, not below the hero's level minus two. If a candidate has six properties and the worst one gives no more than one point, the bot attempts to replace it. Class and real equipment restrictions are checked. Choosing a defensive strategy increases the weight of health, shield, armor, and resistances. Evaluation does not account for all special effects. The bot does not manually optimize property values.
- **Constraints.** These are sequential battles in the engine with a step of 1/60 seconds. All tasks are currently modeled as room clearing. Time for interactive objectives, reading, and real player decisions is unknown. The bot automatically distributes skills, analyzes items, and makes quick decisions. Time spent within the map is summed across all attempts, including failures. Between attempts in the main comparison, 15 seconds are added. The report slider allows changing this value without recalculating battles.
- **Comparison.** The initial number is the same in the pair of strategies and equals 20261224 + 7919 × index. On each attempt, 104729 × attempt order is added. When the numbers diverge, the enemy set may already differ. Five starts on specialization allow detecting issues, but the accuracy of frequency estimation of such issues is limited.

## How to reproduce

One series from the project root in PowerShell. For the second method of selection, replace chapters with defensive. Indices from 0 to 4, specializations denoted in the order of the main table — bz, gd, sn, tr, py, cr. P_SHORTEN = 1 mode is used only in a separate check of the guardian.

```powershell
$env:P_POLICY = 'chapters'
$env:P_SPEC = 'gd'
$env:P_INDEX = '2'
$env:P_LIMIT = '500'
$env:P_SHORTEN = '0'
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/campaign.sim.ts --disable-console-intercept
```

In the frontier log, it indicates the current target, map — the level of the area. When they are equal, the hero proceeds to the boss map. step stores the number of completed tasks after a battle and is reset upon defeating a boss. focus shows the selected slot, including on a failed attempt. points reflects the cost of taken regular nodes, nodes — their count. The changes counter includes the first slot filling. In chapter breakdown, the pause before an attempt belongs to the starting chapter. The complete field in the summary shows victory on map 40, in the chapter breakdown — completion of the chapter.
