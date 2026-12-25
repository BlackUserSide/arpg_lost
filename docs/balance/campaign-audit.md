# Character progression from new hero to first victory on map 40

[Interactive map walkthrough](../visualizations/campaign.html) · [Summary of 30 campaigns](campaign-summary.csv) · [1,200 stages](../simulations/campaign-stages.csv) · [5,955 runs](../simulations/campaign-runs.csv)

**All 30 heroes completed the campaign at levels 18–32. At their first victories on maps 30–40, none of the 1,035 obtained items could be immediately equipped at the hero's level.** This includes all 104 items from final chests. Items retain value for disassembly, sharing with another hero, or future level progression. The check concerns availability at the time of item drop.

[Equipment requirements fix](equipment-balance-analysis.md) made rewards accessible to heroes at the map level. In this model, the map itself opens much earlier. For example, the sniper in campaign 0 won on map 40 at level 18. His three trophies require level 40, a difference of 22 levels. Additional crafting did not resolve the access issue.

## What to check first

1. **Link between reward and victory.** Compare the current rule with the equipment requirement restriction for new personal rewards upon victory at the hero's level. Measure how many items are actually equipped, how subsequent maps will accelerate, and what the second hero will receive from the shared inventory. This is a hypothesis for separate verification. Early access to strong bases may further accelerate leading classes.
2. **Moment of specialization unlock.** [Experience points are awarded at levels 6, 14, 22, 30, and 40](../../src/data/passives.ts). Only one of the 30 heroes reached the fourth threshold by the end of the campaign. No hero obtained the fifth point. In all five runs, the Guardian completed the campaign before taking counterattacks on the selected route. This is significant when compared to the [previous audit](warrior-balance-analysis.md), where heroes already had five points at map 40. It is possible to verify early access to key nodes without overall experience acceleration, if these mechanics are needed in the main campaign.
3. **Repetitions and reasons for defeats.** For the Warrior, nearly all defeats are due to death; for the Ranger, time runs out more frequently. First, check on other runs and compare with manual playthroughs. The bot particularly avoids range attacks, limiting conclusions about the Ranger's strength.

For now, I recommend keeping mob parameters, tiers, and experience as they are. [Progression design](../design/progression.md) assumes long-term leveling. Early completion of linear maps does not prove that a hero must reach level 40 by the end. It should be separately decided how much specialization development should remain after map 40.

## Main route

18 campaigns, three series per specialization. Median values of each metric are shown independently. In parentheses, the spread is provided where it is particularly significant. "Farm" refers to the number of attempts on already completed maps. Pure battle and movement time, including defeats and farming, is indicated.

| Specialization | Runs, min–max | Of which farming | Hours, min–max | Level after map 40 | Hours on stages 30–40 |
|---|---:|---:|---:|---:|---:|
| Berserker | 267 (196–296) | 149 | 8,57 (6,32–8,61) | 28 (24–29) | 3,33 |
| Guardian | 266 (195–269) | 145 | 9,55 (8,82–10,74) | 28 (24–28) | 3,77 |
| Sniper | 95 (86–95) | 35 | 4,96 (4,33–5,08) | 19 (18–19) | 2,65 |
| Trapper | 104 (100–179) | 39 | 5,51 (5,13–9,94) | 20 (20–25) | 2,22 |
| Pyromancer | 246 (213–248) | 136 | 7,44 (6,84–7,94) | 27 (25–27) | 5,31 |
| Cryomancer | 233 (224–439) | 125 | 8,99 (6,89–15,22) | 26 (25–32) | 5,37 |

For the main strategy, 3,751 attempts were made. First victories: 720, attempts on completed maps: 1,951. On these repeats, 62.18 out of 140.86 hours were spent, 42,938 out of 57,352 shards and 7,675 items were obtained. All of them passed level restrictions, although weapons might not have matched the class. This is an expected consequence of choosing map farming at a level not exceeding the hero's level. Out of 2,316 items from first victories, 2,006 are currently level-locked (86.6%).

