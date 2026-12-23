# Dark Miniature characters

## Camp portraits

The sit clips use the multiplier `sitScale` in `src/render/sprites.json`. The packer scales the frame and its anchor together and the menu compensates when drawing. After rendering just the sit clips with rig.py (last argument `sit`), pack them with `node tools/dark-miniature/pack.mjs art_src/bake public/assets/sprites --sit knight ranger mage`. The regular full bake includes them too.

## Animated characters in the game

The source scenes in `art_src/` are the rest poses. The generated scenes in
`art_src/rigged/` contain the Motion armature and a Blender Action for every
clip in `src/render/sprites.json`. The character faces -Y with Z up.
Each rigid piece follows a bone. The grips, shields and spell effects follow
the corresponding hand. The leg solver uses the original segment lengths.

Run from the repository root with the project dependencies and Blender 5.3.

```powershell
$env:BLENDER = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
npm run bake:miniatures -- skeleton_warrior
npm run bake:miniatures -- --optix --install skeleton_warrior skeleton_archer
```

The first command stages a single character under `art_src/bake/`. The second
uses NVIDIA OptiX and installs two characters. Omit the set names for all
eleven. The CPU path uses five samples, OptiX uses twelve. Both denoise before
downsampling. A fresh bake regenerates the rigs from the static sources and
`rig.py`. Keep manual changes to generated scenes separately. With
`--install` the script replaces the selected generated scenes and their
PNG/JSON pairs under `public/assets/sprites/` after successful packing.
The separate `npm run bake` command runs the legacy GLTF baker and can
overwrite these same sheets.

In Blender select Motion and choose an action in the Action Editor. Frame 1
is the first sample. Cycles have one extra closing key that is skipped during
export. The scene starts at idle speed. Each action stores its own
`game_fps` and `loop` properties. The game uses the manifest rates or the
progress of a live cast. The spawn pass masks geometry below the floor.
The menu only uses the east-facing sit row.

## Static studies

Run from the repository root after installing the project dependencies.
All static models use the materials, lighting and camera in `miniature.py`.
Use a fresh output folder to preserve manual edits. Choose one row.

| Script | Comparison atlas | Blender file | Projected height |
| --- | --- | --- | --- |
| warrior.py | knight | EclipseGuard.blend | 64 px |
| mage.py | mage | Moonweaver.blend | 62 px |
| ranger.py | ranger | ThornWarden.blend | 62 px |

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$script = 'mage.py'
$atlas = 'mage'
$output = "art_src/$atlas-preview"
foreach ($mode in 'final', 'sprites') {
    & $blender -b --python-exit-code 1 -P "tools/dark-miniature/$script" -- $output $mode
    if ($LASTEXITCODE) { throw "Blender failed in $mode" }
}
node tools/dark-miniature/preview.mjs $output $atlas
```

The optional `draft` mode renders three smaller views. The `final` mode saves
the Blender file and four studio renders. The `sprites` mode renders eight
transparent views at 4× scale. Each mode rebuilds the character from Python.

The preview script assembles `views.png`, compares the existing first idle
frames with the study on light and dark backgrounds in `compare.png`, and
writes `idle-sheet.png` (one static pose per direction, 192×192 cells, foot
anchor 96,136, W/NW/N/NE/E/SE/S/SW). The necromancer uses 288×288 cells
and a foot anchor of 144,180. The sheet is for review only. The game
uses animated packed atlases which remain untouched.

## Barrow skeletons

The enemy studies share the skull, limbs and rib cage in `undead.py`.
The heavy variant adds the equipment from `shieldbearer.py`.
The four specialists use poses, outfits and props from `coven.py`.
Use the Blender path above and pass the role after the mode.

```powershell
$roles = 'warrior', 'archer', 'minion', 'shieldbearer', 'bone_thrower', 'gravedigger', 'cultist', 'necromancer'
foreach ($role in $roles) {
    $atlas = if ($role -in 'warrior', 'archer', 'minion') { "skeleton_$role" } else { $role }
    $output = "art_src/undead/$role"
    foreach ($mode in 'final', 'sprites') {
        & $blender -b --python-exit-code 1 -P tools/dark-miniature/undead.py -- $output $mode $role
        if ($LASTEXITCODE) { throw "$role failed in $mode" }
    }
    node tools/dark-miniature/preview.mjs $output $atlas
    if ($LASTEXITCODE) { throw "$role preview failed" }
}
```

| Role | Blender file | Projected height |
| --- | --- | --- |
| warrior | BarrowGuard.blend | 62 px |
| archer | BarrowHunter.blend | 58 px |
| minion | BarrowWretch.blend | 52 px |
| shieldbearer | BarrowBulwark.blend | 66 px |
| bone_thrower | BarrowSlinger.blend | 56 px |
| gravedigger | BarrowSexton.blend | 58 px |
| cultist | BarrowAcolyte.blend | 62 px |
| necromancer | BarrowSovereign.blend | 108 px |

## Arena scenery

Run the following commands from the repository root with Blender 5.3 and the project dependencies installed.

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$output = 'art_src/bake/scenery'
foreach ($zone in 'temple', 'crypt') {
    & $blender -b --python-exit-code 1 -P tools/dark-miniature/architecture.py -- $output $zone
    if ($LASTEXITCODE) { throw "Failed to render $zone" }
}
node tools/dark-miniature/architecture.mjs $output
```

The packer writes two WebP sheets to `public/assets/zones/`. Each sheet uses
five columns of 400 px square frames, with the final slot unused. Each frame represents 320 game pixels
with its origin at (160, 220). The camera looks down 30 degrees. The original three
wall bays each span 200 game pixels horizontally and rise 100 pixels along
the isometric grid. Frame 3 covers their joints. Frames 4–5 are columns,
6–7 are closed and open gates. Frames 8–11 contain four zone-specific props.
Frames 12–13 are low and stepped breaches, 14 a barred arch and 15 a broken
pier. Frames 16–19 are a ruined arcade, a rubble pile, scattered chips and
the exposed foundation. The wall and foundation pieces share the same span.
Frames 20–23 show the outskirts. The temple has stairs, a sun guardian,
rocky scrub and a fallen column. The crypt has a tomb, a shrine, rock
spires and a chained pair of braziers.
The floor is drawn once per zone in `roomView.ts` and cached as 16 variants.
