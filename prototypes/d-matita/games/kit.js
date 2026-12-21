// Attrezzi comuni ai giochi: griglia tracciata a matita, segni per casella, puntatore → casella.
import { el, ink, raw, Pen } from '../pencil.js';
export { el, ink, raw, Pen };
export const V = 300, M = 6; // viewBox e margine della griglia

export function h(tag, cls, text, attrs) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

/** parola cerchiata a mano (pulsante). draw() va chiamata quando è nel DOM */
export function wordButton(label, m, seed, o = {}) {
  const b = h('button', 'word ' + (o.cls || ''), null, { type: 'button' });
  const t = h('span', 'word-t', label); b.append(t);
  const s = el('svg', { class: 'word-ring', 'aria-hidden': 'true', preserveAspectRatio: 'none' }); b.prepend(s);
  b.ring = (on = true) => document.fonts.ready.then(() => {
    s.replaceChildren();
    if (!on) return;
    const w = Math.max(30, b.offsetWidth), hh = Math.max(24, b.offsetHeight);
    s.setAttribute('viewBox', `0 0 ${w} ${hh}`);
    const pen = new Pen(m.pen, seed + label);
    if (o.box) ink(s, pen.rect(5, 6, w - 10, hh - 12, { passes: 1 }), { color: o.color || 'var(--ink)' });
    else ink(s, pen.circle(w / 2, hh / 2, w / 2 - 4, hh / 2 - 5, { passes: 1, j: 0.6 }), { color: o.color || 'var(--ink)', trace: o.trace ? { dur: 0.35 } : undefined });
  });
  return b;
}

/** griglia NxN disegnata: restituisce strati e celle-pulsante */
export function gridBoard(sq, n, m, seed, o = {}) {
  sq.replaceChildren();
  const svg = el('svg', { viewBox: `0 0 ${V} ${V}`, class: 'board-svg', 'aria-hidden': 'true' }, sq);
  const under = el('g', {}, svg), lines = el('g', {}, svg), marks = el('g', {}, svg), over = el('g', {}, svg);
  const pen = new Pen(m.pen, seed), c = (V - 2 * M) / n;
  if (!o.noLines) {
    for (let i = 1; i < n; i++) {
      const heavyV = o.heavy?.(i, 'v'), heavyH = o.heavy?.(i, 'h');
      ink(lines, pen.line(M + i * c, M, M + i * c, V - M, { w: heavyV ? 1.5 : 0.75, passes: heavyV ? m.pen.passes : 1 }), { opacity: heavyV ? 1 : 0.6 });
      ink(lines, pen.line(M, M + i * c, V - M, M + i * c, { w: heavyH ? 1.5 : 0.75, passes: heavyH ? m.pen.passes : 1 }), { opacity: heavyH ? 1 : 0.6 });
    }
    ink(lines, pen.rect(M, M, V - 2 * M, V - 2 * M, { w: 1.6 }));
  }
  const cellsBox = h('div', 'cells'); cellsBox.style.setProperty('--n', n);
  cellsBox.setAttribute('role', 'group'); if (o.label) cellsBox.setAttribute('aria-label', o.label);
  sq.append(cellsBox);
  const cells = [], markG = [];
  for (let i = 0; i < n * n; i++) {
    const b = h('button', 'cell', null, { type: 'button' });
    const r = rng01(seed + 'r' + i); b.style.setProperty('--rot', ((r - 0.5) * 7).toFixed(1) + 'deg');
    cellsBox.append(b); cells.push(b); markG.push(el('g', {}, marks));
  }
  return {
    svg, under, lines, marks, over, cells, c, n,
    rect: i => ({ x: M + (i % n) * c, y: M + Math.floor(i / n) * c, s: c }),
    center: i => [M + (i % n) * c + c / 2, M + Math.floor(i / n) * c + c / 2],
    mark(i, fn) { markG[i].replaceChildren(); if (fn) fn(markG[i], new Pen(m.pen, seed + 'm' + i)); },
    cellAt(ev) {
      const b = sq.getBoundingClientRect(), k = b.width / V;
      const x = (ev.clientX - b.left) / k - M, y = (ev.clientY - b.top) / k - M;
      if (x < 0 || y < 0 || x >= c * n || y >= c * n) return -1;
      return Math.floor(y / c) * n + Math.floor(x / c);
    },
  };
}
function rng01(s) { let x = 2166136261; for (const ch of s) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return ((x >>> 0) % 1000) / 1000; }

/** Pointer: tap e trascinamento sulle celle. I click da tastiera (detail 0) passano dai pulsanti. */
export function pointerCells(sq, board, { down, move, up }) {
  let active = false, last = -1;
  sq.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const i = board.cellAt(e); if (i < 0) return;
    e.preventDefault(); active = true; last = i;
    try { sq.setPointerCapture(e.pointerId); } catch {}
    down(i, e);
  });
  sq.addEventListener('pointermove', e => {
    if (!active) return;
    const i = board.cellAt(e);
    if (i >= 0 && i !== last) { const prev = last; last = i; move?.(i, prev, e); }
  });
  const end = e => { if (!active) return; active = false; up?.(last, e); };
  sq.addEventListener('pointerup', end); sq.addEventListener('pointercancel', end);
  board.cells.forEach((b, i) => b.addEventListener('click', e => { if (e.detail === 0) { down(i, e); up?.(i, e); } }));
}
