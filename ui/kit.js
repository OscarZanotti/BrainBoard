// Kit condiviso dei giochi "a matita" del quaderno.
// Regole:
// - Ogni gioco resta un modulo games/<id>.js con il contratto game.create(container, ctx) → cleanup.
// - Il gioco disegna DENTRO container usando paper(): nota, tavola, attrezzi, stato.
// - Deve funzionare anche nel DOM sostitutivo dei test (solo document.createElement, niente layout):
//   tutto ciò che misura o anima passa da later() / canDraw() e non è mai necessario alla logica.
// - Gli stili specifici del gioco si registrano con css('<id>', testo), prefissati dalla classe del gioco.
import { el, ink, raw, Pen, hashStr } from './pencil.js';
import { MATERIALS, AREAS } from './materials.js';
export { el, ink, raw, Pen, hashStr, AREAS };

export const V = 300, M = 6; // viewBox delle tavole e margine della griglia

/** true nel browser vero, false nel DOM sostitutivo dei test */
export const canDraw = () => typeof document !== 'undefined' && typeof document.createElementNS === 'function' && typeof window !== 'undefined';

let currentMaterial = 'chalk';
/** la shell chiama setMaterial al cambio di impostazioni; i giochi leggono material() */
export function setMaterial(id) { if (MATERIALS[id]) currentMaterial = id; }
export const material = () => MATERIALS[currentMaterial] || MATERIALS.chalk;

/** esegue fn dopo il layout (solo nel browser). Restituisce una funzione di annullamento. */
export function later(fn) {
  if (!canDraw() || typeof requestAnimationFrame !== 'function') return () => {};
  const id = requestAnimationFrame(() => fn());
  return () => cancelAnimationFrame(id);
}
export const reducedMotion = () => canDraw() && (document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches);

/** registra una volta il CSS di un gioco. Prefissare sempre con la classe del gioco. */
export function css(id, text) {
  if (!canDraw() || document.getElementById('css-' + id)) return;
  const s = document.createElement('style'); s.id = 'css-' + id; s.textContent = text; document.head.append(s);
}

export function h(tag, cls, text, attrs) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

/**
 * Impagina una partita dentro container.
 * opts: { cls: 'sudoku', note: 'regola breve', aspect: larghezza/altezza della tavola (default 1), category }
 * Restituisce { root, note, board, tools, status, say(msg, bad), destroy() }.
 * La tavola occupa la larghezza disponibile con il rapporto dato e si restringe se manca altezza:
 * nota, tavola e attrezzi restano raccolti in alto, senza vuoti né scroll.
 */
export function paper(container, opts = {}) {
  const root = h('div', 'pp ' + (opts.cls || ''));
  if (opts.category) root.dataset.area = opts.category;
  root.style.setProperty('--aspect', String(opts.aspect || 1));
  const note = h('p', 'pp-note', opts.note || '');
  const board = h('div', 'pp-board');
  const tools = h('div', 'pp-tools');
  const status = h('p', 'pp-status', '', { role: 'status', 'aria-live': 'polite' });
  root.append(note, board, tools, status);
  container.append(root);
  return {
    root, note, board, tools, status,
    say(msg, bad = false) { status.textContent = msg || ''; status.classList.toggle('bad', !!bad); },
    setAspect(a) { root.style.setProperty('--aspect', String(a)); },
    destroy() { root.remove(); },
  };
}

/** parola cerchiata a mano usata come pulsante. ring() la (ri)disegna; si chiama da sola dopo il layout. */
export function wordButton(label, seed, o = {}) {
  const b = h('button', 'word ' + (o.cls || ''), null, { type: 'button' });
  const t = h('span', 'word-t', label); b.append(t);
  const s = el('svg', { class: 'word-ring', 'aria-hidden': 'true', preserveAspectRatio: 'none' });
  if (b.prepend) b.prepend(s); else b.append(s);
  b.ring = (on = true) => {
    if (!canDraw()) return;
    (document.fonts?.ready || Promise.resolve()).then(() => {
      s.replaceChildren();
      if (!on || !b.isConnected) return;
      const m = material(), w = Math.max(30, b.offsetWidth), hh = Math.max(24, b.offsetHeight);
      s.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      const pen = new Pen(m.pen, seed + label);
      if (o.box) ink(s, pen.rect(5, 6, w - 10, hh - 12, { passes: 1 }), { color: o.color || 'var(--ink)' });
      else ink(s, pen.circle(w / 2, hh / 2, w / 2 - 4, hh / 2 - 5, { passes: 1, j: 0.6 }), { color: o.color || 'var(--ink)', trace: o.trace ? { dur: 0.35 } : undefined });
    });
  };
  if (o.ring !== false) later(() => b.ring());
  return b;
}

