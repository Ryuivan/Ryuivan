// Builds design/profile.figcraft (the README as it will appear on GitHub) and PNG previews.
// Usage (from design/): node build/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { connect } from './fc.mjs';
import { build } from './dsl.mjs';
import * as T from './tiles.mjs';

const ROWS = [
  [T.hero()], [T.now()], [T.workHead()],
  T.projects().slice(0, 2), T.projects().slice(2),
  [T.experience()], [T.stack()],
  [T.contributions(), T.languages()],
  [T.cta()], T.contacts(),
];
const GAP = 16, X0 = 8;

const fc = await connect();
const ids = [];
let y = X0;
for (const row of ROWS) {
  let x = X0, h = 0;
  for (const tile of row) {
    tile.x = x; tile.y = y;
    const id = await build(fc, tile);
    ids.push({ id, name: tile.name });
    x += tile.w + GAP; h = Math.max(h, tile.h);
  }
  y += h + GAP;
}
console.log(`placed ${ids.length} tiles, column height ${y}`);

const abs = p => path.resolve(p).split(path.sep).join('/');
await fc.tool('save_file', { path: abs('profile.figcraft') });

fs.mkdirSync('png/tiles', { recursive: true });
for (const [bg, file] of [['#FFFFFF', 'profile-on-github-light.png'], ['#0D1117', 'profile-on-github-dark.png']]) {
  await fc.cmd('page.setBackground', { color: bg });
  const s = await fc.tool('screenshot', { maxSize: 4000 });
  fs.writeFileSync('png/' + file, Buffer.from(s.img, 'base64'));
}
for (const { id, name } of ids) {
  const s = await fc.tool('screenshot', { ids: [id], maxSize: 1800 });
  fs.writeFileSync(`png/tiles/${name.replace(/\//g, '-')}.png`, Buffer.from(s.img, 'base64'));
}
fc.close();
