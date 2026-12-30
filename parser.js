// parser.js — TXT syntax parser module (exported for main.js import)

function parseClr(raw) {
  const s = String(raw).trim().toLowerCase();
  if (s === 'none') return null;
  if (/^[0-9a-f]{3}$/.test(s)) return '#' + s;
  if (/^[0-9a-f]{6}$/.test(s)) return '#' + s;
  return null;
}

function parseBool(raw) {
  const s = String(raw).trim().toLowerCase();
  return s === 'true' || s === '1';
}

const CIRCLE_RE = /^circle\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+)\s*\)\s*;\s*$/i;
const RING_RE   = /^ring\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+)\s*\)\s*;\s*$/i;

/**
 * circle(x,y,r,color,stroke_display,stroke_color,stroke_width);
 * ring(x,y,r1,r2,color,stroke_display,stroke_color,stroke_width);  r1 < r2
 * clr: none or 3/6-digit hex RGB without #; trailing semicolon required
 */
export function parseTxt(text) {
  const shapes = [];
  for (const raw of text.split(/\r?\n/)) {
    const s = raw.trim();
    if (!s || s.startsWith('#')) continue;

    let m = s.match(CIRCLE_RE);
    if (m) {
      const x = Number(m[1]), y = Number(m[2]), r = Number(m[3]), sw = Number(m[7]);
      if (![x, y, r, sw].every(Number.isFinite)) continue;
      shapes.push({
        type: 'circle', cx: x, cy: y, r,
        fill: parseClr(m[4]),
        strokeDisplay: parseBool(m[5]),
        strokeColor: parseClr(m[6]),
        strokeWidth: sw,
      });
      continue;
    }

    m = s.match(RING_RE);
    if (m) {
      const x = Number(m[1]), y = Number(m[2]), r1 = Number(m[3]), r2 = Number(m[4]), sw = Number(m[8]);
      if (![x, y, r1, r2, sw].every(Number.isFinite)) continue;
      if (!(r1 < r2)) continue;
      shapes.push({
        type: 'ring', cx: x, cy: y, r1, r2,
        fill: parseClr(m[5]),
        strokeDisplay: parseBool(m[6]),
        strokeColor: parseClr(m[7]),
        strokeWidth: sw,
      });
    }
  }
  return shapes;
}