/** riquadro a matita dietro un pulsante (tasti numerici, scelte). Chiamare dopo che è nel DOM: later(() => boxButton(b)). */
export function boxButton(b, seed, o = {}) {
  if (!canDraw() || !b.isConnected) return;
  b.querySelector(':scope > .box-ink')?.remove();
  const w = b.offsetWidth, hh = b.offsetHeight;
  const s = el('svg', { class: 'box-ink', 'aria-hidden': 'true', viewBox: `0 0 ${w} ${hh}`, preserveAspectRatio: 'none' });
  b.prepend(s);
  const p = new Pen(material().pen, seed);
  ink(s, p.rect(4, 4, w - 8, hh - 8, { passes: 1, w: o.w || 0.9 }), { opacity: o.opacity ?? 0.75, color: o.color });
  return s;
}

/**
 * Griglia n×m disegnata a matita dentro sq (div quadrato o rettangolare nella tavola).
 * Le celle sono veri <button class="cell <cellClass>"> in una grid CSS sopra l'SVG: così restano
 * cliccabili e accessibili anche senza disegno. o: { cellClass, label, cols, rows, heavy(i,'v'|'h'), noLines }
 */
export function gridBoard(sq, n, seed, o = {}) {
  const cols = o.cols || n, rows = o.rows || n;
  sq.replaceChildren();
  sq.classList.add('sq');
  sq.style.setProperty('--cols', cols); sq.style.setProperty('--rows', rows);
  const VW = V, VH = V * rows / cols;
  const svg = el('svg', { viewBox: `0 0 ${VW} ${VH}`, class: 'board-svg', 'aria-hidden': 'true' }, sq);
  const under = el('g', {}, svg), lines = el('g', {}, svg), marks = el('g', {}, svg), over = el('g', {}, svg);
  const m = material(), pen = new Pen(m.pen, seed), c = (VW - 2 * M) / cols;
  if (!o.noLines && canDraw()) {
    for (let i = 1; i < cols; i++) {
      const hv = o.heavy?.(i, 'v');
      ink(lines, pen.line(M + i * c, M, M + i * c, VH - M, { w: hv ? 1.5 : 0.75, passes: hv ? m.pen.passes : 1 }), { opacity: hv ? 1 : 0.6 });
    }
    for (let i = 1; i < rows; i++) {
      const hh = o.heavy?.(i, 'h');
      ink(lines, pen.line(M, M + i * c, VW - M, M + i * c, { w: hh ? 1.5 : 0.75, passes: hh ? m.pen.passes : 1 }), { opacity: hh ? 1 : 0.6 });
    }
    ink(lines, pen.rect(M, M, VW - 2 * M, VH - 2 * M, { w: 1.6 }));
  }
  const cellsBox = h('div', 'cells');
  cellsBox.setAttribute('role', 'group'); if (o.label) cellsBox.setAttribute('aria-label', o.label);
  sq.append(cellsBox);
  const cells = [], markG = [];
  for (let i = 0; i < cols * rows; i++) {
    const b = h('button', 'cell' + (o.cellClass ? ' ' + o.cellClass : ''), null, { type: 'button' });
    b.style.setProperty('--rot', ((rng01(seed + 'r' + i) - 0.5) * 7).toFixed(1) + 'deg');
    cellsBox.append(b); cells.push(b); markG.push(el('g', {}, marks));
  }
  return {
    svg, under, lines, marks, over, cells, c, cols, rows, n: cols,
    rect: i => ({ x: M + (i % cols) * c, y: M + Math.floor(i / cols) * c, s: c }),
    center: i => [M + (i % cols) * c + c / 2, M + Math.floor(i / cols) * c + c / 2],
    /** ridisegna i segni a matita della cella i: fn(g, pen) */
    mark(i, fn) { if (!canDraw()) return; markG[i].replaceChildren(); if (fn) fn(markG[i], new Pen(material().pen, seed + 'm' + i)); },
    cellAt(ev) {
      const b = sq.getBoundingClientRect(), k = b.width / VW;
      const x = (ev.clientX - b.left) / k - M, y = (ev.clientY - b.top) / k - M;
      if (x < 0 || y < 0 || x >= c * cols || y >= c * rows) return -1;
      return Math.floor(y / c) * cols + Math.floor(x / c);
    },
  };
}
function rng01(s) { let x = 2166136261; for (const ch of s) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return ((x >>> 0) % 1000) / 1000; }

