# Open temple route

**Status:** draft
**Stage:** M3 / design review · [#139](https://github.com/BlackUserSide/arpg_lost/issues/139)

## Goal

Explore the Sunken Ruins, choose which fights to take and hunt marked elites to wake the boss. Test one standard map. Chapter missions and other maps are outside this prototype.

## Rules

### Owner decisions

These decisions supersede the original #139 constraints on waves, clearing, rewards and the timer for this prototype. [Current runs](maps.md) still use gated rooms.

- Move freely across a continuous landscape. Remove arena confinement and staged waves.
- Each map has a random number of marked elites. Kill all marked targets to unlock the altar. Ordinary enemies are optional.
- Earn shards as enemies die. Killing 75% of the map population earns all six. Further kills grant no extra shards.
- On defeat, grant the extra map-level item only if the player activated the altar.
- Remove the five-minute failure condition. Keep the best speed bonus through 3:00 inclusive, the lower bonus after 3:00 through 4:00 inclusive and the base chest thereafter.

### Scoring

> PROPOSAL (agent): Count each original ordinary or elite enemy once, including marked elites. Exclude the boss, allies, summons and replacements from both the population and kill count.

For N original enemies and k eligible kills, award `min(6, floor(8 × k / N))` shards on settlement. With 80 enemies, kills 10, 20, 30, 40, 50 and 60 each earn a shard. With 81 enemies, the sixth requires 61 kills. Keep the earned amount on defeat as in the [current settlement](../../src/core/run/rewards.ts). Shards and altar progress are independent.

> PROPOSAL (agent): Measure active run time from the first playable step through boss death, including exploration and summoning. Show elapsed time and the current bonus. Compare exact elapsed time before display rounding. Preserve the [existing tier contents](../../src/data/maps.ts), death priority on a simultaneous kill and the current pause rules. Remove timeout warnings and the timeout outcome from this trial.

### Encounter behaviour

> PROPOSAL (agent): Place groups in the ruins before play. A landmark helps the player navigate. Crossing it never changes combat state.

- Generate a finite population from the map seed. Groups hold their positions until the hero comes close or a member takes a hit. A ranged opener alerts the group it hits. Other groups can join independently. No reinforcements arrive on a timer or on the last kill.
- Keep every road open from the start, including the approach to the altar. Show remaining marks from anywhere on the map. At a locked altar, point toward the remaining targets. After the last mark, direct the player to the altar. Keep the existing 90-unit interaction distance, readiness check and 1.5 s summoning delay. Arriving, shooting the altar or killing the last target never summons the boss automatically.
- Retreat along any walkable path, including back to the start. Pursuers can follow across landmarks. No automatic heal, despawn, reappearance or combat reset when the hero leaves view. Surviving enemies can follow the hero to the altar.
- Raised allies, hostile summons, decoys, traps, hazards, echoes and projectiles keep their existing lifetimes and targets. No cleanup at landmarks or altar activation. An enemy summoned by a skill is independent of the removed wave system.
- Dash and teleport keep their normal range and costs across roads. Respect solid terrain and stop at the first impassable edge. A ranged attack may cross any number of paths within its range. A solid ruin blocks a direct shot. Keep visual cover distinct from solid obstacles.

## Content

> PROPOSAL (agent): Use a fork around a collapsed shrine. At the fork, frame the upper colonnade and lower pool as alternate destinations. An eastern path connects them. A gap beside the shrine leads straight to the altar. The three landmarks are hunting grounds, with no entrance lines or rear gates.

```text
                     p     B     p
                   ↗   colonnade    ↘
                  /                   \
 H ──→ A ───── fork   ▓▓ shrine        junction ───→ T  K
    courtyard     ╰─────────────────→  │           altar
                  \                    │
                   ↘   dry pool       ↗
                     p     C     p
 H hero   A/B/C elite sites   p packs   ▓ solid rubble   T altar   K boss
 Arrows show sightlines. All paths allow travel both ways.
```

Distances below use world units along screen-right and screen-down ground axes, with H as origin. The [isometric camera](../../src/render/iso.ts) halves the vertical component before zoom. The drawing shows connections, not distances.

| Landmark | Spawn or interaction point | Sightline and route |
|---|---|---|
| Courtyard A | Elite at (550, 0) | Look east from H to the broken arch. Skirt it on either side. |
| Fork | No spawns at (950, 0) | B and C lie 500 right and 275 up or down in projected units. Use edge cues for marks outside the view. |
| Colonnade B | Elite at (1450, −550), packs at (1050, −650) and (1900, −600) | Gaps in the columns reveal the path south to C. |
| Dry pool C | Elite at (1450, 550), packs at (1050, 650) and (1900, 600) | The low bank leaves the east path visible. |
| Altar | T at (2550, 0), K at (2770, 0) after activation | From the junction at (2000, 0) look east between low plinths. |

Keep the central rubble within 120 units of (1400, 0). Leave the direct route at vertical offset +200 clear and the eastern crossing at 2000 open. Use visible cliffs and fallen masonry at the map perimeter. No invisible edge inside the ruins.

> PROPOSAL (agent): For a first test, roll 2–4 marked elites from the map seed. Start with elites at A, B and C and one in a randomly selected side pack. Sample distinct targets from those four in any order. Show a persistent mark over each target, an off-screen direction and a remaining count. Only the actual marked enemy's death removes its mark. Keep its identity if it moves. Unmarked elites never block the altar.

## Edge Cases

> PROPOSAL (agent): Use the following acceptance tests when the prototype is playable. Check the route with desktop and touch controls. No playtest results are available yet.

| Case | Action | Expected result |
|---|---|---|
| Navigation | Walk directly to T with marks alive, then backtrack via C and B. | No wall, teleport, camera cut or forced fight. T stays locked and indicates remaining marks. |
| Mixed pull | Hit B from range, cross to C, retreat to H and return. | Both groups can engage. No new wave, duplicated enemy, reset or clear event. |
| Mobility | Dash along the shortcut, teleport across a former room boundary, then aim through rubble. | Open ground allows full range. Solid rubble stops movement. Controls remain responsive. |
| Persistence | Leave an ally, trap, delayed attack and hostile pool behind. Fire along the path and across the shrine. | Effects obey normal lifetimes across landmarks. Only solid cover blocks a direct shot. |
| Marks | Replay a seed. Kill an unmarked elite, then the marked ones out of order, including one killed by an ally far from its spawn. | Same initial marks. Only marked kills count. The last unlocks T exactly once. No automatic summon. |
| Rewards | Kill 59, 60 and 80 of 80 original enemies. Repeat with extra summons killed. | 5, 6 and 6 shards respectively under the proposed rule. Summons do not change the result. |
| Defeat | Die beside the unlocked altar before interacting, then in a separate run die during summoning. | Only the second defeat grants the extra item. A repeated activation cannot duplicate it. |
| Speed | Win at 3:00, one step later, 4:00, one step later and past 5:00. | Highest, lower, lower, base, base. Waiting never ends the run. |
| Readability | Approach the fork from both directions, then drag aim near the touch buttons. | Visible marks follow enemies. Off-screen cues distinguish alternate paths and leave touch controls clear. |

## Open Questions

Owner confirmation needed before coding.

- [ ] Approve this forked layout, the 2–4 target range and the four eligible elite positions?
- [ ] Confirm the shard formula and exclusions. Should kills by allies count toward shards?
- [ ] Confirm pursuit across the map and into the boss fight. Test the risk of pulling the entire map and losing pursuers behind rubble.
- [ ] Decide pack sizes, alert distance and any disengagement rule after reviewing the route. Check combat density and mobile performance before expanding beyond this map.
