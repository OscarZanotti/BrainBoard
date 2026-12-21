import { paper, gridBoard, pointerCells, boxButton, later, css, h, ink, raw, el, Pen, material, canDraw, V, M } from '../ui/kit.js';
import { smooth } from '../ui/pencil.js';

/*
 * ORBITA — binary constraint puzzle, with the exact number of planets for
 * every row and column. Empty cells must be filled with planets or comets.
 * Givens are removed incrementally only if the solution remains unique.
 */
const SIZE = 4;
const TOTAL = SIZE * SIZE;
const EMPTY = 0;
const PLANET = 1;
const COMET = 2;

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
function rowNumbers(cells) {
  const SIZE=Math.sqrt(cells.length);
  return Array.from({length: SIZE}, (_, row) =>
    cells.slice(row * SIZE, (row + 1) * SIZE).filter(v => v === PLANET).length);
}
function colNumbers(cells) {
  const SIZE=Math.sqrt(cells.length);
  return Array.from({length: SIZE}, (_, col) =>
    cells.filter((v, index) => v === PLANET && index % SIZE === col).length);
}

export function countSolutions(puzzle, limit = 2) {
  const { rows, cols, givens } = puzzle;
  const SIZE=rows.length;
  let count = 0;
  const colUsed = Array(SIZE).fill(0);
  // Enumerate the possible four-bit masks for each row.
  const rowMasks = rows.map((target, row) => {
    const masks = [];
    for (let mask = 0; mask < 1 << SIZE; mask++) {
      let planets = 0, valid = true;
      for (let col = 0; col < SIZE; col++) {
        const value = mask & (1 << col) ? PLANET : COMET;
        if (value === PLANET) planets++;
        if (givens[row * SIZE + col] && givens[row * SIZE + col] !== value) valid = false;
      }
      if (valid && planets === target) masks.push(mask);
    }
    return masks;
  });

  function dfs(row) {
    if (count >= limit) return;
    if (row === SIZE) {
      if (colUsed.every((used, col) => used === cols[col])) count++;
      return;
    }
    for (const mask of rowMasks[row]) {
      for (let col = 0; col < SIZE; col++) colUsed[col] += (mask >> col) & 1;
      const left = SIZE - row - 1;
      if (colUsed.every((used, col) => used <= cols[col] && used + left >= cols[col])) dfs(row + 1);
      for (let col = 0; col < SIZE; col++) colUsed[col] -= (mask >> col) & 1;
      if (count >= limit) return;
    }
  }
  dfs(0);
  return count;
}

export function generatePuzzle(seed = 1, difficulty = "normal") {
  const SIZE=["beginner","easy"].includes(difficulty)?3:["hard","expert"].includes(difficulty)?6:4, TOTAL=SIZE*SIZE;
  const target=difficulty==="beginner"?7:difficulty==="easy"?5:difficulty==="hard"?14:difficulty==="expert"?8:7;
  const rand = randomGenerator(seed ^ 0x53F31);
  // A bounded shuffle ensures a balanced board with no empty/full rows.
  let solution;
  for (let trial = 0; trial < 40; trial++) {
    solution = shuffle([
      ...Array(Math.floor(TOTAL/2)).fill(PLANET),
      ...Array(Math.ceil(TOTAL/2)).fill(COMET)
    ], rand);
    if ([...rowNumbers(solution), ...colNumbers(solution)].every(n => n > 0 && n < SIZE)) break;
  }
  const rows = rowNumbers(solution);
  const cols = colNumbers(solution);
  const givens = [...solution];
  // Use 7–9 given cells to keep the puzzle quick and accessible.
  let remaining = TOTAL;
  for (const index of shuffle(Array.from({length: TOTAL}, (_, i) => i), rand)) {
    if (remaining <= target) break;
    givens[index] = EMPTY;
    if (countSolutions({rows, cols, givens}) !== 1) givens[index] = solution[index];
    else remaining--;
  }
  return { rows, cols, givens, solution };
}

export function isSolved(cells, puzzle) {
  return cells.every((value, i) => value !== EMPTY && (!puzzle.givens[i] || value === puzzle.givens[i])) &&
    rowNumbers(cells).every((n, i) => n === puzzle.rows[i]) &&
    colNumbers(cells).every((n, i) => n === puzzle.cols[i]);
}


