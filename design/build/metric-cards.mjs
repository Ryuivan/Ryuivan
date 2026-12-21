// Metric-first README cards (prototype), on the portfolio's tokens: cool paper,
// dark slab, cobalt accent, plus amber as the one extra accent for highlights.
// Each card is self-contained so it reads on both GitHub themes.
import { Frame, Text, Rect, Glyph } from './dsl.mjs';
import { measure } from './svg.mjs';

export const P = {
  paper: '#EDEFF1', surface: '#E2E5E9', line: '#D2D6DB', ink: '#111316', muted: '#5A6068',
  slab: '#15171B', slabTile: '#22262C', slabInk: '#ECEEF0', slabMuted: '#9AA1AA',
  cobalt: '#2840F0', cobaltTile: '#4257F4', cobaltSoft: '#C3CBFF', cobaltDark: '#5B70FF',
  amber: '#FFB020',
};
const FULL = 884, HALF = 434, R = 24, PAD = 28;
// Slab cards get the portfolio's band line so they don't dissolve into GitHub dark.
const card = (name, w, h, fill, kids) => Frame(name, 0, 0, w, h, { fill, r: R, ...(fill === P.slab ? { stroke: '#2A2E34', sw: 1 } : {}) }, kids);
const fmt = n => n.toLocaleString('en-US');
const date = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const monthYear = iso => new Date(iso).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

