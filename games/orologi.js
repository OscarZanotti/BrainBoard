import { choiceGame, dice, lv, L, range, draw, pen, el, text } from './base.js';
/* OROLOGI — leggere le lancette e fare i conti con le ore. Le ore sono in minuti dalla mezzanotte, su 12 ore. */
const KINDS = [['read', 'read', 'add', 'read'], ['read', 'add', 'sub', 'add', 'read'], ['add', 'sub', 'gap', 'add', 'gap'], ['add', 'gap', 'sub', 'mirror', 'gap', 'slow'], ['mirror', 'gap', 'slow', 'add', 'mirror', 'slow']];
const DAY = 720, mod = v => ((v % DAY) + DAY) % DAY;
export const hour = v => `${Math.floor(mod(v) / 60) || 12}:${String(mod(v) % 60).padStart(2, '0')}`;
export const span = v => { const o = Math.floor(v / 60), m = v % 60, a = o && L(o === 1 ? '1 ora' : `${o} ore`, o === 1 ? '1 hour' : `${o} hours`), b = m && L(`${m} minuti`, `${m} minutes`); return [a, b].filter(Boolean).join(L(' e ', ' and ')); };
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const l = lv(difficulty), D = dice(seed, 'orologi'), grain = [30, 15, 5, 5, 1][l];
  return { rounds: KINDS[l].map(kind => {
    const t = D.int(0, DAY / grain - 1) * grain, step = D.int(1, [2, 6, 40, 60, 60][l]) * (l < 2 ? grain : 5) + (l ? 15 : 0); let answer, clocks = [t], x = step;
    if (kind === 'read') answer = t; else if (kind === 'add') answer = mod(t + step); else if (kind === 'sub') answer = mod(t - step); else if (kind === 'gap') { answer = step; clocks = [t, mod(t + step)]; } else if (kind === 'mirror') answer = mod(-t); else { x = D.pick([5, 10, 15, 20, 25]); const h = D.int(2, 5); answer = mod(t + h * 60 - x * h); clocks = [t]; x = [x, h]; }
    const wrong = D.shuffle(kind === 'gap' ? [answer + 60, answer - 60, answer + 10, answer - 10, answer + 30, answer - 5, answer + 5] : [answer + 60, answer - 60, answer + 30, answer + 10, answer - 10, kind === 'read' || kind === 'mirror' ? Math.floor(t % 60 / 5) * 60 + Math.floor(t / 60) * 5 : t, answer + 5, answer - 5].map(mod)), options = [answer];
    for (const v of wrong) if (options.length < 4 && v > (kind === 'gap' ? 0 : -1) && !options.includes(v)) options.push(v);
    const list = D.shuffle(options); return { kind, clocks, x, options: list, answer: list.indexOf(answer) };
  }) };
}
export const isSolved = (P, picks) => P.rounds.every((r, i) => picks[i] === r.answer);
function clock(g, cx, cy, R, t, flip, seed) {
  const q = pen(seed), at = (a, k) => [cx + (flip ? -1 : 1) * Math.sin(a) * R * k, cy - Math.cos(a) * R * k]; draw(g, q.circle(cx, cy, R, R), 'var(--ink)');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; draw(g, q.line(...at(a, i % 3 ? .9 : .84), ...at(a, .97), { passes: 1, w: i % 3 ? .7 : 1.2, j: .3 }), 'var(--ink-soft)'); }
  if (!flip) for (const n of [12, 3, 6, 9]) { const [x, y] = at(n * Math.PI / 6, .7); text(g, x, y + R * .08, String(n), R * .24, { fill: 'var(--ink-soft)' }); }
  draw(g, q.line(cx, cy, ...at(t / DAY * Math.PI * 2, .48), { passes: 1, w: 2.4, j: .4 }), 'var(--ai)'); draw(g, q.line(cx, cy, ...at(t % 60 / 60 * Math.PI * 2, .8), { passes: 1, w: 1.5, j: .4 }), 'var(--ai)'); el('circle', { cx, cy, r: 3.5, fill: 'var(--ai)' }, g);
}
export const game = {
  id: 'orologi', title: 'Orologi', subtitle: 'Conti con le lancette', description: 'Leggi l’ora e calcola quanto manca, quanto è passato e che ora sarà.', icon: '◷', accent: '#b98a35', category: 'numeri',
  create(container, ctx) {
    const P = generatePuzzle(ctx.seed, ctx.difficulty);
    return choiceGame(container, ctx, { cls: 'orop', category: 'numeri', rounds: P.rounds, w: 300, h: 190, note: L('Guarda le lancette e scegli la risposta. La lancetta corta segna le ore.', 'Look at the hands and choose the answer. The short hand shows the hours.'),
      draw: (g, r, _, i) => r.clocks.length === 2 ? (clock(g, 74, 96, 66, r.clocks[0], false, 'o' + i), clock(g, 226, 96, 66, r.clocks[1], false, 'p' + i), draw(g, pen('fr' + i).arrow(142, 96, 158, 96, { head: 6, bend: 0 }), 'var(--ink-soft)')) : clock(g, 150, 96, 88, r.kind === 'mirror' ? mirrored(r.clocks[0]) : r.clocks[0], r.kind === 'mirror', 'o' + i),
      ask: r => ({ read: () => L('Che ore sono?', 'What time is it?'), add: () => L(`Che ora sarà fra ${span(r.x)}?`, `What time will it be in ${span(r.x)}?`), sub: () => L(`Che ora era ${span(r.x)} fa?`, `What time was it ${span(r.x)} ago?`), gap: () => L('Quanto tempo passa dal primo orologio al secondo?', 'How much time passes from the first clock to the second?'), mirror: () => L('L’orologio è visto allo specchio. Che ore sono davvero?', 'You see the clock in a mirror. What time is it really?'), slow: () => L(`L’orologio era giusto, ma perde ${r.x[0]} minuti ogni ora. Che ora segnerà fra ${span(r.x[1] * 60)}?`, `The clock was right, but it loses ${r.x[0]} minutes every hour. What will it show in ${span(r.x[1] * 60)}?`) }[r.kind]()),
      items: r => r.options.map(v => ({ text: r.kind === 'gap' ? span(v) : hour(v) })), answer: r => r.answer });
  },
};
// allo specchio si disegna l'ora vera riflessa: r.clocks[0] è l'ora che sembra di leggere, la risposta è quella vera
const mirrored = t => mod(-t);
