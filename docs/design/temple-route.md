# Continuous temple route

**Status:** draft
**Stage:** M3 / design review · [#139](https://github.com/BlackUserSide/arpg_lost/issues/139)

## Goal

Can a player see where to go after the last kill, walk there without a camera cut and tell when retreat ends? Test one ordinary Sunken Ruins run. Exclude missions, other layouts and changes to progression. [#137](https://github.com/BlackUserSide/arpg_lost/issues/137) is still open. These are questions for playtesting, not findings about players.

## Rules

### Baseline to preserve

In [the current run](../../src/core/run/run.ts), approaching within 60 units of the open exit replaces the room and places the hero at the next entry. The prototype changes travel only.

- Keep the [seeded plan](../../src/data/maps.ts), including template draws before wave rolls. Fix geometry for this trial only. Compare wave rosters, ranks and modifiers against the ordinary run at the same level and seed.
- Keep 2–3 waves per combat room, first delay 1 s, subsequent delay 1.5 s after enemies are gone. Keep time-stop handling. Only the last wave with no remaining mobs (including hostile summons) grants one clear.
- Keep the [300 s clock and reward rules](maps.md). Travel and altar preparation consume time. No refunds, bonus clears or extra drops. Death takes priority over victory, boss death over timeout, timeout over entry or clear.

### Passage and retreat

> PROPOSAL (agent): Let the player turn back until their centre reaches the far stripe. Show the stripe before they cross. Use the same rule on all three bridges.

| Position | What the player can do | Encounter state |
|---|---|---|
| Fighting in A, B or C | Move anywhere inside the room. Both ends are sealed. | The next room is scenery only. The gate stays shut between waves. |
| Final clear | Walk through the lit exit. Standing at the gate never moves the hero automatically. | Credit the clear once and open only the forward gate. |
| Bridge to just before the stripe | Stop or return to the cleared room. | No new wave timer, retreat penalty or boss-room credit. |
| First forward crossing, including exact contact | Stay at the crossing point. The rear gate at the back wall closes behind the hero. | Enter once. B and C start their first delay. D counts as reached and waits for interaction. |
| Inside the sanctuary | Retreat as far as the closed rear gate. Approach the altar within 90 units, then use F or the touch prompt. | Keep the asset readiness check and 1.5 s summoning delay. Walking past the altar cannot wake the boss. |

### Movement and combat

> PROPOSAL (agent): Allow travel skills along the open path. Confine combat to one room, even when the player can see the next one.

- Check the whole movement segment against gates and rails, including the hero radius. Stop a dash or teleport at the first blocked edge. A legal crossing ends at the stripe, discards leftover distance and keeps normal costs and cooldowns. No second landing or delayed hit in the new room.
- Before entry, raised allies and decoys stay in the old room. Traps, damaging ground, hostile hazards and projectiles there can still resolve or expire. The bridge admits only the hero. Block targeting and area damage across its mouths in both directions. End shots at the boundary, including piercing shots. Keep explosions on their original side. No trap placement or pre-casting into the next fight.
- At entry remove old allies, decoys, traps, friendly and hostile zones, projectiles, queued echoes and remaining motion as in today's room change. Keep hero life, resources, statuses, potion charges and cooldowns. A damaging status already on the hero can still kill them en route.

## Content

> PROPOSAL (agent): Use the same temple floor across three short bridges. Reuse the hall, pillars and gallery in that order. Rotate the existing boss room to face the route. Keep a clear view down the middle between columns.

```text
Plan view, forward +X →                                    sightlines → (screen ↘)
     A · Hall             B · Pillars             C · Gallery            D · Sanctuary
  ┌─────────────┐       ┌──────────────┐        ┌─────────────┐        ┌─────────────┐
  │     s  s    │       │     s     s  │        │    s     s  │        │    o        │
  │             │       │   o   o      │        │      o      │        │             │
  │ H →      s G1═══════R│ →  s       G2════════R│ →  s      G3════════R│ →     T K  │
  │             │       │   o   o      │        │      o      │        │             │
  │     s  s    │       │     s     s  │        │    s     s  │        │    o        │
  └─────────────┘       └──────────────┘        └─────────────┘        └─────────────┘
  H hero   s wave anchor   o column   G locked exit   ═ bridge   R rear gate
  │ after R = entry stripe   → sightline   T altar   K boss after interaction
```

World units, schematic above. Each room uses local forward distance **u** from its back wall and signed offset **v** from the centreline. Global X = start + u. All openings are centred on v = 0. The boss room uses (u, v) = (1000 − y, x − 650) from the source template.

| Room | Start X | Length × width | Start or entry stripe X | Local anchors (u, v) | Exit X |
|---|---:|---:|---:|---|---:|
| A | 0 | 1200 × 800 | H at 100, v = 0 | (600, ±280), (900, ±250), (1050, 0) | 1200 |
| B | 1360 | 1200 × 900 | 1460 | (600, ±350), (600, 0), (1000, ±300) | 2560 |
| C | 2720 | 1400 × 700 | 2820 | (550, ±240), (700, 0), (1150, ±230) | 4120 |
| D | 4280 | 1000 × 1300 | 4360 | T (680, 0), K (800, 0) | — |

Each bridge is 160 long and 240 wide. Continue its side rails to the stripe so a player cannot slip around the trigger. Keep template obstacles, spawn order and 60-unit jitter. The closest B and C anchors remain at least 440 and 405 units respectively from the full stripe after jitter, measured at crossing. A hero can still move during the first delay.

### Camera and timing review

> PROPOSAL (agent): Keep hero tracking and current zoom. On clear, point the existing off-screen arrow at the open gate, then at the stripe once on the bridge. Use a lit path and a distinct floor seam. At D, frame the path between the columns toward the altar.

- [Isometric projection](../../src/render/iso.ts) puts the B/C stripe about 184 right and 92 down from the gate centre, D about 170 right and 85 down, before zoom. Check the lower-right touch controls for overlap. The altar is another 424 right and 212 down from D entry. Its approach must read even when the altar itself is off screen.
- From each old exit's first centreline trigger (140 before the wall), walking to the new stripe adds 400 + 400 + 380 units. At 200 units/s that costs 5.9 s across the run. This estimate excludes detours and skills. A slower finish can change the speed tier even with identical reward rules.

## Edge Cases

> PROPOSAL (agent): Run these cases on the prototype before rollout. The geometry checks above are desk calculations. Gameplay and camera checks are pending.

| Case | Action | Expected result |
|---|---|---|
| Lock | Camp G1 through a wave gap, then leave one hostile summon alive in the last wave. | Gate stays shut until the summon dies. One clear, no forced entry. |
| Retreat | Walk to X = 1459, return to A twice, then reach 1460 and reverse. | No extra clear. B starts once at 1460. Cannot return past R at 1360. |
| Mobility | Aim a 350-unit teleport from X = 1170 along the centreline at G1 shut, then open. Repeat diagonally through a rail. Dash 230 from X = 1250. | Closed gate and rail block passage. Both legal crossings stop at 1460. No skipped fight or repeated entry. |
| Range | Fire a piercing shot, aim a trap and trigger a blast across an open mouth. Try manual aim and auto-aim. | No cross-boundary hit, lock, trap or stored projectile. |
| Cleanup | Leave an ally, decoy, echo, trap, hostile pool and incoming shot in A. Retreat before entry, then cross. | Old effects may persist in A until entry. None appear in B. Hero cooldowns continue. |
| Last bridge | Time out just before X = 4360, on the crossing step and one step after entry. | All three clears count. Only the last case qualifies for the boss-room consolation item. |
| Altar | Wait at T, interact twice when ready, then test simultaneous death and boss kill. | Clock runs while idle. One summon. Simultaneous death loses. |
| Replay | Compare same-seed ordinary and prototype plans, then repeat identical prototype inputs. | Same planned waves and elites. Prototype entry ticks and spawns repeat. Equal outcome inputs yield equal rewards. |
| Readability | Clear from the far corner and from each gate on desktop and landscape phone. Walk through and reverse at the seam. | Exit cue leads to the correct bridge. Stripe visible before commitment. No camera snap or HUD obstruction. Record wrong turns and accidental entries. |

## Open Questions

Owner review required before coding. The following choices remain open.

- [ ] Use this straight route and dimensions, accepting the estimated travel cost?
- [ ] Allow retreat to the previous room until the stripe, including on the last bridge?
- [ ] Retain old effects inside the cleared room until entry and isolate the bridge?
- [ ] End dash and teleport at the stripe even with range left?
