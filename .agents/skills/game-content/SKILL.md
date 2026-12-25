---
name: game-content
description: Add or modify items, affixes, mobs, classes, skills, supports and passive nodes.
---

# Game Content

- Locate relevant specifications using docs/README.md.
- Inspect existing schemas and similar content.
- If existing schemas or mechanics cannot express the request, stop and describe the required core change.
- Preserve identifiers and save compatibility.
- Check localization requirements.
- Do not invent gameplay rules or balance values.
- Mark unapproved design changes as proposals.
- Test new behavior and use typed data or validated schemas. Extend validation tests for each addition to check unique IDs, references and valid tags.
- Update only relevant documentation.

## Balance checks

- Affixes — validate increasing item-level thresholds, positive weights, allowed slots and group exclusivity per item. Compare roll chances by slot and item level and values against peers.
- Mobs and bosses — compare time to kill and incoming damage per second across classes at the intended map level. Check total run duration.
- Skills and supports — compare DPS, resource cost and cooldown against same-class alternatives at equal level and gear.
