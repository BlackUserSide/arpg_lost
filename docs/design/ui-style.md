# UI: style guide

**Status:** Approved direction Dark Miniature A "Coster" (2026-12-23), phased implementation
**Stage:** M3–M4

## Goal
Interface in the spirit of dark fantasy, readable on mobile and not overwhelming.

## Dark Miniature A "Coster"

- Visual base — fire in a camp, dark skin, old bronze, and solar seal of a temple. Shared panels and buttons are generated once per screen size and state.
- On PC, two glass spheres frame the skill panel. On the left, life or energy shield; on the right, class resource. Level in a medallion, experience under skills. A arc shows recovery time.
- On touch screens, bars appear at the top left, skill buttons under the right finger. When space for bars and timer is insufficient, compact spheres return. The screen turns red when life drops to 25% or below. For "Crystal Envelope," a portion of the shield is used.
- In the camp, the name has a dark background. Records are placed under the hero list. If space is insufficient, on PC records move under the header on the left, and on mobile they are hidden. Outside the fire, the element is rendered at triple resolution.
- Hero creation — three class cards, a name field, and actions to the right. Under the armor, we display the skills of the selected class with combat icons. On PC, keys 1–3 are active; on touch screens, the active class is marked with a checkmark. An error replaces the field label, preserving its position.
- Inventory — on PC, eight slots around the hero, a 6×5 storage in the center, and description on the right. On narrow phones, the item card opens over the inventory. A rhombus in the corner indicates rarity.
- End-of-run treasury — the summary and currency sit beside equipment cards. The highest rarity is at the top and reveals last on the first page. Each card names its rarity, level and destination (stash, mail or salvage). Select a card to inspect its stats. Short screens page through rewards and details while keeping both run actions available. Resizing skips the reveal.
- The hub inventory shows Items and Craft. In Craft, tapping equipment or a stash item selects it without changing equipment.
- Support stones — bronze frames of skills, highlighting compatible sockets and a card for the selected stone. On a narrow screen, the card opens over the collection.
- Talents — a wheel with a sun in the center, golden paths of learned talents and rhombuses of available keystones. Icons indicate the type of bonus; six central talents have their own symbols. In the overview, tapping a keystone expands the branch, and specializations hide when the scale is reduced.

## Initial Orientations (2026-10-21)
- **References:** something in between **Diablo** (heavy frames, metal, gold) and **Hades** (contrast, stylization, richer accents).
- **Font:** medieval with notches for headings + readable for body text.
- **Frames and panels:** drawn **procedurally** (code), without images.
- **Live menu:** animated background — a character near a fire in darkness, sparks; smooth appearances and hovers.

## Tokens (implementation: `src/render/ui.ts`)
### Fonts (OFL, embedded in the bundle, with Cyrillic support)
- Headings: **Cormorant SC** 700. Cinzel is dropped: lacks Cyrillic support.
- Text: **PT Sans** 400 / 700 (Alegreya Sans is dropped: old-style digits, "0" resembles "o").
- Scale: display 44 · title 28 · heading 20 · body 16 · small 14 (minimum on mobile — 14).

### Colors
| Token | Color | Where |
|---|---|---|
| bg | `#120e0e` | background |
| panel | `#392722 → #120e0e` (gradient) | panels, cards |
| frame | `#060507` | dark border |
| gold | `#dfad62` | frames, accents |
| goldBright | `#ffe4a4` | glow, headings |
| ember | `#ff7a2a` | fire, highlighting (from Hades) |
| blood | `#a8322d` | dangerous actions |
| text | `#fff1d8` | main text |
| muted | `#d4bfac` | secondary text |

### Components
- **Panel / tab:** Cut corners, vertical gradient, "stone" noise, triple edge (black — gold metal — dark), rhombuses at the center of the top and bottom edges. The highlighted tab has a light bronze edge.
- **Buttons:** primary (sunken clay #ac4626 → #581b10, bronze edge), secondary (dark), danger (blood), link. On hover: lighter + slight increase in size; on press: compressed.
- **Animations:** 120–250 ms, ease-out; screen appearance — fade 250 ms.

### Density
> Initial sizes, 2026-10-27, after testing on phone ("all except skill screen, too large"):
- One helper in `src/render/ui.ts`: `uiMetrics(width, height)` / `densityOf(...)` returns density and sizes (fields, margins, screen header, header height and button bar height, panel header, action buttons, close button, text scale). Screens take their sizes from here, not inventing their own.
- **phone** — short side of screen ≤ 480 px (phones in portrait orientation, together with browser panels). **compact** — small tablets / windows (each screen's threshold as it was). **wide** — desktop (no changes).
- On phone: fields 8, header 38 (header 20, button bar 32), action buttons 36, text 14 (minimum style guide), item and node headers 16.
- **Touch target ≥ 40 px** (`TOUCH_MIN`): buttons and cards, drawn smaller, accept touch on a square at least 40×40. Button label is not smaller than 14 px.
- Battle on phone: attack button 70, skills 50, potion 46 (touch zone still +10), bullets 24; timer 24. The battle field occupies a larger portion of the screen.
- Inventory on phone: reserve 80 px per equipment column for translated captions. Keep the 6×5 stash. When five rows of 40 px targets cannot fit below the tabs, move the tabs and count above the equipment slots. All 30 slots must remain independently selectable at 568×264 CSS px. Show details alongside the stash when at least 260 px remain. If the column is narrower or the selected item's main properties do not fit vertically, open an overlay. Base stats and level requirements sit under the name in the split overlay. Optional tier ranges yield space before actions or primary properties.

Designer's Decision (2026-10-27):
- Battle on phone: world camera with scale **0.65** (`data/controls.ts` phoneLayout.runZoom); HUD does not scale (separate camera); world text (damage numbers, elite names) keeps screen size; auto-target radius — same screen portion.
- "Pause" and "Skills" on phone — square button icons (`makeIconButton`, procedural icons); badge of points on "Skills" remains.
- Inventory on phone: instead of hero figure — compact block of stats under slots (life, resource, weapon, armor, resistances by element colors, crit, ...; how many items fit).
- Crafting on phone — full-screen panel; version under header; phone threshold ≤ 480 px — accepted.

## Open Questions
- [ ] Game name / logo (currently placeholder "ARPG Lost").
