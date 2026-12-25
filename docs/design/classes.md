# Classes

**Status:** draft
**Stage:** M1 (Warrior), M2 (all three classes)

## Goal
Three clearly distinct playstyles: melee (Warrior), ranged (Ranger), magic (Mage). Class determines the starting point on the passive tree, base stats, weapon type, and skill set.

## Rules

### Base Stats
- **Different per class:** Warriors have more life and armor, Mages have more mana and ES, Rangers are in between.
- Specific values are defined in `src/data/` (balance-analyst).

### Base Attack
- Every class has a **base attack** on LMB. This is **not a skill**: no cooldown, no modifier slots, no skill level. Attack frequency is determined by attack speed.
- Base attack damage is taken from the weapon; it only grows from weapon, passives, and affixes.
- Warrior: strike at a single target directly in front. Ranger: one bolt from a crossbow. Mage: a magical projectile from a staff (this is a **weapon attack**, not a spell).

### Skills
- Each class has **3 unique skills**. Other classes’ skills are unavailable in the MVP. Each skill has 2 modifier slots.
- **No cooldown** (limited only by resource): attack skills (crushing strike, arrow shot) and fireball (main damage for the Mage). Frequency is determined by attack speed / cast speed.
- **With cooldown**: frost nova, explosive trap, rush, battle cry, roll, teleport.
- Trap damage is taken from the skill, not from the crossbow.
- All skills cost the **class resource** (see below). Where documents say "mana" for a Warrior or Ranger — read as "resource".

### Class Resource (interview 2026-10-22)
Each class has its own resource, like in Diablo — different combat rhythm:
| Class | Resource | How it works |
|---|---|---|
| Warrior | **Rage** | starts at 0; gains from base attack and damage taken; slowly decays outside combat |
| Ranger | **Energy** | small reserve, quickly regenerates on its own |
| Mage | **Mana** | large pool, slow regeneration |
- Everything related to mana becomes a "resource" and functions as a resource for any class: affixes " +resource" / " +regeneration of resource", "% resource cost" in skill modifiers, key node "Blood Magic" (skills cost life instead of resource). In tooltips, the name of the resource for this hero is displayed.
> PROPOSAL (agent): Rage for damage dealt and damage taken, decay speed, energy and mana reserves — numbers in data, assigned to balance-analyst. Under "Life instead of mana", Warrior Rage does not gain.

Current values (`src/data/classes.ts`, PROPOSAL):
| Resource | Pool | Regen/s | Start | Gain and decay |
|---|---|---|---|---|
| Rage | 100 (does not grow with level) | 0 (regen bonuses — only in combat) | 0, does not restore on new level | +5 per base attack hit (up to 3 targets per hit); +50 upon full life + ES loss (proportional); after 2.5 s without attacks — -10/s |
| Energy | 40 | 10 | full | — |
| Mana | 150 | 7.5 | full | — |

- **Decision (2026-10-22):** Rage for damage dealt — for each hit on a target, maximum 3 targets per attack. Counterattack (Guardian) also grants Rage.
- **Decision (2026-10-22):** Rage from damage taken — proportional to the portion of life + ES lost, thus identical to Crystal Armor with or without it.
- **Decision (2026-10-22):** "In combat" = if the hero dealt or took damage in the last 2.5 s. Resource regeneration (from items and passives) for Rage works **only in combat**; outside combat, Rage only decays. At the start of a run, the hero is outside combat.
- **Decision (2026-10-22):** Rage maximum is fixed (100), resource does not grow with level in any class.
- **Decision (2026-10-22):** When changing passives or gear during a run, the resource retains its fill percentage (and Rage as well).
- «+% resource cost» — together with skill modifiers (later).
- **Decision (2026-10-22):** The Berserker keystone has been renamed from «Rage» to **«Madness»**, to avoid confusion with the warrior's resource.

### Skill Levels
- **Skills have their own level and experience** (like in PoE). The skill level increases its damage and effects.
- Skill experience is gained **from all kills** while the character is on the panel.
- **Maximum skill level: 3.** Does not depend on character level.
- Progression rate: level 2 approximately every 3–5 runs, level 3 approximately every 10–15.
- Each level significantly boosts the numbers. **Level 3 adds a new effect** (for example, +1 projectile, larger area, longer stun). The level 3 effect is set individually for each skill.

