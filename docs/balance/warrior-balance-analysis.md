# Warrior after changes to equipment requirements · December 24, 2026

[Simulation results](../simulations/warrior-runs.csv) · [Simulator](../../tools/sim/warrior.sim.ts) · [Bot behavior](../../tools/sim/mapPolicy.ts) · [First audit](balance-audit.md)

## Recommendation

For the first balance adjustment, the **edge** was chosen. The Warrior gains a total of **7 health and 5 armor per level from level 2 onward**, and from level 11 gains **1.5 physical damage per level** to all actions tagged with `melee`. Starting values of 120 health, 60 armor, and 1.5 health regeneration per second are preserved. The variant is implemented in the game. Results of the check are provided at the end of the report.

| Level | Health before → after | Armor before → after | Additional physical damage |
|---:|---:|---:|---:|
| 1 | 120 → 120 | 60 → 60 | 0 |
| 10 | 156 → 183 | 60 → 105 | 0 |
| 20 | 196 → 253 | 60 → 155 | 15 |
| 30 | 236 → 323 | 60 → 205 | 30 |
| 40 | 276 → 393 | 60 → 255 | 45 |

Values before equipment and passives. All characters start with 4 health, and the Warrior additionally gains 3. Damage is calculated as `1.5 × max(0, level − 10)` before type and percentage modifiers. This will also boost the Guardian's counterattack, which uses a base strike. On weak weapons, the same addition provides a larger relative increase. Strong items retain their value.

## Check on new maps and sets

Below is only an independent series with `start=200`. For each comparison, the map, character, equipment, and control are identical before and after. The fraction shows the number of wins over attempts. Time in seconds — median win times for the proposed balance change.

| Map and gear | Berserker before → after | Guardian before → after | Berserker / Guardian time |
|---|---:|---:|---:|
| 20, normal selection | 7 → 29/32 | 2 → 22/32 | 163,5 / 192,8 |
| 20, elite rare selection | 30 → 32/32 | 31 → 32/32 | 100,1 / 118,3 |
| 30, loot from 12 chests | 2 → 20/32 | 3 → 21/32 | 149,1 / 160,7 |
| 40, loot from 12 chests | 0 → 4/32 | 0 → 3/32 | 168,9 / 188,7 |
| 40, standard selection | 0 → 9/64 | 0 → 10/64 | 148.6 / 176.1 |
| 40, handpicked rares | 8 → 55/64 | 5 → 56/64 | 126.6 / 136.3 |

**On the map with 40 and selected gear, the target of 70–90% win rate was achieved.** Berserker won 85.9%, Guardian 87.5%. With 64 attempts, Wilson's 95% intervals are approximately 75–92% and 77–94%. A one-win difference does not allow ranking of branches. Sniper won 64/64 in 128.6 seconds, pyromancer 63/64 in 123.0 seconds. Both warriors are within 11% of each other's median.

The most significant change was in room progression. Berserker reached the boss 12 → 59 times, Guardian 13 → 61 times. Of 9 losses for Berserker after the adjustment, 5 occurred before the boss; of 8 losses for the Guardian, 3 occurred before the boss. The low win time in the original version cannot be used as evidence of slowing down. In the new scenario, harder maps are also included in the calculation.

**On map 20 with selected gear, the target of 90–100% win rate was achieved.** Speed remains a gap. Sniper and pyromancer each won 32/32 in 88.2 and 78.2 seconds respectively. Berserker is 28% slower than pyromancer, Guardian is 34% slower than sniper and 51% slower than pyromancer. The guardian still lacks counterattacks. With standard gear, he has 7 deaths and 3 time-outs. A universal bonus for all classes to achieve this milestone risks making the late game too easy.

**With normal item selection, map 40 remains a bottleneck.** The sniper has 20/64 wins and 30 time-outs, the pyromancer has 16/64 wins and 7 time-outs. Both warriors lose only due to deaths. 25/64 and 31/64 reach the boss. The berserker with normal item selection has a median starting armor even higher than with curated gear (468 vs. 396), but less health with shield (806 vs. 1049). The next separate test — the influence of weapon, health, resistances, and item selection, one at a time, with all else equal. I do not propose changing mob growth based on these data.

