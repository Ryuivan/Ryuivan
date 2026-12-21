// Tiny layer-tree DSL that flattens into FigCraft batch commands.
// Coordinates are absolute inside each parent (no auto layout), so the
// numbers here map 1:1 to the SVG generator later.
import fs from 'node:fs';

export const C = {
  paper: '#EDEFF1', ink: '#111316', muted: '#5A6068', faint: '#8A9096',
  rule: '#D5D9DD', slab: '#15171B', slabInk: '#E8EBEE', slabMuted: '#9AA0A6',
  tints: ['#111316', '#3A3F45', '#5A6068', '#8A9096', '#B4B9BE', '#D3D7DB', '#E2E5E8'],
};

// Type scale (size, weight, tracking). Archivo throughout.
const TY = {
  giant: [208, 'Bold', '-4.5%'],
  display: [44, 'Bold', '-3%'],
  title: [26, 'Bold', '-2%'],
  lead: [28, 'SemiBold', '-1.5%'],
  body: [17, 'Regular', '0%'],
  bodyS: [15, 'Regular', '0%'],
  label: [17, 'SemiBold', '-0.5%'],
  meta: [14, 'Regular', '0%'],
  num: [64, 'Bold', '-4%'],
};

export function Frame(name, x, y, w, h, o = {}, kids = []) {
  const props = { ...(o.fill ? { fill: o.fill } : { fills: [] }), clip: o.clip ?? true };
  if (o.r != null) props.cornerRadius = o.r;
  if (o.stroke) Object.assign(props, { stroke: o.stroke, strokeWeight: o.sw ?? 1, strokeAlign: 'inside' });
  return { type: 'frame', name, x, y, w, h, props, image: o.image, kids: kids.flat(Infinity).filter(Boolean) };
}

// Horizontal auto-layout strip of fixed width; align 'min' | 'max' places the content left or right.
export function Row(name, x, y, w, h, align, gap, kids) {
  return { type: 'frame', name, x, y, w, h, props: { fills: [], clip: false, layout: 'horizontal', gap, mainAlign: align, crossAlign: 'center', sizingH: 'fixed', sizingV: 'fixed' }, kids: kids.flat(Infinity).filter(Boolean) };
}

export function Text(str, x, y, style = 'body', o = {}) {
  const [size, weight, tracking] = TY[style];
  const props = { fontFamily: 'Archivo', fontStyle: o.weight ?? weight, fontSize: o.size ?? size, letterSpacing: tracking, fill: o.color ?? C.ink };
  if (o.lh) props.lineHeight = o.lh;
  if (o.align) props.textAlign = o.align;
  if (o.w) props.textAutoResize = 'height';
  return { type: 'text', name: o.name ?? str.slice(0, 32), text: str, x, y, w: o.w, props };
}

export const Rect = (name, x, y, w, h, fill, r) => ({ type: 'rectangle', name, x, y, w, h, props: { fill, ...(r != null ? { cornerRadius: r } : {}) } });
export const Line = (x, y, w, color = C.rule) => Rect('rule', x, y, w, 1, color);
export const Dot = (x, y, d, fill, stroke) => ({ type: 'ellipse', name: 'dot', x, y, w: d, h: d, props: { fill, ...(stroke ? { stroke, strokeWeight: 1.5, strokeAlign: 'inside' } : {}) } });

// simple-icons glyph (24-unit viewBox), scaled to `size`.
export function Icon(slug, x, y, size, color = C.ink) {
  const svg = fs.readFileSync(`node_modules/simple-icons/icons/${slug}.svg`, 'utf8');
  const d = svg.match(/ d="([^"]+)"/)[1];
  return { type: 'vector', name: 'icon/' + slug, x, y, w: size, h: size, path: 'M0 0h0M24 24h0' + d, props: { fill: color } };
}

// Hand-drawn 24-unit glyphs for things simple-icons doesn't cover.
const GLYPHS = {
  arrow: 'M5 12h13M13 6l6 6-6 6',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9s1.3-6.4 3.8-9z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
};
export function Glyph(name, x, y, size, color = C.ink, weight = 1.8) {
  return { type: 'vector', name: 'glyph/' + name, x, y, w: size, h: size, path: 'M0 0h0M24 24h0' + GLYPHS[name], props: { fills: [], stroke: color, strokeWeight: weight, strokeCap: 'round', strokeJoin: 'round' } };
}

const createParams = (node, parent) => {
  const params = { type: node.type, name: node.name, props: node.props, select: false, x: node.x ?? 0, y: node.y ?? 0 };
  if (parent != null) params.parent = parent;
  if (node.w != null) params.width = node.w;
  if (node.h != null) params.height = node.h;
  if (node.text != null) params.text = node.text;
  if (node.path) params.path = node.path;
  return params;
};

// This FigCraft build can't reference ids created earlier in the same batch,
// so build level by level: one batch per set of siblings, using real ids.
export async function build(fc, root) {
  const [res] = await fc.batch([{ command: 'node.create', params: createParams(root, null) }]);
  await fill(fc, root, res.id);
  return res.id;
}
async function fill(fc, node, id) {
  // Image: an image layer filling the frame (the frame clips it to its radius).
  if (node.image) await fc.cmd('image.place', { path: node.image, parent: id, x: 0, y: 0, width: node.w, height: node.h, mode: 'fill' });
  // Vectors keep their path's own size on creation; scale them to the box afterwards.
  if (node.type === 'vector') await fc.tool('set_properties', { ids: [id], props: { x: node.x ?? 0, y: node.y ?? 0, width: node.w, height: node.h } });
  const kids = node.kids || [];
  if (!kids.length) return;
  const res = await fc.batch(kids.map(k => ({ command: 'node.create', params: createParams(k, id) })));
  for (let i = 0; i < kids.length; i++) await fill(fc, kids[i], res[i].id);
}
