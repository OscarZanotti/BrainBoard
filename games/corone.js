import { paper, gridBoard, pointerCells, wordButton, css, h, ink, raw, Pen, material, canDraw } from '../ui/kit.js';
/*
 * CORONE — una corona per riga, per colonna e per zona; due corone non si toccano, nemmeno in diagonale.
 * Il generatore piazza le corone, fa crescere le zone attorno a loro e poi ritocca i confini finché
 * la soluzione è una sola: si arriva sempre in fondo ragionando, senza tirare a indovinare.
 */
const SIZES = { beginner: 5, easy: 6, normal: 7, hard: 8, expert: 9 };

function rng(seed) {
  let s = Number(seed) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), s | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const around = (i, N) => { const r = Math.floor(i / N), c = i % N, out = []; if (r) out.push(i - N); if (r < N - 1) out.push(i + N); if (c) out.push(i - 1); if (c < N - 1) out.push(i + 1); return out; };

/** soluzioni (al massimo limit) come elenchi di colonne, una per riga */
export function findSolutions(zones, limit = 2) {
  const N = Math.sqrt(zones.length), out = [], cols = [];
  (function dfs(r, usedC, usedZ) {
    if (r === N) { out.push([...cols]); return; }
    for (let c = 0; c < N && out.length < limit; c++) {
      const z = zones[r * N + c];
      if (usedC >> c & 1 || usedZ >> z & 1 || (r && Math.abs(cols[r - 1] - c) < 2)) continue;
      cols[r] = c; dfs(r + 1, usedC | 1 << c, usedZ | 1 << z);
    }
    cols.length = r;
  })(0, 0, 0);
  return out;
}
export const countSolutions = (zones, limit = 2) => findSolutions(zones, limit).length;

function placeCrowns(N, r) {
  const cols = [];
  const go = row => {
    if (row === N) return true;
    for (const c of shuffle(Array.from({ length: N }, (_, i) => i), r)) {
      if (cols.slice(0, row).includes(c) || (row && Math.abs(cols[row - 1] - c) < 2)) continue;
      cols[row] = c; if (go(row + 1)) return true;
    }
    cols.length = row; return false;
  };
  go(0); return cols;
}
/** la zona z resta un pezzo unico anche senza la casella i? */
function connectedWithout(zones, i, N) {
  const z = zones[i], cells = zones.flatMap((v, k) => v === z && k !== i ? [k] : []);
  if (!cells.length) return false;
  const seen = new Set([cells[0]]), stack = [cells[0]];
  while (stack.length) for (const n of around(stack.pop(), N)) if (n !== i && zones[n] === z && !seen.has(n)) { seen.add(n); stack.push(n); }
  return seen.size === cells.length;
}
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const N = SIZES[difficulty] || 7, r = rng(seed);
  for (;;) {
    const cols = placeCrowns(N, r), solution = cols.map((c, row) => row * N + c), zones = Array(N * N).fill(-1);
    solution.forEach((i, z) => { zones[i] = z; });
    let left = N * N - N;
    while (left) { // le zone crescono di una casella alla volta, a turno casuale
      const i = Math.floor(r() * N * N); if (zones[i] < 0) continue;
      const free = around(i, N).filter(k => zones[k] < 0); if (!free.length) continue;
      zones[free[Math.floor(r() * free.length)]] = zones[i]; left--;
    }
    // finché esiste un'altra soluzione, una sua casella passa alla zona accanto: quella soluzione sparisce
    for (let step = 0; step < 120; step++) {
      const other = findSolutions(zones, 2).find(s => s.some((c, row) => c !== cols[row]));
      if (!other) return { size: N, zones, solution };
      const moves = [];
      other.forEach((c, row) => { const i = row * N + c; if (c !== cols[row] && connectedWithout(zones, i, N)) for (const k of around(i, N)) if (zones[k] !== zones[i]) moves.push([i, zones[k]]); });
      if (!moves.length) break;
      const [i, z] = moves[Math.floor(r() * moves.length)]; zones[i] = z;
    }
  }
}
/** caselle con una corona in conflitto */
export function conflicts(crowns, zones) {
  const N = Math.sqrt(zones.length), bad = new Set(), list = [...crowns];
  for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
    const i = list[a], j = list[b], dr = Math.abs(Math.floor(i / N) - Math.floor(j / N)), dc = Math.abs(i % N - j % N);
    if (!dr || !dc || (dr < 2 && dc < 2) || zones[i] === zones[j]) { bad.add(i); bad.add(j); }
  }
  return bad;
}
export const isSolved = (crowns, zones) => crowns.size === Math.sqrt(zones.length) && !conflicts(crowns, zones).size;

const TINTS = ['#9dc7f2', '#f3cc81', '#91d9ba', '#efacbd', '#c9b0ee', '#f1ead6', '#e58f6d', '#6fb7b7', '#a9b46a'];
const STYLE = `
.crp .cr-cell{transform:none;background:color-mix(in srgb,var(--z) 54%,transparent)}
.crp .cr-cell[data-look="1"]{background:color-mix(in srgb,var(--z) 36%,transparent)}
.crp .cr-cell:disabled{cursor:default}
`;
/** corona a gesso centrata in (x, y) */
export function drawCrown(g, pen, x, y, s, color, trace) {
  const P = (a, b) => [x + a * s, y + b * s], base = [P(-.3, .24), P(-.34, -.18), P(-.14, .03), P(0, -.28), P(.14, .03), P(.34, -.18), P(.3, .24)];
  raw(g, pen.hatch(base, { gap: Math.max(1.8, s * .07), zigzag: true, angle: -30, inset: .4 }), { color, w: 1.1, opacity: .85 });
  const lines = []; for (let k = 0; k < base.length; k++) lines.push(...pen.line(...base[k], ...base[(k + 1) % base.length], { passes: 1, j: .4, w: .85 }));
  ink(g, lines, { color, trace: trace ? { dur: .14, stagger: .015 } : undefined });
}

