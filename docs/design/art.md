# Art Direction

**Status:** draft
**Stage:** M2 (placeholder replacement), M3–M4 (final art)

## Goal
A "devil-like" image was identified that reads well on phones, is lightweight, and looks appealing on CrazyGames miniatures.

## Decision

### Style
- **Pixel art** (currently; possible review later).

### Camera
- **Isometric**, as in Diablo / PoE.
- Technically: game logic (`src/core/`) remains on a standard 2D plane; isometric projection is applied only in rendering. Sprite sorting by depth, mouse aiming taking into account projection.

### Tone and Setting
- **Dark fantasy within PEGI 12:** dungeons, undead, magic, no blood or violence.

### Assets
- **Only free assets** at this stage.
- **Allowed licenses:** CC0, CC-BY, CC-BY-SA (with attribution in credits). Modified versions of CC-BY-SA assets are published under the same license; this does not extend to the game code.
- The license for each asset is recorded in `assets/LICENSES.md`.

### Animations and Scaling
- **8 directions** of animation.
- **Average hero size:** on phones ~1/12 of screen height; plenty of space around for crowds.

### UI
- **Dark fantasy:** stone/metallic frames, pixel font (like Diablo).

### Lighting
- **Dark dungeons**, light around the hero, bright flashes from skills.
- On low-end devices, lighting can be disabled (quality settings).

### References
- Diablo, Path of Exile, Dota.

## Risks
- There is limited free **isometric pixel art**, especially in a unified style. A search is needed, and a compromise may be required (e.g., mixing packs, shared palette).
- Isometric view requires animations in multiple directions, increasing frame count and asset bundle weight.

## Working Art (decision 2026-10-21)
- **Characters and mobs — 3D models KayKit (CC0), rendered into isometric sprites** by our sprite baker (`tools/sprite-baker`). Pixel art from packs has been discarded: the test looked poor.
- KayKit style is cartoonish (low-poly, large heads); mood is set by darkness, lighting, and outlines.
- Classes: warrior = Knight (sword + shield), **ranger = Rogue_Hooded with a crossbow** (bow not available in the pack), mage = Mage (staff).
- Mobs: Skeleton_Minion (fast), Skeleton_Warrior (melee), Skeleton_Rogue (ranger), Skeleton_Mage (caster / boss candidate). Skeletons need to have weapons attached to their hands during rendering.
- Elite versions: same models, larger, with colored tint / outline.
- **No separate boss model exists** — open question.

## Asset candidates (first search, 2026-10-21)
| Pack | License | What's available | Note |
|---|---|---|---|
| [Flare: Empyrean Campaign](https://github.com/flareteam/flare-game) | CC-BY-SA 3.0 | Full isometric ARPG: heroes, mobs, tiles, items, icons | Single large set in one style. Pre-rendered 3D, not "pure" pixel art |
| [Isometric Hero and Creatures](https://opengameart.org/content/isometric-hero-and-creatures) (Clint Bellanger) | CC-BY 3.0 | Hero in 3 outfits + sword / bow / staff, 8 mobs (skeleton, zombie, goblin, ogre...), 8 directions | Same author as Flare; few attack frames |
| [8 Directional Knight](https://hormelz.itch.io/8-directional-knight) (Hormelz) | CC0 | Knight, 8 directions, 30+ animations | Unique style, only one character |
| [DENZI isometric tilesets](https://opengameart.org/node/47232) | To be verified (32x32: CC-BY-SA 3.0) | Tiles, mobs, "paper doll" characters, items | True pixel art, style needs verification |

## Open Questions
- [ ] Select specific packs (search → list with previews and licenses).
- [ ] Animation weight in 8 directions: verify on real packs.

## Art tools for art (postponed to end, decision 2026-10-21)
Characters already move through 3D → rigged; SHI is needed for other purposes: **item icons**, **miniature / cover for CrazyGames**, **bosses and new monsters**.

| Tool | For us | Purpose |
|---|---|---|
| [Leonardo AI](https://leonardo.ai/) (free 150 tokens/day, from $12/month) | ✅ most useful | item icons in one style, portal cover, boss and location concepts |
| [Ludo.ai](https://ludo.ai/) (trial, from $15–20/month) | ⚠️ try | 3D models + animations → directly into our rig (boss, new mobs). Risk: style may not match KayKit, animation quality is unknown |
| [PixelLab](https://www.pixellab.ai/) (free, from $12/month) | ❌ not yet | pure pixel art, we have moved away from it |

**Budget plan:**
- $0: Leonardo free (icons, cover) + trial Ludo (one boss through rig).
- $12–15: Ludo, if boss matches style; otherwise Leonardo for icon volume.
- $25–40: both.

**Before usage:** check commercial usage terms (especially on free plans) and CrazyGames' policy regarding SHI content. Prices — from designer's words, not verified.
