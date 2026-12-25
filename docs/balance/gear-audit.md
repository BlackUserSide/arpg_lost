# Gear and crafting after the Warrior buff

[3 792 battles in 130 series](../simulations/gear-runs.csv) · [Gear collection timelines](../simulations/gear-economy.csv) · [Simulator](../../tools/sim/gearAudit.sim.ts) · [Previous analysis](warrior-balance-analysis.md)

## Solution

Keep current class stats, base items, crafting prices, and tier weights until real-world progression speed is verified. Under current rules, after 20 conditional victories with crafting, both warrior branches win 75–81% of battles on map 40. With 12 victories, results depend much more on luck. If the desired preparation period is closer to 12 victories, a tested acceleration method is available below. Such a period has not been defined yet.

In the previous audit, 14–16% of warrior victories were attributed to choosing among six suitable items per slot without crafting. "Standard gear" in that comparison included magical and rare items. This result cannot be transferred to any hero reaching map 40.

## How much does crafting provide?

The model starts with an empty gear set and zero budget. For a 40-level hero, rewards from map 38 battles are pre-generated in advance—three items per chest. Then the bot selects items by class and proceeds through map 40. The table compares the same 36 initial generator numbers, indices 500–535. For 12 victories, the first 36 out of 48 outcomes are taken.

| Battles on map 38 | Berserker | Guardian | Sniper | Pyromancer |
|---|---:|---:|---:|---:|
| 12, with crafting | 9/36 | 15/36 | 18/36 | 14/36 |
| 16, with crafting | 23/36 | 23/36 | 30/36 | 23/36 |
| 20, with crafting | 29/36 | 27/36 | 34/36 | 26/36 |
| 24, with crafting | 29/36 | 32/36 | 33/36 | 34/36 |
| 24, without crafting | 7/36 | 6/36 | 12/36 | 3/36 |

The median number of random stats on a warrior's set increases from 33 after 12 wins to 39, 47, and 48 after 16, 20, and 24 wins respectively. The initial budget and expenses after 12 wins are median 133.5 and 130 shards, and after 24 wins — 296 and 204. With 24 wins and no crafting, there are only 28 stats on the set by median. Access to additional stats provides significantly more benefit than simple luck of finding a good item.

For each period, the bot reselects the best set from all accumulated loot and spends one time slot. This is an alternative scenario. This approach saves expenses on replacing already upgraded items. Small fluctuations between periods are possible due to base changes, random stats, and bot behavior. One win out of 36 changes the result by 2.8 pp.

## Should we improve property quality?

On identical 48 sets after 12 wins, four variants were compared. For each, map wins at 40 are shown. Moderate changes affect both drop and crafting simultaneously.

| Variant | Berserker | Guardian | Sniper | Pyromancer |
|---|---:|---:|---:|---:|
| Current tiers, no crafting | 3 | 1 | 6 | 3 |
| Moderate change, no crafting | 5 | 5 | 9 | 6 |
| Current tiers, with crafting | 13 | 22 | 28 | 20 |
| Moderate change, with crafting | 35 | 35 | 38 | 26 |

With crafting and current tiers, the Berserker reached the boss 36 times and won 13 times, the Guardian 39 times and won 22 times. Both warriors lost due to deaths. The Sniper had 16 time-outs and 4 deaths. The Pyromancer had 2 time-outs and 26 deaths. The overall win percentage hides different reasons for losses.

For the berserker, when tier changes occur, 23 defeats turn into victories and one victory turns into a defeat. For the guardian, these numbers are 14 and 1, for the snipe 11 and 1, for the pyromancer 9 and 3. With 24 chests involving crafting, the moderate variant already yields 34, 34, 35, and 36 victories out of 36. On the map, after 12 victories on map 35, the map 33 situation is ambiguous. In the same four branches, there were 19, 17, 19, 15 victories out of 24, now 19, 20, 18, 17.

| Weights T1 / T2 / T3 / T4 / T5 | Chance T1–T2 | Chance T4–T5 |
|---|---:|---:|
| Current 10 / 25 / 50 / 80 / 100 | 13,2% | 67,9% |
| Moderate 10 / 25 / 50 / 50 / 25 | 21,9% | 46,9% |
| Strong 15 / 35 / 50 / 25 / 5 | 38,5% | 23,1% |

The weight values change linearly between item levels **30 and 40**. Up to level 30 inclusive, original weights are preserved, and beyond level 40, final weights are applied. The percentages in the table are calculated for levels 40 and above. Tier-specific items are not affected. On existing items, new weights would only apply to new crafting rolls.

Even a moderate adjustment accelerates already strong heroes. When selecting from 25 rare items on a slot, the median victory time for the snipe changes from 120.8 to 101.3 seconds, for the pyromancer from 132.6 to 116.8 seconds. The berserker accelerates from 127.6 to 116.3 seconds, and the guardian from 129.3 to 116.3 seconds. In all cases, there are 23–24 victories out of 24. The strong variant is not recommended.

## Bases, item selection, and individual stats

Exploration series on map 40. In each slot, one item is selected from six available options, without crafting. The table shows victories out of 24. Class-based selection considers skill type, attack or spell speed, regeneration portion, and defense. This is an approximate method for comparing items.