export const game = {
  id: 'corone', title: 'Corone', subtitle: 'Una per colore',
  description: 'Metti una corona in ogni riga, colonna e zona colorata, senza che due corone si tocchino.',
  icon: '♛', accent: '#b98a2e', category: 'logica',
  create(container, ctx) {
    css('corone', STYLE);
    const { size: N, zones, solution } = generatePuzzle(ctx.seed, ctx.difficulty);
    const crowns = new Set(), marks = new Set(), at = i => crowns.has(i) ? 2 : marks.has(i) ? 1 : 0;
    let moves = 0, errors = 0, done = false, open = null; // open: casella che si sta ancora decidendo
    const p = paper(container, { cls: 'crp', category: 'logica', note: `Una corona per riga, per colonna e per colore. Mai due corone vicine, nemmeno in diagonale. Un tocco ×, due tocchi corona; trascina per più ×.` });
    const sq = h('div', 'cr-board'); p.board.append(sq);
    const g = gridBoard(sq, N, 'corone' + N, { cellClass: 'cr-cell', label: `Griglia ${N} per ${N}` });
    g.cells.forEach((b, i) => { b.style.setProperty('--z', TINTS[zones[i]]); b.dataset.look = String(zones[i] % 2); });
    if (canDraw()) { // confini spessi fra le zone: si distinguono anche senza il colore
      const pen = new Pen(material().pen, 'confini');
      for (let i = 0; i < N * N; i++) {
        const { x, y, s } = g.rect(i);
        if (i % N < N - 1 && zones[i] !== zones[i + 1]) ink(g.lines, pen.line(x + s, y, x + s, y + s, { passes: 1, w: 1.55, j: .4 }));
        if (i + N < N * N && zones[i] !== zones[i + N]) ink(g.lines, pen.line(x, y + s, x + s, y + s, { passes: 1, w: 1.55, j: .4 }));
      }
    }
    const tools = h('div', 'row-words'), reset = wordButton('svuota', 'crreset', { cls: 'small cr-reset' });
    tools.append(reset); p.tools.append(tools);
    reset.addEventListener('click', () => { if (done) return; settle(-1); if (crowns.size + marks.size) moves++; crowns.clear(); marks.clear(); render(); });

    const drawn = [];
    function render(msg) {
      const bad = conflicts(crowns, zones);
      g.cells.forEach((b, i) => {
        const v = at(i), key = v + (bad.has(i) ? 'x' : '') + (done ? 'd' : '');
        b.disabled = done;
        if (drawn[i] === key) return;
        const fresh = drawn[i] !== undefined; drawn[i] = key;
        b.classList.toggle('is-crown', v === 2); b.classList.toggle('is-mark', v === 1);
        b.setAttribute('aria-label', `Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}, zona ${zones[i] + 1}: ${['libera', 'segnata vuota', 'corona'][v]}${bad.has(i) ? ', in conflitto' : ''}`);
        g.mark(i, (mg, pen) => {
          const [x, y] = g.center(i);
          if (v === 1) ink(mg, pen.cross(x, y, g.c * .13), { color: 'var(--ink)', opacity: .7 });
          if (v === 2) { drawCrown(mg, pen, x, y, g.c * .92, bad.has(i) ? 'var(--red)' : 'var(--ink)', fresh); if (bad.has(i)) ink(mg, pen.line(x - g.c * .3, y + g.c * .38, x + g.c * .3, y + g.c * .38, { passes: 2, w: 1.3 }), { color: 'var(--red)' }); }
        });
      });
      p.say(msg || (done ? 'Tutte le corone al loro posto!' : bad.size ? 'Due corone si danno fastidio.' : `${crowns.size} di ${N} corone`), !done && !msg && bad.size > 0);
    }
    // una mossa si conta quando si passa a un'altra casella: passare dalla × per arrivare alla corona non è uno sbaglio
    function settle(next) {
      if (!open || open.i === next) return;
      const { i, from } = open; open = null;
      if (at(i) === from) return;
      moves++;
      if (crowns.has(i) && conflicts(crowns, zones).has(i)) { errors++; ctx.feedback?.('wrong'); }
    }
    function win() { if (!isSolved(crowns, zones)) return false; settle(-1); done = true; marks.clear(); render(); ctx.complete({ moves: Math.max(moves, N), errors }); return true; }
    let paint = false;
    const off = pointerCells(sq, g, {
      down(i) {
        if (done) return; settle(i); open ||= { i, from: at(i) }; paint = at(i) === 0;
        if (crowns.has(i)) crowns.delete(i); else if (marks.has(i)) { marks.delete(i); crowns.add(i); } else marks.add(i);
        if (!win()) render();
      },
      move(i) { if (done || !paint || at(i)) return; settle(i); marks.add(i); moves++; render(); },
    });
    ctx.setHint?.(() => {
      const wrong = [...crowns].find(i => !solution.includes(i));
      if (wrong !== undefined) { crowns.delete(wrong); marks.add(wrong); open = null; render(`La corona in riga ${Math.floor(wrong / N) + 1} non va lì: l'ho tolta.`); return true; }
      const i = solution.find(k => !crowns.has(k)); if (i === undefined) return false;
      settle(-1); marks.delete(i); crowns.add(i); moves++; if (!win()) render(`Una corona va in riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}.`); return true;
    });
    render();
    return () => { off(); p.destroy(); };
  },
};
