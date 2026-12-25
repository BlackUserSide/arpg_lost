# Sniper, pyromancer and cryomancer in the campaign

[Summary comparison](focus-summary.csv) · [2,436 battles](../simulations/focus-battles.csv) · [40 hero loadouts](../simulations/focus-loadouts.json) · [Original campaign](journey-audit.md)

**First, fix the calculation of small fire orbs and verify how the cryomancer applies freezing.** The sniper's large variance is tied to specific gear and the frequency of full-auto shots. The pyromancer's cleanup speed increases due to explosions and the third level of fire orb. Each effect's contribution depends on the build. Transferring percentages from individual battles directly to 20–25 hours of campaign play is not feasible.

## Where does time go?

Average across five initial runs for class and build combinations. Time excluding menu interactions. Successful map time includes only winning attempts. The "losses" column accounts for time until death or limit expiration.

| Hero and build | Tasks, h | Boss maps, h | Losses, h | Defeats in five series |
|---|---:|---:|---:|---:|
| Sniper · normal | 14,19 | 1,23 | 0,00 | 0 |
| Sniper · defense | 15,68 | 1,36 | 0,27 | 16 |
| Pyromancer · normal | 14,67 | 1,19 | 0,16 | 24 |
| Pyromancer · defense | 15,36 | 1,24 | 1,11 | 163 |
| Cryomancer · normal | 16,22 | 1,31 | 0,54 | 67 |
| Cryomancer · defense | 17,87 | 1,44 | 4,26 | 432 |

With the defense build, the cryomancer suffers an average of 3.72 hours of losses within maps—about two-thirds of the difference between strategies. In chapters VII–VIII, average health and armor upon entry increase from 825 to 879, while armor drops from 58 to 35. Simply weighing the bot's defensive stats does not guarantee survivability. Results depend on drop rates, upgrade order, kill speed, and control.

## Sniper

In the sn1 run the hero finished in 13.76 hours with breaks, in sn4 — in 19.05 hours. Both runs won all 355 attempts. In sn1, [glass_cannon_crown](../../src/data/items.ts) is equipped at all selected points, while in sn4 it is absent. It provides a 1.5 damage multiplier when the incoming damage multiplier is 1.4. The ranged bot never died during ten initial sniper campaigns. This significantly reduces the observed value of such a choice.

| Changes in tasks | sn1 | sn4 |
|---|---:|---:|
| Take second hero's helmet | +25,0% | −27,8% |
| Take second hero's weapon | +3,6% | −5,9% |
| Disable only crown damage multiplier | +19,1% | — |
| Reduce crown bonus from 50% to 25%, preserving risk | +6,5% | — |
| Lower maximum distance bonus from 50% to 30% | 0,0% | +2,8% |
| Apply 0.65 burst coefficient also to item bonuses | +2,9% | +11,9% |
| Reduce elemental bonuses on gloves, amulet, and rings by 20% | +1,9% | +10,2% |

Percentages show the median duration change in win pairs. Each cell contains 12 pairs, except for the absence of the crown. A plus sign indicates a longer battle. The unique helmet noticeably accelerates strong builds. The overall weakening of item bonuses hit the slower hero the hardest.

[Salvo](../../src/data/classes.ts) fires five projectiles. [Impact calculation](../../src/core/world/actions.ts) multiplies the weapon roll by 0.65, then [adds flat damage](../../src/core/combat/damage.ts). This interpretation of the coefficient needs to be individually agreed upon. Fully disabling the distance bonus added 4.7% to the median task time, disabling additional penetration from specialization — 0.5%. Sniper gains penetration as well on the third level of salvo. Priority check order — crown risk across different classes, then damage from additional sources. No immediate reasons to change range and penetration.

## Pyromancer and general fire ball

According to [skill description](../design/classes.md) and [weapon contract](../../src/core/world/content.ts), each of the three small spheres deals 35% damage. [Sphere creation](../../src/core/world/projectiles.ts) reduces the base range. Then upon impact, at full size, flat damage is added. For equal add-ons and multipliers before defense, it becomes `0.35 × base + add-on` instead of `0.35 × (base + add-on)`.

