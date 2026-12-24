// Un unico sistema di token: carta, tratto, colori delle 5 aree, font.
// Le custom properties CSS vengono generate da qui (applyMaterial).
import { el, raw, Pen, sampleSmooth, bbox } from './pencil.js';

export const AREAS = [
  { id: 'logica', name: 'Logica', lobe: 'lobo frontale' },
  { id: 'visuale', name: 'Logica visiva', lobe: 'lobo occipitale' },
  { id: 'numeri', name: 'Numeri', lobe: 'lobo parietale' },
  { id: 'memoria', name: 'Memoria', lobe: 'lobo temporale' },
  { id: 'parole', name: 'Parole', lobe: 'area di Broca' },
];

const CHALK_FONT = "'BrainBoard Chalk Nanum', 'BrainBoard Chalk Extra'";
export const MATERIALS = {
  chalk: {
    id: 'chalk', name: 'Ardesia verde', tool: 'Gessetti e cancellino in feltro',
    paper: '#19322e', paperEdge: '#132723', ink: '#f1ead6', inkSoft: '#c4cdbd', faint: 'rgba(230,235,215,.25)', red: '#f6a0a1',
    grain: .62, fill: 'hatch',
    pen: { width: 2.0, jitter: .92, bow: .011, bowMax: 3, over: 2.4, under: .8, passes: 2, seg: 12, second: .37, hook: .65, smudge: true },
    area: { logica: '#9dc7f2', visuale: '#91d9ba', numeri: '#f3cc81', memoria: '#c9b0ee', parole: '#efacbd' },
    areaInk: { logica: '#b4d8ff', visuale: '#a5e5c7', numeri: '#ffde9e', memoria: '#d9c6fb', parole: '#ffc0d0' },
    tabs: { calendario: '#e5cda3', preferiti: '#efacbd', profilo: '#bad2c6' },
    fonts: { title: CHALK_FONT, note: CHALK_FONT, body: CHALK_FONT, num: CHALK_FONT },
    titleW: 400, numW: 400, titleScale: 1.17, noteScale: 1.18, numScale: 1.16,
  },
};

let grainCache = {}, clipN = 0;
/** Grana del gesso: una piastrella PNG generata una sola volta. I granelli hanno il colore dell'ardesia, quindi sulla
 *  lavagna quasi non si vedono ma "mangiano" i tratti di gesso che coprono. Sostituisce il filtro SVG feTurbulence
 *  della v0.6, ricalcolato dal telefono a ogni ridisegno (oltre metà del tempo di disegno della pagina). */
function grainURL(m) {
  if (grainCache[m.id]) return grainCache[m.id];
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data, r = new Pen(m.pen, 'grain' + m.id);
  const a = new Float32Array(N * N); for (let i = 0; i < a.length; i++) a[i] = r.r();
  const at = (u, v) => a[((v + N) % N) * N + (u + N) % N];
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
    // media con i vicini: granelli irregolari di 1–3 px, non rumore da televisore
    const n = at(u, v) * .4 + (at(u + 1, v) + at(u - 1, v) + at(u, v + 1) + at(u, v - 1)) * .15, i = (v * N + u) * 4;
    d[i] = 31; d[i + 1] = 56; d[i + 2] = 50;
    d[i + 3] = n > .56 ? Math.min(225, (n - .56) * 2600) : 0;
  }
  x.putImageData(img, 0, 0);
  return grainCache[m.id] = c.toDataURL();
}

export function applyMaterial(id) {
  if (typeof document === 'undefined' || !document.documentElement?.style) return MATERIALS[id] || MATERIALS.chalk;
  const m = MATERIALS[id] || MATERIALS.chalk, s = document.documentElement.style;
  document.documentElement.dataset.material = m.id;
  const v = {
    paper: m.paper, 'paper-edge': m.paperEdge, ink: m.ink, 'ink-soft': m.inkSoft, faint: m.faint, red: m.red,
    'f-title': `${m.fonts.title}, cursive`, 'f-note': `${m.fonts.note}, cursive`, 'f-body': `${m.fonts.body}, cursive`, 'f-num': `${m.fonts.num}, cursive`,
    'title-w': m.titleW, 'num-w': m.numW, 'title-k': m.titleScale, 'note-k': m.noteScale, 'num-k': m.numScale,
    grain: `url(${grainURL(m)})`, 'grain-o': m.grain,
  };
  for (const a of AREAS) { v['a-' + a.id] = m.area[a.id]; v['ai-' + a.id] = m.areaInk[a.id]; }
  for (const k in m.tabs) v['t-' + k] = m.tabs[k];
  for (const k in v) s.setProperty('--' + k, v[k]);
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = m.paper;
  return m;
}

/** campitura di un'area: tratteggio a pastello, acquerello o evidenziatore, a seconda del materiale */
export function areaFill(g, poly, color, m, seed, o = {}) {
  const pen = new Pen(m.pen, seed), sc = o.scale || 1;
  if (m.fill === 'hatch') {
    raw(g, pen.hatch(poly, { angle: o.angle ?? -38, gap: 4.1 * sc, zigzag: true, inset: sc }), { color, w: 2.25 * sc, opacity: 0.62, trace: o.trace, cls: 'fill' });
  } else if (m.fill === 'wash') {
    const b = bbox(poly), cx = b.cx, cy = b.cy;
    const shrink = (k, dx, dy) => poly.map(([x, y]) => [cx + (x - cx) * k + dx, cy + (y - cy) * k + dy]);
    const gw = el('g', { class: 'fill wash' + (o.trace ? ' fade' : ''), filter: 'url(#wc)', style: o.trace ? `--d:${o.trace.delay || 0}s` : undefined }, g);
    el('path', { d: blob(shrink(0.95, 0, 0)), fill: color, opacity: 0.26 }, gw);
    el('path', { d: blob(shrink(0.62, pen.rand(-4, 4) * sc, pen.rand(-4, 4) * sc)), fill: color, opacity: 0.14 }, gw);
  } else {
    const cid = 'clip' + (++clipN), cp = el('clipPath', { id: cid }, g);
    el('path', { d: 'M' + poly.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z' }, cp);
    const fg = el('g', { class: 'fill', 'clip-path': `url(#${cid})` }, g);
    pen.hatch(poly, { angle: o.angle ?? -10, gap: 10 * sc, inset: -3 * sc }).split('M').filter(Boolean).forEach((d, i) =>
      raw(fg, 'M' + d, { color, w: 11.5 * sc, opacity: 0.5, cap: 'butt', blend: 'multiply', trace: o.trace ? { delay: (o.trace.delay || 0) + i * 0.025, dur: 0.18 } : undefined }));
  }
}
function blob(poly) {
  let d = '';
  const pts = poly.length > 24 ? sampleSmooth(poly.filter((_, i) => i % 3 === 0), true, 3) : sampleSmooth(poly, true, 4);
  return 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
}
