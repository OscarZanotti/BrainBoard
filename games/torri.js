import { paper, gridBoard, dualPointerCells, wordButton, later, css, h, ink, raw, el, Pen, material, canDraw } from '../ui/kit.js';
import { smooth } from '../ui/pencil.js';

/*
 * TORRI — place one rook in each row and column, avoiding the ruins.
 * A seeded upper-triangular set of allowable placements guarantees a unique
 * solution: some row/column must be solved before the next becomes available.
 */
const SIZE = 4;
const CELLS = SIZE * SIZE;

function randomGenerator(seed) {
  let n = (Number(seed) >>> 0) || 1;
  return () => {
    n = (n + 0x6D2B79F5) >>> 0;
    let t = n;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const values = [...items];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export function generatePuzzle(seed = 1, difficulty = "normal") {
  const SIZE = difficulty==="expert"?7:difficulty==="hard"?6:["beginner","easy"].includes(difficulty)?3:4, CELLS=SIZE*SIZE;
  const rand = randomGenerator(seed);
  const rows = shuffle(Array.from({length:SIZE},(_,i)=>i), rand);
  const cols = shuffle(Array.from({length:SIZE},(_,i)=>i), rand);
  const allowed = Array(CELLS).fill(false);
  const solution = [];
  const extras = [];
  for (let i = 0; i < SIZE; i++) {
    const cell = rows[i] * SIZE + cols[i];
    solution.push(cell);
    allowed[cell] = true;
    for (let j = i + 1; j < SIZE; j++) {
      extras.push(rows[i] * SIZE + cols[j]);
    }
  }
  const picked = shuffle(extras, rand).slice(0, difficulty==="beginner"?1:difficulty==="easy"?2:difficulty==="hard"?15:difficulty==="expert"?21:5);
  for (const cell of picked) allowed[cell] = true;
  return { allowed, solution: solution.sort((a, b) => a - b) };
}

export function countSolutions(allowed) {
  const SIZE=Math.sqrt(allowed.length);
  let count = 0;
  function dfs(row, usedColumns) {
    if (row === SIZE) { count += 1; return; }
    for (let col = 0; col < SIZE; col++) {
      if ((usedColumns & (1 << col)) === 0 && allowed[row * SIZE + col]) {
        dfs(row + 1, usedColumns | (1 << col));
      }
    }
  }
  dfs(0, 0);
  return count;
}

export function isSolved(selected, allowed) {
  const SIZE=Math.sqrt(allowed.length);
  if (selected.size !== SIZE) return false;
  const rows = new Set(), cols = new Set();
  for (const index of selected) {
    if (!allowed[index]) return false;
    rows.add(Math.floor(index / SIZE));
    cols.add(index % SIZE);
  }
  return rows.size === SIZE && cols.size === SIZE;
}


// Interfaccia a matita del quaderno. La logica sopra (generatore, contatore, validatore) è invariata.
// Le torri sono piccole torri merlate disegnate a matita e campite col colore dell'area;
// le pietre sono mucchietti di sassi tratteggiati a grafite.
const STYLE = `
.trp .torri-cell:disabled{cursor:default}
.trp .trp-tools{display:flex;justify-content:center}
`;

let clipN = 0;
/** campitura secondo il materiale (tratteggio, acquerello, evidenziatore) senza dipendere da filtri esterni */
function fillPoly(g, poly, pen, o = {}) {
  const m = material(), color = o.color || 'var(--a)', sc = o.scale || 1;
  if (m.fill === 'hatch') {
    raw(g, pen.hatch(poly, { angle: o.angle ?? -38, gap: (o.gap || 3.2) * sc, zigzag: true, inset: 0.6 * sc }), { color, w: 1.05 * sc, opacity: o.opacity ?? 0.8 });
  } else if (m.fill === 'wash') {
    const d = (k, dx, dy) => { const b = poly.reduce((a, [x, y]) => [a[0] + x / poly.length, a[1] + y / poly.length], [0, 0]); return smooth(poly.map(([x, y]) => [b[0] + (x - b[0]) * k + dx, b[1] + (y - b[1]) * k + dy]), true); };
    el('path', { d: d(1.04, 0, 0), fill: color, opacity: (o.opacity ?? 1) * 0.34, stroke: 'none' }, g);
    el('path', { d: d(0.7, pen.rand(-1.5, 1.5) * sc, pen.rand(-1.5, 1.5) * sc), fill: color, opacity: (o.opacity ?? 1) * 0.18, stroke: 'none' }, g);
  } else {
    const id = 'trclip' + (++clipN), cp = el('clipPath', { id }, g);
    el('path', { d: 'M' + poly.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z' }, cp);
    const fg = el('g', { 'clip-path': `url(#${id})` }, g);
    pen.hatch(poly, { angle: o.angle ?? -12, gap: 7 * sc, inset: -3 * sc }).split('M').filter(Boolean).forEach(d =>
      raw(fg, 'M' + d, { color, w: 8 * sc, opacity: (o.opacity ?? 1) * 0.5, cap: 'butt', blend: 'multiply' }));
  }
}
/** spezzata disegnata a matita: un tratto per lato, così gli angoli sbordano come a mano */
function strokes(pen, pts, o = {}) {
  const out = [];
  for (let k = 0; k + 1 < pts.length; k++) out.push(...pen.line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], { passes: 1, j: 0.5, ...o }));
  return out;
}

/** torre merlata a matita centrata in (cx, cy), lato cella s */
function drawTower(g, pen, cx, cy, s, o = {}) {
  const P = (x, y) => [cx + x * s, cy + y * s];
  const color = o.color || 'var(--ink)', sc = s / 60, lw = Math.min(1.15, Math.max(.9, sc * .8)) / Math.sqrt(material().pen.width / 1.3);
  const body = [P(-.19, .3), P(-.155, -.1), P(.155, -.1), P(.19, .3)];
  const crown = [P(-.235, -.1), P(-.235, -.32), P(-.12, -.32), P(-.12, -.22), P(-.04, -.22), P(-.04, -.32), P(.04, -.32), P(.04, -.22), P(.12, -.22), P(.12, -.32), P(.235, -.32), P(.235, -.1)];
  const silhouette = [P(-.19, .3), P(-.155, -.1), P(-.235, -.1), P(-.235, -.3), P(.235, -.3), P(.235, -.1), P(.155, -.1), P(.19, .3)];
  fillPoly(g, silhouette, pen, { color: o.fill || 'var(--a)', scale: sc, opacity: o.fillOpacity });
  const tr = o.trace ? { dur: 0.3 } : undefined;
  ink(g, [
    ...pen.line(cx - .3 * s, cy + .3 * s, cx + .3 * s, cy + .3 * s, { w: 1.1 }), // basamento
    ...strokes(pen, [body[0], body[1]]), ...strokes(pen, [body[3], body[2]]),
  ], { color, scale: lw, trace: tr });
  ink(g, pen.curve(crown, { passes: 1, per: 2, j: 0.15 }), { color, scale: lw, trace: tr });
  // porta ad arco e una feritoia
  ink(g, pen.curve([P(-.065, .3), P(-.065, .17), P(0, .11), P(.065, .17), P(.065, .3)], { passes: 1, j: 0.3 }), { color, scale: Math.max(.9, sc * .8), trace: tr ? { delay: .2, dur: .2 } : undefined });
  ink(g, pen.line(cx, cy - .04 * s, cx, cy + .03 * s, { passes: 1, w: 1.2 }), { color, scale: Math.max(.9, sc * .8) });
  if (o.flag) { // a partita vinta spunta una bandierina
    ink(g, [...pen.line(cx, cy - .32 * s, cx, cy - .5 * s, { passes: 1 }), ...strokes(pen, [P(0, -.5), P(.17, -.45), P(0, -.4)])], { color, scale: Math.max(1, sc * .9), trace: { dur: .3 } });
    fillPoly(g, [P(0, -.5), P(.17, -.45), P(0, -.4)], pen, { color: o.fill || 'var(--a)', scale: sc * .6 });
  }
}
/** mucchietto di pietre: tre sassi irregolari tratteggiati a grafite */
function drawStones(g, pen, cx, cy, s) {
  const sc = s / 60;
  const stone = (x, y, rx, ry) => {
    const n = 7, pts = [];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + pen.rand(-.2, .2), f = pen.rand(.82, 1.1); pts.push([cx + (x + Math.cos(a) * rx * f) * s, cy + (y + Math.sin(a) * ry * f) * s]); }
    return pts;
  };
  const st = [stone(-.12, .15, .19, .12), stone(.16, .17, .13, .1), stone(.02, -.04, .14, .11)];
  st.forEach((poly, k) => {
    raw(g, pen.hatch(poly, { angle: -30 + k * 25, gap: 2.6 * sc, zigzag: true, inset: .6 * sc }), { color: 'var(--ink-soft)', w: .8 * Math.max(1, sc * .8), opacity: .4 });
    ink(g, pen.curve(poly, { closed: true, passes: 1, j: .4 }), { color: 'var(--ink-soft)', scale: Math.max(.9, sc * .8), opacity: .75 });
  });
}

function create(container, ctx) {
  css('torri', STYLE);
  const puzzle = generatePuzzle(ctx.seed, ctx.difficulty);
  const SIZE = Math.sqrt(puzzle.allowed.length), CELLS = SIZE * SIZE;
  const selected = new Set(), empty = new Set();
  let moves = 0, errors = 0, finished = false;
  const p = paper(container, { cls: 'trp', category: 'logica', aspect: 1, note: `Metti ${SIZE} torri: una sola per riga e per colonna. Doppio tocco o tasto destro: segna vuoto. Sulle pietre non si costruisce.` });
  const sq = h('div', 'torri-board'); p.board.append(sq);
  const g = gridBoard(sq, SIZE, 'torri' + SIZE, { cellClass: 'torri-cell', label: `Scacchiera ${SIZE} per ${SIZE}` });
  const buttons = g.cells;
  buttons.forEach((b, i) => { b.dataset.index = i; b.disabled = !puzzle.allowed[i]; });

  function toggle(i) {
    if (finished || !puzzle.allowed[i]) return;
    before = { moves, errors, tower: selected.has(i), empty: empty.has(i) };
    moves++;
    if (selected.has(i)) selected.delete(i);
    else {
      empty.delete(i);
      const col = i % SIZE, row = Math.floor(i / SIZE);
      const conflict = [...selected].some(j => j % SIZE === col || Math.floor(j / SIZE) === row);
      if (conflict) { errors++; ctx.feedback?.('wrong'); } else if (selected.size < SIZE - 1) ctx.feedback?.('correct');
      selected.add(i);
    }
    render();
    if (isSolved(selected, puzzle.allowed)) {
      finished = true;
      render();
      ctx.complete({ moves, errors });
    }
  }
  let before = null;
  function markEmpty(i,second){
    if(finished||!puzzle.allowed[i])return;
    if(second&&before){({moves,errors}=before);before.tower?selected.add(i):selected.delete(i);before.empty?empty.add(i):empty.delete(i);} // doppio tocco: il primo non conta
    if(empty.has(i))empty.delete(i);else{empty.add(i);selected.delete(i);}moves++;render();
  }
  const off = dualPointerCells(sq,g,{primary:toggle,alternate:markEmpty});
  ctx.setHint?.(()=>{const i=puzzle.solution.find(i=>!selected.has(i));if(i===undefined)return false;p.say(`Una torre va nella riga ${Math.floor(i/SIZE)+1}, colonna ${i%SIZE+1}.`);return true;});

  const tools = h('div', 'trp-tools');
  const reset = wordButton('svuota', 'trreset', { cls: 'small torri-reset' });
  reset.setAttribute('aria-label', 'Togli tutte le torri');
  reset.addEventListener('click', () => {
    if (finished || (!selected.size&&!empty.size)) return;
    moves += selected.size+empty.size;
    selected.clear();empty.clear();
    render();
  });
  tools.append(reset); p.tools.append(tools);

  const drawn = [];
  function render() {
    const rowCounts = Array(SIZE).fill(0), colCounts = Array(SIZE).fill(0);
    for (const cell of selected) { rowCounts[Math.floor(cell / SIZE)]++; colCounts[cell % SIZE]++; }
    const conflicts = rowCounts.some(n => n > 1) || colCounts.some(n => n > 1);
    p.root.classList.toggle('is-solved', finished);
    for (let i = 0; i < CELLS; i++) {
      const row = Math.floor(i / SIZE), col = i % SIZE;
      const isTower = selected.has(i), isEmpty=empty.has(i), isRuin = !puzzle.allowed[i];
      const isConflict = isTower && (rowCounts[row] > 1 || colCounts[col] > 1);
      const cell = buttons[i];
      cell.classList.toggle('ruin', isRuin);
      cell.classList.toggle('tower', isTower);cell.classList.toggle('marked-empty',isEmpty);
      cell.classList.toggle('conflict', isConflict);
      cell.disabled = isRuin || finished;
      cell.setAttribute('aria-label', `Riga ${row + 1}, colonna ${col + 1}: ${isRuin ? 'pietre' : isTower ? 'torre' : isEmpty?'segnata vuota':'libera'}${isConflict ? ', conflitto' : ''}`);
      if (!isRuin) cell.setAttribute('aria-pressed', String(isTower));
      const key = isRuin ? 'r' : isTower ? (isConflict ? 'x' : finished ? 'w' : 't') : isEmpty?'e':'';
      if (drawn[i] === key) continue;
      const first = drawn[i] === undefined; drawn[i] = key;
      g.mark(i, (mg, pen) => {
        const [cx, cy] = g.center(i), s = g.c;
        if(isEmpty)ink(mg,pen.cross(cx,cy,s*.19),{color:'var(--ink-soft)',scale:1.2});
        else if (isRuin) drawStones(mg, pen, cx, cy, s);
        else if (isTower) drawTower(mg, pen, cx, cy + s * .03, s * 1.12, {
          color: isConflict ? 'var(--red)' : 'var(--ai)', fill: isConflict ? 'var(--red)' : 'var(--a)',
          fillOpacity: isConflict ? .45 : 1, trace: !first && key === 't', flag: finished,
        });
      });
    }
    // conflitti: un tratto rosso tratteggiato unisce le torri sulla stessa linea (segnale non solo cromatico)
    if (canDraw()) {
      g.over.replaceChildren();
      const pen = new Pen(material().pen, 'trconf');
      const link = (a, b) => {
        const [x1, y1] = g.center(a), [x2, y2] = g.center(b);
        ink(g.over, pen.line(x1, y1 + g.c * .36, x2, y2 + g.c * .36, { passes: 1, w: 1.3 }), { color: 'var(--red)', opacity: .85 })
          .forEach(e => e.setAttribute('stroke-dasharray', '5 4'));
      };
      for (let r = 0; r < SIZE; r++) if (rowCounts[r] > 1) { const t = [...selected].filter(j => Math.floor(j / SIZE) === r).sort((a, b) => a - b); link(t[0], t.at(-1)); }
      for (let c = 0; c < SIZE; c++) if (colCounts[c] > 1) {
        const t = [...selected].filter(j => j % SIZE === c).sort((a, b) => a - b), [x1, y1] = g.center(t[0]), [x2, y2] = g.center(t.at(-1));
        ink(g.over, pen.line(x1 + g.c * .38, y1, x2 + g.c * .38, y2, { passes: 1, w: 1.3 }), { color: 'var(--red)', opacity: .85 })
          .forEach(e => e.setAttribute('stroke-dasharray', '5 4'));
      }
    }
    reset.disabled = finished || (!selected.size&&!empty.size);
    p.say(finished ? 'Ottimo, tutte le torri sono al sicuro!' :
      conflicts ? 'Due torri sono sulla stessa linea.' :
      `${selected.size} di ${SIZE} torri · ${moves} ${moves === 1 ? 'mossa' : 'mosse'}`, conflicts && !finished);
  }
  render();
  return () => { off(); p.destroy(); };
}

export const game = {
  id: 'torri',
  title: 'Torri',
  subtitle: 'Posiziona le torri',
  description: 'Una torre su ogni riga e colonna.',
  icon: '♜',
  accent: '#607c63',
  create
};