/**
 * Tap e trascinamento sulle celle di una gridBoard.
 * Nel browser i pointer event gestiscono dito e mouse; i click senza puntatore (tastiera, test, el.click())
 * passano dai pulsanti: per loro down(i) seguito da up(i).
 * Restituisce una funzione che rimuove i listener.
 */
export function pointerCells(sq, board, { down, move, up }) {
  let active = false, last = -1;
  const pd = e => {
    if (e.button > 0) return;
    const i = board.cellAt(e); if (i < 0) return;
    e.preventDefault(); active = true; last = i;
    try { sq.setPointerCapture(e.pointerId); } catch {}
    down(i, e);
  };
  const pm = e => {
    if (!active) return;
    const i = board.cellAt(e);
    if (i >= 0 && i !== last) { const prev = last; last = i; move?.(i, prev, e); }
  };
  const end = e => { if (!active) return; active = false; up?.(last, e); };
  if (canDraw()) {
    sq.addEventListener('pointerdown', pd); sq.addEventListener('pointermove', pm);
    sq.addEventListener('pointerup', end); sq.addEventListener('pointercancel', end);
  }
  board.cells.forEach((b, i) => b.addEventListener('click', e => { if (!e?.detail) { down(i, e); up?.(i, e); } }));
  return () => {
    sq.removeEventListener?.('pointerdown', pd); sq.removeEventListener?.('pointermove', pm);
    sq.removeEventListener?.('pointerup', end); sq.removeEventListener?.('pointercancel', end);
  };
}

export const fmtTime = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/** One touch = primary action; two on the same cell = empty marker.
 * Wait only on touch/pen, never mouse or keyboard. Drag starts immediately.
 * Right-click and the X key provide the same alternative for desktop users. */
export function dualPointerCells(sq,board,{primary,alternate,move}) {
  let pending=null, stroke=null;
  function flush() { if(!pending)return;const {i,timer}=pending;clearTimeout(timer);pending=null;primary(i); }
  const off=pointerCells(sq,board,{
    down(i,e){
      if(e?.pointerType==='touch'||e?.pointerType==='pen'){stroke={i,moved:false};return;}
      flush();stroke=null;primary(i);
    },
    move(i,prev,e){
      if(stroke&&!stroke.moved){flush();primary(stroke.i);stroke.moved=true;}
      move?.(i,prev,e);
    },
    up(i,e){
      const t=stroke;stroke=null;
      if(!t||t.moved||e?.type==='pointercancel')return;
      if(pending?.i===t.i){clearTimeout(pending.timer);pending=null;alternate(t.i);return;}
      flush();pending={i:t.i,timer:setTimeout(flush,280)};
    }
  });
  const menu=e=>{e.preventDefault?.();const i=board.cellAt(e);if(i>=0){flush();alternate(i);}};
  const key=e=>{if(e.key?.toLowerCase()==='x'){const i=board.cells.indexOf(e.target);if(i>=0){e.preventDefault();flush();alternate(i);}}};
  sq.addEventListener('contextmenu',menu);sq.addEventListener('keydown',key);
  return ()=>{if(pending)clearTimeout(pending.timer);pending=null;off();sq.removeEventListener?.('contextmenu',menu);sq.removeEventListener?.('keydown',key);};
}