## Early maps and gear

| Map | Wins to → from of 32 | Median wins to → from, with |
|---:|---:|---:|
| 1 | 32 → 32 | 125,8 → 123,6 |
| 5 | 20 → 19 | 155,5 → 156,7 |
| 10 | 32 → 32 | 127,1 → 131,6 |
| 12 | 30 → 32 | 142,9 → 137,1 |
| 15 | 24 → 32 | 138,5 → 136,0 |

On early maps with normal item selection, time changed by less than 5%. On map 5, 27 → 29 reached the boss. Losing one win out of 32 requires manual verification. On map 15, all attempts became successful. It's worth manually checking whether the sense of danger has disappeared. In this series, after specialization selection, only the berserker was measured.

To separate the effect of item availability from warrior enhancement, with the same success rate of 0.15, items at map level and two levels above were compared. The berserker without enhancement won 24 → 26 out of 32 on map 13, and 17 → 17 on map 18. This comparison of item sets under the same selection budget does not measure how many actual items the player changes. After level 30, new property stages no longer open. Meeting requirements allows wearing a trophy, but does not guarantee sufficient protection on its own.

## Why these parameters

Before the edit, [level progression](../../src/data/progression.ts) granted only health, while [armor](../../src/core/combat/mitigation.ts) poorly absorbed large hits. For example, against a physical attack of 100 without other modifiers, 60 armor absorbs 10.7%, 255 absorbs 33.8%. On map 40, health and enemy damage multipliers have already reached 52.57 and 10.79 respectively. A Warrior is forced to stay close to targets. In the final series on high-tier gear, the median number of hits received was 129 and 125.5 compared to 5 for a sniper and 13 for a pyromancer. The bot avoids attacks effectively at range, so these numbers reflect a specific control style.

1. **Testing one change at a time.** On map 20 with normal gear selection, increasing armor growth to 6 resulted in 10 and 5 wins out of 12, compared to original 4 and 0. Increasing health growth to 8 resulted in 4 and 2. On map 40 with high-tier gear, starting at 2 and 0, armor increased to 4 and 4, health with armor to 7 and 6. Increasing the "Slice" radius from 95 to 120 resulted in 2 and 1, with full range usage resulting in 1 and 1. Constantly reducing incoming damage by 20% resulted in 3 and 1, protection after a dash resulted in 1 and 1, and charge boost resulted in 2 and 1. Additional 5% life steal resulted in 5 and 3, with a vampirism stone already present. Series of 12 attempts help determine direction, but the exact order of options is unreliable.
2. **Defense without damage boost.** Increasing health by 8 and armor by 9 resulted in 20 and 18 wins out of 24 on high-tier gear, but with times of 166.4 and 179.6 seconds. The variant with health growth of 8 and 6, radius of 120, dash and charge protection resulted in 23 and 21 wins, with times of 158.4 and 166.8 seconds. On normal gear, both variants resulted in 0 wins out of 16 for each branch.
3. **Damage percentage.** Growth of 7 and 5 plus 1% per level after the tenth level gave 56 and 48 wins out of 64 on elite gear. With additional spear defense, achieved 60 out of 64, above the target range. With regular gear without spear defense, only 2 and 1 out of 48, with defense 7 and 4. There is no need to simultaneously change several active skills.
4. **Fixed damage.** With growth of 7 and 5, checked increments of 1 / 1.5 / 2 on one set of 32 cards, 40. With regular gear, Berserker won 2 / 7 / 8, Guardian 5 / 7 / 8. With elite gear, respectively 29 / 28 / 31 and 26 / 27 / 29. The upper variant is stronger than the target range on elite gear with a small advantage on regular gear. The middle variant passed a separate check on new sets, provided above.

## Method and reproduction

