import { choiceGame, dice, lv, L, range } from './base.js';
import { FIGURES, figure, figName } from './figures.js';
/* COSA MANCA — un oggetto sparisce e gli altri si mescolano: quale non c'è più? */
const LEVEL = [[3, 4], [4, 5], [4, 7], [5, 9], [5, 12]]; // turni, oggetti
export function generatePuzzle(seed = 0, difficulty = 'normal') { const [n, k] = LEVEL[lv(difficulty)], D = dice(seed, 'manca'), ids = FIGURES.map(f => f.id); return { rounds: range(n, () => { const all = D.shuffle(ids), set = all.slice(0, k), gone = set[D.int(0, k - 1)], options = D.shuffle([gone, ...all.slice(k, k + 3)]); return { set, gone, left: D.shuffle(set.filter(x => x !== gone)), options, answer: options.indexOf(gone) }; }) }; }
export const isSolved = (P, picks) => P.rounds.every((r, i) => r.options[picks[i]] === r.gone);
export const game = {
  id: 'manca', title: 'Cosa manca', subtitle: 'Uno è sparito', description: 'Osserva gli oggetti: quando si mescolano ne manca uno. Quale?', icon: '?', accent: '#8865ad', category: 'memoria',
  create(container, ctx) {
    const P = generatePuzzle(ctx.seed, ctx.difficulty), n = P.rounds[0].set.length, cols = n > 9 ? 4 : n > 4 ? 3 : 2, rows = Math.ceil(n / cols), z = 300 / cols, H = Math.min(z, 96) * rows;
    return choiceGame(container, ctx, { cls: 'manp', category: 'memoria', study: true, rounds: P.rounds, w: 300, h: H, optCls: 'pics', note: L('Osserva gli oggetti con calma. Poi si mescolano e uno sparisce: trova quale.', 'Study the objects calmly. Then they get mixed up and one disappears: find which.'),
      draw: (g, r, phase) => (phase === 'study' ? r.set : r.left).forEach((id, i) => { const c = Math.min(z, 96); figure(g, id, i % cols * z + (z - c) / 2 + 7, Math.floor(i / cols) * c + 7, c - 14); }),
      ask: () => L('Che cosa manca?', 'What is missing?'), items: r => r.options.map(id => ({ label: figName(id), draw: g => figure(g, id, 8, 8, 84) })), answer: r => r.answer, cols: () => 4, bad: () => L('Quello non c’era. Riprova!', 'That one wasn’t there. Try again!') });
  },
};
