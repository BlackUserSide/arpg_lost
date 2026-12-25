# Passive Tree and Specialization Tree

**Status:** approved (2026-10-22). Specific layout, numbers, and decisions — in `passives-wheel.md`.
**Stage:** M3 (version 0.3)

## Goal
Build a build: each point is a choice, the tree is not to be fully filled. Specialization gives the class two noticeably different gameplay paths and encourages returning to try a different one.

## Rules

### Tree (from briefing)
- ~60 nodes (see below), **shared grid for all classes**, each class has its own starting point.
- Small nodes (+stats) and a few key nodes (that change mechanics).
- **1 point per hero level** (max level 40 — see `progression.md`), points are spent with currency.
- The tree can be opened directly in battle; unused points are displayed with the "You have N talent points" indicator.
- While the tree is open in battle, **the game is paused**. Later, a cooperative mode (pati) will be introduced where pausing is impossible. Thus, pausing is a game mode rule (solo mode pauses, pati does not), not a rigid screen behavior.

### Form and Cost (interview 2026-10-22)
- **Wheel:** three class starting points placed around a circle every 120°, hybrid zones (warrior+recon, etc.) between them, key nodes at the center.
- **~60 nodes.** Small nodes cost **1 point**, significant and key nodes cost **2–3 points**. At level 40 (39 points), a player takes approximately **half** of the tree, making the choice meaningful.
- A node can be taken only if it is connected to an already taken node (or to the class's starting point).
- **Three types of nodes:**
  - **Small:** +stat (e.g. +5% fire damage);
  - **Significant:** named, stronger or combined bonus;
  - **Key:** changes mechanics, has a negative effect.
- **Reset:** free up to level 10, thereafter costs currency.
- **Decision (2026-10-22):** after level 10, there are two options, both based on **shards**: remove one node (1 + level/10 shards) or discard the entire tree (level × 1). Changing specialization — level × 1.5. A node is removed only if the rest of the tree remains connected. Details — `passives-wheel.md`.
- **Small nodes provide only general stats and tags** ("+5% damage from projectiles", "+3% life"), without bonuses to specific skills, to make hybrids meaningful.
- **Specialization branches grow outward from the class's starting point**, separately from the main wheel.

- **~10 notable nodes** with 2 in each class area and 1–2 in each hybrid area.

### Keystone nodes of the shared tree
**4–6 keystone nodes**, the first four confirmed:
| Node | Effect | Minus |
|---|---|---|
| Blood Magic | skills cost life instead of mana | mana is completely absent |
| Precise Hand | all attacks are critical | critical multiplier is fixed and low (≈ ×1.3) |
| Crystal Shell | all life converts to ES | life = 1 (like CI in PoE) |
| Swift Feet | movement grants damage bonus | standing still reduces damage |
- **Decision (2026-10-22)** See `passives-wheel.md` for keystone values. Swift Feet gives ±30% more, Steady Hand gives ×1.3, Blood Magic costs 1 life per 1 mana and Crystal Shell converts base life into ES. Life potions restore ES with Crystal Shell. **Blood Magic and Crystal Shell are mutually exclusive.** The wheel has room for another 1–2 keystones.


### Specialization
- Specialization is a **branch of the shared tree**. By choosing it, the player closes out the other specialization branch of their class.
- **2 specializations per class** (6 at start).
- Unlocked at **level 6**.
- **Individual specialization points**, awarded at milestone levels. They do not compete with regular passive points; each milestone is an event.
- Specialization **can be changed for currency**, more expensive than removing regular passive points.
- Specialization milestone levels: **6 / 14 / 22 / 30 / 40** (5 points). Branch — **5–7 keystones**, among which 1–2 are key.
- In the specialization branch, only **specialization points** are granted; regular passive points are not.
- Specialization branches of **other classes are closed**, even if reachable via the tree.

## Content
| Class | Specialization | Fantasy |
|---|---|---|
| Warrior | Berserker | madness, damage increases when health is low |
| Warrior | Guardian | armor, stun, counterattacks |
| Ranger | Sniper | crit, penetration, long-range shots |
| Ranger | Trapper | traps, explosions, zone control |
| Mage | Pyromancer | burning, area explosions |
| Mage | Cryomancer | freezing, slowing, control |

### Main keystone specializations (interview 2026-10-22)
| Specialization | Keystone | Effect |
|---|---|---|
| Berserker | **Frenzy** | each lost percent of life grants more damage |
| Guardian | **Stun Gauge** | each hit fills the enemy's stun scale; full scale stuns (boss too, but briefly) |
| Sniper | **Far Shot** | damage increases with distance to target |
| Trapper | **Minefield** | up to 3 mines at once; detonation of one triggers adjacent mines |
| Pyromancer | **Pyre** | enemy killed by burning explodes and sets adjacent enemies on fire |
| Cryomancer | **Shatter** | frozen enemies take more damage and shatter upon death, dealing damage to neighbors with shards |

- **Decision (2026-10-22):** branch — 7 nodes with 1 specialization point each: entry node (level 6) → **keystone (level 14)** → 3 of 5 remaining. Specialization keystones **have no penalty**. Nodes and numbers — `passives-wheel.md`.
- **Frostmantra freeze:** the node of its branch grants Frostmantra's new freeze (~1s) to enemies already slowed. This creates a combo of "two Frostmantra in a row". Duration — in data. The entry node of Frostmantra also extends the slow duration from 2.5 to 3.5s, as the Frostmantra cooldown is now 3s (accepted on 2026-10-22). The minimal field grants 3 charges (accepted).

## Edge Cases
- Changing specialization returns all specialization points; regular passives are unaffected.

## Open Questions
- [x] Minor nodes of specialization branches → `passives-wheel.md` (no second keystone in the branch).
- [x] Freeze for "Shatter" → Frostmantra's entry node "Frost Grasp".
- [x] Wheel layout → `passives-wheel.md`.
- [x] Keystone #5–6 (interview 2026-10-22): **Bloodsucker** — massive vampirism from all damage, but no life regeneration; healing is half as effective. **Glass Cannon** — +40% more damage, but +40% taken damage. Numbers — PROPOSAL, balance-analyst.
- [x] Boss and control (interview 2026-10-22): the boss **does not freeze or stun** — instead, it receives strong slowing. Exceptions: full Guardian scale stuns the boss briefly; for "Shatter", Frostmantra's slowed boss is considered "frozen".
- [x] Number of notable nodes remains 9.
