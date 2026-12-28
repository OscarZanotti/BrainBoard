import { session, actions, dice, lv, L, h, css, range, gridBoard, pointerCells, draw, pen, el, canDraw } from './base.js';
/* SPECCHI — metti gli specchi (contati) nelle caselle libere: il raggio deve accendere tutte le lampade. */
const LEVEL = [[5, 2, 2, 2], [5, 3, 3, 3], [6, 4, 4, 5], [7, 5, 5, 7], [8, 6, 6, 9]]; // lato, specchi, lampade, muri
const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // destra, giù, sinistra, su
const bounce = (d, m) => m === '/' ? [3, 2, 1, 0][d] : [1, 0, 3, 2][d];
/** percorso del raggio: caselle attraversate in ordine e punti di svolta */
export function trace(P, mirrors) {
  let r = P.row, c = 0, d = 0; const path = [], seen = new Set();
  for (;;) { if (r < 0 || c < 0 || r >= P.size || c >= P.size) return { path, out: [r, c] }; const i = r * P.size + c, k = i * 4 + d; if (P.walls.includes(i) || seen.has(k)) return { path, stop: i }; seen.add(k); path.push(i); if (mirrors[i]) d = bounce(d, mirrors[i]); r += DIR[d][0]; c += DIR[d][1]; }
}
export const isSolved = (P, mirrors) => { const hit = new Set(trace(P, mirrors).path); return Object.keys(mirrors).length <= P.max && P.lamps.every(i => hit.has(i) && !mirrors[i]); };
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, K, G, W] = LEVEL[lv(difficulty)], D = dice(seed, 'specchi');
  for (;;) {
    const P = { size: N, row: D.int(0, N - 1), walls: [], lamps: [], max: K, solution: {} }; let ok = true;
    for (let k = 0; ok && k < K; k++) {
      const { path } = trace(P, P.solution), from = Math.max(-1, ...Object.keys(P.solution).map(x => path.lastIndexOf(+x))), first = path.slice(0, from + 1), tail = path.slice(from + 1).filter((i, a) => a > 0 && !P.solution[i] && !first.includes(i)); // almeno una casella fra due specchi
      if (!tail.length) { ok = false; break; }
      P.solution[D.pick(tail)] = D.pick(['/', '\\']);
    }
    if (!ok) continue;
    const { path } = trace(P, P.solution), turns = Object.keys(P.solution).map(i => path.indexOf(+i)); if (new Set(path).size < N + K || turns.some(x => x < 0)) continue;
    // una lampada per tratto, a partire dall'ultimo
    const cut = [...turns].sort((a, b) => a - b), seg = [...cut, path.length].map((e, k) => path.slice(k ? cut[k - 1] + 1 : 0, e).filter(i => !P.solution[i])).reverse();
    for (const q of seg) { const free = q.filter(i => !P.lamps.includes(i)); if (P.lamps.length < G && free.length) P.lamps.push(D.pick(free)); }
    if (P.lamps.length < G) continue;
    P.walls = D.shuffle(range(N * N).filter(i => !path.includes(i) && !(i % N === 0 && Math.floor(i / N) === P.row))).slice(0, W).sort((a, b) => a - b); P.lamps.sort((a, b) => a - b);
    if (isSolved(P, {}) || range(N * N).some(i => !P.walls.includes(i) && ['/', '\\'].some(m => isSolved(P, { [i]: m })))) continue; // mai banale
    return P;
  }
}
export const game = {
  id: 'specchi', title: 'Specchi', subtitle: 'Guida il raggio', description: 'Metti gli specchi giusti e fai passare il raggio da tutte le lampade.', icon: '⟋', accent: '#3f8f73', category: 'visuale',
  create(container, ctx) {
    css('specchi', `.spep .se-cell{transform:none}.spep .se-cell.wall{background:repeating-linear-gradient(45deg,#e6ebd244 0 3px,transparent 3px 7px)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size; let mirrors = {};
    const s = session(container, ctx, { cls: 'spep', category: 'visuale', note: L(`Hai ${P.max} specchi. Tocca una casella per metterne uno, di nuovo per girarlo, ancora per toglierlo. Il raggio parte dalla freccia e deve accendere tutte le lampade.`, `You have ${P.max} mirrors. Tap a square to place one, again to turn it, once more to remove it. The beam starts at the arrow and must light every lamp.`) }), { p } = s;
    const sq = h('div'); p.board.append(sq); const g = gridBoard(sq, N, 'specchi' + N, { cellClass: 'se-cell', label: L(`Griglia ${N} per ${N}`, `${N} by ${N} grid`) }); const beam = canDraw() ? el('g', {}, g.over) : null;
    actions(p.tools, [[L('togli gli specchi', 'remove mirrors'), () => { if (s.done) return; mirrors = {}; render(); }]]);
    function tap(i) {
      if (s.done) return; if (P.walls.includes(i) || P.lamps.includes(i)) { p.say(L('Qui non si può mettere uno specchio.', 'You can’t put a mirror here.'), true); return; }
      const m = mirrors[i]; if (!m && Object.keys(mirrors).length >= P.max) { p.say(L('Specchi finiti: toglierne uno per spostarlo.', 'No mirrors left: remove one to move it.'), true); return; }
      s.moves++; if (!m) mirrors[i] = '/'; else if (m === '/') mirrors[i] = '\\'; else delete mirrors[i]; render(); if (isSolved(P, mirrors)) s.win(L('Tutte le lampade sono accese!', 'Every lamp is lit!')); else ctx.feedback?.('tap');
    }
    s.off(pointerCells(sq, g, { down: tap }));
    function render() {
      const t = trace(P, mirrors), hit = new Set(t.path);
      g.cells.forEach((b, i) => {
        const w = P.walls.includes(i), l = P.lamps.includes(i), m = mirrors[i], on = hit.has(i); b.className = 'cell se-cell' + (w ? ' wall' : '');
        b.setAttribute('aria-label', L(`Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}: ${w ? 'muro' : l ? on ? 'lampada accesa' : 'lampada spenta' : m ? 'specchio ' + (m === '/' ? 'verso l’alto' : 'verso il basso') : on ? 'raggio' : 'vuota'}`, `Row ${Math.floor(i / N) + 1}, column ${i % N + 1}: ${w ? 'wall' : l ? on ? 'lit lamp' : 'unlit lamp' : m ? 'mirror ' + (m === '/' ? 'rising' : 'falling') : on ? 'beam' : 'empty'}`));
        g.mark(i, l || m ? (mg, q) => { const [x, y] = g.center(i), z = g.c * .34; if (l) { if (on) el('circle', { cx: x, cy: y, r: z, fill: '#f3cc81', opacity: .55 }, mg); draw(mg, q.circle(x, y, z, z, { passes: 1 }), on ? '#ffde9e' : 'var(--ink)'); draw(mg, q.cross(x, y, z * .5), on ? '#ffde9e' : 'var(--ink-soft)'); } else draw(mg, m === '/' ? q.line(x - z, y + z, x + z, y - z) : q.line(x - z, y - z, x + z, y + z), 'var(--ai)', { scale: 2 }); } : null);
      });
      if (beam) {
        beam.replaceChildren(); const pts = [[1, g.center(P.row * N)[1]], ...t.path.map(i => g.center(i))], last = pts.at(-1);
        if (t.out) pts.push([Math.max(1, Math.min(299, 6 + (t.out[1] + .5) * g.c)), Math.max(1, Math.min(299, 6 + (t.out[0] + .5) * g.c))]); else if (t.stop !== undefined && t.path.length) { const e = g.center(t.stop); pts.push([(last[0] + e[0]) / 2, (last[1] + e[1]) / 2]); }
        el('path', { d: 'M' + pts.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L'), fill: 'none', stroke: '#ffde9e', 'stroke-width': 6, opacity: .22, 'stroke-linejoin': 'round' }, beam); el('path', { d: 'M' + pts.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L'), fill: 'none', stroke: '#ffde9e', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, beam);
        const y = pts[0][1]; el('path', { d: `M-4 ${y - 9}L9 ${y}L-4 ${y + 9}Z`, fill: '#ffde9e' }, beam);
      }
      if (!s.done) p.say(L(`${P.lamps.filter(i => hit.has(i)).length} di ${P.lamps.length} lampade accese · specchi rimasti: ${P.max - Object.keys(mirrors).length}`, `${P.lamps.filter(i => hit.has(i)).length} of ${P.lamps.length} lamps lit · mirrors left: ${P.max - Object.keys(mirrors).length}`));
    }
    ctx.setHint?.(() => { if (s.done) return false; const e = Object.entries(P.solution).find(([i, m]) => mirrors[i] !== m); if (!e) { mirrors = { ...P.solution }; } else { const wrong = Object.keys(mirrors).filter(i => !P.solution[i]); if (!mirrors[e[0]] && Object.keys(mirrors).length >= P.max && wrong.length) delete mirrors[wrong[0]]; mirrors[e[0]] = e[1]; } s.moves++; render(); if (isSolved(P, mirrors)) s.win(L('Tutte le lampade sono accese!', 'Every lamp is lit!')); return true; });
    render(); return () => s.end();
  },
};