### Weapons
- Each class has its own weapon type.
- **Melee attacks** (Warrior, Ranger) take damage from the weapon. The warrior's basic attack, swing strike, and charge attack have a ×0.5 damage multiplier, considering flat bonuses.
- **Spell attacks** (Mage) take damage from the skill itself and its level.

| Class | Weapon | Basic Attack | Skill 1 | Skill 2 | Skill 3 |
|---|---|---|---|---|---|
| Warrior | Sword / Katana | Strike | Swing strike to a line | Charge with stun | Battle Cry: buff to damage and defense |
| Ranger | Crossbow | One bolt | Volley | Explosive Trap | Roll with speed boost |
| Mage | Staff | Magic Missile | Fireball with explosion | Frost Nova, slow | Teleport |

### Level 3 Effects (interview 2026-10-22)
| Skill | Level 3 Effect |
|---|---|
| Cleave | every 3rd hit — full 360° |
| Shield Charge | Landing strike hits and stuns all nearby enemies (area attack at the end) |
| Battle Cry | Buff also grants +attack speed |
| Volley | Bolts pierce 1 enemy (stacks with the Pierce modifier) |
| Explosive Trap | after explosion leaves a pool of fire for 3 s |
| Roll | at the start position leaves a phantom lure; enemies attack it for 2 s |
| Fireball | explosion scatters 3 small burning balls |
| Frost Nova | leaves an icy field for 3 s, slowing enemies (freeze — only for Cryomancer) |
| Teleport | 2 charges |
> PROPOSAL (agent): effect values (damage of small balls and mud pool, strength of field slowdown, lure life) to be selected by balance-analyst.

Implementation (numbers in `src/data/skillLevels.ts`, all PROPOSAL):

| Skill | Level 3 |
|---|---|
| Cleave | every 3rd hit — full 360° |
| Shield Charge | hit on landing: radius 90, 60% damage of dash, knockback (1.2 s) |
| Battle Cry | buff grants +20% attack speed |
| Volley | penetration +1 |
| Explosive Trap | pool of fire: radius 70, 3 s, 4–6 burns every 0.5 s (≈30 per full duration) |
| Roll | lure for 2 s, pulls enemies into radius 300; boss — only first 1 s |
| Fireball | 3 small balls shot in 90° forward arc, each with 35% damage, explosion radius 40, range 160 |
| Frost Nova | icy field: radius 150, 3 s, 30% slowdown |
| Teleport | 2 charges |

Decision (2026-10-23):
- [x] Mud pool is damage-over-time (like a burn): no crit, no vampirism, no rage, does not fill stun gauge. Burns only if hero has a burn source.
- [x] Lure has no life (exists only for its duration), absorbs enemy projectiles. Boss also moves toward lure, but only for first 1 s.
- [x] Small balls fly in 90° forward arc, each with 35% damage; balls explode and then when reaching end of range.
- [x] Shield dash hits both the target and those already hit by the dash during its path.
- [x] Iron strike hit counter counts entire run (does not reset).
- [x] Kaluzha and icy field have their own radius: "larger area" modifiers do not increase it.

## Implementation of M2 (numbers in `src/data/classes.ts`, all PROPOSAL)
| Skill | How it works currently |
|---|---|
| Cleave | 150° arc, ×1.0 weapon damage, 6 Rage |
| Shield Charge | Dash ~230, hit all enemies in the path (×0.8), stun for 1.2 s, 4 s cooldown |
| Battle Cry | +40% increased damage and ×0.6 damage taken for 6 s, 12 s cooldown |
| Volley | 5 bolts in a 50° cone, each dealing ×0.65 weapon damage, 10 Energy |
| Explosive Trap | Throw up to 300, arms in 0.5 s, blast radius 110, 22–32 fire damage, 5 s cooldown, 14 Energy |
| Roll | Dash ~200, 0.25 s invulnerability, +30% movement speed for 2 s, 3 s cooldown |
| Fireball | Projectile, blast radius 80, 18–26 fire damage, 0.6 s cast time |
| Frost Nova | Radius 150, 12–18 cold damage, 40% slow for 2.5 s, 3 s cooldown |
| Teleport | Move up to 350 toward the target, 0.2 s invulnerability, 4 s cooldown |

## Open questions
- [x] Level 3 effect for each of the 9 skills.
- [ ] Check how the skills feel and review their numbers after playtesting.
