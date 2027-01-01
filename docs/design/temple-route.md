# Open temple route

**Status:** approved for the isolated prototype only
**Stage:** M3 / prototype design · [#139](https://github.com/BlackUserSide/arpg_lost/issues/139) · [#143](https://github.com/BlackUserSide/arpg_lost/issues/143)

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

Count each original ordinary or elite enemy once, including marked elites. Exclude the boss, allies, summons and replacements from both the population and kill count. Keep earned shards on defeat.

For a fixed population `N > 0` and `k` distinct eligible deaths, the total is `min(6, floor(8 × k / N))`. Shard number `i` requires `ceil(i × N / 8)` kills. The sixth therefore requires exactly the first integer at or above 75%. Rounding the percentage first can pay early. Rounding each eighth up separately can pay late.

| Initial enemies | Kill thresholds for shards 1–6 | Just below cap | At cap |
|---|---|---|---|
| 70 | 9, 18, 27, 35, 44, 53 | 52 → 5 | 53 → 6 |
| 80 | 10, 20, 30, 40, 50, 60 | 59 → 5 | 60 → 6 |
| 81 | 11, 21, 31, 41, 51, 61 | 60 → 5 | 61 → 6 |

Freeze the original roster before play. Count the first death of each roster member regardless of the killing blow, including an ally, trap or lingering effect. A raised ally has no roster slot. Neither a revived enemy nor a replacement with a new ID can earn another kill. Use the same first death for a marked target's progress.

With 70 enemies, rushing just the marks earns zero shards. Clearing two, three or four whole marked groups yields two, three or four shards respectively. Even five full groups fall short of six shards. Players can skip the final 17 enemies once they reach 53 kills.

Show progress as kills occur. Count deaths in the final step before resolving the outcome, preserving [hero death priority](../../src/core/run/run.ts). Grant the earned total once on victory or defeat. The cap applies only to kill shards. Keep [item salvage](../../src/core/run/rewards.ts) separate. Unlocking the altar changes neither shards nor the defeat item. Only accepted activation secures that item.

Measure active run time from the first playable step through boss death, including exploration and summoning. Show elapsed time and the current bonus. Compare exact elapsed time before display rounding. Preserve the [existing tier contents](../../src/data/maps.ts) and the current pause rules. Remove timeout warnings and the timeout outcome from this trial.

### Encounter behaviour

Place seven groups of ten enemies before play. Each elite occupies one of the ten slots. A landmark helps the player navigate. Crossing it never changes combat state.

Once alerted, surviving enemies pursue indefinitely, including during summoning and the boss fight. Distance, lost sight, time, backtracking and altar activation never send them home, restore health or remove them. Ranged enemies can still hold their preferred attack distance. Retreat buys time but cannot erase a bad pull.

### Alert rules

- A sleeping group holds position. Alert the whole group when the hero is within 200 world units of its fixed centre (inclusive, centre to centre) with a clear line of sight to that point. Use ground distance before isometric projection.
- A hit on any member, even a lethal opener from outside the radius, also alerts the group. A miss or a shot stopped by terrain does nothing. A trap, piercing shot or area attack can alert several groups by hitting each. Passing pursuers and neighbouring alerts never wake another group by themselves. No timed reinforcements or new groups on a kill.
- Raised allies can select only active enemies. This narrows [current ally targeting](../../src/core/world/allies.ts) for the prototype. On an attack input, [touch auto-aim](controls.md) prefers eligible active enemies, then eligible visible sleepers. Preserve manual aim. An actual hit still alerts the group regardless of aim mode.

The nearest centres are about 412 units apart. Two 200-unit circles leave about 12 units between them. With a 250-unit radius they would overlap. The narrow gap prevents a simultaneous proximity trigger but does little to protect against a second pull while moving. A safer bypass runs from H via (0, 300), (950, 300) and (950, 200) to the shortcut. It stays at least 300 units from every group centre through T.

### Altar and skills
- Keep every road open from the start, including the approach to the altar. Show remaining marks from anywhere on the map. At a locked altar, point toward the remaining targets. After the last mark, direct the player to the altar. Keep the existing 90-unit interaction distance, readiness check and 1.5 s summoning delay. Arriving, shooting the altar or killing the last target never summons the boss automatically.
- Raised allies, hostile summons, decoys, traps, hazards, echoes and projectiles keep their existing lifetimes and targeting rules subject to the alert rules above. No cleanup at landmarks or altar activation. An enemy summoned by a skill is independent of the removed wave system.
- Dash and teleport keep their normal range and costs across roads. Respect solid terrain and stop at the first impassable edge. A ranged attack may cross any number of paths within its range. A solid ruin blocks a direct shot. Keep visual cover distinct from solid obstacles.

## Content

Use a fork around a collapsed shrine. At the fork, frame the upper colonnade and lower pool as alternate destinations. An eastern path connects them. A gap beside the shrine leads straight to the altar. The three landmarks are hunting grounds, with no entrance lines or rear gates.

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

Distances below use world units relative to H. East and south refer to the sketch. The [isometric camera](../../src/render/iso.ts) maps those axes to down-right and down-left, halving the vertical component after rotation and before zoom. The drawing shows connections, not distances.

| Landmark | Spawn or interaction point | Sightline and route |
|---|---|---|
| Courtyard A | Elite at (550, 0) | Look east from H to the broken arch. Skirt it on either side. |
| Fork | No spawns at (950, 0) | B and C lie 500 east and 550 north or south in world units. Use edge cues for marks outside the view. |
| Colonnade B | Elite at (1450, −550), packs at (1050, −650) and (1900, −600) | Gaps in the columns reveal the path south to C. |
| Dry pool C | Elite at (1450, 550), packs at (1050, 650) and (1900, 600) | The low bank leaves the east path visible. |
| Altar | T at (2550, 0), K at (2770, 0) after activation | From the junction at (2000, 0) look east between low plinths. |

Keep the central rubble within 120 units of (1400, 0). Leave the direct route at vertical offset +200 clear and the eastern crossing at 2000 open. Use visible cliffs and fallen masonry at the map perimeter. No invisible edge inside the ruins.

### Mark selection

Use the map seed for the roster and all selections. Place an elite at each of A, B and C and a fourth in one of the four side packs (`p`), each equally likely. The other three side packs contain only ordinary enemies. Roll two, three or four marks with probabilities 25%, 50% and 25% respectively. For that count choose uniformly among distinct subsets of the four elites. Allow both marks on one branch. Never reroll for route length.

Show the remaining count, overhead marks and off-screen directions from the start. Track moving targets by identity. Unmarked elites never block the altar.

Both this distribution and equal odds average three marks. The chosen weights put half of runs at three instead of one third, reducing extremes while preserving short hunts and runs that require all four elites. Early visibility lets players plan a route at the cost of less discovery.

### Reachability and pursuit

On the sketch, walk H → A → fork, then follow either side's west pack → landmark → east pack → junction → T. The shortcut goes from the fork via (950, 200) and (2000, 200) to the junction. The closest any of these segments comes to the shrine centre is 200 units. That leaves 80 units outside the rubble before accounting for body radius. Each of the seven possible elite sites connects to H without a movement skill. This checks the sketch only.

Keep these paths walkable in both directions for the hero and the largest eligible elite. Place each elite at its group centre. Give the remaining members distinct, non-overlapping walkable positions nearby. Reject a layout before play if any spawn lacks a ground path to H or if the altar is inaccessible. After adding collision shapes, validate all 44 cases (four side choices × 11 target sets, comprising six pairs, four triples and one full set). Never fix a stuck mark by silently awarding a kill.

Pursuers need a path around rubble even when the hero is out of sight. A ranged attacker behind cover must reposition for a clear shot. An off-screen mark can approach from a different branch than its spawn. Point at its live location and keep separate cues readable near [touch controls](controls.md).

The [warrior's 230-unit charge, ranger's 200-unit roll and mage's 350-unit teleport](../../src/data/classes.ts) create different gaps. The ranger also gains haste. A [fast](../../src/data/eliteModifiers.ts) [runner](../../src/data/mobs.ts) moves at 195 units/s, close to the warrior and mage's base 200. Slow enemies can arrive much later. Camping the altar lets stragglers catch up and costs speed bonus time. A return distance would reduce that pressure and the number of active enemies, but would also let players shed unwanted fights.

## Edge Cases

Use the following acceptance scenarios with desktop and touch controls. The prototype still needs a player study in #142.

| Case | Action | Expected result |
|---|---|---|
| Navigation | Take the bypass to T without attacking, then backtrack via C and B. | No group wakes on the bypass. Backtracking can trigger groups without blocking travel. T stays locked and indicates remaining marks. |
| Mixed pull | Hit B from range, cross within sight and 200 units of C, retreat to H and return. | Both groups pursue. No new wave, duplicated enemy, reset or clear event. |
| Alert boundary | Approach a sleeping group with sight at 201 and 200 units. Repeat behind solid cover. Hit a member from 500 units on open ground. | Only 200 with sight or a hit alerts all survivors. A nearby pack stays asleep until independently triggered. |
| Aim | Put a sleeping enemy closer than an active one, both valid visible targets. Then hit both groups with one area attack. | Ally and touch auto-aim choose the active enemy first. Both groups are active after the hit. |
| Altar camping | Wait at T before pulling anything. Later lead two groups there, kill the last mark and activate while survivors approach. | Waiting alone gives no progress. No automatic summon. Both groups keep pursuing through the delay and boss fight. No free kills or safe zone. |
| Mobility | Dash along the shortcut, teleport across a former room boundary, then aim through rubble. | Open ground allows full range. Solid rubble stops movement. Controls remain responsive. |
| Persistence | Leave an ally, trap, delayed attack and hostile pool behind. Fire along the path and across the shrine. | Effects obey normal lifetimes across landmarks. Only solid cover blocks a direct shot. |
| Marks | Replay a seed. Kill an unmarked elite, then the marked ones out of order, including one killed by an ally far from its spawn. | Same initial marks. Only marked kills advance the altar objective. The last unlocks T exactly once. No automatic summon. |
| Duplicate death | At 52/70, an ally kills the last mark. Replay the death, kill a summon and kill a respawn. | Exactly 53/70, six shards and one unlock. Repeating settlement cannot pay again. |
| Odd population fixture | At 60/81, die in one run. In another, kill one more original enemy and die. | Keep five and six shards respectively, independent of altar state. |
| Defeat | Die beside the unlocked altar before interacting, then in a separate run die during summoning. | Only the second defeat grants the extra item. A repeated activation cannot duplicate it. |
| Speed | Win at 3:00, one step later, 4:00, one step later and past 5:00. | Highest, lower, lower, base, base. Waiting never ends the run. |
| Readability | Approach the fork from both directions, then drag aim near the touch buttons. | Visible marks follow enemies. Off-screen cues distinguish alternate paths and leave touch controls clear. |

## Validation and dependencies

The isolated core entry point is [createTempleRun](../../src/core/run/temple.ts) with [templeLayout](../../src/data/temple.ts). It uses one permanent boss space and the regular fixed-step `stepRun`. Coordinates in the table are relative to `template.entry`. The prototype supports one circular solid ruin with clearance on every side. Its layout check relies on that geometry.

Use `templeProgress(run.temple)` for kills, shards and remaining marks. Match `run.temple.markedIds` to live mobs for positions. For touch attacks, pass screen and range eligibility to `templeAimTarget`. The caller still gates interaction on boss asset readiness. Use `run.elapsed` for the clock and `speedTier(runOutcome(run, maps).timeLeftFraction, maps.rewards)` for the current bonus. Settle with `finishRun` on a disposable prototype profile. This grants progress and rewards once without unlocking a campaign map.

### Playing the development prototype

Start `npm run dev` and add `?temple=warrior`, `?temple=ranger` or `?temple=mage` to the local URL. Bare `?temple` starts a warrior. The prototype starts on map 1 with a disposable hero. Reloading discards the entire session. The chapters experiment takes precedence if both modes are requested. Production has no temple launch option.

Follow the inlaid paths or cut across open ground. Orange crosses mark required kills. Arrows follow the live targets, including enemies pursuing the hero away from their starting positions. The chest number shows extra items at the current speed tier. Once the last mark falls, follow the gold cue to the altar and press F or tap the action inside the ring.

Use `&touch=1` for touch controls. Emulate a mobile device to check phone zoom as well. Reference captures show the [desktop fork](../screenshots/temple-hunt.jpg), [touch fork](../screenshots/temple-touch.jpg), [locked altar](../screenshots/temple-locked.jpg) and [manual activation](../screenshots/temple-altar.jpg). Touch captures use Chrome emulation at 568×264 with German text. Debug fixtures set up positions, deaths and elapsed time.

Run `npm test -- src/core/run/temple.test.ts src/render/huntMarkers.test.ts` for the deterministic scenarios and guidance checks.

- [#140](https://github.com/BlackUserSide/arpg_lost/issues/140) tests the rules in isolation. Exercise ground paths both ways, including a marked ranged enemy behind the shrine and a crowd at the eastern crossing. Check that sleeping groups, moving targets and effects reproduce with the same seed and inputs.
- [#141](https://github.com/BlackUserSide/arpg_lost/issues/141) checks camera and touch guidance in the development build. Keep combat, target tracking and reward calculations in core.
- [#142](https://github.com/BlackUserSide/arpg_lost/issues/142) compares rushing marks, stopping at 53 kills and full clears across all three classes. Separate runs by mark count. Measure speed tiers, altar and boss times, deaths, shard income, missed marks, stuck enemies, peak active enemies and frame times on desktop and mobile. Stress all seven groups awake together (70 originals), then the boss with surviving enemies and summons. These are separate scenarios because at least two originals must die before activation.

- [#149](https://github.com/BlackUserSide/arpg_lost/issues/149) covers first-time players. Use the [observer guide and run sheet](temple-playtest.md) before showing participants any route material.

## Open Questions

No design decisions block #140. The remaining questions for #142 are whether players can track converging groups, whether the extra shards justify the time spent fighting and whether unlimited pursuit is affordable on mobile. No rollout decision is implied.
