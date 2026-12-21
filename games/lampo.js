import { paper, gridBoard, pointerCells, css, h, el, ink, raw, Pen, material, canDraw } from '../ui/kit.js';
/*
 * Lampo — look closely at familiar geometric marks. Each board contains one
 * outlier, with five independent, deterministic rounds and no timeouts.
 */
export const MOTIFS = Object.freeze([
  [{sign:'◐',name:'cerchio pieno a sinistra'},{sign:'◑',name:'cerchio pieno a destra'}],
  [{sign:'↗',name:'freccia verso alto a destra'},{sign:'↘',name:'freccia verso basso a destra'}],
  [{sign:'◆',name:'rombo pieno'},{sign:'◇',name:'rombo vuoto'}],
  [{sign:'⊕',name:'cerchio con più'},{sign:'⊖',name:'cerchio con meno'}],
  [{sign:'▲',name:'triangolo verso l’alto'},{sign:'▼',name:'triangolo verso il basso'}],
  [{sign:'▰',name:'parallelogramma pieno'},{sign:'▱',name:'parallelogramma vuoto'}],
  [{sign:'◉',name:'cerchio con disco centrale'},{sign:'◎',name:'doppio cerchio'}],
  [{sign:'▣',name:'quadrato con centro pieno'},{sign:'▢',name:'quadrato vuoto'}]
]);
function rng(seed) {
  let n = (Number(seed) >>> 0) || 0xa167aa45;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function generatePuzzle(seed=1,difficulty='normal') {
  const random = rng(seed);
  const hard=['hard','expert'].includes(difficulty),easy=['beginner','easy'].includes(difficulty);
  // Near-identical but visually distinct symbols for advanced scanning.
  const motifs = hard ? [
    [{sign:'↙',name:'freccia verso il basso a sinistra'},{sign:'↘',name:'freccia verso il basso a destra'}],
    [{sign:'◁',name:'triangolo vuoto a sinistra'},{sign:'▷',name:'triangolo vuoto a destra'}],
    [{sign:'⊕',name:'cerchio con più'},{sign:'⊗',name:'cerchio con croce diagonale'}],
    [{sign:'⊂',name:'arco aperto a destra'},{sign:'⊃',name:'arco aperto a sinistra'}],
    [{sign:'◒',name:'cerchio pieno sotto'},{sign:'◓',name:'cerchio pieno sopra'}],
    [{sign:'┬',name:'tratto verticale verso il basso'},{sign:'┴',name:'tratto verticale verso l’alto'}],
    [{sign:'└',name:'angolo aperto in alto a destra'},{sign:'┘',name:'angolo aperto in alto a sinistra'}],
    [{sign:'◤',name:'triangolo in alto a sinistra'},{sign:'◥',name:'triangolo in alto a destra'}]
  ] : MOTIFS.slice();
  for(let i=motifs.length-1;i>0;i--) {
    const j = Math.floor(random() * (i+1));
    [motifs[i],motifs[j]] = [motifs[j],motifs[i]];
  }
  return motifs.slice(0,difficulty==='beginner'?2:easy?3:difficulty==='expert'?8:hard?7:5).map((pair, r) => {
    const side = difficulty==='expert'?6:easy?3:hard?5:r < 2 ? 3 : 4;
    const flip = random() < 0.5;
    const base = pair[flip ? 1 : 0], odd = pair[flip ? 0 : 1];
    const target = Math.floor(random() * side * side);
    const cells = Array.from({length:side * side},(_, i) => ({...(i===target ? odd : base)}));
    return {side, cells, target, base, odd};
  });
}
export function isCorrect(round, index) {
  return Number.isInteger(index) && round.target === index;
}
export function isSolved(rounds, selected) {
  return selected.length === rounds.length && selected.every((index, i) => isCorrect(rounds[i],index));
}

// Interfaccia a matita del quaderno. La logica sopra (motivi, generatore, validatori) è invariata.
// Ogni griglia è tracciata a matita; i simboli sono disegnati a mano con tratto deciso e
// campiture piene a grafite, per restare leggibili anche a 5 × 5 e di corsa.
const STYLE = `
.lmp .lmp-sq{animation:lmp-in .18s ease-out both}
@keyframes lmp-in{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.lmp .lmp-sq{animation:none}}
[data-motion=reduced] .lmp .lmp-sq{animation:none}
.lmp .lampo-cell{transform:none}
.lmp .lampo-cell:disabled{opacity:1;cursor:default}
.lmp .lmp-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0 4px;font:calc(17px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.lmp .lmp-progress{display:flex;gap:6px;align-items:center}
.lmp .lmp-progress i{width:4px;height:17px;border-radius:2px;background:var(--faint);transform:rotate(7deg)}
.lmp .lmp-progress i.lampo-past{background:var(--ai)}
.lmp .lmp-progress i.lampo-current{background:var(--ink)}
`;

const arc = (cx, cy, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const pathOf = pts => 'M' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z';
const D = Math.PI / 180;
/** disegna un simbolo del gioco centrato in (cx,cy) con raggio r: tratto a matita e pieni a grafite */
function glyph(sign, g, pen, cx, cy, r, k) {
  const W = 1.55 * k, line = (x1, y1, x2, y2) => ink(g, pen.line(x1, y1, x2, y2, { passes: 1, j: 0.45 }), { scale: W });
  const poly = pts => { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; line(a[0], a[1], b[0], b[1]); } };
  const fill = pts => {
    el('path', { d: pathOf(pts), fill: 'var(--ink)', opacity: 0.62, stroke: 'none' }, g);
    raw(g, pen.hatch(pts, { angle: -40, gap: 1.9 * k, zigzag: true, inset: 0.3 }), { color: 'var(--ink)', w: 1.2 * k, opacity: 0.85 });
  };
  const ring = (rr = r, x = cx, y = cy) => ink(g, pen.circle(x, y, rr, rr, { passes: 1, j: 0.5 }), { scale: W });
  const arrow = (dx, dy) => { // freccia diagonale: dx,dy = ±1 verso la punta
    const x1 = cx - dx * r * 0.8, y1 = cy - dy * r * 0.8, x2 = cx + dx * r * 0.85, y2 = cy + dy * r * 0.85, a = Math.atan2(y2 - y1, x2 - x1), hl = r * 0.62;
    line(x1, y1, x2, y2);
    line(x2, y2, x2 - hl * Math.cos(a - 0.5), y2 - hl * Math.sin(a - 0.5));
    line(x2, y2, x2 - hl * Math.cos(a + 0.5), y2 - hl * Math.sin(a + 0.5));
  };
  const tri = (pts, full) => { if (full) fill(pts); poly(pts); };
  switch (sign) {
    case '◐': fill(arc(cx, cy, r * 0.92, 90 * D, 270 * D)); ring(); line(cx, cy - r, cx, cy + r); break;
    case '◑': fill(arc(cx, cy, r * 0.92, -90 * D, 90 * D)); ring(); line(cx, cy - r, cx, cy + r); break;
    case '◒': fill(arc(cx, cy, r * 0.92, 0, 180 * D)); ring(); line(cx - r, cy, cx + r, cy); break;
    case '◓': fill(arc(cx, cy, r * 0.92, 180 * D, 360 * D)); ring(); line(cx - r, cy, cx + r, cy); break;
    case '↗': arrow(1, -1); break;
    case '↘': arrow(1, 1); break;
    case '↙': arrow(-1, 1); break;
    case '◆': tri([[cx, cy - r], [cx + r * 0.78, cy], [cx, cy + r], [cx - r * 0.78, cy]], true); break;
    case '◇': tri([[cx, cy - r], [cx + r * 0.78, cy], [cx, cy + r], [cx - r * 0.78, cy]], false); break;
    case '⊕': ring(); line(cx - r * 0.95, cy, cx + r * 0.95, cy); line(cx, cy - r * 0.95, cx, cy + r * 0.95); break;
    case '⊖': ring(); line(cx - r * 0.95, cy, cx + r * 0.95, cy); break;
    case '⊗': ring(); line(cx - r * 0.68, cy - r * 0.68, cx + r * 0.68, cy + r * 0.68); line(cx + r * 0.68, cy - r * 0.68, cx - r * 0.68, cy + r * 0.68); break;
    case '▲': tri([[cx, cy - r], [cx + r, cy + r * 0.78], [cx - r, cy + r * 0.78]], true); break;
    case '▼': tri([[cx, cy + r], [cx - r, cy - r * 0.78], [cx + r, cy - r * 0.78]], true); break;
    case '◁': tri([[cx - r, cy], [cx + r * 0.78, cy - r], [cx + r * 0.78, cy + r]], false); break;
    case '▷': tri([[cx + r, cy], [cx - r * 0.78, cy + r], [cx - r * 0.78, cy - r]], false); break;
    case '▰': tri([[cx - r * 0.55, cy - r * 0.55], [cx + r, cy - r * 0.55], [cx + r * 0.55, cy + r * 0.55], [cx - r, cy + r * 0.55]], true); break;
    case '▱': tri([[cx - r * 0.55, cy - r * 0.55], [cx + r, cy - r * 0.55], [cx + r * 0.55, cy + r * 0.55], [cx - r, cy + r * 0.55]], false); break;
    case '◉': ring(); fill(arc(cx, cy, r * 0.48, 0, 360 * D, 14)); ring(r * 0.48); break;
    case '◎': ring(); ring(r * 0.5); break;
    case '▣': { const a = r * 0.88, b = r * 0.42; poly([[cx - a, cy - a], [cx + a, cy - a], [cx + a, cy + a], [cx - a, cy + a]]); tri([[cx - b, cy - b], [cx + b, cy - b], [cx + b, cy + b], [cx - b, cy + b]], true); break; }
    case '▢': { const a = r * 0.88; poly([[cx - a, cy - a], [cx + a, cy - a], [cx + a, cy + a], [cx - a, cy + a]]); break; }
    case '⊂': case '⊃': { const s = sign === '⊂' ? 1 : -1, e = cx + s * r * 0.85, m = cx + s * r * 0.05;
      const pts = [[e, cy - r * 0.8], ...arc(m, cy, r * 0.8, -90 * D, -90 * D - s * 180 * D, 12).map(([x, y]) => [x, y]), [e, cy + r * 0.8]];
      ink(g, pen.curve(pts, { passes: 1, j: 0.4, per: 3 }), { scale: W }); break; }
    case '┬': line(cx - r, cy - r * 0.45, cx + r, cy - r * 0.45); line(cx, cy - r * 0.45, cx, cy + r); break;
    case '┴': line(cx - r, cy + r * 0.45, cx + r, cy + r * 0.45); line(cx, cy + r * 0.45, cx, cy - r); break;
    case '└': line(cx - r * 0.6, cy - r, cx - r * 0.6, cy + r * 0.6); line(cx - r * 0.6, cy + r * 0.6, cx + r, cy + r * 0.6); break;
    case '┘': line(cx + r * 0.6, cy - r, cx + r * 0.6, cy + r * 0.6); line(cx + r * 0.6, cy + r * 0.6, cx - r, cy + r * 0.6); break;
    case '◤': tri([[cx - r, cy - r], [cx + r, cy - r], [cx - r, cy + r]], true); break;
    case '◥': tri([[cx - r, cy - r], [cx + r, cy - r], [cx + r, cy + r]], true); break;
    default: { const t = el('text', { x: cx, y: cy, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': r * 1.8, fill: 'var(--ink)' }, g); t.textContent = sign; }
  }
}

function create(container,ctx) {
  css('lampo', STYLE);
  const rounds = generatePuzzle(ctx.seed,ctx.difficulty);
  let current = 0,moves = 0,errors = 0,done = false,locked = false,timer = null;
  let misses = new Set(),answers = [];
  const p = paper(container, { cls: 'lmp', category: 'memoria', aspect: 1,
    note: `Tocca l’unico simbolo diverso dagli altri. ${rounds.length} griglie, una dopo l’altra.` });
  const head = h('div', 'lmp-head'), count = h('span', 'lampo-count'), progress = h('span', 'lmp-progress', null, { 'aria-hidden': 'true' });
  head.append(count, progress); p.tools.append(head);
  let cells = [], g = null, sq = null, off = () => {};
  ctx.setHint?.(()=>{if(done||locked)return false;const r=rounds[current],i=r.target;p.say(`Guarda riga ${Math.floor(i/r.side)+1}, colonna ${i%r.side+1}.`);return true;});
  function newRound() {
    const round = rounds[current], side = round.side;
    off();
    sq = h('div', 'lmp-sq lampo-board');
    p.board.replaceChildren(sq);
    g = gridBoard(sq, side, 'lampo' + ctx.seed + '-' + current, { cellClass: 'lampo-cell', label: `Griglia ${current + 1} di ${rounds.length}, ${side} per ${side}: trova il simbolo diverso` });
    cells = g.cells;
    cells.forEach((cell, i) => {
      cell.dataset.index = i;
      cell.setAttribute('aria-label', `Riga ${Math.floor(i / side) + 1}, colonna ${i % side + 1}: ${round.cells[i].name}`);
    });
    off = pointerCells(sq, g, { down: i => tap(i) });
    if (canDraw()) {
      const k = Math.max(0.85, g.c / 80);
      round.cells.forEach((sym, i) => { const [x, y] = g.center(i); g.mark(i, (mg, pen) => glyph(sym.sign, el('g', {}, mg), pen, x, y, g.c * 0.27, k)); });
    }
    misses = new Set();
    draw('Tocca l’unico simbolo diverso.');
  }
  function tap(index) {
    if(locked || done || !Number.isInteger(index) || !cells[index] || misses.has(index))return;
    moves++;
    if(!isCorrect(rounds[current], index)) {
      errors++;ctx.feedback?.('wrong');
      misses.add(index);
      draw('Questo simbolo si ripete. Osserva gli altri!', true);
      return;
    }
    answers.push(index);
    locked = true;
    if(isSolved(rounds,answers)) {
      done = true;
      draw('Tutti gli intrusi scovati!');
      ctx.complete({moves,errors});
      return;
    }
    ctx.feedback?.('correct');
    draw('Trovato! Arriva una nuova griglia.');
    // Una conferma brevissima protegge dai doppi tocchi accidentali.
    timer = setTimeout(() => {
      current++;
      locked = false;
      timer = null;
      newRound();
    },380);
  }
  /** segni sopra il simbolo: cerchio + spunta sull’intruso, croce sui tentativi sbagliati */
  function overlay(i, kind) {
    if (!canDraw()) return;
    const [x, y] = g.center(i), R = g.c, pen = new Pen(material().pen, 'lampo-o' + current + '-' + i), o = el('g', {}, g.over);
    if (kind === 'hit') {
      ink(o, pen.circle(x, y, R * 0.43, R * 0.41, { passes: 2 }), { color: 'var(--ai)', scale: 1.9, trace: { dur: 0.22 } });
      ink(o, pen.check(x + R * 0.18, y - R * 0.46, R * 0.26), { color: 'var(--ai)', scale: 1.4 });
    } else {
      raw(o, pen.hatch([[x - R * .48, y - R * .48], [x + R * .48, y - R * .48], [x + R * .48, y + R * .48], [x - R * .48, y + R * .48]], { gap: 6, angle: 45, inset: 1 }), { color: 'var(--red)', w: 0.9, opacity: 0.3 });
      ink(o, pen.cross(x + R * 0.3, y - R * 0.3, R * 0.1, { w: 1.2 }), { color: 'var(--red)', scale: 1.6 });
    }
  }
  const drawn = new Set();
  function draw(message,invalid = false) {
    count.textContent = `griglia ${current+1}/${rounds.length} · ${errors} ${errors===1?'errore':'errori'}`;
    progress.replaceChildren();
    rounds.forEach((_,i) => progress.append(h('i', i < answers.length ? 'lampo-past' : i === current && !done ? 'lampo-current' : '')));
    const round = rounds[current];
    cells.forEach((cell,i) => {
      const hit = locked && i === round.target, miss = misses.has(i);
      cell.classList.toggle('lampo-hit', hit); cell.classList.toggle('lampo-miss', !hit && miss);
      cell.disabled = locked || done || miss;
      const key = current + ':' + i + ':' + (hit ? 'h' : miss ? 'm' : '');
      if ((hit || miss) && !drawn.has(key)) { drawn.add(key); overlay(i, hit ? 'hit' : 'miss'); }
      cell.setAttribute('aria-label', `Riga ${Math.floor(i / round.side) + 1}, colonna ${i % round.side + 1}: ${round.cells[i].name}${hit ? ', intruso trovato' : miss ? ', si ripete' : ''}`);
    });
    p.say(message, invalid);
  }
  newRound();
  return () => {
    done = true;
    off();
    if(timer !== null) clearTimeout(timer);
    p.destroy();
  };
}

export const game = {
  id:'lampo', title:'Lampo', subtitle:'Occhio al dettaglio', description:'Scova l’unico simbolo diverso, griglia dopo griglia.', icon:'ϟ', accent:'#c78d45', category:'memoria', create
};
