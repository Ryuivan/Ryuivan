// Every README tile, drawn at its real size. Widths are fractions of a 900-unit row
// minus an 8-unit gutter each side: full 884, half 434, third 284.
import path from 'node:path';
import { C, Frame, Row, Text, Rect, Line, Dot, Icon, Glyph } from './dsl.mjs';

const FULL = 884, HALF = 434, THIRD = 284, R = 20;
const img = k => path.resolve(`assets/projects/${k}.jpg`).split(path.sep).join('/');
const sheet = (name, w, h, kids, o = {}) => Frame(name, 0, 0, w, h, { fill: o.fill ?? C.paper, r: R }, kids);

const BIO = 'Software Engineer and recent Informatics graduate specializing in full-stack development. I build robust enterprise systems and scalable applications designed to deliver seamless user experiences.';

export function hero() {
  const pillW = 236;
  return sheet('hero', FULL, 560, [
    Text('Open to software engineering roles', 40, 38, 'label', { color: C.muted }),
    Frame('portfolio pill', FULL - 40 - pillW, 28, pillW, 44, { fill: C.ink, r: 22 }, [
      Glyph('globe', 18, 12, 20, C.paper, 1.6),
      Text('ryuivan.vercel.app', 48, 12, 'label', { color: C.paper }),
    ]),
    Text(BIO, 40, 112, 'lead', { w: 660, lh: 37 }),
    Text('Ryu Ivan', 30, 352, 'giant', { name: 'giant name' }),
  ]);
}

export function now() {
  return sheet('now', FULL, 112, [
    Text('Now', 40, 26, 'label', { color: C.muted }),
    Text('HRIS Developer Intern at First Resources Ltd', 120, 24, 'label', { size: 20, weight: 'Bold' }),
    Text('Since Oct 2026. HR apps and a multi-tenant HRIS on Laravel.', 120, 56, 'bodyS', { color: C.muted }),
    Text('Latest push', 650, 26, 'meta', { color: C.muted }),
    Text('neetcode-submissions', 650, 48, 'label', { size: 16 }),
    Text('20 Dec 2026', 650, 72, 'meta', { color: C.muted }),
  ]);
}

const sectionHead = (name, title, link) => sheet(name, FULL, 76, [
  Text(title, 40, 22, 'title'),
  linkRow(link, 18),
]);
const linkRow = (link, y) => Row('link', FULL - 40 - 300, y, 300, 40, 'max', 8, [Text(link, 0, 0, 'label'), Glyph('arrow', 0, 0, 20, C.ink, 1.8)]);
export const workHead = () => sectionHead('selected work header', 'Selected work', 'All 12 projects');

const PROJECTS = [
  ['pos', 'Anugrah Motor POS and Cashier', 'Web application', '2026'],
  ['bikes', 'Ryu Bikes E-Commerce Demo', 'Freelance', '2026'],
  ['pilates', 'Ryu Pilates Demo', 'Freelance', '2026'],
  ['scm', 'Supply Chain Management', 'Kalbe Farma', '2026'],
];
export function projects() {
  return PROJECTS.map(([k, title, client, year]) => sheet('project/' + k, HALF, 372, [
    Frame('shot', 12, 12, HALF - 24, 256, { fill: C.rule, r: 12, image: img(k) }),
    Text(title, 24, 286, 'title', { size: 23 }),
    Text(client, 24, 324, 'bodyS', { color: C.muted }),
    Text(year, HALF - 24 - 36, 324, 'bodyS', { color: C.muted }),
  ]));
}

const JOBS = [
  ['Oct 2026 to Present', '3 mos', 'HRIS Developer Intern', 'First Resources Ltd', 'Internship', 'Features and APIs across 4 HR apps on Laravel microservices, plus a 7-stage recruitment flow.'],
  ['Feb 2025 to Apr 2026', '1 yr 3 mos', 'Software Engineer Intern', 'Kalbe Farma', 'Internship', 'Built the RIMS proof of concept and real-time simulation for the supply chain system.'],
  ['Jan to Jun 2025', '6 mos', 'Backend Developer Intern', 'Minyma E-Invitation', 'Internship', 'Spring Boot APIs for the payment gateway microservice, prepared for Midtrans.'],
  ['Aug 2024 to Jun 2026', '1 yr 11 mos', 'Laboratory Teaching Assistant', 'Multimedia Nusantara University', 'Contract', 'Mentored 200+ students in Java OOP, Android and web programming.'],
];
export function experience() {
  const top = 104, step = 118, railX = 236;
  const h = top + JOBS.length * step + 8;
  return sheet('experience', FULL, h, [
    Text('Experience', 40, 26, 'title'),
    linkRow('Full experience', 22),
    Line(40, 80, FULL - 80),
    Rect('rail', railX, top, 1, JOBS.length * step - 40, C.rule),
    JOBS.map(([dates, dur, title, co, kind, line], i) => {
      const y = top + i * step;
      return [
        Text(dates, 40, y + 4, 'label', { size: 15 }),
        Text(dur, 40, y + 28, 'meta', { color: C.muted }),
        Dot(railX - 5, y + 9, 11, i === 0 ? C.ink : C.paper, C.ink),
        Text(title, 268, y, 'title', { size: 24 }),
        Row('company', 268, y + 34, 560, 22, 'min', 10, [Text(co, 0, 0, 'bodyS', { weight: 'SemiBold' }), Text(kind, 0, 0, 'bodyS', { color: C.muted })]),
        Text(line, 268, y + 62, 'bodyS', { color: C.muted, w: 560 }),
      ];
    }),
  ]);
}

