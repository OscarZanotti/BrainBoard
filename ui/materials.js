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

export const MATERIALS = {
  quadretti: {
    id: 'quadretti', name: 'Quaderno a quadretti', tool: 'matita HB, pastelli e gomma',
    paper: '#fbfbf7', paperEdge: '#e9e9e2', ink: '#3b3d43', inkSoft: '#666a72', faint: 'rgba(59,61,67,.33)', red: '#b9412f',
    grain: 0.20, fill: 'hatch',
    pen: { width: 1.3, jitter: 1.1, bow: 0.012, bowMax: 3, over: 4, under: 0.8, passes: 2, seg: 14, second: 0.5, hook: 0.6 },
    area: { logica: '#3d6db0', visuale: '#2c8a7a', numeri: '#cf8a1d', memoria: '#8758b3', parole: '#c2463c' },
    areaInk: { logica: '#2f5791', visuale: '#22705f', numeri: '#9c6510', memoria: '#6b4192', parole: '#a03529' },
    tabs: { calendario: '#9aa3ad', preferiti: '#d9a0a6', profilo: '#b9b09a' },
    fonts: { title: "'Kalam'", note: "'Reenie Beanie'", body: "'Klee One'", num: "'Klee One'" },
    titleW: 700, numW: 600, titleScale: 1, noteScale: 1.35, numScale: 1,
  },
  avorio: {
    id: 'avorio', name: 'Sketchbook avorio', tool: 'grafite morbida 4B e acquerello',
    paper: '#f1e7d2', paperEdge: '#e2d3b4', ink: '#352f29', inkSoft: '#6a5f52', faint: 'rgba(53,47,41,.3)', red: '#a4442f',
    grain: 0.34, fill: 'wash',
    pen: { width: 1.75, jitter: 1.5, bow: 0.016, bowMax: 4, over: 5, under: 1, passes: 3, seg: 12, second: 0.32, hook: 0.9, smudge: true },
    area: { logica: '#4f7fb6', visuale: '#3f9583', numeri: '#d69a32', memoria: '#966aae', parole: '#c35a49' },
    areaInk: { logica: '#33608f', visuale: '#2b6d5f', numeri: '#93661a', memoria: '#6c4986', parole: '#93392b' },
    tabs: { calendario: '#a9a08c', preferiti: '#cf9b8f', profilo: '#b7a47e' },
    fonts: { title: "'Caveat'", note: "'Shadows Into Light Two'", body: "'Klee One'", num: "'Caveat'" },
    titleW: 700, numW: 700, titleScale: 1.18, noteScale: 1.05, numScale: 1.3,
  },
  puntini: {
    id: 'puntini', name: 'Taccuino a puntini', tool: 'penna stilografica ed evidenziatori',
    paper: '#f7f6f1', paperEdge: '#e6e4dc', ink: '#1d2a4b', inkSoft: '#4c5878', faint: 'rgba(29,42,75,.3)', red: '#c0392b',
    grain: 0.1, fill: 'marker',
    pen: { width: 1.2, jitter: 0.45, bow: 0.006, bowMax: 1.5, over: 1.6, under: 0.3, passes: 1, seg: 18, second: 0.6, hook: 0.3, blot: true },
    area: { logica: '#7cc0ff', visuale: '#74e0b0', numeri: '#ffe04a', memoria: '#d7a3ff', parole: '#ff98b6' },
    areaInk: { logica: '#1f5f9e', visuale: '#177554', numeri: '#8a6c00', memoria: '#6d3aa5', parole: '#b0335a' },
    tabs: { calendario: '#c9d2dc', preferiti: '#ffc2d1', profilo: '#e3dccb' },
    fonts: { title: "'Nanum Pen Script'", note: "'Nanum Pen Script'", body: "'Patrick Hand'", num: "'Patrick Hand'" },
    titleW: 400, numW: 400, titleScale: 1.38, noteScale: 1.3, numScale: 1.12,
  },
};

let grainCache = {}, clipN = 0;
function grainURL(m) { // grana statica generata una volta (canvas), niente filtri animati
  if (grainCache[m.id]) return grainCache[m.id];
  const c = document.createElement('canvas'); c.width = c.height = 192;
  const x = c.getContext('2d'), img = x.createImageData(192, 192), r = new Pen(m.pen, 'grain' + m.id);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r.r();
    const light = v > 0.86; // granelli chiari che "rompono" la grafite
    img.data[i] = img.data[i + 1] = img.data[i + 2] = light ? 255 : 40;
    img.data[i + 3] = light ? 255 * (v - 0.86) * 5 * 0.9 : (v < 0.08 ? 60 * (0.08 - v) / 0.08 : 0);
  }
  x.putImageData(img, 0, 0);
  if (m.id === 'avorio') { // fibre della carta
    x.globalAlpha = 0.07; x.strokeStyle = '#5a4630';
    for (let k = 0; k < 40; k++) { x.beginPath(); const a = r.r() * 192, b = r.r() * 192; x.moveTo(a, b); x.quadraticCurveTo(a + r.r() * 20 - 10, b + r.r() * 20 - 10, a + r.r() * 30 - 15, b + r.r() * 30 - 15); x.stroke(); }
  }
  return grainCache[m.id] = c.toDataURL();
}

export function applyMaterial(id) {
  if (typeof document === 'undefined' || !document.documentElement?.style) return MATERIALS[id] || MATERIALS.quadretti;
  const m = MATERIALS[id] || MATERIALS.quadretti, s = document.documentElement.style;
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
    raw(g, pen.hatch(poly, { angle: o.angle ?? -38, gap: 3.4 * sc, zigzag: true, inset: sc }), { color, w: 1.1 * sc, opacity: 0.75, trace: o.trace, cls: 'fill' });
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
