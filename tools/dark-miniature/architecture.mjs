import sharp from 'sharp';
import {join} from 'node:path';

const dir = process.argv[2];
if (!dir) throw Error('Pass the Blender architecture output directory');
for (const zone of ['temple', 'crypt']) {
  const columns = 5;
  const frames = 24;
  const layers = [];
  for (let i = 0; i < frames; i++) {
    const input = await sharp(join(dir, zone + '-' + i + '.png')).resize(400).png().toBuffer();
    layers.push({input, left: (i % columns) * 400, top: Math.floor(i / columns) * 400});
  }
  await sharp({create: {width:columns * 400, height:Math.ceil(frames / columns) * 400, channels:4, background:'#00000000'}})
    .composite(layers).webp({quality:92, alphaQuality:98}).toFile('public/assets/zones/' + zone + '.webp');
}