Check on two stationary targets repeats the geometry of the [dispersion test](../../src/core/world/levelEffects.test.ts). Fixed base damage of 20 fire, without crits, armor, or resistances. The first target is hit by the main explosion, the second by one small projectile.

| Fire add-on | Main hit | Small now | Small at 35% |
|---:|---:|---:|---:|
| 0 | 20 | 7 | 7 |
| 20 | 40 | 27 | 14 |
| 60 | 80 | 67 | 28 |

In diagnostics with a multiplier of 0.35 for the entire quest, pyromancers took 2.6% more time in 23 pairs of victories. For cryomancers, the increase amounted to 6.9% in 42 pairs. Victories increased to 24 instead of 23 and to 45 instead of 43. Based on this small sample, we cannot conclude that the change will reduce mortality. The first revision should preserve the damage of the main sphere, tags, conversion, statuses, prohibition of repeated division, and use of parent modifier snapshot. Check separately the base, bonuses, and mixed elements.

For pyromancers, disabling the spread mechanic while maintaining the third level increased quest duration by 12.2%, reducing the main skill to the second level decreased it by 17.8%. Disabling the explosion key node reduced it by 6.6%. In 24 base quests, 2,603 explosions upon death were recorded. The counter reflects activations, including those without adjacent targets. In early stages py1 also carried the crown. On stages 16 and 21, disabling its multiplier added 21.8% time in six pairs. Later the helmet was replaced.

## Cryomancer

[Frost Nova](../../src/data/classes.ts) slows by 2.5 seconds. The input node extends the slowdown by 40% to 3.5 seconds. For freezing enemies, they must be slowed **before impact**. With a base recharge of 3 seconds, there remains a narrow window for reapplying Nova. [Bot](../../tools/sim/mapPolicy.ts) applies it only nearby when three or more enemies are alive. In the route, cr_b1 is taken; the alternative cr_a2 adds slowdown to the staff's basic attack.

| Variant in 48 quests | Victories | Freezes of living targets | Explosions on death | Change in time in pairs of victories |
|---|---:|---:|---:|---:|
| Standard route | 43 | 0 | 4 | — |
| Disable key node | 43 | 0 | 0 | 0,0% |
| Allow Nova on one target up to 150 units | 45 | 0 | 2 | −0,6% |
| Replace cr_b1 with cr_a2 at level 28 | 46 | 97 | 188 | 0,0% |
| Combine the replacement with a more frequent new one | 46 | 122 | 187 | −1,7% |

In the base, 409 applications of the new one are registered. [Status event](../../src/core/world/statuses.ts) is not triggered if the attack kills the target, so four explosions with zero registered frozen enemy lives are possible. [Explosion](../../src/core/world/deathExplosions.ts) takes into account the status from the last hit. The replacement of cr_b1 works only on late stages. Its effect on tempo is mixed with the loss of cold and shield damage bonuses. It's best to first test the available early slowdown and the bot's separate behavior against a single target. Simple damage increase against frozen targets hardly helps on a well-tested route.

When switching only the specialization of a cryomancer to corresponding pyromancer nodes, the tasks accelerated by 10.7%. The reverse switch slowed down the pyromancer by 9.9%. For a defensive cryomancer, dc4, replacing the weapon with a regular cr4 staff resulted in 11 wins instead of 7 out of 12. At stage 38, in cr4, a unique heart_of_winter was used with fire-to-cold conversion and slowdown. At the same time, weapon properties were changed, so the conversion effect is not separately established.

## Stones and cost application

On the main skill in selected states there are [«Pure Power» and «Vampirism»](../../src/data/supports.ts). The first provides more damage with a cost multiplier of 1.4, the second restores health with a cost multiplier of 1.2. Checking only the bonus cost retention preserves the useful stone effect. This is a diagnostic limit.

| Variant for main skill | Sniper | Pyromancer | Cryomancer |
|---|---:|---:|---:|
| Swap stones with partner hero | 0,0% | 0,0% | 0,0% |
| Remove «Pure Power» | −1,6% | −6,8% | −3,8% |
| Remove "Vampirism" | −6,0% | −9,2% | −8,4% |
| Remove bonus cost for "Pure Power" | −8,5% | −16,6% | −18,6% |
| Remove bonus cost for "Vampirism" | −6,0% | −9,4% | −8,6% |

