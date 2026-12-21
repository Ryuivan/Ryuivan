// Serialises a dsl.mjs layer tree to a standalone SVG. Text becomes glyph paths
// (GitHub shows README images as <img>, where web fonts are unreliable), with
// each glyph defined once per weight and reused.
import * as fontkit from 'fontkit';
import { fileURLToPath } from 'node:url';

const FONT = fontkit.openSync(fileURLToPath(new URL('../assets/fonts/Archivo.ttf', import.meta.url)));
const WEIGHT = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };
const UPM = FONT.unitsPerEm, ASC = FONT.ascent / UPM, LINE = (FONT.ascent - FONT.descent + FONT.lineGap) / UPM;
const instances = new Map();
const face = w => instances.get(w) ?? instances.set(w, FONT.getVariation({ wght: w })).get(w);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = n => +n.toFixed(2);
// '#RRGGBBAA' isn't safe in every SVG renderer; split alpha into an opacity attribute.
const paint = (attr, c) => {
  if (!c) return `${attr}="none"`;
  if (c.length === 9) {
    const a = parseInt(c.slice(7), 16) / 255;
    return a === 0 ? `${attr}="none"` : `${attr}="${c.slice(0, 7)}" ${attr}-opacity="${num(a)}"`;
  }
  return `${attr}="${c}"`;
};

function shape(text, p) {
  const size = p.fontSize, f = face(WEIGHT[p.fontStyle] ?? 400);
  const track = (parseFloat(p.letterSpacing ?? '0') / 100) * size, s = size / UPM;
  const run = f.layout(text);
  let x = 0;
  const glyphs = run.glyphs.map((g, i) => {
    const out = { id: g.id, w: WEIGHT[p.fontStyle] ?? 400, x: x + run.positions[i].xOffset * s, path: g.path };
    x += run.positions[i].xAdvance * s + track;
    return out;
  });
  return { glyphs, width: x - (text.length ? track : 0), scale: s };
}

// Measured width of a string, for layout code that needs to place things after text.
export const measure = (text, size, style = 'Regular', tracking = '0%') =>
  shape(text, { fontSize: size, fontStyle: style, letterSpacing: tracking }).width;

function wrap(text, p, maxW) {
  const lines = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (cur && shape(next, p).width > maxW) { lines.push(cur); cur = word; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function toSvg(root, title) {
  const defs = new Map(), clips = [];
  let clipId = 0;

  const textNode = n => {
    const p = n.props, size = p.fontSize, lh = p.lineHeight ?? size * LINE;
    const lines = n.w && p.textAutoResize === 'height' ? wrap(n.text, p, n.w) : [n.text];
    const fill = paint('fill', p.fill);
    return lines.map((line, i) => {
      const { glyphs, width, scale } = shape(line, p);
      const dx = p.textAlign === 'center' ? (n.w - width) / 2 : p.textAlign === 'right' ? n.w - width : 0;
      const base = n.y + i * lh + (lh - size * LINE) / 2 + size * ASC;
      const uses = glyphs.filter(g => g.path.commands.length).map(g => {
        const key = `g${g.w}-${g.id}`;
        if (!defs.has(key)) defs.set(key, `<path id="${key}" d="${g.path.toSVG()}"/>`);
        return `<use href="#${key}" x="${num((n.x + dx + g.x) / scale)}"/>`;
      }).join('');
      // Glyphs live in font units (y up): one transform per line flips and scales them.
      return `<g ${fill} transform="translate(0 ${num(base)}) scale(${num(scale * 1e4) / 1e4} ${-num(scale * 1e4) / 1e4})">${uses}</g>`;
    }).join('');
  };

  const node = n => {
    const p = n.props ?? {};
    const fill = p.fill ? paint('fill', p.fill) : 'fill="none"';
    switch (n.type) {
      case 'frame': {
        if (p.layout) throw new Error(`auto layout (${n.name}) is not supported by the SVG renderer`);
        const r = Math.min(p.cornerRadius ?? 0, n.w / 2, n.h / 2);
        let out = `<rect width="${n.w}" height="${n.h}" rx="${r}" ${fill}/>`;
        let kids = (n.kids ?? []).map(node).join('');
        if (p.clip && kids) {
          const id = `c${clipId++}`;
          clips.push(`<clipPath id="${id}"><rect width="${n.w}" height="${n.h}" rx="${r}"/></clipPath>`);
          kids = `<g clip-path="url(#${id})">${kids}</g>`;
        }
        // Strokes are drawn inside the edge, as in the design tool.
        if (p.stroke) {
          const sw = p.strokeWeight ?? 1;
          out += kids + `<rect x="${sw / 2}" y="${sw / 2}" width="${n.w - sw}" height="${n.h - sw}" rx="${Math.max(0, r - sw / 2)}" fill="none" ${paint('stroke', p.stroke)} stroke-width="${sw}"/>`;
        } else out += kids;
        return `<g transform="translate(${num(n.x ?? 0)} ${num(n.y ?? 0)})">${out}</g>`;
      }
      case 'rectangle': {
        const r = Math.min(p.cornerRadius ?? 0, n.w / 2, n.h / 2);
        return `<rect x="${num(n.x)}" y="${num(n.y)}" width="${num(n.w)}" height="${num(n.h)}" rx="${num(r)}" ${fill}/>`;
      }
      case 'ellipse': {
        const stroke = p.stroke ? ` ${paint('stroke', p.stroke)} stroke-width="${p.strokeWeight ?? 1}"` : '';
        return `<ellipse cx="${num(n.x + n.w / 2)}" cy="${num(n.y + n.h / 2)}" rx="${num(n.w / 2)}" ry="${num(n.h / 2)}" ${fill}${stroke}/>`;
      }
      case 'vector': {
        // Paths start with 'M0 0h0MB Bh0' to pin a B-unit box; scale that box to w x h.
        const m = n.path.match(/^M0 0h0M(\d+) (\d+)h0/);
        const sx = n.w / +m[1], sy = n.h / +m[2];
        const stroke = p.stroke
          ? ` ${paint('stroke', p.stroke)} stroke-width="${p.strokeWeight ?? 1}" stroke-linecap="${p.strokeCap ?? 'butt'}" stroke-linejoin="${p.strokeJoin ?? 'miter'}" vector-effect="non-scaling-stroke"`
          : '';
        return `<path transform="translate(${num(n.x)} ${num(n.y)}) scale(${num(sx * 1e4) / 1e4} ${num(sy * 1e4) / 1e4})" d="${n.path.slice(m[0].length)}" ${fill}${stroke}/>`;
      }
      case 'text': return textNode(n);
      default: throw new Error(`unsupported node type ${n.type}`);
    }
  };

  // The card sits at the SVG origin whatever its layout position was.
  const body = node({ ...root, x: 0, y: 0 });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${root.w}" height="${root.h}" viewBox="0 0 ${root.w} ${root.h}" role="img" aria-label="${esc(title)}">`
    + `<title>${esc(title)}</title><defs>${[...defs.values(), ...clips].join('')}</defs>${body}</svg>\n`;
}
