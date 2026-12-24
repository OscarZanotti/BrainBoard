import { paper, gridBoard, pointerCells, wordButton, css, h, ink, raw, el, Pen, material, canDraw } from '../ui/kit.js';
/*
 * ECLISSI — griglia di soli (1) e lune (2): stesso numero in ogni riga e colonna, mai tre uguali di fila.
 * Fra due caselle, «=» vuol dire uguali e «×» diverse. La soluzione è sempre una sola.
 */
const LEVEL = { beginner: [4, 5, 2], easy: [6, 14, 4], normal: [6, 9, 6], hard: [6, 5, 8], expert: [8, 12, 10] }; // lato, caselle date, segni

function rng(seed) {
  let s = Number(seed) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), s | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const LINES = {};
/** tutte le righe valide di lato N */
function validLines(N) {
  return LINES[N] ||= Array.from({ length: 2 ** N }, (_, m) => Array.from({ length: N }, (_, i) => (m >> i & 1) + 1))
    .filter(l => l.filter(v => v === 1).length === N / 2 && l.every((v, i) => i < 2 || v !== l[i - 1] || v !== l[i - 2]));
}
/** soluzioni di una griglia (0 = vuota) con i segni [{a,b,same}]; order decide da quale riga valida si comincia */
export function solve(cells, signs, limit = 2, order = null) {
  const N = Math.sqrt(cells.length), lines = order || validLines(N), out = [], g = [], count = Array(N).fill(0);
  const inRow = Array.from({ length: N }, () => []), down = Array.from({ length: N }, () => []);
  for (const s of signs) (s.b === s.a + 1 ? inRow[Math.floor(s.a / N)] : down[Math.floor(s.b / N)]).push({ a: s.a % N, b: s.b % N, same: s.same });
  const options = inRow.map((row, r) => lines.filter(l => l.every((v, c) => !cells[r * N + c] || cells[r * N + c] === v) && row.every(s => (l[s.a] === l[s.b]) === s.same)));
  (function dfs(r) {
    if (r === N) { out.push(g.flat()); return; }
    for (const l of options[r]) {
      if (out.length >= limit) return;
      let ok = down[r].every(s => (g[r - 1][s.a] === l[s.b]) === s.same);
      for (let c = 0; ok && c < N; c++) {
        const suns = count[c] + (l[c] === 1 ? 1 : 0);
        if (suns > N / 2 || r + 1 - suns > N / 2 || (r > 1 && g[r - 1][c] === l[c] && g[r - 2][c] === l[c])) ok = false;
      }
      if (!ok) continue;
      g[r] = l; l.forEach((v, c) => { if (v === 1) count[c]++; });
      dfs(r + 1);
      l.forEach((v, c) => { if (v === 1) count[c]--; }); g.length = r;
    }
  })(0);
  return out;
}
export const countSolutions = (p, limit = 2) => solve(p.givens, p.signs, limit).length;
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, target, nSigns] = LEVEL[difficulty] || LEVEL.normal, r = rng(seed);
  const solution = solve(Array(N * N).fill(0), [], 1, shuffle(validLines(N), r))[0];
  const pairs = [];
  for (let i = 0; i < N * N; i++) { if (i % N < N - 1) pairs.push([i, i + 1]); if (i + N < N * N) pairs.push([i, i + N]); }
  const signs = shuffle(pairs, r).slice(0, nSigns).map(([a, b]) => ({ a, b, same: solution[a] === solution[b] }));
  const givens = [...solution];
  let left = N * N;
  for (const i of shuffle(givens.map((_, k) => k), r)) {
    if (left <= target) break;
    const v = givens[i]; givens[i] = 0;
    if (solve(givens, signs, 2).length === 1) left--; else givens[i] = v;
  }
  return { size: N, givens, signs, solution };
}
/** caselle che violano una regola nello stato attuale */
export function conflicts(cells, signs) {
  const N = Math.sqrt(cells.length), bad = new Set();
  for (let k = 0; k < N; k++) for (const line of [Array.from({ length: N }, (_, c) => k * N + c), Array.from({ length: N }, (_, r) => r * N + k)]) {
    for (const v of [1, 2]) { const same = line.filter(i => cells[i] === v); if (same.length > N / 2) same.forEach(i => bad.add(i)); }
    for (let j = 2; j < N; j++) if (cells[line[j]] && cells[line[j]] === cells[line[j - 1]] && cells[line[j]] === cells[line[j - 2]]) [0, 1, 2].forEach(d => bad.add(line[j - d]));
  }
  for (const s of signs) if (cells[s.a] && cells[s.b] && (cells[s.a] === cells[s.b]) !== s.same) { bad.add(s.a); bad.add(s.b); }
  return bad;
}
export const isSolved = (cells, p) => cells.every(Boolean) && !conflicts(cells, p.signs).size;

const STYLE = `
.ecl .ec-cell{transform:none}
.ecl .ec-cell.is-given{background:#f1ead614}
.ecl .ec-cell:disabled{cursor:default}
`;
export function drawSun(g, pen, x, y, s, color, trace) {
  const T = trace ? { dur: .14, stagger: .01 } : undefined;
  raw(g, pen.scribble(x, y, s * .13, s * .13, { loops: 5 }), { color, w: 1.5, opacity: .8 });
  const rays = pen.circle(x, y, s * .19, s * .19, { passes: 1, w: .9 });
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; rays.push(...pen.line(x + Math.cos(a) * s * .26, y + Math.sin(a) * s * .26, x + Math.cos(a) * s * .36, y + Math.sin(a) * s * .36, { passes: 1, w: .9, j: .3 })); }
  ink(g, rays, { color, trace: T });
}
export function drawMoon(g, pen, x, y, s, color, trace) {
  const pts = [[.12, -.32], [-.16, -.26], [-.31, 0], [-.16, .26], [.12, .32], [-.02, .16], [-.06, 0], [-.02, -.16]].map(([a, b]) => [x + (a + .06) * s, y + b * s]);
  raw(g, pen.hatch(pts, { gap: Math.max(1.8, s * .065), zigzag: true, angle: 25, inset: .3 }), { color, w: 1.1, opacity: .85 });
  ink(g, pen.curve(pts, { closed: true, passes: 1, per: 4, j: .3, w: .9 }), { color, trace: trace ? { dur: .16 } : undefined });
}