On 1,106 defeats, 40.71 hours were spent. At the same time, 1.48 million out of 6.15 million experience points were retained (24.1%). 5,411 shards were obtained together with disassembly and 448 items, of which 441 required a higher level. Farming and defeats partially overlap — 26 unsuccessful attempts occurred on previously completed maps.

## Where progress stalls

On stages 30–40, 73.20 hours were spent, or 52% of the total time spent in the main strategy. This amounts to 2,138 runs, of which 1,286 were on lower-level maps. In 198 chests from first victories, all 617 items were level-locked. In the remaining 12 campaigns with additional crafting during these stages, all 418 items were also level-locked.

| Target | Median runs to victory | Maximum | Total runs | Farming | Deaths | Timeouts |
|---:|---:|---:|---:|---:|---:|---:|
| 30 | 8 | 15 | 118 | 65 | 25 | 10 |
| 31 | 7 | 27 | 165 | 96 | 39 | 13 |
| 32 | 2 | 21 | 105 | 55 | 23 | 9 |
| 33 | 4,5 | 16 | 100 | 53 | 27 | 2 |
| 34 | 4,5 | 48 | 228 | 137 | 68 | 5 |
| 35 | 8 | 68 | 255 | 160 | 53 | 26 |
| 36 | 2 | 45 | 181 | 106 | 54 | 4 |
| 37 | 8 | 39 | 258 | 163 | 70 | 7 |
| 38 | 2 | 19 | 109 | 57 | 33 | 2 |
| 39 | 2 | 74 | 255 | 158 | 80 | 0 |
| 40 | 3,5 | 155 | 364 | 236 | 121 | 2 |

Each line covers 18 runs. After two defeats, the bot goes to farm for up to five attempts, so eight tries often mean one full cycle with a repeat assault. This algorithm affects the median. Map 35 stands out by time-outs, while maps 39 and 40 are highlighted by prolonged individual hero sequences. For example, the Cryomancer in series 0 reached map 40 at level 27 and finished it at level 32. This stage took 5.27 hours, 48 attempts on map 40 itself, and 107 attempts on other maps. One such case yielded 155 out of 364 runs on the final stage. In other series, the same class completed the final stage noticeably faster.

On stages 30–40, Berserker and Guardian combined died 231 times with 3 time-outs. Sniper and trapper had 34 deaths and 71 time-outs; two mages had 328 deaths and 6 time-outs. These numbers include farming. They cannot be compared as probabilities of death due to different numbers of attempts.

## Crafting and spare shards

For each hero, I repeated series 0 and 1 with the same starting conditions. The base strategy brings equipped gear to rare with six random properties. Additionaly, when spare shards are at 70 or more, it first improves one suitable item from the inventory with item level not lower than hero level minus two. The current item remains with the hero until comparison. A candidate with the highest score is selected, even if after crafting it becomes worse than the currently equipped item.

| Branch | Runs over two series, base → additional | Hours of combat over two series | Shards spent |
|---|---:|---:|---:|
| Berserker | 463 → 505 | 14,90 → 15,59 | 749 → 8 487 |
| Guardian | 535 → 455 | 20,29 → 16,83 | 808 → 7 584 |
| Sniper | 181 → 193 | 9,41 → 10,08 | 739 → 2 907 |
| Trapper | 204 → 228 | 10,64 → 12,32 | 798 → 3 452 |
| Pyromancer | 494 → 375 | 14,28 → 11,33 | 1 043 → 6 047 |
| Cryomancer | 663 → 448 | 22,10 → 14,38 | 1 014 → 7 094 |

Time across all 12 pairs decreased from 91.61 to 80.53 hours, expenses increased from 5,151 to 35,571 shards, number of wears and replacements went from 342 to 462. A significant portion of the gain came from one long cryomancer route. For two pairs on the branch, it's not possible to reliably assess the strategy's benefit for each class. The overall source of delay remains. All 418 items from the first victories on maps 30–40 with additional crafting had excessively high requirements at the time of distribution.