// Free-form vector in a 100-unit box (the M0 0/M100 100 moves pin the bounds).
const Vec = (name, x, y, s, d, stroke, weight) => ({
  type: 'vector', name, x, y, w: s, h: s, path: 'M0 0h0M100 100h0' + d,
  props: { fills: [], stroke, strokeWeight: weight, strokeCap: 'round' },
});
const arcPath = pct => {
  const a = Math.min(pct, 0.999) * 2 * Math.PI, r = 42;
  const x = 50 + r * Math.sin(a), y = 50 - r * Math.cos(a);
  return `M50 8A${r} ${r} 0 ${pct > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
};
// Ring of size s at (x,y) with the percentage written in the middle.
const ring = (x, y, s, pct, color, track, ink, caption) => [
  { type: 'ellipse', name: 'ring track', x: x + s * 0.08, y: y + s * 0.08, w: s * 0.84, h: s * 0.84, props: { fills: [], stroke: track, strokeWeight: 9 } },
  Vec('ring', x, y, s, arcPath(pct), color, 9),
  Text(`${Math.round(pct * 100)}%`, x, y + s / 2 - 13, 'label', { w: s, align: 'center', size: 20, weight: 'Bold', color: ink }),
  Text(caption, x - 20, y + s + 8, 'meta', { w: s + 40, align: 'center', size: 12, color: ink }),
];
const tile = (x, y, w, h, fill, label, val, labelColor, valColor) => Frame('tile', x, y, w, h, { fill, r: 14 }, [
  Text(label, 16, 14, 'meta', { size: 12, color: labelColor }),
  Text(val, 16, 36, 'title', { color: valColor }),
]);

export function header(m) {
  return card('header', FULL, 132, P.slab, [
    Text('Ryu Ivan', PAD, 26, 'display', { size: 52, color: P.slabInk }),
    Text('Software Engineer building HRIS and enterprise systems', PAD, 88, 'body', { color: P.slabMuted }),
    Text(`On GitHub since ${monthYear(m.since)}`, FULL - PAD - 260, 92, 'meta', { w: 260, align: 'right', color: P.slabMuted }),
  ]);
}

export function contributions(m) {
  const w = HALF, inner = w - PAD * 2, h = 440;
  const max = Math.max(...m.weeks), step = inner / m.weeks.length, barW = Math.max(3, step - 2.4);
  const base = 290, maxH = 110;
  const bars = m.weeks.map((v, i) => {
    const bh = Math.max(3, Math.round((v / max) * maxH));
    return Rect('week', PAD + i * step, base - bh, barW, bh, v === max ? P.amber : P.cobaltTile, 1.5);
  });
  const tiles = [['Commits', fmt(m.commits)], ['Active days', fmt(m.activeDays)], ['Per active day', fmt(Math.round(m.total / m.activeDays))]];
  const tw = (inner - 2 * 10) / 3;
  return card('contributions', w, h, P.cobalt, [
    Text('Contributions, last 12 months', PAD, PAD, 'meta', { color: P.cobaltSoft, weight: 'SemiBold' }),
    Text(fmt(m.total), PAD - 4, 46, 'num', { size: 96, color: '#FFFFFF' }),
    ...bars,
    Text('Dec 2025', PAD, base + 8, 'meta', { size: 12, color: P.cobaltSoft }),
    Text('Dec 2026', w - PAD - 52, base + 8, 'meta', { size: 12, color: P.cobaltSoft }),
    ...tiles.map(([l, v], i) => tile(PAD + i * (tw + 10), 338, tw, 74, P.cobaltTile, l, v, P.cobaltSoft, '#FFFFFF')),
  ]);
}

export function allTime(m) {
  const w = HALF, h = 440, inner = w - PAD * 2, n = m.years.length, gap = 14;
  const bw = (inner - gap * (n - 1)) / n, base = 380, maxH = 190;
  const max = Math.max(...m.years.map(y => y.total));
  const last = m.years[n - 1], prev = m.years[n - 2];
  const growth = prev && prev.total ? Math.round(last.total / prev.total) : null;
  return card('all time', w, h, P.paper, [
    Text(`All contributions since ${m.years[0].year}`, PAD, PAD, 'meta', { color: P.muted, weight: 'SemiBold' }),
    Text(fmt(m.allTime), PAD - 4, 46, 'num', { size: 96, color: P.ink }),
    growth ? Text(`${growth}x more in ${last.year} than in ${prev.year}`, PAD, 156, 'body', { color: P.muted }) : null,
    ...m.years.flatMap((y, i) => {
      const bh = Math.max(4, Math.round((y.total / max) * maxH)), x = PAD + i * (bw + gap), hot = i === n - 1;
      return [
        Rect('year', x, base - bh, bw, bh, hot ? P.cobalt : P.line, 12),
        Text(fmt(y.total), x, base - bh - 24, 'label', { w: bw, align: 'center', size: 15, weight: 'Bold', color: hot ? P.cobalt : P.ink }),
        Text(String(y.year), x, base + 10, 'meta', { w: bw, align: 'center', size: 13, color: P.muted }),
      ];
    }),
  ]);
}

export function streak(m) {
  const w = HALF, h = 300, inner = w - PAD * 2;
  const after = PAD - 4 + measure(String(m.streak.current), 120, 'Bold', '-4%') + 12;
  const tw = (inner - 10) / 2;
  return card('streak', w, h, P.paper, [
    Text('Current streak', PAD, PAD, 'meta', { color: P.muted, weight: 'SemiBold' }),
    Text(String(m.streak.current), PAD - 4, 40, 'num', { size: 120, color: P.ink }),
    Text('days', after, 74, 'title', { size: 30, color: P.ink }),
    Text('in a row', after, 110, 'body', { color: P.muted }),
    ...ring(w - PAD - 96, 44, 96, m.activeDays / m.totalDays, P.cobalt, P.line, P.ink, 'days active'),
    tile(PAD, 196, tw, 76, P.slab, 'Best run', `${m.streak.best} days`, P.slabMuted, P.amber),
    tile(PAD + tw + 10, 196, tw, 76, P.surface, `Busiest day, ${date(m.busiestDay.date)}`, fmt(m.busiestDay.count), P.muted, P.ink),
  ]);
}

export function pullRequests(m) {
  const w = HALF, h = 300, inner = w - PAD * 2, tw = (inner - 10) / 2;
  return card('pull requests', w, h, P.slab, [
    Text('Pull requests, all time', PAD, PAD, 'meta', { color: P.slabMuted, weight: 'SemiBold' }),
    Text(fmt(m.prsAllTime), PAD - 4, 40, 'num', { size: 120, color: P.slabInk }),
    ...ring(w - PAD - 96, 44, 96, m.prsMerged / m.prsAllTime, P.amber, P.slabTile, P.slabInk, 'merged'),
    tile(PAD, 196, tw, 76, P.slabTile, 'Merged', fmt(m.prsMerged), P.slabMuted, P.slabInk),
    tile(PAD + tw + 10, 196, tw, 76, P.slabTile, 'Not merged', fmt(m.prsAllTime - m.prsMerged), P.slabMuted, P.slabInk),
  ]);
}

export function heatmap(m) {
  const order = [1, 2, 3, 4, 5, 6, 0], names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const gx = PAD + 44, gy = 112, cw = (FULL - PAD - gx) / 24, ch = 22;
  const max = Math.max(...m.hours.flat());
  let peak = [0, 0, 0];
  m.hours.forEach((r, d) => r.forEach((v, hr) => { if (v > peak[0]) peak = [v, d, hr]; }));
  const dayName = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][peak[1]];
  const cells = order.flatMap((d, row) => m.hours[d].map((v, hr) => {
    const isPeak = d === peak[1] && hr === peak[2];
    const a = v ? Math.round(0x30 + (v / max) * (0xff - 0x30)).toString(16).padStart(2, '0') : null;
    return Rect('cell', gx + hr * cw, gy + row * ch, cw - 4, ch - 4, isPeak ? P.amber : v ? P.cobalt + a : P.surface, 4);
  }));
  return card('heatmap', FULL, 316, P.paper, [
    Text('When I commit, all repos, last 12 months (UTC+7)', PAD, PAD, 'meta', { color: P.muted, weight: 'SemiBold' }),
    Text(`Busiest on ${dayName} at ${String(peak[2]).padStart(2, '0')}:00`, PAD, 52, 'title', { size: 30, color: P.ink }),
    ...names.map((n, row) => Text(n, PAD, gy + row * ch + 1, 'meta', { size: 12, color: P.muted })),
    ...cells,
    ...[0, 6, 12, 18, 23].map(hr => Text(`${String(hr).padStart(2, '0')}:00`, gx + hr * cw, gy + 7 * ch + 6, 'meta', { size: 12, color: P.muted })),
  ]);
}

export function languages(m) {
  const top = m.languages.slice(0, 3);
  const rest = m.languages.slice(3).reduce((s, l) => s + l.pct, 0);
  const segs = [...top.map(l => [l.name, l.pct]), ...(rest ? [['Other', Math.round(rest * 10) / 10]] : [])];
  const colors = [P.amber, P.cobaltDark, P.slabInk, P.slabMuted];
  const barW = FULL - PAD * 2, minSeg = 8, gap = 3;
  const small = s => (s[1] / 100) * barW < minSeg;
  const fixed = segs.filter(small).length * minSeg;
  const big = segs.filter(s => !small(s)).reduce((t, s) => t + s[1], 0);
  let x = PAD;
  const bar = segs.map(([name, pct], i) => {
    const sw = small([name, pct]) ? minSeg : (pct / big) * (barW - fixed - (segs.length - 1) * gap);
    const r = Rect('seg/' + name, x, 160, sw, 16, colors[i], 8); x += sw + gap; return r;
  });
  let lx = PAD;
  const legend = segs.map(([name, pct], i) => {
    const label = `${name} ${pct}%`;
    const out = [{ type: 'ellipse', name: 'dot', x: lx, y: 198, w: 10, h: 10, props: { fill: colors[i] } }, Text(label, lx + 18, 192, 'meta', { color: P.slabInk, weight: 'SemiBold' })];
    lx += 18 + measure(label, 14, 'SemiBold') + 28; return out;
  });
  const lead = top[0];
  return card('languages', FULL, 236, P.slab, [
    Text('Most-committed language, last 12 months', PAD, PAD, 'meta', { color: P.slabMuted, weight: 'SemiBold' }),
    Text(lead.name, PAD - 4, 46, 'num', { size: 96, color: P.slabInk }),
    Text(`${Math.round(lead.pct)}%`, PAD - 4 + measure(lead.name, 96, 'Bold', '-4%') + 20, 86, 'display', { color: P.amber }),
    ...bar, ...legend,
  ]);
}

export function now(m, focus) {
  return card('now', FULL, 112, P.surface, [
    Text('Now', PAD, 26, 'meta', { color: P.cobalt, weight: 'SemiBold' }),
    Text(focus, PAD, 48, 'title', { size: 24, color: P.ink }),
    Rect('divider', 560, 26, 2, 60, P.line, 1),
    Text('Latest public push', 584, 26, 'meta', { color: P.cobalt, weight: 'SemiBold' }),
    Text(m.latestPush.repo, 584, 48, 'label', { size: 18, weight: 'Bold' }),
    Text(date(m.latestPush.at), 584, 74, 'meta', { size: 13, color: P.muted }),
  ]);
}

export function snake() {
  return Frame('snake placeholder', 0, 0, FULL, 150, { fill: '#00000000', r: R, stroke: '#8A909666', sw: 2 }, [
    Text('Contribution snake (existing workflow, unchanged)', PAD, 62, 'body', { color: '#8A9096' }),
  ]);
}

// The call to action is three images in the README so each button can carry its own link.
export function cta() {
  return card('cta', FULL, 160, P.cobalt, [
    Text('See the work behind the numbers', PAD, PAD, 'display', { size: 40, color: '#FFFFFF' }),
    Text('Projects, experience and case studies live on my portfolio.', PAD, 96, 'body', { color: P.cobaltSoft }),
  ]);
}

export function ctaButton(label, sub, dark) {
  const fill = dark ? P.slab : P.paper, color = dark ? P.slabInk : P.ink;
  return card('cta/' + label.toLowerCase(), HALF, 72, fill, [
    Text(label, PAD, 14, 'label', { color, size: 18, weight: 'Bold' }),
    Text(sub, PAD, 40, 'meta', { color: dark ? P.slabMuted : P.muted, size: 13 }),
    Glyph('arrow', HALF - PAD - 24, 24, 24, color, 2),
  ]);
}
