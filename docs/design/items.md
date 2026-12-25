# Items

**Status:** draft
**Stage:** M2

## Goal
Loot we want to verify: every chest can provide an upgrade, and unnecessary items are converted into crafting currency.

## Rules

### Slots and Rarity (from briefing)
- Slots: weapon, shield, armor, gloves, boots, 2 rings, amulet.
- Rarity: common (0 affixes), magical (1–2), rare (3–6).
- Affixes: prefixes and suffixes, tiers based on item level, drop weights, tags for allowed slots. Generation is fully handled from `src/data/`.
> PROPOSAL (agent): maximum 3 prefixes + 3 suffixes (as in PoE); for magical items — up to 1 prefix + 1 suffix.

### Affixes (decision 2026-10-21)
- **5 tiers** on affixes; better tiers unlock with item level (approximately every 6–8 levels).
- **MVP pool ≈ 24 affixes:** 12 prefixes + 12 suffixes.
- **Division as in PoE:**
  - **Prefixes:** damage (flat / increased), life, ES, defense (armor).
  - **Suffixes:** resistances, attack / cast / move speed, crit, regeneration, cooldown recovery.
- **Tiers visible to players:** when hovered or clicked, the tier (T1–T5) and value range are displayed.

### Implicit Stats (built-in)
- **Each base has 1 fixed stat** (not re-rolled): e.g., ring — resistance, amulet — life, staff — cast speed.

### Item Level
- **Item level = map level;** boss items — **+1**. Stele — **map level + 3** (decision 2026-10-23, `maps.md`).

### Rarity Chances (chest)
> PROPOSAL (agent), final after balancing: common 55% · magical 33% · rare 11% · unique 1%. Bonus for speed shifts chances upward.

### Unique Items
- **In MVP: 5–10 unique items** with mechanics that change the game (not just numbers).
- Require support for "special effects" in the core (as key passives keystones).
- **Source:** any chest with a small chance; higher chance from bosses.

**Decision (2026-10-21): all 10 accepted**, numbers — guidelines for balance.

**Decision (2026-10-25), unique and legendary:**
- **Stats:** each item has its own **fixed set of stats**, values fall **within a range** (it makes sense to search for a better instance), plus its mechanics.
- **Level:** the item drops with the map level, **stat values increase with the item level** (taken from the tier of that level) — the same unique can be worn until the end.
- **Legendary:** only from bosses on **map level 30**, chance **~1/500** (instead of 1/2000).
- **Crafting:** currency for unique and legendary items **does not apply**; they can only be disassembled (25 / 100 fragments).
- Decision 2026-10-26: legendary item — **additional** in chests (source — boss from map level 30; "only with keys +10" from `endgame.md` replaced). Unique **weapon drops only for its class**. Unique and legendary items **do not auto-disassemble** upon full hide. All other night decisions — in `overnight-questions.md` (confirmed).

### Legendary items (separate rarity)
- Drop only from bosses on **high-level maps**, chance ≈ 1 / 2000 (PROPOSAL). Special flash and sound in the chest.
- **Decision: take all three.**

| Name | Slot | Mechanic | Price |
|---|---|---|---|
| **Eye of the Abyss** | amulet | Enemies killed within 8 seconds spawn as your skeleton allies (max 6 at once) | mana does not regenerate automatically — only when your skeletons kill enemies |
| **Clock of the Last Moment** | amulet | Fatal strike does not kill: time stops for 3 seconds (enemies and projectiles freeze), once every 90 seconds | while the hourglass is "winding up", you deal 20% more damage |
| **Devourer's Crown** | helmet | Every kill grants a soul; after 30 souls, the next skill activates twice (luna) | -30% damage without souls |

> Two legendary amulets cannot be worn simultaneously (one amulet slot) — this is a player's conscious choice.