## How to reproduce

[Campaign simulator](../../tools/sim/campaign.sim.ts) uses the general [item management and evaluation algorithm](../../tools/sim/mapPolicy.ts). All series start with an empty profile, level 1, without items, currency, or gems. Game balance is not manipulated. One example of launching from PowerShell in the project root

~~~powershell
$env:P_SPEC = 'bz'
$env:P_INDEX = '0'
$env:P_POLICY = 'mixed'
$env:P_LIMIT = '900'
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/campaign.sim.ts --disable-console-intercept
~~~

- **Series.** bz / gd — Berserker and Guardian, sn / tr — Sniper and Trapper, py / cr — Pyromancer and Cryomancer. For mixed, indices 0, 1, 2 are used, for invest — 0 and 1. The starting series number equals `20261224 + 7919 × index`. For the map, add `104729 × attempt number`. Crafting has its own generator. Pairwise comparisons by index. When attempt numbers diverge, maps with the same number may receive different enemy sets.
- **Map selection.** The hero immediately moves to the highest open map. After two defeats on it, he conducts up to five runs on previous maps, starting from the smaller of the hero's level and the number of the last completed map. Each defeat on the farm shifts the selection one map downward, up to a maximum of four. A victory reduces this retreat by one step. Leveling up during farming returns the hero to an attempt to pass the next map. This algorithm is an assumption of the model; the player chooses any open map themselves.
- **Battle.** Step 1/60 seconds. Uses [game maps](../../src/core/run/run.ts), basic movement abilities, evasion of dangerous attacks and potions. The bot targets the nearest enemy. A trapper often places a trap. [Run completion](../../src/core/run/finish.ts) awards experience, rewards, and unlocks a map. Items and stones appear only from in-game sources. Upon death, the hero retains skill experience and level experience, but stones are lost. On timeout, stones are preserved.
- **Progression.** After leveling up, predefined passive paths from previous comparisons are used. After exhausting the path, part of regular points may remain free. Support for the first skill takes priority — pure strength and vampirism from actually found stones, followed by other compatible options. The highest available tier of the selected type is chosen. Remaining fragments are processed. Unused essence is not converted into shards.
- **Inventory.** Level restrictions, weapon types, and slots are taken into account. For future levels, up to three best candidates per slot type are saved; four for rings. Unused items are discarded, including unused unique items. Evaluation considers class type and numerical stats, and cannot assess all special effects. Upgrades for equipped items follow the order: weapon, gloves, amulet, rings, chest, helmet, boots. Only rarity increases and property additions at [base prices](../../src/data/crafting.ts) are applied. Individual property replacements and manual build optimization are not modeled.
- **Time.** Game time from the start of each attempt to the outcome is summed, including losses and retries. Menus, decision-making, breaks, and model computation time are excluded. Bot behavior and a small number of series limit the transfer of results to players.

## What do the columns mean

In the [log](../simulations/campaign-runs.csv), frontier — current objective, map — actually selected map, before / after — level at entry and exit. boss marks boss appearance. killXP and bonusXP separate experience from kills and victory bonus. items / locked — items awarded and number of items with level requirements above the hero's level after battle. changes accounts for equipment in empty slots and replacements. earned — shard gains together with disassembly, spent — expenditures, shards — remaining. primary — level of the first skill, gems — stored gems, nodes and specNodes — regular and specialization nodes acquired. pool and armour are measured before battle; all other hero metrics are measured after inventory management.

In [the campaign stages table](../simulations/campaign-stages.csv) a row includes all runs from the opening of a specific map until the first victory on it. farm — runs on previously completed maps, including unsuccessful ones. winItems and winLocked relate only to the victory chest of the target. In [the summary](campaign-summary.csv) late denotes stages 30–40, firstItems and firstLocked account for the first victories on all 40 maps. Hours are rounded after summing seconds.