| Variant | Berserker | Guardian | Sniper | Pyromancer |
|---|---:|---:|---:|---:|
| Previous audit selection | 4 | 5 | 5 | 5 |
| Class-based selection | 5 | 7 | 7 | 7 |
| Only new weapon bases | 6 | 8 | 11 | 8 |
| Only new defensive bases | 9 | 9 | 11 | 11 |
| Both base groups | 11 | 9 | 16 | 10 |
| Only moderate tiers | 10 | 10 | 15 | 9 |
| Only strong tiers | 19 | 19 | 16 | 18 |
| Both base groups and moderate tiers | 17 | 20 | 20 | 17 |

Experimental bases at levels 30 and 40 repeat senior templates with multipliers of 1.4 and 1.9 on base weapon or armor and shield damage. Speed, critical chance, and built-in properties are preserved. In [generator](../../src/core/items/generate.ts) each available base has equal weight. Adding both base groups increases the number of bases at level 40 from 40 to 70. The share of rings before rarity selection drops from 10% to 5.7%, and amulets from 7.5% to 4.3%. This is why the test with a fixed number of items per slot overestimates the result's applicability. After 12 chests without crafting, both base groups yielded only 1, 1, 1 and 2 wins out of 24. For base line development, it's best to first preserve the probability of each slot.

On the same 24 maps with class selection, one bonus to the set was added. Initially, berserker and guardian had 5 and 7 wins respectively. With +100 health it became 7 and 12, with +150 armor 12 and 11, with +20 point resistance to all three resistances 6 and 9, with +20 physical damage 12 and 8, with +5 life regeneration per second 10 and 13. Bonus costs are not equal. This is a sensitivity test; based on this, no property price can be assigned or declared superior.

## Time to gather from zero

One sequence of 1,500 rewards for warriors per map 38 per speed threshold. In the cell median and 90th percentile of win counts. In 90% of sequences the goal was achieved no later than the second number.

| Goal | 2 items | 3 items | 4 items |
|---|---:|---:|---:|
| Any sword | 5 / 15 | 3 / 10 | 3 / 8 |
| Rare sword from chest | 41 / 138 | 23 / 75 | 14 / 49 |
| Sword with 6 affixes through crafting | 7 / 15 | 5 / 10 | 4 / 8 |
| Fill 8 slots | 13 / 24 | 9 / 16 | 7 / 12 |
| 8 items with 6 affixes through crafting | 29 / 35 | 20 / 25 | 15 / 18 |
| 8 rare items only from chests | 121 / >200 | 68 / 123 | 42 / 77 |

Here, for each goal, the cheapest way to reach the number of affixes is independently chosen, regardless of base quality and usefulness of affixes. Fragments from broken items are excluded from the budget. In 12 average victories, a rare sword dropped in 475/1500 series, and a sword with six affixes could be obtained in 1413/1500. Unique and legendary items are not used or broken. Observation ends after 200 chests; in CSV value 201 means the goal was not achieved by that point.

## Constraints and next check

The bot uses real [rewards](../../src/core/run/rewards.ts), [crafting operations](../../src/core/items/craft.ts) and [battle](../../tools/sim/mapPolicy.ts). Crafting priority is weapon, gloves, amulet, two rings, chest, helmet, boots. Rarity increases, then affixes are added up to six, as long as fragments are available. Essence, affix replacement, income from stones, and total account inventory are not used. The hero has a starting weapon of the class when the slot is empty. Skills III, two support II, and specialization routes from warrior audit are present.

The number of victories on the previous map is assumed. The test does not measure the probability of achieving these victories, actual farming time, initial gear set upon first entry, cost of intermediate upgrades, and the impact of losses on income. For the next solution, it would be most useful to check sequential completion of maps 30–40 while preserving equipment, currency, and expenses between attempts. Metrics — number of repetitions until first victory, cause of defeat, gear substitutions, and remaining shards. If players get stuck with reasonable crafting usage, compare current rules with a moderate scale on the same route.

## Reproduction

[Simulator](../../tools/sim/gearAudit.sim.ts) modifies data only in memory. Example for PowerShell from the project root

~~~powershell
$env:G_SPEC = 'bz'
$env:G_LEVEL = '40'
$env:G_MODE = '12'
$env:G_START = '500'
$env:G_N = '48'
$env:G_VARIANTS = 'fit,craft,tiers,tierscraft'
$env:G_ECON = '0'
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/gearAudit.sim.ts --disable-console-intercept
$env:G_ECON = '1'
$env:G_START = '1000'
$env:G_N = '1500'
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/gearAudit.sim.ts --disable-console-intercept
~~~

Columns spec, map, mode, start, n, variant define launch parameters. bz / gd / sn / py — berserker, guardian, sniper, and pyromancer. standard and rare — selection from 6 suitable or 25 rare items per slot. The number in mode means the number of victories on the map two levels below the target. legacy — original selection rule, fit — selection by class. craft adds crafting, tiers and strong modify weights, weapons / defences / bases add weapons, defense, or both groups. Other short names are listed in probes.

Inside the series generator map receives 20261224 + 7919 × (start + index), mining and crafting generators are separated from combat. Changing the base composition changes the sequence of subsequent items. For the same map number, the same initial randomness is compared, guaranteeing identical loot upon switching tables. In outcomes each letter corresponds to one attempt in order, W — victory, D — death, T — timeout. boss and withWeapon — number of attempts with boss and equipped weapon. winSeconds — median time of only winning attempts. pool — health with shield, slots — occupied slots, rares and affixes — rare items and random properties, earned and spent — available and spent shards. These metrics and armour — medians of all attempts in the series. In economic CSV byN — number of sequences reaching the goal at the N-th victory.
