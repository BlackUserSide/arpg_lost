# Stats

**Status:** draft
**Stage:** M1 (base), M2 (items), M3 (passives)

## Goal
A clear system through which items, passives, skill affixes, and buffs operate. The player reads "+15% damage from projectiles" and understands what it means.

## Rules

### Formula
`total = (base + flat) × (1 + Σincreased) × Π(1 + more)`
- **flat**: direct addition (+10 to damage).
- **increased**: summed (+20% and +30% = +50%).
- **more**: multiplied. Rare, strong (keystones, skill affixes).

### Tags
- Elements: `physical`, `fire`, `cold`, `lightning`.
- Form: `melee`, `projectile`, `spell`, `area`.
- Action type: `attack` / `spell` determines frequency: attack speed or cast speed. (Technical addition to the brief: a ranger's arrow is `attack + projectile`, a fire bullet is `spell + projectile`).
- An affix applies to a skill or hit only if it has **all** of the affix's tags. For example, "+15% damage from projectiles" applies to a fire bullet if it has the `projectile` tag.

### Attributes
- **No attributes** (no strength, dexterity, intelligence). Only direct stats. Items have no attribute requirements.

### Defense Layers
- **Life**.
- **Energy Shield (ES)**: a separate defense layer, primary for mages (but available to all via items and passives). Absorbs damage **before life**. Regenerates **slowly and continuously** (own ES regeneration).
- **Armor**: against physical damage (formula in `combat.md`).
- **Resistances**: fire, cold, lightning, cap 75%, can be negative.
- **Dodge: not present in MVP.**

### Life Regeneration
- **Life regeneration** is a base character stat. Increases from items (affixes) and later from passives.
- Potion bonus (see `combat.md`).
- Life regeneration from life leech and life gained on hit/kill is not present in MVP.

### Protection on items
- Protection is taken **from the item's base**: each helmet, armor, gloves, boots has a base with armor, ES, or mixed. Affixes enhance the base protection.
- Base details are described in `items.md`.

### Skills: usage frequency
- **Base attack (LMB)** is not a skill and has no cooldown. Its frequency is determined by attack speed (see `classes.md`).
- **Skills** have cooldowns; attack speed / cast speed affects their duration. The stat **cooldown recovery speed** works as increased.
- All skills cost mana.

### Damage conversion
- **Not in MVP.** The skill's damage type is determined by its tags and does not change.

## List of stats (draft)
> PROPOSAL (agent): initial set of stats for MVP; to be refined during development.
- Life, life regeneration, ES, ES regeneration, mana, mana regeneration
- Armor, resistances (3)
- Damage: flat by elements, increased by tags, more (only from special sources)
- Crit chance, crit multiplier
- Attack speed, cast speed, cooldown recovery speed
- Movement speed
- Potion charges / potion efficiency

## Open Questions
- [ ] Base character stats (life, mana, regenerations) are set per class or are equal for all. To be decided in `classes.md`.