const STACK = [
  ['typescript', 'TypeScript'], ['javascript', 'JavaScript'], ['openjdk', 'Java'], ['php', 'PHP'], ['python', 'Python'], ['kotlin', 'Kotlin'],
  ['nextdotjs', 'Next.js'], ['react', 'React'], ['springboot', 'Spring Boot'], ['laravel', 'Laravel'], ['tailwindcss', 'Tailwind CSS'], ['android', 'Android'],
  ['postgresql', 'PostgreSQL'], ['mysql', 'MySQL'], ['supabase', 'Supabase'], ['firebase', 'Firebase'], ['docker', 'Docker'], ['git', 'Git'],
];
export function stack() {
  const col = (FULL - 80) / 6, top = 100, row = 88;
  return sheet('stack', FULL, top + 3 * row + 12, [
    Text('Stack', 40, 26, 'title'),
    Line(40, 80, FULL - 80),
    STACK.map(([slug, name], i) => {
      const x = 40 + (i % 6) * col, y = top + Math.floor(i / 6) * row;
      return [Icon(slug, x, y, 26), Text(name, x, y + 38, 'bodyS', { weight: 'SemiBold' })];
    }),
  ]);
}

const MONTHS = [1, 3, 3, 1, 0, 0, 14, 139, 76, 619, 3202, 1097]; // Jan to Dec 2026
export function contributions() {
  const x0 = 32, w = HALF - 64, base = 250, maxH = 112, bw = 22, gap = (w - 12 * bw) / 11;
  const max = Math.max(...MONTHS);
  return sheet('stats/contributions', HALF, 296, [
    Text('Contributions in 2026', 32, 30, 'label', { color: C.muted }),
    Text('5,155', 30, 56, 'num'),
    MONTHS.map((v, i) => {
      const h = Math.max(3, Math.round((v / max) * maxH));
      return Rect('bar', x0 + i * (bw + gap), base - h, bw, h, v === max ? C.ink : C.tints[4], 4);
    }),
    'JFMAMJJASOND'.split('').map((m, i) => Text(m, x0 + i * (bw + gap) + 6, base + 10, 'meta', { size: 12, color: C.faint })),
  ]);
}

const LANGS = [['TypeScript', 27.9], ['HTML', 25.9], ['JavaScript', 19.0], ['Kotlin', 9.5], ['Python', 8.2], ['Other', 9.5]];
export function languages() {
  const x0 = 32, w = HALF - 64; let x = x0;
  return sheet('stats/languages', HALF, 296, [
    Text('Languages by code size', 32, 30, 'label', { color: C.muted }),
    Text('TypeScript', 30, 56, 'num', { size: 52 }),
    LANGS.map(([, p], i) => { const sw = Math.round((p / 100) * w); const r = Rect('seg', x, 136, sw - 2, 12, C.tints[i], 3); x += sw; return r; }),
    LANGS.map(([n, p], i) => {
      const cx = x0 + (i % 2) * 190, cy = 172 + Math.floor(i / 2) * 30;
      return [Rect('swatch', cx, cy + 4, 10, 10, C.tints[i], 2), Text(n, cx + 18, cy, 'bodyS', { weight: 'SemiBold' }), Text(p.toFixed(1) + '%', cx + 130, cy, 'bodyS', { color: C.muted })];
    }),
    Text('Notebooks excluded', 32, 262, 'meta', { size: 12, color: C.faint }),
  ]);
}

export function cta() {
  return sheet('cta', FULL, 220, [
    Text('Have a role or a project in mind?', 40, 48, 'display', { color: C.slabInk, w: 620, lh: 50 }),
    Text('ivan.ryu04@gmail.com', 40, 152, 'label', { color: C.slabInk, size: 18 }),
    Text('Based in Tangerang, Indonesia', FULL - 40 - 214, 154, 'bodyS', { color: C.slabMuted }),
  ], { fill: C.slab });
}

const inMark = (x, y) => Frame('glyph/linkedin', x, y, 24, 24, { fill: C.ink, r: 5 }, [Text('in', 5, 2, 'label', { size: 16, weight: 'Bold', color: C.paper })]);
export function contacts() {
  const item = (name, host, mark) => sheet('contact/' + name.toLowerCase(), THIRD, 128, [
    mark,
    Glyph('arrow', THIRD - 24 - 20, 26, 20, C.muted, 1.8),
    Text(name, 24, 64, 'title', { size: 22 }),
    Text(host, 24, 94, 'meta', { color: C.muted }),
  ]);
  return [
    item('Portfolio', 'ryuivan.vercel.app', Glyph('globe', 24, 24, 24, C.ink, 1.6)),
    item('LinkedIn', 'in/ryu-ivan-wijaya', inMark(24, 24)),
    item('Email', 'ivan.ryu04@gmail.com', Glyph('mail', 24, 24, 24, C.ink, 1.6)),
  ];
}
