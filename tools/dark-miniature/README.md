# Dark Miniature studies

Run from the repository root after installing the project dependencies.
Both static models use the materials, lighting and camera in `miniature.py`.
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
anchor 96,136, W/NW/N/NE/E/SE/S/SW). The sheet is for review only. The game
uses animated packed atlases which remain untouched.

## Barrow skeletons

The enemy studies share the skull, limbs and rib cage in `undead.py`.
The heavy variant adds the equipment from `shieldbearer.py`.
Use the Blender path above and pass the role after the mode.

```powershell
foreach ($role in 'warrior', 'archer', 'minion', 'shieldbearer') {
    $atlas = if ($role -eq 'shieldbearer') { $role } else { "skeleton_$role" }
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
