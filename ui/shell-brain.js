// Copertina del quaderno: il cervello a matita (dal prototipo approvato prototypes/d-matita/brain.js).
// Le aree toccabili sono path con data-area-hit: la shell gestisce i tocchi per delega.
// Il cervello della copertina: vista laterale, 5 aree delimitate dai solchi veri
// (centrale, laterale, parieto-occipitale) + cervelletto e tronco, tutto a matita.
import { el, ink, raw, Pen, sampleSmooth, inPoly, bbox, smooth } from './pencil.js';
import { areaFill } from './materials.js';

const OUT = [[78, 196], [48, 178], [30, 148], [28, 110], [44, 72], [76, 44], [120, 26], [172, 16], [228, 18], [282, 30], [326, 52], [358, 84], [376, 124], [374, 160], [356, 188], [318, 204], [278, 210], [256, 230], [214, 246], [168, 244], [132, 232], [112, 214], [108, 200], [98, 194]];
let G = null;
function nearest(arr, p) { let b = 0, bd = 1e9; arr.forEach((q, i) => { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; }
function arc(O, a, b) { const out = []; for (let i = a; ; i = (i + 1) % O.length) { out.push(O[i]); if (i === b) break; } return out; }

export function geometry() {
  if (G) return G;
  const O0 = sampleSmooth(OUT, true, 10);
  // circonvoluzioni sul contorno: piccole gobbe irregolari lungo la normale
  let acc = 0; const O = O0.map((q, i) => {
    const nb = O0[(i + 1) % O0.length], pv = O0[(i - 1 + O0.length) % O0.length];
    acc += Math.hypot(nb[0] - q[0], nb[1] - q[1]);
    const tx = nb[0] - pv[0], ty = nb[1] - pv[1], L = Math.hypot(tx, ty) || 1;
    const b = 2.1 * Math.max(0, Math.sin(acc / 9.5 + Math.sin(acc / 23) * 2.2)) ** 0.7;
    return [q[0] + ty / L * b, q[1] - tx / L * b];
  });
  const snap = p => nearest(O, p);
  const iN = snap([100, 196]), iFb = snap([29, 136]), iTc = snap([192, 17]), iTpo = snap([322, 51]), iBpo = snap([300, 207]);
  const J1 = [152, 176], J2 = [250, 142], J3 = [294, 150];
  const open = (pts) => sampleSmooth(pts, false, 6);
  const central = open([O[iTc], [186, 52], [176, 92], [166, 128], [156, 156], J1]);
  const sylv = open([O[iN], [124, 188], J1, [200, 158], J2, J3]);
  const po = open([O[iTpo], [306, 84], [298, 118], J3, [296, 180], O[iBpo]]);
  const broca = open([O[iFb], [62, 140], [102, 146], [134, 160], J1]);
  const iJ1s = nearest(sylv, J1), iJ3p = nearest(po, J3);
  const rev = a => [...a].reverse();
  const regions = {
    logica: [...arc(O, iFb, iTc), ...central, ...rev(broca)],
    parole: [...broca, ...rev(sylv.slice(0, iJ1s + 1)), ...arc(O, iN, iFb)],
    numeri: [...arc(O, iTc, iTpo), ...po.slice(0, iJ3p + 1), ...rev(sylv.slice(iJ1s)), ...rev(central)],
    visuale: [...arc(O, iTpo, iBpo), ...rev(po)],
    memoria: [...sylv, ...po.slice(iJ3p), ...arc(O, iBpo, iN)],
  };
  G = { O, O0, central, sylv, po, broca, regions, bbox: Object.fromEntries(Object.entries(regions).map(([k, v]) => [k, bbox(v)])) };
  return G;
}

const areaOf = p => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
/** parte bassa di un poligono, sotto l'altezza y */
function below(poly, y) {
  const out = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], ia = a[1] >= y, ib = b[1] >= y;
    if (ia) out.push(a);
    if (ia !== ib) out.push([a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y]);
  });
  return out;
}
/** la porzione di un'area da colorare: share (0–1) è la quota vera di superficie, dal basso verso l'alto */
export function fillShape(poly, share) {
  if (!(share > 0)) return [];
  if (share >= 1) return poly;
  const b = bbox(poly), whole = areaOf(poly); let lo = b.y, hi = b.y + b.h;
  for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2; if (areaOf(below(poly, y)) > whole * share) lo = y; else hi = y; }
  return below(poly, hi);
}
/** ridisegna il colore di un'area: velo leggero sotto, gesso pieno per la quota di sfide completate */
export function paintArea(fg, id, share, m, trace) {
  const poly = geometry().regions[id], color = `var(--a-${id})`;
  fg.replaceChildren();
  if (share < 1) areaFill(el('g', { opacity: .16 }, fg), poly, color, m, 'area-' + id + m.id);
  const shape = fillShape(poly, share);
  if (shape.length > 2) areaFill(fg, shape, color, m, 'area-' + id + m.id, { trace });
}

