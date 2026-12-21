// Renders every metric card to SVG for the README.
// Usage (from design/): node build/data.mjs && node build/render.mjs [outDir]
import fs from 'node:fs';
import path from 'node:path';
import { toSvg } from './svg.mjs';
import * as K from './metric-cards.mjs';

const m = JSON.parse(fs.readFileSync('assets/metrics.json', 'utf8'));
const profile = JSON.parse(fs.readFileSync('profile.json', 'utf8'));
const out = process.argv[2] ?? 'out/metrics';
const fmt = n => n.toLocaleString('en-US');
const lead = m.languages[0];

// [file, card, accessible description]
const CARDS = [
  ['header', K.header(m), 'Ryu Ivan, Software Engineer building HRIS and enterprise systems'],
  ['contributions', K.contributions(m), `${fmt(m.total)} contributions in the last 12 months, ${fmt(m.commits)} commits over ${m.activeDays} active days`],
  ['all-time', K.allTime(m), `${fmt(m.allTime)} contributions since ${m.years[0].year}`],
  ['streak', K.streak(m), `Current streak ${m.streak.current} days, best run ${m.streak.best} days`],
  ['pull-requests', K.pullRequests(m), `${fmt(m.prsAllTime)} pull requests, ${fmt(m.prsMerged)} merged`],
  ['heatmap', K.heatmap(m), 'Commit activity by weekday and hour'],
  ['languages', K.languages(m), `Most-committed language: ${lead.name} ${Math.round(lead.pct)}%`],
  ['now', K.now(m, profile.focus), profile.focus],
  ['cta', K.cta(), 'See the work behind the numbers'],
  ['cta-portfolio', K.ctaButton(profile.portfolio.label, profile.portfolio.sub), `${profile.portfolio.label}: ${profile.portfolio.sub}`],
  ['cta-linkedin', K.ctaButton(profile.linkedin.label, profile.linkedin.sub, true), `${profile.linkedin.label}: ${profile.linkedin.sub}`],
];

fs.mkdirSync(out, { recursive: true });
for (const [file, card, title] of CARDS) {
  const svg = toSvg(card, title);
  fs.writeFileSync(path.join(out, file + '.svg'), svg);
  console.log(`${file}.svg ${(svg.length / 1024).toFixed(1)} KB`);
}
