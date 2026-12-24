import { paper, gridBoard, pointerCells, wordButton, css, h, ink, raw, Pen, material, canDraw } from '../ui/kit.js';
/*
 * RIQUADRI — dividi la griglia in rettangoli: ognuno contiene un solo numero, uguale alle caselle che occupa.
 * La griglia nasce da una divisione casuale; si tiene solo se la soluzione è una sola.
 */
const LEVEL = { beginner: [4, 4], easy: [5, 6], normal: [6, 8], hard: [7, 9], expert: [8, 12] }; // lato, area massima

function rng(seed) {
  let s = Number(seed) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), s | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
export const rectCells = ({ r, c, h: H, w: W }, N) => Array.from({ length: H * W }, (_, k) => (r + Math.floor(k / W)) * N + c + k % W);
/** rettangolo fra due caselle opposte */
export function rectBetween(a, b, N) {
  const r1 = Math.floor(a / N), c1 = a % N, r2 = Math.floor(b / N), c2 = b % N;
  return { r: Math.min(r1, r2), c: Math.min(c1, c2), h: Math.abs(r1 - r2) + 1, w: Math.abs(c1 - c2) + 1 };
}
export function countSolutions({ size: N, clues }, limit = 2) {
  const byCell = Array.from({ length: N * N }, () => []); // rettangoli possibili, per casella in alto a sinistra
  clues.forEach((area, i) => {
    if (!area) return;
    const R = Math.floor(i / N), C = i % N;
    for (let H = 1; H <= N; H++) if (area % H === 0 && area / H <= N) {
      const W = area / H;
      for (let r = Math.max(0, R - H + 1); r <= Math.min(R, N - H); r++) for (let c = Math.max(0, C - W + 1); c <= Math.min(C, N - W); c++) {
        const cells = rectCells({ r, c, h: H, w: W }, N);
        if (cells.every(k => k === i || !clues[k])) byCell[cells[0]].push(cells);
      }
    }
  });
  const used = new Uint8Array(N * N); let n = 0;
  (function dfs(i) {
    while (i < N * N && used[i]) i++;
    if (i === N * N) { n++; return; }
    for (const cells of byCell[i]) {
      if (n >= limit) return;
      if (cells.some(k => used[k])) continue;
      for (const k of cells) used[k] = 1;
      dfs(i + 1);
      for (const k of cells) used[k] = 0;
    }
  })(0);
  return n;
}
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, max] = LEVEL[difficulty] || LEVEL.normal, r = rng(seed);
  for (;;) {
    const used = new Uint8Array(N * N), rects = []; let ok = true;
    for (let i = 0; ok && i < N * N; i++) {
      if (used[i]) continue;
      const R = Math.floor(i / N), C = i % N, fit = [];
      for (let H = 1; R + H <= N; H++) for (let W = 1; C + W <= N; W++) {
        if (H * W < 2 || H * W > max) continue;
        const q = { r: R, c: C, h: H, w: W }; if (rectCells(q, N).every(k => !used[k])) fit.push(q);
      }
      if (!fit.length) { ok = false; break; }
      const q = fit[Math.floor(r() * fit.length)]; rects.push(q); rectCells(q, N).forEach(k => { used[k] = 1; });
    }
    if (!ok) continue;
    const clues = Array(N * N).fill(0);
    for (const q of rects) { const cells = rectCells(q, N); clues[cells[Math.floor(r() * cells.length)]] = cells.length; }
    const puzzle = { size: N, clues, solution: rects };
    if (countSolutions(puzzle) === 1) return puzzle;
  }
}
export const isValid = (q, p) => { const n = rectCells(q, p.size).map(k => p.clues[k]).filter(Boolean); return n.length === 1 && n[0] === q.h * q.w; };
export const isSolved = (rects, p) => rects.every(q => isValid(q, p)) && new Set(rects.flatMap(q => rectCells(q, p.size))).size === p.size * p.size && rects.reduce((s, q) => s + q.h * q.w, 0) === p.size * p.size;

