import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const dir = process.argv[2];
const hero = process.argv[3] ?? 'knight';
const sets = ['knight', 'mage', 'ranger', 'skeleton_warrior', 'skeleton_archer', 'skeleton_minion',
  'shieldbearer', 'bone_thrower', 'gravedigger', 'cultist', 'necromancer'];
if (!sets.includes(hero)) throw Error('Unknown comparison set: ' + hero);
const atlasPath = 'public/assets/sprites/' + hero + '_idle';
const file = name => join(dir, name + '.png');
const atlas = JSON.parse(await readFile(atlasPath + '.json', 'utf8'));
const sprites = JSON.parse(await readFile('src/render/sprites.json', 'utf8'));
const stride = sprites.characters[hero].idle.frames;
const frames = [];
const comparison = [];
const {frameSize, originY} = sprites.layouts?.[hero] ?? sprites;
const [size, foot] = hero === 'necromancer' ? [192, 136] : [112, 82];
const x0 = (frameSize - size) / 2;
const y0 = originY - foot;
const canvas = (width, height, background) => sharp({create: {width, height, channels: 4, background}});

// Use the same four-neighbour outline as the sprite baker after downsampling.
for (let i = 0; i < 8; i++) {
  const pixels = await sharp(file('idle-' + i)).resize(size).ensureAlpha().raw().toBuffer();
  const solid = index => pixels[index * 4 + 3] >= 128;
  const outlined = Buffer.from(pixels);
  for (let j = 0; j < size * size; j++) {
    if (solid(j)) {
      const x = j % size;
      const y = Math.floor(j / size);
      if (Math.min(x, y, size - x - 1, size - y - 1) < 2) throw Error('Clipping in direction ' + i);
      outlined[j * 4 + 3] = 255;
    } else if ([j - 1, j + 1, j - size, j + size].some(solid)) {
      outlined.set([12, 10, 14, 255], j * 4);
    } else {
      outlined.fill(0, j * 4, j * 4 + 4);
    }
  }
  const input = await sharp(outlined, {raw: {width: size, height: size, channels: 4}}).png().toBuffer();
  frames.push({input, left: x0, top: frameSize * i + y0});
  const {frame, spriteSourceSize: offset} = atlas.frames[i * stride];
  const current = await sharp(atlasPath + '.png')
    .extract({left: frame.x, top: frame.y, width: frame.w, height: frame.h}).png().toBuffer();
  const left = 16 + i * size;
  comparison.push({input: current, left: left + offset.x - x0, top: 14 + offset.y - y0});
  comparison.push({input, left, top: 14 + size}, {input, left, top: 14 + size * 2});
}
await canvas(frameSize, frameSize * 8, '#00000000').composite(frames).png().toFile(file('idle-sheet'));
const width = size * 8 + 32;
const strip = await canvas(width, size + 16, '#292832').png().toBuffer();
await canvas(width, size * 3 + 24, '#dec59e').composite([{input: strip, left: 0, top: size * 2 + 8}, ...comparison])
  .png().toFile(file('compare'));

const views = [];
for (const [index, name] of ['portrait', 'flank', 'back'].entries()) {
  const input = await sharp(file(name)).resize(640).png().toBuffer();
  views.push({input, left: index * 642, top: 0});
}
await canvas(1924, 640, '#59432b').composite(views).png().toFile(file('views'));
