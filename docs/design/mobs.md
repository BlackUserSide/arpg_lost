# Monsters

**Status:** draft
**Stage:** M1 (melee), M2–M3 (all archetypes, elites, bosses)

## Goal
Few archetypes that force movement: some push crowds, others chase, others force players to approach.

## Rules

### Archetypes (MVP)
| Archetype | Role | Feels Like |
|---|---|---|
| Slow Melee | main crowd mass | "a wall" you break through |
| Fast Weak | chases, bites | doesn't let you stand still |
| Ranged Archer | attacks from afar | forces approach / evasion |

- Normal monsters die from 1–2 hits (see `combat.md`).
- Decision 2026-10-23: monsters grow stronger with map level (health and damage; from 2026-10-25 — also armor), and **every 5 map levels (5, 10, 15…) adds a new monster type** — list in data. In 0.4 — 2–3 new monsters, rest in 0.7 "Content".
- Strong attacks are telegraphed on the ground; weak attacks hit immediately.
- Decision 2026-10-25: **curved growth — "noticeably harder"**: monsters grow faster than average heroes, every ~10 map levels requires pulling gear and passives, otherwise you'll get stuck. Numbers — in `src/data/maps.ts`, final values — in rebalance after ZBT-1.
- Decision 2026-10-25: **monsters' armor also grows with map level** (together with health and damage), so a shieldbearer stays "armored" on any map. Rank (elite, boss) does not change armor (PROPOSAL agent). Curve — in `src/data/maps.ts` (`mobScaling.armour`), own linear curve, slower than health (≈ growth of hero's physical damage): ×1.7 on map 5, ×8 on map 40 (PROPOSAL).
- Decision 2026-10-25: **in 0.4 — 4 new monsters** (appearance order — PROPOSAL, designer will confirm):

| Map | Monster | Behavior |
|---|---|---|
| 5 | **Bone Shieldbearer** | slow melee, high armor: physical damage against it is weaker, elements — none |
| 10 | **Bone Thrower** | ranged, wields 3 slow bones with swing, you can run between them |
| 15 | **Gravedigger** | ranged, places 1 zone under the hero from which an attack comes after ~1 s |
| 20 | **Cultist Summoner** | maintains distance, every few seconds spawns 2 zombies |

> PROPOSAL (agent): zombies spawned by the cultist, like the boss's minions, provide nothing upon killing and disintegrate upon the cultist's death (otherwise the cultist can be "farmed").

### ZBT-1 campaign additions (2026-12-27)

The designer confirmed four wave enemies, their roles and debut maps. Limit each to maps tied to its story. These encounters are planned, not yet playable.

| Debut | Enemy | Role |
| --- | --- | --- |
| 25 | [Bone Berserker](https://github.com/BlackUserSide/arpg_lost/issues/81) | Telegraph a straight charge, lock its direction and let the hero sidestep it. |
| 30 | [Dark Priest](https://github.com/BlackUserSide/arpg_lost/issues/82) | Periodically heal nearby wounded allies. |
| 35 | [Naga](https://github.com/BlackUserSide/arpg_lost/issues/83) | Spit poison that leaves a visible damaging area for a limited time. |
| 40 | [Executioner](https://github.com/BlackUserSide/arpg_lost/issues/84) | Move slowly and wind up a powerful area strike with a visible ground warning and time to escape. |

> PROPOSAL (agent): **Bone Berserker · 25, 26, 29, 37, 39.** The first standard had no escort. Its bearers ran ahead of the line to open a path for the king. Their bones still charge at the sight of a raised blade.

> PROPOSAL (agent): **Dark Priest · 30, 32, 33, 38.** The temple once read the names of the wounded at dawn. Now each name spoken over the rolls knits a fallen soldier back together.

> PROPOSAL (agent): **Naga · 35, 36, 37.** The kingdom below sent a keeper to guard its claim. She coils beneath the empty throne and seals the decrees of the council with venom.

> PROPOSAL (agent): **Executioner · 40.** The Lord stationed his executioners at the last altar to punish deserters. When the final company fell, the sentence still stood. Anyone returning toward the fire is a deserter.

### Marksman
- Maintains distance from the player.
- Fires a **slow projectile**, which can be dodged.

### Elite
- **1–2 elites per room**, each with **1 modifier**.
- Modifier pool (MVP):
  - **Fast:** increased movement and attack speed.
  - **Tough:** ×3 life.
  - **Fire:** attacks deal fire damage.
  - **Explosive:** explodes after death; explosion zone is visible in advance.
- Decision 2026-10-25:
  - **Fire:** all damage from elite (attacks, projectiles, abilities) becomes fire damage, and hits have a chance to **set the hero on fire** (damage over time). Fire resistance is a defense.
  - **Explosive:** after death, a circle appears on the ground, **explodes after ~1 s** — the hero can dodge.
  - **Appearance:** elite is **larger**, has a **color border** based on modifier (fast — yellow, tough — green, fire — orange, explosive — red) and the **modifier name** above the life bar.
- Elite rank bonus (life, damage, experience, size) remains; modifier is added on top. Numbers are in `src/data/eliteModifiers.ts` (modifiers) and `src/data/maps.ts` (pool and weights), PROPOSAL.

### Boss
- **One boss in 0.4** on all maps; grows stronger with map level. Decision 2026-10-23: in 0.7 "Content" — a new boss per map range, together with lore.
- Decision 2026-10-23: **boss theme — necromancer.** Raises the dead (minions — zombies / skeletons), dark spells. Model — KayKit. Summoned by the player via altar (see `maps.md`).
- **2–3 attacks with warning** (zone on the ground).
- **Summoning of minions.**
- **Second phase at 50% life:** a new attack is added.
- Decision 2026-10-23 — necromancer attacks:
  - **Phase 1:** **Bone spears** (slow projectiles flying toward the player, one can pass between them); **Raising the dead** (a group of zombies and skeletons around the boss); **Dark Nova** (explosion around the boss after a swing — damages those standing nearby).
  - **Phase 2 (at 50% life):** **Grave circles** (several zones under the player, after ~1s one of them erupts with an attack) and all attacks are cast slightly more frequently.
  - All powerful attacks are telegraphed (swing / ground zone).
- Decision 2026-10-24:
  - A full stun effect during a swing **interrupts** the boss's attack; the attack cooldown is consumed in this case.
  - Minions raised by the necromancer **give nothing** upon killing: no experience, no items, no modifiers, no essence.
  - The boss becomes stronger **only numerically** (life, damage, armor); the set of attacks does not change.
  - Bone spears fly to where the hero was **at the start of the swing**.
  - Between spells, the necromancer fires a **weak dark projectile**.
  - Transition to phase 2: **short pause with a roar (~1s)**, the boss is invulnerable, the swing that was in progress is canceled.
  - Upon the necromancer's death, all minions raised by him **disintegrate**.
  - Attack priority is fixed (new attack → raising the dead → grave circles → spears); under baiting, attacks are aimed at the bait.
  - Grave circles appear where the hero was at the end of the swing.

## Open Questions
- [ ] Confirm the proposed stories and repeat appearances for the four ZBT-1 wave enemies.
- [x] Boss specific attacks and its appearance / theme.
- [x] How the boss grows stronger with map level — only numbers (2026-10-24).