// Interfaccia a matita del quaderno. La logica sopra (generatore, contatore, validatore) è invariata.
// Pianeti con l'anello e comete con la scia disegnati a mano; i numeri a margine sono scritti a matita,
// cerchiati quando la linea torna, sottolineati in rosso quando non può più tornare.
const STYLE = `
.orp .orb-wrap{position:relative;width:min(100cqw,100cqh);aspect-ratio:1}
.orp .orb-wrap .sq{width:100%}
.orp .orb-clue{color:var(--ink);transform:none}
.orp .orb-clue.match{color:var(--ai)}
.orp .orb-clue.warning{color:var(--red)}
.orp .orb-clue:disabled,.orp .orbita-cell:disabled{cursor:default}
.orp .keys{--k:4}
.orp .orbita-select,.orp .orbita-reset{display:flex;flex-direction:column;gap:0;font:calc(16px*var(--note-k))/1 var(--f-note);color:var(--ink-soft);padding:4px 0 5px}
.orp .orbita-select[aria-pressed=true]{color:var(--ai)}
.orp .orb-ico{width:28px;height:28px;overflow:visible;flex:none}
.orp .orb-lab{position:relative}
.orp .orbita-reset{justify-content:center}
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
    const id = 'orclip' + (++clipN), cp = el('clipPath', { id }, g);
    el('path', { d: 'M' + poly.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z' }, cp);
    const fg = el('g', { 'clip-path': `url(#${id})` }, g);
    pen.hatch(poly, { angle: o.angle ?? -12, gap: 7 * sc, inset: -3 * sc }).split('M').filter(Boolean).forEach(d =>
      raw(fg, 'M' + d, { color, w: 8 * sc, opacity: (o.opacity ?? 1) * 0.5, cap: 'butt', blend: 'multiply' }));
  }
}
const lineW = s => Math.min(1.2, Math.max(.85, s / 60 * .8)) / Math.sqrt(material().pen.width / 1.3);

/** pianeta con anello inclinato; la parte posteriore dell'anello sparisce dietro il pianeta */
function drawPlanet(g, pen, cx, cy, s, o = {}) {
  const r = s * .19, color = o.color || 'var(--ink)', lw = lineW(s), tr = o.trace ? { dur: .3 } : undefined;
  const body = Array.from({ length: 16 }, (_, k) => [cx + Math.cos(k / 16 * Math.PI * 2) * r, cy + Math.sin(k / 16 * Math.PI * 2) * r]);
  fillPoly(g, body, pen, { color: o.fill || 'var(--a)', scale: s / 60, angle: -50 });
  ink(g, pen.circle(cx, cy, r, r, { passes: 1 }), { color, scale: lw, trace: tr });
  const rx = s * .36, ry = s * .095, tilt = -.38, runs = [];
  let cur = [];
  for (let k = 0; k <= 40; k++) {
    const t = k / 40 * Math.PI * 2, lx = Math.cos(t) * rx, ly = Math.sin(t) * ry;
    const x = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt), y = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
    const hidden = Math.sin(t) < 0 && Math.hypot(x - cx, y - cy) < r * 1.12;
    if (hidden) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push([x, y]);
  }
  if (cur.length > 1) runs.push(cur);
  if (runs.length > 1 && runs[0][0][0] === runs.at(-1).at(-1)[0]) runs[0] = runs.pop().concat(runs[0]);
  runs.forEach(run => ink(g, pen.curve(run, { passes: 1, per: 2, j: .3 }), { color, scale: lw * .9, trace: tr ? { delay: .15, dur: .25 } : undefined }));
}
/** cometa: stella a quattro punte con la scia di tre tratti */
function drawComet(g, pen, cx, cy, s, o = {}) {
  const color = o.color || 'var(--ink)', lw = lineW(s), tr = o.trace ? { dur: .25 } : undefined;
  const x0 = cx + s * .07, y0 = cy - s * .06, R = s * .2, ri = s * .065, pts = [];
  for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + k * Math.PI / 4, rr = k % 2 ? ri : R; pts.push([x0 + Math.cos(a) * rr, y0 + Math.sin(a) * rr]); }
  fillPoly(g, pts, pen, { color: o.fill || 'var(--a)', scale: s / 60, gap: 2.6 });
  const edges = [];
  for (let k = 0; k < 8; k++) edges.push(...pen.line(pts[k][0], pts[k][1], pts[(k + 1) % 8][0], pts[(k + 1) % 8][1], { passes: 1, j: .3 }));
  ink(g, edges, { color, scale: lw, trace: tr });
  [[-.1, .02, .26], [-.06, .09, .2], [.0, .12, .13]].forEach(([dx, dy, L], k) => {
    const sx = x0 + dx * s - s * .03, sy = y0 + dy * s + s * .03;
    ink(g, pen.line(sx, sy, sx - L * s * .75, sy + L * s * .75, { passes: 1 }), { color, scale: lw * .85, opacity: .75, trace: tr ? { delay: .2 + k * .05, dur: .15 } : undefined });
  });
}

