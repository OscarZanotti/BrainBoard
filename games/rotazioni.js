import { choiceGame, dice, lv, L, range, draw, pen, el, CHALKS } from './base.js';
import { normal, turn } from './incastro.js';
/* ROTAZIONI — la stessa figura, girata. Le altre sono riflesse o hanno una casella fuori posto. */
const LEVEL = [[4, 4, 3], [4, 5, 4], [5, 6, 4], [6, 7, 6], [7, 8, 6]]; // turni, caselle, scelte
const flip = c => normal(c.map(([a, b]) => [a, -b])), key = c => JSON.stringify(c), turns = c => { const out = [c]; for (let i = 0; i < 3; i++) out.push(turn(out.at(-1))); return out; };
export const same = (a, b) => turns(a).some(t => key(t) === key(b));
const joined = c => { const all = new Set(c.map(x => x.join())), todo = [c[0]], seen = new Set([c[0].join()]); while (todo.length) { const [r, k] = todo.pop(); for (const q of [[r + 1, k], [r - 1, k], [r, k + 1], [r, k - 1]]) if (all.has(q.join()) && !seen.has(q.join())) { seen.add(q.join()); todo.push(q); } } return seen.size === c.length; };
function shape(D, n) { const c = [[0, 0]]; while (c.length < n) { const [r, k] = D.pick(c), q = D.pick([[r + 1, k], [r - 1, k], [r, k + 1], [r, k - 1]]); if (!c.some(x => x[0] === q[0] && x[1] === q[1])) c.push(q); } return normal(c); }
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [n, size, opts] = LEVEL[lv(difficulty)], D = dice(seed, 'rotazioni');
  return { rounds: range(n, () => {
    for (;;) {
      const s = shape(D, size); if (Math.max(...s.flat()) > 3 || same(s, flip(s)) || key(turn(s)) === key(s) || key(turn(turn(s))) === key(s)) continue; // solo figure senza simmetrie
      const right = turns(s)[D.int(1, 3)], out = [right, D.pick(turns(flip(s)))];
      for (let t = 0; out.length < opts && t < 200; t++) { const base = D.chance(.5) ? s : flip(s), i = D.int(0, size - 1), rest = base.filter((_, k) => k !== i), [r, k] = D.pick(rest), q = D.pick([[r + 1, k], [r - 1, k], [r, k + 1], [r, k - 1]]); if (base.some(x => x.join() === q.join())) continue; const x = normal([...rest, q]); if (!joined(x) || Math.max(...x.flat()) > 3 || same(x, s) || out.some(y => same(x, y))) continue; out.push(D.pick(turns(x))); }
      if (out.length < opts) continue; const list = D.shuffle(out); return { shape: s, options: list, answer: list.indexOf(right) };
    }
  }) };
}
export const isSolved = (P, picks) => P.rounds.every((r, i) => same(r.shape, r.options[picks[i]]));
function paint(g, cells, x, y, size, color, seed) { const w = Math.max(...cells.map(c => c[1])) + 1, t = Math.max(...cells.map(c => c[0])) + 1, k = size / 4, ox = x + (size - w * k) / 2, oy = y + (size - t * k) / 2, q = pen(seed); cells.forEach(([r, c]) => { el('rect', { x: ox + c * k, y: oy + r * k, width: k, height: k, fill: color, opacity: .38 }, g); draw(g, q.rect(ox + c * k, oy + r * k, k, k, { passes: 1, w: .8 }), color); }); }
export const game = {
  id: 'rotazioni', title: 'Rotazioni', subtitle: 'Gira la testa, non il foglio', description: 'Trova la stessa figura girata, senza farti ingannare da quelle riflesse.', icon: '⟳', accent: '#3f8f73', category: 'visuale',
  create(container, ctx) {
    const P = generatePuzzle(ctx.seed, ctx.difficulty);
    return choiceGame(container, ctx, { cls: 'rotp', category: 'visuale', rounds: P.rounds, w: 300, h: 150, optCls: 'pics', note: L('Quale figura è uguale a quella in alto, soltanto girata? Quelle riflesse allo specchio non valgono.', 'Which figure is the same as the one above, only turned? Mirror images don’t count.'),
      draw: (g, r, _, i) => paint(g, r.shape, 80, 5, 140, CHALKS[i % 6], 'rot' + i), items: r => r.options.map((c, i) => ({ label: L(`Figura ${i + 1}`, `Figure ${i + 1}`), draw: g => paint(g, c, 6, 6, 88, 'var(--ink)', 'ro' + i) })), answer: r => r.answer, cols: r => r.options.length === 4 ? 2 : 3,
      bad: (r, k) => same(flip(r.options[k]), r.shape) ? L('Quella è riflessa, non girata.', 'That one is mirrored, not turned.') : L('Quella ha una casella diversa.', 'That one has a square out of place.') });
  },
};
