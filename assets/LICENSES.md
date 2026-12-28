# Asset licenses

Every third-party asset used in the build is listed here. Credits must also appear in the in-game credits screen.

| Files | Source | Author | License | Changes |
|---|---|---|---|---|
| `public/assets/sprites/knight_*.png`, `ranger_*.png`, `mage_*.png` | [KayKit Character Pack: Adventurers 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) | Kay Lousberg (www.kaylousberg.com) | CC0 | Rendered to isometric sprite sheets with tools/sprite-baker |
| `public/assets/sprites/skeleton_*.png`, `necromancer_*.png/.json` (Skeleton_Mage + Skeleton_Staff), `shieldbearer_*`, `bone_thrower_*`, `gravedigger_*`, `cultist_*` (.png/.json; skeleton models + Shield_Large_A / Axe props, recoloured cloth) | [KayKit Character Pack: Skeletons 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0) | Kay Lousberg (www.kaylousberg.com) | CC0 | Rendered to isometric sprite sheets with tools/sprite-baker |
| `public/assets/test/floor.png` | [Flare: Empyrean Campaign](https://github.com/flareteam/flare-game) (`mods/fantasycore/images/tilesets/tileset_dungeon.png`, tiles 16–47) | Flare team | CC-BY-SA 3.0 | Cropped floor tiles into an atlas; derivative is CC-BY-SA 3.0 |
| `public/assets/zones/temple_grass.png` (ground under the temple ruins' flagstones) | [Flare: Empyrean Campaign](https://github.com/flareteam/flare-game) (`mods/fantasycore/images/tilesets/tileset_grassland.png`, grass tiles 16–23 per `tilesetdefs/tileset_grassland.txt`) | Flare team | CC-BY-SA 3.0 | Cropped 8 grass tiles into a 192 × 96 atlas, brightened (×1.22), saturation ×1.12, hue −6°, 256-colour palette PNG (sharp, settings of `tools/sprite-baker/optimize.ts`); derivative is CC-BY-SA 3.0. The flagstones, walls, columns, door and altar of the temple are drawn procedurally in `src/render/roomView.ts` |

## Original character art

`public/assets/sprites/naga_*.png` and matching atlases use the project's own [Naga model](../art_src/Naga.blend) from #12. No external textures or animation clips are used. Run `blender -b art_src/Naga.blend -P tools/sprite-baker/naga.py` from the repository root to export the animated GLB locally, then use the sprite baker with `?only=naga`.

## Original preloader art

`public/assets/boot-camp.webp` was generated for Ashes of Tialon with OpenAI ImageGen and encoded as WebP.
The fire, embers and solar emblem use inline SVG and CSS. No third-party artwork was imported.

## Original game audio

`public/audio/*.mp3` — original recordings generated for Ashes of Tialon with OpenAI Sound (2026-12-24).
The effects were trimmed, layered and levelled. Music and ambient loops were crossfaded and encoded for web playback.
No third-party music recordings were imported.

Source models are not stored in the repo: `npm run bake:fetch` downloads them into `art_src/`, `npm run bake` opens the baker.

## Fonts (bundled via @fontsource, SIL Open Font License 1.1)

woff2 subsets Latin, Latin Extended and Cyrillic, declared with unicode ranges in `src/render/fonts.css`.

| Font | Authors | License |
|---|---|---|
| Cormorant SC | The Cormorant Project Authors | OFL 1.1 |
| PT Sans | ParaType Inc. | OFL 1.1 |