function create(container, ctx) {
  css('orbita', STYLE);
  const puzzle = generatePuzzle(ctx.seed, ctx.difficulty);
  const SIZE = puzzle.rows.length, TOTAL = SIZE * SIZE, G = SIZE + 1;
  const cells = [...puzzle.givens];
  let brush = PLANET, moves = 0, errors = 0, finished = false;
  const p = paper(container, { cls: 'orp', category: 'logica', aspect: 1, note: 'Ogni casella è un pianeta o una cometa. I numeri a margine dicono quanti pianeti ha la riga o la colonna.' });

  // pulsanti dei simboli: l'ordine pianeta, cometa, gomma è quello dei valori 1, 2, 0
  const keys = h('div', 'keys', null, { role: 'group', 'aria-label': 'Seleziona il simbolo da piazzare' });
  const brushButtons = [[PLANET, 'pianeta'], [COMET, 'cometa'], [EMPTY, 'gomma']].map(([v, label]) => {
    const b = h('button', 'key orbita-select', null, { type: 'button', 'aria-label': label[0].toUpperCase() + label.slice(1) });
    b.dataset.value = v;
    const ico = el('svg', { class: 'orb-ico', viewBox: '0 0 40 40', 'aria-hidden': 'true' });
    b.append(ico, h('span', 'orb-lab', label));
    b.ico = ico; keys.append(b); return b;
  });
  const reset = h('button', 'key small orbita-reset', 'svuota', { type: 'button', 'aria-label': 'Svuota le caselle non fisse' });
  keys.append(reset);

  const wrap = h('div', 'orb-wrap'), sq = h('div', 'orbita-board');
  wrap.append(sq); p.board.append(wrap);
  const g = gridBoard(sq, G, 'orbita' + SIZE, { noLines: true, label: `Griglia ${SIZE} per ${SIZE} con indizi` });
  p.tools.append(keys);
  const gi = k => { const r = Math.floor(k / G) - 1, c = k % G - 1; return r < 0 || c < 0 ? -1 : r * SIZE + c; };
  const ki = i => (Math.floor(i / SIZE) + 1) * G + i % SIZE + 1;
  const buttons = [], rowLabels = [], colLabels = [];
  g.cells.forEach((b, k) => {
    const r = Math.floor(k / G) - 1, c = k % G - 1;
    if (r >= 0 && c >= 0) { b.classList.add('orbita-cell'); buttons.push(b); return; }
    b.classList.add('orb-clue'); b.disabled = true; b.setAttribute('tabindex', '-1');
    if (r < 0 && c < 0) { b.setAttribute('aria-label', 'I numeri contano i pianeti'); return; }
    const axis = r < 0 ? 'Colonna' : 'Riga', idx = r < 0 ? c : r, target = r < 0 ? puzzle.cols[c] : puzzle.rows[r];
    b.textContent = String(target);
    b.setAttribute('aria-label', `${axis} ${idx + 1}: ${target} pianeti`);
    (r < 0 ? colLabels : rowLabels)[idx] = b;
  });
  if (canDraw()) { // griglia di gioco a matita, i margini restano liberi per i numeri
    const pen = new Pen(material().pen, 'orbgrid' + SIZE), c = g.c, x0 = M + c, E = V - M;
    for (let k = 1; k < SIZE; k++) {
      ink(g.lines, pen.line(x0 + k * c, x0, x0 + k * c, E, { w: .75, passes: 1 }), { opacity: .6 });
      ink(g.lines, pen.line(x0, x0 + k * c, E, x0 + k * c, { w: .75, passes: 1 }), { opacity: .6 });
    }
    ink(g.lines, pen.rect(x0, x0, E - x0, E - x0, { w: 1.6 }));
    g.mark(0, (mg, pn) => drawPlanet(mg, pn, M + c * .5, M + c * .5, c * .62, { color: 'var(--ink-soft)', fill: 'var(--ink-soft)' }));
  }

  ctx.setHint?.(()=>{const i=cells.findIndex((v,i)=>!puzzle.givens[i]&&v!==puzzle.solution[i]);if(i<0)return false;place(i,puzzle.solution[i]);if(!finished)p.say(`Indizio: riga ${Math.floor(i/SIZE)+1}, colonna ${i%SIZE+1}.`);return true;});
  let dragTarget = null;
  function place(i, next) {
    if (finished || puzzle.givens[i] || next === cells[i]) return;
    cells[i] = next;
    moves++;
    if (next && next !== puzzle.solution[i]) errors++;
    if (isSolved(cells, puzzle)) finished = true;
    if (next && !finished) {
      const row = Math.floor(i / SIZE), col = i % SIZE;
      const rv = cells.slice(row * SIZE, (row + 1) * SIZE), cv = cells.filter((_, k) => k % SIZE === col);
      if (impossible(rv, puzzle.rows[row]) || impossible(cv, puzzle.cols[col])) ctx.feedback?.('wrong');
      else if (exact(rv, puzzle.rows[row]) || exact(cv, puzzle.cols[col])) ctx.feedback?.('correct');
    }
    render();
    if (finished) ctx.complete({ moves, errors });
  }
  // tocco: come il pulsante originale; trascinamento: dipinge lo stesso simbolo (o cancella quel simbolo)
  const off = pointerCells(sq, g, {
    down: k => {
      const i = gi(k); dragTarget = null;
      if (i < 0 || finished || puzzle.givens[i]) return;
      dragTarget = cells[i] === brush ? EMPTY : brush;
      place(i, dragTarget);
    },
    move: k => {
      const i = gi(k);
      if (i < 0 || dragTarget === null) return;
      if (dragTarget !== EMPTY || brush === EMPTY || cells[i] === brush) place(i, dragTarget);
    },
    up: () => { dragTarget = null; },
  });
  for (const btn of brushButtons) btn.addEventListener('click', () => { if (finished) return; brush = Number(btn.dataset.value); render(); });
  reset.addEventListener('click', () => {
    if (finished) return;
    for (let i = 0; i < TOTAL; i++) if (!puzzle.givens[i] && cells[i] !== EMPTY) { cells[i] = EMPTY; moves++; }
    render();
  });
  function onKey(e) {
    if (finished || e.altKey || e.metaKey || e.ctrlKey) return;
    const v = { 1: PLANET, p: PLANET, 2: COMET, c: COMET, 0: EMPTY, g: EMPTY }[e.key.toLowerCase?.() ?? e.key];
    if (v !== undefined) { e.preventDefault(); brush = v; render(); }
  }
  p.root.addEventListener('keydown', onKey);

  function impossible(values, target) {
    const planets = values.filter(v => v === PLANET).length, free = values.filter(v => v === EMPTY).length;
    return planets > target || planets + free < target;
  }
  function exact(values, target) { return values.every(v => v !== EMPTY) && values.filter(v => v === PLANET).length === target; }

  const drawn = [], keyDrawn = [];
  function drawClue(b, k, state) {
    if (drawn[k] === state) return; drawn[k] = state;
    g.mark(k, (mg, pen) => {
      const R = g.rect(k), cx = R.x + R.s / 2, cy = R.y + R.s / 2;
      if (state === 'm') ink(mg, pen.circle(cx, cy, R.s * .3, R.s * .3, { passes: 1 }), { color: 'var(--ai)', scale: 1.2, trace: { dur: .3 } });
      else if (state === 'w') ink(mg, pen.curve([[cx - R.s * .22, cy + R.s * .3], [cx - R.s * .08, cy + R.s * .24], [cx + R.s * .05, cy + R.s * .32], [cx + R.s * .2, cy + R.s * .25]], { passes: 1 }), { color: 'var(--red)', scale: 1.2 });
    });
  }
  function render() {
    brushButtons.forEach((btn, k) => {
      const active = Number(btn.dataset.value) === brush;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
      btn.disabled = finished;
      if (keyDrawn[k] !== active) { keyDrawn[k] = active; later(() => boxButton(btn, 'orbkey' + k, active ? { color: 'var(--ai)', w: 1.5, opacity: 1 } : {})); }
    });
    reset.disabled = finished;
    const rowValues = Array.from({ length: SIZE }, (_, i) => cells.slice(i * SIZE, (i + 1) * SIZE));
    const colValues = Array.from({ length: SIZE }, (_, i) => cells.filter((_, n) => n % SIZE === i));
    const badRows = rowValues.map((values, i) => impossible(values, puzzle.rows[i]));
    const badCols = colValues.map((values, i) => impossible(values, puzzle.cols[i]));
    for (let i = 0; i < SIZE; i++) {
      for (const [lab, vals, bad, target, k] of [[rowLabels[i], rowValues[i], badRows[i], puzzle.rows[i], (i + 1) * G], [colLabels[i], colValues[i], badCols[i], puzzle.cols[i], i + 1]]) {
        const ok = exact(vals, target);
        lab.classList.toggle('match', ok); lab.classList.toggle('warning', bad);
        drawClue(lab, k, bad ? 'w' : ok ? 'm' : '');
      }
    }
    for (let i = 0; i < TOTAL; i++) {
      const row = Math.floor(i / SIZE), col = i % SIZE, btn = buttons[i], value = cells[i], fixed = Boolean(puzzle.givens[i]);
      btn.classList.toggle('planet', value === PLANET);
      btn.classList.toggle('comet', value === COMET);
      btn.classList.toggle('fixed', fixed);
      btn.classList.toggle('conflict', badRows[row] || badCols[col]);
      btn.disabled = finished || fixed;
      btn.setAttribute('aria-label', `Riga ${row + 1}, colonna ${col + 1}: ${value === PLANET ? 'pianeta' : value === COMET ? 'cometa' : 'vuota'}${fixed ? ', fissa' : ''}`);
      const k = ki(i), key = 'c' + value;
      if (drawn[k] === key) continue;
      const first = drawn[k] === undefined; drawn[k] = key;
      g.mark(k, (mg, pen) => {
        const R = g.rect(k), [cx, cy] = g.center(k);
        if (fixed) raw(mg, pen.hatch([[R.x + 3, R.y + 3], [R.x + R.s - 3, R.y + 3], [R.x + R.s - 3, R.y + R.s - 3], [R.x + 3, R.y + R.s - 3]], { gap: 6, angle: 45, inset: 2 }), { color: 'var(--ink-soft)', w: .8, opacity: .22 });
        const o = { color: fixed ? 'var(--ink)' : 'var(--ai)', fill: fixed ? 'var(--ink-soft)' : 'var(--a)', trace: !first };
        if (value === PLANET) drawPlanet(mg, pen, cx, cy, R.s, o);
        else if (value === COMET) drawComet(mg, pen, cx, cy, R.s, o);
      });
    }
    const remaining = cells.filter(v => v === EMPTY).length;
    const conflict = badRows.some(Boolean) || badCols.some(Boolean);
    p.root.classList.toggle('is-solved', finished);
    p.say(finished ? 'Hai riportato ordine nel cosmo!' : conflict ? 'Un numero a margine non può più tornare.' : `${remaining} da completare · ${moves} ${moves === 1 ? 'mossa' : 'mosse'}`, conflict && !finished);
  }
  later(() => {
    brushButtons.forEach(b => {
      const v = Number(b.dataset.value), pen = new Pen(material().pen, 'orbico' + v);
      if (v === PLANET) drawPlanet(b.ico, pen, 20, 21, 64, { color: 'var(--ai)' });
      else if (v === COMET) drawComet(b.ico, pen, 18, 22, 62, { color: 'var(--ai)' });
      else { // gomma: un pezzetto di gomma inclinato
        const q = [[9, 25], [24, 10], [33, 18], [18, 33]];
        raw(b.ico, pen.hatch([[9, 25], [15, 19], [24, 27], [18, 33]], { gap: 2.4, angle: 30, zigzag: true }), { color: 'var(--ink-soft)', w: .9, opacity: .7 });
        ink(b.ico, [...pen.line(...q[0], ...q[1], { passes: 1 }), ...pen.line(...q[1], ...q[2], { passes: 1 }), ...pen.line(...q[2], ...q[3], { passes: 1 }), ...pen.line(...q[3], ...q[0], { passes: 1 }), ...pen.line(15, 19, 24, 27, { passes: 1 })], { color: 'var(--ink-soft)' });
      }
    });
    boxButton(reset, 'orbreset', { opacity: .35 });
  });
  render();
  return () => { off(); p.root.removeEventListener?.('keydown', onKey); p.destroy(); };
}

export const game = {
  id: 'orbita',
  title: 'Orbita',
  subtitle: 'Sistemazione cosmica',
  description: 'Conta i pianeti nelle righe e nelle colonne.',
  icon: '●',
  accent: '#7775bb',
  create
};