const TINTS = ['#91d9ba', '#9dc7f2', '#f3cc81', '#efacbd', '#c9b0ee', '#e58f6d', '#6fb7b7'];
const STYLE = `
.rqp .rq-cell{transform:none;color:var(--ink);font-size:calc(min(100cqw,100cqh)/var(--cols)*.56*var(--num-k))}
.rqp .rq-cell.in{background:color-mix(in srgb,var(--z) 30%,transparent)}
.rqp .rq-cell.bad{background:repeating-linear-gradient(45deg,#f6a0a133 0 3px,transparent 3px 8px);color:var(--ink)}
.rqp .rq-cell.now{background:#f1ead63b}
.rqp .rq-cell:disabled{cursor:default}
`;
export const game = {
  id: 'riquadri', title: 'Riquadri', subtitle: 'Dividi la lavagna',
  description: 'Copri la lavagna di rettangoli: ognuno contiene un solo numero, che dice quante caselle occupa.',
  icon: '▣', accent: '#3f8f73', category: 'visuale',
  create(container, ctx) {
    css('riquadri', STYLE);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size;
    let rects = [], moves = 0, errors = 0, done = false, start = -1, corner = -1, drag = null, tint = 0;
    const p = paper(container, { cls: 'rqp', category: 'visuale', note: 'Trascina (o tocca due angoli) per disegnare rettangoli. Ognuno contiene un solo numero: le caselle che occupa. Un tocco lo toglie.' });
    const sq = h('div', 'rq-board'); p.board.append(sq);
    const g = gridBoard(sq, N, 'riquadri' + N, { cellClass: 'rq-cell', label: `Griglia ${N} per ${N}` });
    g.cells.forEach((b, i) => { if (P.clues[i]) b.textContent = String(P.clues[i]); });
    const tools = h('div', 'row-words'), undo = wordButton('annulla', 'rqundo', { cls: 'small rq-undo' }), reset = wordButton('svuota', 'rqreset', { cls: 'small rq-reset' });
    tools.append(undo, reset); p.tools.append(tools);
    undo.addEventListener('click', () => { if (done || !rects.length) return; rects.pop(); moves++; corner = -1; render(); });
    reset.addEventListener('click', () => { if (done || !rects.length) return; rects = []; moves++; corner = -1; render(); });

    function render(msg, warn) {
      const owner = Array(N * N).fill(null), now = new Set(drag ? rectCells(drag, N) : corner >= 0 ? [corner] : []);
      for (const q of rects) for (const k of rectCells(q, N)) owner[k] = q;
      g.cells.forEach((b, i) => {
        const q = owner[i], ok = q && isValid(q, P);
        b.className = 'cell rq-cell' + (q ? ok ? ' in' : ' bad' : '') + (now.has(i) ? ' now' : '');
        if (q) b.style.setProperty('--z', TINTS[q.tint % TINTS.length]);
        b.disabled = done;
        b.setAttribute('aria-label', `Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}${P.clues[i] ? ', numero ' + P.clues[i] : ''}${q ? `, in un rettangolo ${q.h} per ${q.w}${ok ? '' : ' sbagliato'}` : ', libera'}${i === corner ? ', primo angolo' : ''}`);
      });
      if (canDraw() && !drag) {
        g.marks.replaceChildren();
        for (const q of rects) {
          const pen = new Pen(material().pen, `rq${q.r}-${q.c}-${q.h}-${q.w}`), a = g.rect(q.r * N + q.c), z = g.c * .07, ok = isValid(q, P);
          ink(g.marks, pen.rect(a.x + z, a.y + z, q.w * g.c - 2 * z, q.h * g.c - 2 * z, { passes: 1, w: 1.25 }), { color: ok ? TINTS[q.tint % TINTS.length] : 'var(--red)' });
        }
      }
      const covered = owner.filter(Boolean).length;
      p.say(msg || (done ? 'Lavagna divisa alla perfezione!' : drag ? `${drag.h} × ${drag.w} = ${drag.h * drag.w} caselle` : corner >= 0 ? 'Ora tocca l’angolo opposto.' : `${N * N - covered} caselle da coprire`), !!warn);
    }
    function add(q) {
      moves++; corner = -1; drag = null;
      const mine = new Set(rectCells(q, N));
      rects = rects.filter(o => !rectCells(o, N).some(k => mine.has(k)));
      rects.push({ ...q, tint: tint++ });
      if (isSolved(rects, P)) { done = true; render(); ctx.complete({ moves, errors }); return; }
      if (isValid(q, P)) { ctx.feedback?.('correct'); render(); return; }
      errors++; ctx.feedback?.('wrong');
      const inside = rectCells(q, N).map(k => P.clues[k]).filter(Boolean);
      render(!inside.length ? 'Qui dentro manca un numero.' : inside.length > 1 ? 'Qui dentro c’è più di un numero.' : `Occupa ${q.h * q.w} caselle, ma il numero dice ${inside[0]}.`, true);
    }
    const off = pointerCells(sq, g, {
      down(i) { if (!done) start = i; },
      move(i) { if (done || start < 0) return; corner = -1; drag = rectBetween(start, i, N); render(); },
      up(i, e) {
        if (done || start < 0) return;
        const from = start, q = drag; start = -1; drag = null;
        if (e?.type === 'pointercancel') { render(); return; }
        if (q && q.h * q.w > 1) { add(q); return; }
        if (corner >= 0 && corner !== from) { add(rectBetween(corner, from, N)); return; }
        if (corner === from) { corner = -1; render(); return; }
        const hit = rects.findIndex(o => rectCells(o, N).includes(from));
        if (hit >= 0) { rects.splice(hit, 1); moves++; } else corner = from;
        render();
      },
    });
    ctx.setHint?.(() => {
      const same = (a, b) => a.r === b.r && a.c === b.c && a.h === b.h && a.w === b.w;
      const q = P.solution.find(s => !rects.some(o => same(o, s))); if (!q) return false;
      add({ ...q }); if (!done) p.say(`Ecco un rettangolo ${q.h} × ${q.w}.`); return true;
    });
    render();
    return () => { off(); p.destroy(); };
  },
};
