// Prototype: lays out the metric cards as the README will stack them, saves
// metrics.figcraft and PNG previews on GitHub light and dark backgrounds.
// Usage (from design/): node build/data.mjs && node build/metrics-build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { connect } from './fc.mjs';
import { build } from './dsl.mjs';
import * as K from './metric-cards.mjs';

const m = JSON.parse(fs.readFileSync('assets/metrics.json', 'utf8'));
const profile = JSON.parse(fs.readFileSync('profile.json', 'utf8'));
const ROWS = [
  [K.header(m)],
  [K.contributions(m), K.allTime(m)],
  [K.streak(m), K.pullRequests(m)],
  [K.heatmap(m)],
  [K.languages(m)],
  [K.now(m, profile.focus)],
  [K.snake()],
  [K.cta()],
  [K.ctaButton(profile.portfolio.label, profile.portfolio.sub), K.ctaButton(profile.linkedin.label, profile.linkedin.sub, true)],
];
const GAP = 16, X0 = 8;

const fc = await connect();
const ids = [];
let y = X0;
for (const row of ROWS) {
  let x = X0, h = 0;
  for (const tile of row) {
    tile.x = x; tile.y = y;
    ids.push({ id: await build(fc, tile), name: tile.name });
    x += tile.w + GAP; h = Math.max(h, tile.h);
  }
  y += h + GAP;
}
console.log(`placed ${ids.length} cards, column height ${y}`);

const abs = p => path.resolve(p).split(path.sep).join('/');
await fc.tool('save_file', { path: abs('metrics.figcraft') });
fs.mkdirSync('png/metrics', { recursive: true });
for (const [bg, file] of [['#FFFFFF', 'light.png'], ['#0D1117', 'dark.png']]) {
  await fc.cmd('page.setBackground', { color: bg });
  const s = await fc.tool('screenshot', { maxSize: 2400 });
  fs.writeFileSync('png/metrics/' + file, Buffer.from(s.img, 'base64'));
}
fc.close();
