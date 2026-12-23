// Pack Blender samples into the same Phaser JSON hash layout used by the GLTF baker.
import sharp from 'sharp';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const [folder, dest, ...args] = process.argv.slice(2);
const roles = args.filter(arg => arg !== '--sit');
if (!roles.length) throw Error('Expected the bake directory, output directory and sprite set IDs');
const sprites = JSON.parse(await readFile('src/render/sprites.json', 'utf8'));
await mkdir(dest, {recursive:true});

async function cell(path, size, ox, oy, index) {
  const pixels = await sharp(path).resize(size).ensureAlpha().raw().toBuffer();
  const solid = i => pixels[i * 4 + 3] >= 128;
  const data = Buffer.from(pixels);
  let left = size, right = -1, top = size, bottom = -1;
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = Math.floor(i / size);
    if (solid(i)) {
      if (Math.min(x, y, size - x - 1, size - y - 1) < 2) throw Error('Clipped ' + path);
      data[i * 4 + 3] = 255;
    } else if ([i - 1, i + 1, i - size, i + size].some(solid)) {
      data.set([12, 10, 14, 255], i * 4);
    } else {
      data.fill(0, i * 4, i * 4 + 4);
      continue;
    }
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right < 0) throw Error('Empty ' + path);
  const w = right - left + 1, h = bottom - top + 1;
  const input = await sharp(data, {raw:{width:size, height:size, channels:4}})
    .extract({left, top, width:w, height:h}).png().toBuffer();
  return {index, input, w, h, x:ox + left, y:oy + top};
}

for (const role of roles) {
  const {frameSize, originY} = sprites.layouts[role] ?? sprites;
  const [size, origin] = role === 'necromancer' ? [frameSize, originY] : [144, 96];
  for (const [clip, def] of Object.entries(sprites.characters[role])) {
    if (args.includes('--sit') && clip !== 'sit') continue;
    const scale = clip === 'sit' ? sprites.sitScale : 1;
    const pieces = [];
    for (let i = 0; i < (def.rows?.length ?? 8) * def.frames; i++) {
      pieces.push(await cell(join(folder, role, clip + '-' + i + '.png'), size * scale,
        (frameSize - size) * scale / 2, (originY - origin) * scale, i));
    }
    let x = 0, y = 0, row = 0, width = 0;
    const layers = [], frames = {}, seen = new Map();
    for (const part of pieces.sort((a,b) => b.h - a.h)) {
      const {input, w, h} = part;
      const key = input.toString('base64');
      if (!seen.has(key)) {
        if (x + w > 2048) {
          y += row + 1;
          row = x = 0;
        }
        layers.push({input, left:x, top:y});
        seen.set(key, {x, y, w, h});
        width = Math.max(width, x + w);
        x += w + 1;
        row = Math.max(row, h);
      }
      frames[part.index] = {
        frame:seen.get(key), rotated:false, trimmed:true,
        spriteSourceSize:{x:part.x, y:part.y, w, h}, sourceSize:{w:frameSize * scale, h:frameSize * scale},
      };
    }
    const height = y + row;
    if (height > 2048) throw Error('Oversized ' + def.file);
    const meta = {image:def.file, size:{w:width,h:height}, scale:1};
    const image = await sharp({create:{width, height, channels:4, background:'#00000000'}})
      .composite(layers).png({palette:true, colours:256, dither:0, effort:7}).toBuffer();
    await writeFile(join(dest, def.file), image);
    await writeFile(join(dest, def.atlas), JSON.stringify({frames, meta}) + '\n');
    console.log(def.file, pieces.length, width, height);
  }
}
