# Campaign variety for Basic Launch

**Status:** draft
**Stage:** Basic Launch · [Issue 54](https://github.com/BlackUserSide/arpg_lost/issues/54)

## Goal

Give players a reason to change how they move and fight when the campaign returns to familiar environments. The designer relayed one playtest complaint: the game felt like two maps with one kind of enemy, the maps looked unfinished and the gates looked poor. The player's map level is unknown. There was no specific feedback on the boss or on continuing after map 40.

## Rules

**Before ZBT-1**, add [new enemy types](https://github.com/BlackUserSide/arpg_lost/issues/72) to campaign waves. Changing the mix of existing enemies alone does not meet this requirement. The designer confirmed [four roles and their debut maps](mobs.md#zbt-1-campaign-additions-2026-12-27). Repeat encounters depend on the story of each enemy.

The designer confirmed the following additional minimum for Basic Launch. All three rows are required.

| Launch essential | Reason |
| --- | --- |
| Add combat rooms and distinguish wave compositions by zone | The player perceived one enemy type despite seven available types. Both environments draw from the same rooms and share the seven base enemy types. |
| Improve environment detail and gate visuals | The player specifically called out unfinished maps and poor-looking gates. |
| Add a second boss | The same encounter ends every map. This is a designer priority, with no direct player complaint about the boss so far. |

The existing two environments and single boss are insufficient for the agreed launch scope. The evidence does not establish whether a third environment is needed.

## Content

The [map configuration](../../src/data/maps.ts) changes the environment every ten maps. Wave enemies unlock by map level across both environments.

| Maps | Environment | Available wave enemies |
| --- | --- | --- |
| 1–10 | Temple | Zombie, runner and archer, then shieldbearer at 5 and bone thrower at 10 |
| 11–20 | Crypt | Same five, then gravedigger at 15 and cultist at 20 |
| 21–30 | Temple | All seven, plus Bone Berserker on 25, 26 and 29 and Dark Priest on 30 |
| 31–40 | Crypt | All seven, plus Bone Berserker on 37 and 39 and Dark Priest on 32, 33 and 38 |

Every band shares four elite modifiers, one boss arena and the necromancer. The [run generator](../../src/core/run/run.ts) picks three distinct rooms from Hall, Pillars, Crossing and Gallery. That gives 24 orders but only four sets. Any two runs share at least two rooms. The [Bone Berserker](mobs.md#bone-berserker) introduces a locked charge on map 25.

### Targeted sessions

At revision `3cf2acb`, a Berserker bot cleared all 42 independent runs. For each map, use [classAudit](../../tools/sim/classAudit.sim.ts) with `AUDIT_CASE=rareMove` and `play('warrior', level, 'bz', i * 104729, 20, true)` for i = 1 through 6. Chapters were disabled. Each level used fresh level-matched gear. Times are medians in seconds, with boss time measured from spawn to victory.

| Map | Wave enemy types across six runs | Run | Boss |
| --- | ---: | ---: | ---: |
| 10 | 5 | 111 | 21.5 |
| 19 | 6 | 129.5 | 24 |
| 20 | 7 | 145.5 | 22 |
| 30 | 7 | 132 | 20.5 |
| 31 | 7 | 142 | 20 |
| 36 | 7 | 147 | 23 |
| 40 | 7 | 153.5 | 26.5 |

At each level the six seeds produced five distinct room orders and six distinct ordered lists of enemy IDs across all combat waves. Reusing seeds controls the comparison across levels. The counts describe generated variety. One well-equipped bot cannot measure player interest, visual quality or the effort to reach map 40.

## Edge Cases

The designer deferred the decision on progression beyond map 40 until playtesting. [Unlocked maps remain replayable](../../src/core/run/progress.ts) in the current build. Keep experimental chapters in their separate dev profile. [Keys](endgame.md) remain a separate design decision after ZBT-1. Neither is required to test the linear campaign.

## Open Questions

- Which room layouts, wave mixes and second boss mechanics should production use?
- After map 40, what motivates another run and what do players feel is missing?

> PROPOSAL (agent): Replay maps 30 and 31 on the same hero, then 36 and 40. Ask players which threats changed their first target, which room changed their route and whether the gate looked finished. After victory, record whether they choose another run and why. Ask about the boss separately to distinguish fatigue with the final fight from fatigue with the rooms leading to it.