When removing the bonus for "Pure Power," the frequency of main skill applications per minute increased from 26 to 36 for a sniper, from 33 to 49 for a pyromancer, and from 32 to 48 for a cryomancer. Removing "Vampirism" cost the pyromancer and cryomancer one victory relative to base. Comparing only successful attempts hides this risk. Reducing cost for all classes is currently risky. It's better to let the bot compare both combinations with one stone and check effectiveness taking into account deaths and available resources.

## How to read the data

Eight [original runs](../simulations/journey-runs.csv) have been replayed again. All 3,038 rows matched in values. sn1 and sn4 are the fastest and slowest regular sniper series, py1 and py4 are similarly for the pyromancer. cr2 and cr4 are compared with protective dc2 and dc4 of the same indices. This is a sample for diagnosing extreme cases. It does not provide the probability of an item drop or the frequency of issues for players.

In [states](../simulations/focus-loadouts.json) saved items, levels, points, active skills, and stones before the first mission of stages 16, 21, 32, 38, and 40. For the first four stages, respectively 7, 7, 6, and 5 rooms were set in the area below the target level. For stage 40 with the same initial state, the stage 40 boss map consisting of three rooms and a necromancer battle is immediately launched. The normal path includes preparation for this boss, so the boss trial serves as a stress test. New initial values equal `84561 + 7919 × stage + 104729 × index`, with indices 0, 1, 2. The modified build starts the battle anew. Loot and outcome are not carried over between variants.

In [log](../simulations/focus-battles.csv) 2,436 runs, including 120 base and 120 control runs matching across all dimensions. Temporary diagnostic copies of [simulator](../../tools/sim/campaign.sim.ts) and [management](../../tools/sim/mapPolicy.ts) were used. They are not included in the build. Permanent materials — states, raw data, summary, and methodology. For comparison, one profile, stage, and initial number were used. Changes in actions may alter subsequent random rolls.

In [summary](focus-summary.csv) n — all trials, baseWins and wins — victories in original and modified variants, both — pairs where both variants won. medianPct — median of such pairs for `100 × (new time / original time − 1)`. baseTime and trialTime — average seconds until any outcome. Other action and status counters are summed. Missions and boss maps are separated. Percentages for individual factors are not aggregated.

| Code | Change |
|---|---|
| base, control | Original battle and independent repetition of the same input |
| weapon, helmet, otherGear | Swap weapon, helmet, or other six slots inside a pair |
| crown, crown25 | Disable crown damage bonus or reduce it to 25% without changing its price |
| key, pierce, distance30 | Disable key node, disable sn_a1, or limit distance bonus to 30% |
| rank, noEffect | Second-level main skill or third-level skill without special effect |
| secondOff | Disable sniper trap or mage's new skill |
| otherSpec | Replace prefix py and cr of taken nodes without changing other passives |
| nova, slow, slowNova | Reduce restriction on nova usage by bot, replace cr_b1 with cr_a2 or both changes |
| frost, frostNova | Test 20% slow from fire ball for two seconds, separately and with more frequent nova |
| gems, power, vamp | Swap all gems inside a pair or remove one gem from main skill |
| costPower, costVamp | Compensate gem bonus by dividing base cost of main skill by gem multiplier |
| flatGear, lessFlat | Disable or reduce added_* bonuses by 20% for gloves, rings, and amulets |
| split35, volley65 | Apply 35% for small spheres or 65% for volley to total damage before defense |

## Change Order

1. Fix small sphere flat damage ratio via test and correct it. Verify conversion to cold, crit, and hit effects. Keep current volley behavior until separate decision on its coefficient is made.
2. Test early slow from cryomancer on five full series of each strategy. Compare number of freezes, deaths, fails over time and battle against single boss.
3. Check the intermediate bonus value of the crown for carriers of all classes with different frequencies of incoming attacks. Compare the impact on the gap between strong and weak sets. Save gem prices until more economical combinations are identified for comparison.
4. Then repeat the full check of all specializations and manual measurement of cooldowns. Continue until results confirm a universal coefficient for the campaign lasting 20–25 hours.
