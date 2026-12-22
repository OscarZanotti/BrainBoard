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
  chalk: {
    id: 'chalk', name: 'Ardesia verde', tool: 'Gessetti e cancellino in feltro',
    paper: '#19322e', paperEdge: '#132723', ink: '#f1ead6', inkSoft: '#c4cdbd', faint: 'rgba(230,235,215,.25)', red: '#f6a0a1',
    grain: .105, fill: 'hatch',
    pen: { width: 2.0, jitter: .92, bow: .011, bowMax: 3, over: 2.4, under: .8, passes: 2, seg: 12, second: .37, hook: .65, smudge: true },
    area: { logica: '#9dc7f2', visuale: '#91d9ba', numeri: '#f3cc81', memoria: '#c9b0ee', parole: '#efacbd' },
    areaInk: { logica: '#b4d8ff', visuale: '#a5e5c7', numeri: '#ffde9e', memoria: '#d9c6fb', parole: '#ffc0d0' },
    tabs: { calendario: '#e5cda3', preferiti: '#efacbd', profilo: '#bad2c6' },
    fonts: { title: "'BrainBoard Chalk Nanum', 'BrainBoard Chalk Script'", note: "'BrainBoard Chalk Nanum', 'BrainBoard Chalk Print'", body: "'BrainBoard Chalk Nanum', 'BrainBoard Chalk Print'", num: "'BrainBoard Chalk Nanum', 'BrainBoard Chalk Script'" },
    titleW: 400, numW: 400, titleScale: 1.17, noteScale: 1.18, numScale: 1.16,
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
    img.data[i + 3] = light ? 245 * (v - 0.86) * 5 * .8 : (v < .10 ? 100 * (.10 - v) / .10 : 0);
  }
  x.putImageData(img, 0, 0);
  if (m.id === 'avorio') { // fibre della carta
    x.globalAlpha = 0.07; x.strokeStyle = '#5a4630';
    for (let k = 0; k < 40; k++) { x.beginPath(); const a = r.r() * 192, b = r.r() * 192; x.moveTo(a, b); x.quadraticCurveTo(a + r.r() * 20 - 10, b + r.r() * 20 - 10, a + r.r() * 30 - 15, b + r.r() * 30 - 15); x.stroke(); }
  }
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
