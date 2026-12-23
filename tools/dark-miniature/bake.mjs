// Run from the repository root. Process one rig at a time to bound VRAM usage.
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const sources = {
  knight: 'EclipseGuard', ranger: 'ThornWarden', mage: 'Moonweaver',
  skeleton_warrior: 'BarrowGuard', skeleton_archer: 'BarrowHunter',
  skeleton_minion: 'BarrowWretch', shieldbearer: 'BarrowBulwark',
  bone_thrower: 'BarrowSlinger', gravedigger: 'BarrowSexton',
  cultist: 'BarrowAcolyte', necromancer: 'BarrowSovereign',
};
const args = process.argv.slice(2);
const requested = args.filter(arg => !arg.startsWith('--'));
const roles = requested.length ? requested : Object.keys(sources);
const work = 'art_src/bake';
const atlas = join(work, 'atlas');
const manifest = JSON.parse(readFileSync('src/render/sprites.json', 'utf8'));
for (const role of roles) {
  if (!Object.hasOwn(sources, role) || !manifest.characters[role]) throw Error('Unknown sprite set ' + role);
}
for (const arg of args) {
  if (arg.startsWith('--') && !['--install', '--optix'].includes(arg)) throw Error('Unknown option ' + arg);
}

function run(program, command) {
  const result = spawnSync(program, command, {stdio: 'inherit', windowsHide: true});
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(program + ' failed');
}

for (const role of roles) {
  run(process.env.BLENDER || 'blender', [
    '-b', 'art_src/' + sources[role] + '.blend', '--python-exit-code', '1',
    '-P', 'tools/dark-miniature/rig.py', '--', role, work, ...(args.includes('--optix') ? ['--optix'] : []),
  ]);
  run(process.execPath, ['tools/dark-miniature/pack.mjs', work, atlas, role]);
}

// A failed render or a clipped sample leaves the game's current assets intact.
if (args.includes('--install')) {
  mkdirSync('art_src/rigged', {recursive:true});
  for (const role of roles) {
    copyFileSync(join(work, role, role + '.blend'), join('art_src/rigged', role + '.blend'));
    for (const {file, atlas:json} of Object.values(manifest.characters[role])) {
      for (const name of [file, json]) copyFileSync(join(atlas, name), join('public/assets/sprites', name));
    }
  }
}