| # | Name | Slot | Mechanic | Price |
|---|---|---|---|---|
| 1 | Iron Heart Oath | armor | Armor works against elemental damage with 50% effectiveness | -20% movement speed |
| 2 | Barrow Reaper | sword / saber | Each hit deals 2 mana per enemy hit | — |
| 3 | Ancestral Horn | amulet | Combat cry stuns enemies around for 1s; cooldown of the cry reduced by 50% | -10% life |
| 4 | Splitter | Crossbow | Bolts pierce 2 additional targets | 25% less damage (more) |
| 5 | Shadow Boots | boots | After a dodge, the next attack is guaranteed critical | — |
| 6 | Madman's Gloves | gloves | Explosive trap places 3 traps with a fan | trap cooldown ×2 |
| 7 | Heart of Winter | staff | Fire bullet becomes icy: cold damage + slow (excluded from "no conversion") | — |
| 8 | Rift Ring | ring | Teleport without cooldown; at the starting position — explosion | teleport costs 15% of current life |
| 9 | Bloody Pupil | ring | Criticals restore 2% of maximum life | -15% maximum life |
| 10 | Glass Cannon Crown | helmet | +50% more damage (more) | receives 40% more damage |

### Bases
- **Multiple base slots.** Better bases unlock at higher item levels (for example, "iron armor" → "steel armor").
- Defensive bases exist with armor, with ES, or mixed (see `stats.md`).
- Weapons are tied to class (see `classes.md`).

### Requirements
- **Character level requirement** for a new item from the map equals the map level. Boss bonuses and speed bonuses increase the item level for generation and crafting. The requirement is preserved during crafting and transfer through a shared stash, including unique and legendary items.
- If no requirement exists (old save or another source), use the item's level. In both cases, the requirement does not exceed the maximum character level.

### Inventory
- **Fixed-size grid**, each item occupies 1 cell.
> PROPOSAL (agent): 30 cells; expansion — later (possible reward).

### Item Sources
- **Treasure chest at the end of a run:** 2–4 items + currency. A better speed bonus gives more items and higher rarity.
- Comfortable reward on death / failure (see `maps.md`).

### Unwanted Items
- **Breakable into crafting currency.** Rarity affects the output.

## Open Questions
- [x] List of unique items and their mechanics (2026-10-21), stats and level (2026-10-25).
- [ ] How many bases per slot and on which levels they open.
- [ ] What exactly does disassembly yield (which currency from which rarity).

## Implementation (M2, 2026-10-21) — numbers PROPOSAL in `src/data/items.ts`
- **Bases (39):** weapons by 3 per class (sword / crossbow / staff, levels 1 / 10 / 20); helm, armor, gloves, boots — armor / ES / hybrid at levels 1 and 15; 4 perks (life / fire / cold / lightning); 3 amulets (life / regen / mana).
- **Built-in stats:** weapons — crit (sword), projectile damage (crossbow), spell damage (staff); helm — mana; armor — life; gloves — crit; boots — movement speed.
- **Affixes (12):** +life, %life, +ES, %ES, +armor, %armor, +physical / fire / cold / lightning damage, %attack damage, %spell damage.
- **Affixes (12):** resistance to fire / cold / lightning, attack speed / cast speed / movement speed, chance and multiplier of crit, life / mana regeneration, +mana, cooldown reduction.
- **Tiers:** item level 1 / 8 / 15 / 23 / 30; weights T1→T5: 10 / 25 / 50 / 80 / 100.
- **Breakdown:** common 1, magical 3, rare 8, unique 25, legendary 100 fragments.
- **Temporary arena reward** (until screen is available): 1 item per 20 kills (max 3), item level = zone level (= hero level at start of run) + wave / 3, but not more than +3 (decision 2026-10-23).

## Open Questions (loot)
- [ ] Should loot be adjusted by class (currently a mage can drop a crossbow)?
- [ ] Should magical item names follow the style "Prefix Base Affix"?

## Inventory (M2, 2026-10-21)
- Main menu screen ("Inventory"): hero figurine with 8 slots + attributes, 30 hidden cells, item panel.
- Touch controls: tap / click — select, buttons "Equip" / "Unequip" / "Salvage"; double tap — equip / unequip. On wide screen, hovering shows the item.
- Tooltip: name in color of rarity, base, built-in stats, affixes with prefix / suffix, tier and range of attack, item level.
- Rare and higher-tier items require confirmation to break down.
- Protection affixes are tied to base type: %ES / +ES only on bases with ES, armor — on armor bases (jewelry without restrictions).
- If hero level is lower than required, the item cannot be equipped. It appears dimmed in the hidden compartment and shows the required level, while the tooltip displays both levels.