// solchi secondari: passeggiate casuali seminate che restano dentro l'area
function gyri(pen, poly, count) {
  const b = bbox(poly), lines = [];
  const inside = (x, y) => inPoly(x, y, poly) && [[6, 0], [-6, 0], [0, 6], [0, -6]].every(([dx, dy]) => inPoly(x + dx, y + dy, poly));
  for (let k = 0, tries = 0; k < count && tries < 200; tries++) {
    let x = b.x + pen.rand() * b.w, y = b.y + pen.rand() * b.h;
    if (!inside(x, y)) continue;
    let h = pen.rand(0, 6.3), turn = pen.rand(-0.3, 0.3); const pts = [[x, y]], len = pen.rand(5, 12);
    for (let i = 0; i < len; i++) {
      turn = turn * 0.75 + pen.rand(-0.42, 0.42); h += turn;
      const nx = x + Math.cos(h) * 6.5, ny = y + Math.sin(h) * 6.5;
      if (!inside(nx, ny)) { h += 2.2; continue; }
      x = nx; y = ny; pts.push([x, y]);
    }
    if (pts.length > 3) { lines.push(pts); k++; }
  }
  return lines;
}

/** disegna il cervello nel gruppo g. I tocchi sulle aree arrivano alla shell tramite data-area-hit. */
export function drawBrain(g, m, o = {}) {
  const { O, central, sylv, po, broca, regions } = geometry();
  const pen = new Pen(m.pen, 'cervello-' + m.id), T = o.trace ? (d, t) => ({ delay: d, dur: t, stagger: 0.05 }) : () => undefined;
  const fills = el('g', { class: 'brain-fills' }, g);
  const lines = el('g', { class: 'brain-lines' }, g);
  if (m.pen.smudge) raw(lines, smooth(O.filter((_, i) => i % 4 === 0), true), { w: 8, opacity: 0.07, cls: 'smudge' });
  if (m.id === 'chalk') // un primo tentativo cancellato con la gomma
    ink(lines, new Pen(m.pen, 'ghost').curve(OUT.map(([x, y]) => [x * 0.97 + 9, y * 0.97 + 4]), { closed: true, passes: 1, j: 2 }), { opacity: 0.13, color: 'var(--ink-soft)' });
  ink(lines, pen.curve(O.filter((_, i) => i % 2 === 0), { closed: true, w: 1.5, per: 1 }), { trace: T(0, 0.75) });
  const sub = [[central, 0.35], [sylv, 0.45], [po, 0.55], [broca, 0.6]];
  sub.forEach(([pts, d], i) => ink(lines, pen.curve(pts.filter((_, k) => k % 3 === 0 || k === pts.length - 1), { per: 4, w: i === 1 ? 1.25 : 1.05, passes: Math.min(2, m.pen.passes) }), { trace: T(d, 0.4) }));
  const gy = el('g', { class: 'gyri' }, lines);
  for (const id in regions) {
    const poly = regions[id];
    const n = Math.round(bbox(poly).w * bbox(poly).h / 1500);
    gyri(pen, poly, Math.max(3, Math.min(10, n))).forEach((pts, i) => ink(gy, pen.curve(pts, { per: 3, passes: 1, w: 0.8, j: 0.4 }), { opacity: 0.55, trace: T(0.7 + i * 0.03, 0.35) }));
  }
  // cervelletto con le sue lamelle, tronco encefalico
  ink(lines, pen.curve([[346, 196], [364, 216], [354, 240], [322, 253], [290, 247], [274, 232], [272, 214]], { per: 5, w: 1.25 }), { trace: T(0.6, 0.4) });
  [[[290, 222], [318, 230], [352, 220]], [[284, 234], [318, 243], [350, 232]], [[298, 213], [330, 218], [354, 207]], [[296, 245], [322, 250], [340, 245]]].forEach((p, i) => ink(lines, pen.curve(p, { passes: 1, w: 0.8, per: 5 }), { opacity: 0.6, trace: T(0.85 + i * 0.05, 0.25) }));
  ink(lines, pen.curve([[252, 236], [257, 262], [258, 290]], { passes: 1 }), { trace: T(0.8, 0.3) });
  ink(lines, pen.curve([[278, 248], [281, 270], [284, 290]], { passes: 1 }), { trace: T(0.85, 0.3) });
  // campiture: le colora paintArea in base alle sfide completate
  const fillEls = {}, hits = el('g', { class: 'brain-hits' }, g);
  for (const id in regions) {
    const fg = el('g', { class: 'area-fill', 'data-area': id }, fills);
    fillEls[id] = fg;
    el('path', { d: 'M' + regions[id].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', fill: 'transparent', class: 'hit', 'data-area-hit': id }, hits);
  }
  return { fills: fillEls };
}