export const game = {
  id: 'eclissi', title: 'Eclissi', subtitle: 'Sole o luna?',
  description: 'Riempi la griglia di soli e lune: stesso numero in ogni riga e colonna, mai tre uguali di fila.',
  icon: '☾', accent: '#5b7fae', category: 'logica',
  create(container, ctx) {
    css('eclissi', STYLE);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size, cells = [...P.givens];
    let moves = 0, errors = 0, done = false, open = null;
    const p = paper(container, { cls: 'ecl', category: 'logica', note: `In ogni riga e colonna ${N / 2} soli e ${N / 2} lune, mai tre uguali di fila. Il segno = vuol dire uguali, × diversi. Tocca per cambiare: sole, luna, vuoto.` });
    const sq = h('div', 'ec-board'); p.board.append(sq);
    const g = gridBoard(sq, N, 'eclissi' + N, { cellClass: 'ec-cell', label: `Griglia ${N} per ${N}` });
    if (canDraw()) {
      const pen = new Pen(material().pen, 'segni');
      for (const s of P.signs) {
        const [x1, y1] = g.center(s.a), [x2, y2] = g.center(s.b), x = (x1 + x2) / 2, y = (y1 + y2) / 2, k = g.c * .1;
        el('circle', { cx: x, cy: y, r: g.c * .16, fill: 'var(--paper)' }, g.over);
        ink(g.over, s.same ? [...pen.line(x - k, y - k * .55, x + k, y - k * .55, { passes: 1, j: .2 }), ...pen.line(x - k, y + k * .55, x + k, y + k * .55, { passes: 1, j: .2 })] : pen.cross(x, y, k * .85), { color: 'var(--ai)' });
      }
    }
    const signText = i => P.signs.filter(s => s.a === i || s.b === i).map(s => { const o = s.a === i ? s.b : s.a; return `, ${s.same ? 'uguale' : 'diversa'} da riga ${Math.floor(o / N) + 1} colonna ${o % N + 1}`; }).join('');
    const tools = h('div', 'row-words'), reset = wordButton('svuota', 'ecreset', { cls: 'small ec-reset' });
    tools.append(reset); p.tools.append(tools);
    reset.addEventListener('click', () => { if (done) return; settle(-1); if (cells.some((v, i) => v !== P.givens[i])) moves++; P.givens.forEach((v, i) => { cells[i] = v; }); render(); });

    const drawn = [];
    function render(msg) {
      const bad = conflicts(cells, P.signs);
      g.cells.forEach((b, i) => {
        const v = cells[i], given = !!P.givens[i], x = bad.has(i), key = v + (x ? 'x' : '');
        b.disabled = done || given;
        if (drawn[i] === key) return;
        const fresh = drawn[i] !== undefined; drawn[i] = key;
        b.classList.toggle('is-given', given);
        b.setAttribute('aria-label', `Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: ${['vuota', 'sole', 'luna'][v]}${given ? ', fissa' : ''}${x ? ', contro le regole' : ''}${signText(i)}`);
        g.mark(i, (mg, pen) => {
          if (!v) return; const [cx, cy] = g.center(i), s = g.c * .95;
          (v === 1 ? drawSun : drawMoon)(mg, pen, cx, cy, s, x ? 'var(--red)' : v === 1 ? '#ffd98c' : '#b4d8ff', fresh);
          if (x) ink(mg, pen.line(cx - s * .3, cy + s * .42, cx + s * .3, cy + s * .42, { passes: 1, w: 1.2 }), { color: 'var(--red)' });
        });
      });
      const empty = cells.filter(v => !v).length;
      p.say(msg || (done ? 'Eclissi completata!' : bad.size ? 'Qui c’è qualcosa contro le regole.' : `${empty} caselle da riempire`), !done && !msg && bad.size > 0);
    }
    // la mossa si conta quando si lascia la casella: per arrivare alla luna si passa dal sole, e non è un errore
    function settle(next) {
      if (!open || open.i === next) return;
      const { i, from } = open; open = null;
      if (cells[i] === from) return;
      moves++;
      if (cells[i] && conflicts(cells, P.signs).has(i)) { errors++; ctx.feedback?.('wrong'); }
    }
    function win() { if (!isSolved(cells, P)) return false; settle(-1); done = true; render(); ctx.complete({ moves, errors }); return true; }
    const off = pointerCells(sq, g, { down(i) {
      if (done) return; settle(i);
      if (P.givens[i]) { p.say('Questa casella è fissa.'); return; }
      open ||= { i, from: cells[i] }; cells[i] = (cells[i] + 1) % 3;
      if (!win()) render();
    } });
    ctx.setHint?.(() => {
      let i = cells.findIndex((v, k) => v && v !== P.solution[k]); if (i < 0) i = cells.findIndex(v => !v); if (i < 0) return false;
      settle(-1); open = null; cells[i] = P.solution[i]; moves++;
      if (!win()) render(`Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: ${P.solution[i] === 1 ? 'sole' : 'luna'}.`); return true;
    });
    render();
    return () => { off(); p.destroy(); };
  },
};