In [CSV](../simulations/warrior-runs.csv) there are 268 series, 6,880 runs, including 1,728 in the final check. Indices 0 and 20 are used for scouting, 100 for selection, 200 for independent verification. The initial generator number is equal to `20261224 + 7919 × (start + i)`, where i ranges from 0 to n − 1. Series with identical indices deliberately repeat conditions. They cannot be summed as independent observations. Repeated runs for verification reproducibility are excluded from CSV.

- Real map cycle with step 1/60 s. The character level at the start equals the map level, experience is zero. There is no experience or loot carryover between runs. In the simulator, health and armor are updated upon level-up within a run, damage bonus is calculated based on the starting level. As a result, there is no discrepancy at level 40.
- Skills I / II / III at levels 1 / 6 / 10. Starting from level 8, the first skill gains pure_power and vampirism II. Berserker (bz) selects entry, key, a1, a2, c1; Guardian (gd) — entry, key, a1, a2, b1. Keystones are available sequentially at levels 6, 14, 22, 30, 40. Guardian starts countering attacks at level 30. Specialization route differs from the first audit. Control classes — sniper (sn) and pyromancer (py).
- Warrior moves toward the nearest target, uses a run over a distance of 100–235 when no recognized danger is detected, and attacks at base reach distance. In reach and full, it considers the "Cleave" range when intensity is sufficient. The bot avoids isolated dangerous zones, sectors, and new areas, checks potions once per second when health drops below 62%. This is behavior modeling; player statistics are not included.
- standard — the best of six available items on a slot, map level +2, luck 0.15. At level 5, choice is among three, with no first item. old — map level with the same luck. fast — map level +3 with luck 0.30. rare — the best of 25 guaranteed rare items on a slot, map level +3. This is an artificial upper investment cap. chest — a total set of 12 rewards from conditional quick victories via [game generator](../../src/core/run/rewards.ts), without guarantee of slot filling. This set does not model the path to the first victory. Unique and legendary items are excluded, crafting has not been applied. Item evaluation is approximate and does not optimize damage, critical hits, or resistance combinations.
- `base` — current game values. `swing` and `tempo` — percentage increases without and with defense. `flat`, `edge`, `blade` — fixed increases 1 / 1.5 / 2. Other combinations are defined in the `trials` simulator table. `boss` — number of boss encounters, `death` and `timeout` — reasons for defeat. `winSeconds` and `bossSeconds` count only wins. Other metrics are medians across all runs. `pool` and `armour` are measured before battle, `pool` includes the shield. `cleaveTargets` — hits on apply, zero if no applies are present.

To repeat the map comparison on map 40 from the project root in PowerShell execute

~~~powershell
$env:W_LEVELS = '40'
$env:W_GEAR = 'standard,rare'
$env:W_SPECS = 'bz,gd,sn,py'
$env:W_TRIALS = 'base,edge'
$env:W_N = '64'
$env:W_START = '200'
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/warrior.sim.ts --disable-console-intercept
~~~

For other rows substitute map, gear, spec, trial, n and start from CSV. Checked TypeScript, ESLint for simulation files and 936 game tests. Repeated guardian run with rare items on map 40 matched across all fields. Eight mobility lines after extracting bot's common logic matched the first audit.

## Check after implementation

[Class bonuses](../../src/data/progression.ts) are calculated based on saved level at world creation, level up, gear change, and in inventory. Saves do not require migration. [Tests](../../src/core/world/warriorGrowth.test.ts) check the 10 → 11 threshold, levels 1, 20, and 40, absence of double counting on gear change, and preservation of other classes' previous stats.

In the game simulation for testing, set `$env:W_TRIALS = 'live'`. The base and edge modes reproduce historical variants without applying new bonuses. In 25 control series with 1,056 runs starting at start=200, the number of victories matched the edge mode for the Warrior and the base mode for the Sniper and Pyromancer. Results on map 40 with rare items — 55/64 and 56/64 for the Warrior, 64/64 for the Sniper, and 63/64 for the Pyromancer. Manual verification of the game process remains a separate step.
