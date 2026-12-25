# Combat Check for Chapters VII and VIII

[1 830 battles](../simulations/chapter-battles.csv) · [122 result groups](chapter-combat-summary.csv) · [Simulator](../../tools/sim/chapters.sim.ts) · [Campaign Project](campaign-chapters.md)

**For the next full run, I suggest 6 rooms before maps 31–35 and 5 before maps 36–40.** When there were three rare items on a slot, reducing the number of rooms from six to five in Chapter VIII gave the Trapper 14 wins instead of 8 out of 15 and to the Cryomancer 14 instead of 9. On stage 39, the Trapper with six rooms lost all three attempts. Strong builds hide this risk.

## How results change with different gear setups

The table shows wins from 30 attempts per specialization across both chapters. Time is the average duration of a successful task with six rooms and selecting from 12 items. Boss maps include three rooms and a Necromancer. For these, the table shows a set of three candidates for the slot.

| Hero | 6 rooms, 12 items on slot | Time, s | 6 rooms, 3 items | 5 rooms, 3 items | Boss, 3 items |
|---|---:|---:|---:|---:|---:|
| Berserker | 30 | 180 | 29 | 29 | 29 |
| Guardian | 30 | 176 | 29 | 29 | 29 |
| Sniper | 30 | 153 | 29 | 30 | 29 |
| Trapper | 30 | 190 | 23 | 29 | 30 |
| Pyromancer | 30 | 163 | 29 | 29 | 29 |
| Cryomancer | 30 | 197 | 21 | 26 | 24 |

With three candidates on the slot in five rooms, there were 5 deaths and 3 timer overruns versus 5 and 15 in six rooms. The Cryomancer won 24 out of 30 boss maps, losing three times due to death and three times due to timer. Reducing the tasks leaves this risk. The next check for him will be damage per target and defense in battle against the Necromancer. The Warrior with limited selection died in both specializations. There is no basis for general weakening of the Warrior's defense based on these data.

## Change of one parameter

In all rows below, 180 attempts with selection from 12 rare items. Basic selection considers weapon, damage, speed, and defense. Average time to victory includes seconds of failed attempts divided together with successful ones by the number of victories.

| Variant | Victories | Deaths | Timer | Average time to victory |
|---|---:|---:|---:|---:|
| 5 rooms | 180 | 0 | 0 | 148 |
| 6 rooms, basic | 180 | 0 | 0 | 176 |
| 7 rooms | 176 | 0 | 4 | 211 |
| 6, moderate defense priority | 178 | 1 | 1 | 191 |
| 6, high defense priority | 168 | 2 | 10 | 223 |
| 6, enemy health growth 0.46 instead of 0.40 | 177 | 1 | 2 | 195 |
| Boss map | 180 | 0 | 0 | 126 |

Increasing defense weight raised average health and shield sum from 735 to 839. The hero stayed under fire longer and received on average 90 hits instead of 73. Maximum defense priority led to five defeats of the trapper and six defeats of the cryomancer. For the first version, we keep the basic evaluation and current enemy health curve.

Independently tested 30 attempts of the trapper with retreat to half a second when setting a trap at close range. 30 wins out of 30 in both variants, average time 191 versus 190 seconds. No advantage detected. The variant with three retreat candidates was not tested.

## Duration assessment of main chapters

| Hero | VII, 6 rooms, 12 items | VIII, 6 rooms, 12 items | VII, 6 rooms, 3 items | VIII, 6 rooms, 3 items | VIII, 5 rooms, 3 items |
|---|---:|---:|---:|---:|---:|
| Berserker | 3,96 | 3,72 | 4,35 | 4,33 | 3,70 |
| Guardian | 3,91 | 3,63 | 4,27 | 4,47 | 3,81 |
| Sniper | 3,21 | 3,43 | 3,64 | 5,12 | 4,18 |
| Trapper | 3,92 | 4,19 | 4,53 | 9,68 | 5,39 |
| Pyromancer | 3,24 | 3,77 | 4,45 | 4,71 | 4,18 |
| Cryomancer | 3,89 | 4,48 | 7,06 | 8,14 | 5,22 |

Times are calculated separately for quests and boss maps using the formula `(seconds of all attempts + 15 × attempts) / wins × required wins / 3600`. In VII there are 70 quests, in VIII — 65, plus five bosses. Pauses are conditional. The calculation averages five stages of a chapter, so 9.68 hours for a trapper do not guarantee passing stage 39. With five rooms in VIII, the ratio of maximum to minimum is 1.46. In VII with six rooms and three candidates, the ratio remains 1.94. The overall target of 20–25 hours requires continuous verification.

## Final Cut Cost

Across 65 quests, removing 65 rooms costs 130 shards and an average of 9.75 essences. To preserve first-clear income in the prototype, add 2 shards and 0.15 essence per chapter VIII quest completion. Check spending before adding automatic compensation to the game.

In a separate [experience calculation](campaign-chapters.md) with five rooms in VIII and the previous bonus of 27%, all 1,000 heroes reached level 39. To maintain the expected experience for six rooms, the multiplier for five rooms should be `1,27 × 6 / 5 = 1,524`. With a bonus of **52.4% only for the first completion of quest VIII**, all 1,000 heroes reached level 40, and there were no closed level rewards from bosses due to first wins. The VII bonus remains at 27%. This calculation covers runs without losses. Heroes also gain experience on repeated attempts.

## Methodology and limitations

- For each target 31–40, three initial numbers are taken according to the formula `20261224 + 104729 × index + 7919 × target`, index 0–2. The hero at the target level, the quest at one level below, and the boss at the target level. Independent battles through the game engine with a step of 1/60 seconds. The quest counts as clearing the last room until reaching the altar. New interactive targets, item transport, crafting, and resource consumption between battles are absent.
- In each slot, the best of 12 allowed rare items at the hero's level or the first three candidates is selected. These are controlled sets. Their availability during actual gameplay has yet to be measured. Defense variants add 0.5 or 1.5 to the item's evaluation for defensive properties. Different lengths use the same initial number, but the generator may choose different rooms and waves.
- All regular points are spent taking into account node costs. Four specialization points up to level 36, then five. Skills at level 3: pure_power and vampirism of the second tier stand on the main tier. Maximum damage is measured in fractions of health and armor sum. lastHit — the last recorded hit, which may not have caused death.
- In the log, short, base, long correspond to 5, 6, 7 rooms. balanced and guard increase defense weight, tough changes monsters' health, retreat checks a trap, boss enables the boss. scarce, scarceShort, and scarceBoss limit item selection. In the summary, p90Win — the 90th percentile of win time, meanBossWin — the average battle duration after boss appearance in winning runs.

To repeat from the root of the project, it is sufficient to execute the command below. Variables CH_SPECS, CH_N, and CH_TRIAL limit specializations, number of series, and variant respectively.

```powershell
node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/chapters.sim.ts --disable-console-intercept
```
