# Sound Style

**Status:** implemented (first sound pass, [check results](../planning/sound-progress.md))

**Stage:** 0.6

## Goal

The player distinguishes the hero's weapon, the target's material, and critical hits through sound.
In a crowd, the player hears when the boss is preparing a dangerous attack.

## Rules

We combine three styles. When a sword hits a shield, A gives the blow its weight
and a short ring from B signals contact with metal. Add C for magical effects.
Every layer must reflect what happened in combat.

| Style | Sound | Uses |
|---|---|---|
| A · Grim realism | Blade swish, dull impact, cracking wood | Warrior sword, crossbow mechanism and bolt flight |
| B · Gothic fantasy | Ringing steel, short echo in a stone hall | Armor, shields, critical hit accents and rare loot |
| C · Dark magic | Rush of air, ice shards, low hum | Mage spells, necromancer powers and fading undead magic |

## Content

- **Critical hit.** Add a distinctive short ring from B to a heavy impact from A.
- **Undead death.** A dry crunch from A gives way to a fading magical rustle from C.
- **Necromancer.** Start the attack windup sound before dealing damage.
- **Interface.** Use leather, stone and old mechanisms. Give rare loot a distinct chime.

## Combat check

Play the sequence from the Lost-A, Lost-B and Lost-C demos with two normal Warrior
hits on a shield bearer and one critical hit. Check whether the difference is audible
without damage numbers. Repeat in a crowd while the boss prepares an attack.
