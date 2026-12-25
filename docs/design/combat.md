# Fight

**Status:** draft
**Stage:** M1 (basic fight), M2 (stats)

## Goal
Fast, "tight" clearing of mob crowds within a 3–5 minute run. The player feels the power of their build through how quickly waves collapse, and they take risks on bosses.

## Rules

### Pace
- A regular mob dies from 1–2 hits of the player's main skill at the appropriate level. Crowds replace individual strong enemies.
- Bosses and elite mobs (if any) are significantly larger. Numbers are specified separately in `mobs.md` / `maps.md`.

### Critical Hit
- The chance of a critical hit is determined by the skill or weapon (base).
- Base critical multiplier: ×1.5 damage.
- Both the chance and multiplier increase from affixes and passives (as `increased` / `flat` modifiers following the general stats formula).

### Player Defense
- **Resistances** to fire, cold, lightning. Reduce corresponding damage by a percentage. **Cap: 75%.**
- **Armor** reduces physical damage using a PoE-style formula: better against small hits, worse against large ones.
`reduction = armor / (armor + K × damage)`, K in data. Armor is insufficient against heavy boss attacks.

### Resources and Healing
- **Class resource:** self-healing (see `classes.md`). No resource potion.
- **Health:** healing potions with charges. Charges refill from kills (like flash in PoE). Encourages aggressive play.
- Decision 2026-10-23: in 0.4 **only health potions** (one button, charges from kills). No resource potion: Rage / Energy / Mana have their own regeneration (`classes.md`). On mobile, 3 skills + 1 health potion = 4 buttons.
- Decision 2026-10-26 — health potion:
  - Restores **~40% of maximum life over 1 s** (not instantly).
  - **3 charges**, the run starts with full health potion; **a charge every ~15 kills**, elites give more.
  - Desktop button — **1**.
  - With **Bloodsucker** heals ×0.5; with **Crystal Armor** heals ES.
  - Numbers — in `src/data/`, PROPOSAL until rebalance.

### Movement skills
- **Ranger's slide and mage's teleport** grant invulnerability during movement.
- **Warrior's rush** does not grant invulnerability (compensated by stun).

### Monster attacks
- **Strong attacks and boss attacks** are telegraphed: a zone on the ground before the hit, from which you can dodge.
- **Weak attacks** hit immediately.

### Player death
- Death on the map ends the run.
- **Experience is retained.** Loot during the run does not drop; upon death, the player receives a consolation reward (see `maps.md`).
- Later (M5): resurrection via rewarded advertisement.

### Statuses
- **In M1 there are no statuses:** only pure damage.
- Statuses (stun, slow, burn) appear together with class skills in M2.
> PROPOSAL (agent, implemented in M2): status from a skill is applied **guaranteed**; data supports and includes a chance (`chance`) so that modifiers/affixes can provide "X% chance of burn".
- **Stun:** the monster does not move or attack. **Slow:** reduces the monster's movement and attack speed by its own value; multiple slows do not stack, the strongest one applies.

## Edge Cases
- Buffs exceeding caps are retained in stats (so debuffs "remove" excess), but they function at most at 75%.
- Buffs can be **negative** (debuffs, penalties for high maps), then the corresponding damage increases.

## Open Questions
- [ ] Confirm: statuses from skills are guaranteed (see PROPOSAL).
- [ ] Mana potions: same charging mechanics as health?
