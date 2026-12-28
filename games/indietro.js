import { session, rounds, stage, actions, options, dice, lv, L, h, css, range, draw, pen, canDraw } from './base.js';
import { FIGURES, figure, figName } from './figures.js';
/* DUE INDIETRO — la figura è uguale a quella vista due carte prima? */
const LEVEL = [[7, 3], [9, 4], [12, 4], [15, 5], [19, 5]]; // carte, figure diverse
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [n, k] = LEVEL[lv(difficulty)], D = dice(seed, 'indietro'), pool = D.shuffle(FIGURES.map(f => f.id)).slice(0, k), cards = [D.pick(pool)]; cards.push(D.pick(pool.filter(x => x !== cards[0])));
  const plan = D.shuffle(range(n - 2, i => i < Math.round((n - 2) * .4))); // il 40% delle risposte è «uguale»
  for (const yes of plan) { const two = cards.at(-2), one = cards.at(-1); cards.push(yes ? two : one !== two && D.chance(.35) ? one : D.pick(pool.filter(x => x !== two))); }
  return { cards, answers: cards.map((c, i) => i > 1 && c === cards[i - 2]) };
}
export const isSolved = (P, a) => P.answers.slice(2).every((v, i) => v === a[i]);
export const game = {
  id: 'indietro', title: 'Due indietro', subtitle: 'Uguale a prima?', description: 'Le carte passano una alla volta: è la stessa di due carte fa?', icon: '↶', accent: '#8865ad', category: 'memoria',
  create(container, ctx) {
    css('indietro', `.idp .bx-opt{min-height:70px;font-size:calc(26px*var(--num-k))}.idp .id-card{transition:none}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty); let i = 0;
    const s = session(container, ctx, { cls: 'idp', category: 'memoria', note: L('Confronta ogni carta con quella vista due carte prima, non con l’ultima.', 'Compare each card with the one you saw two cards earlier, not with the last one.') }), { p } = s, tick = rounds(p, P.cards.length, L('carta', 'card')), st = stage(p, 300, 230), box = h('div'); p.tools.append(box);
    function next(msg, warn) { if (++i === P.cards.length) { i--; tick(i + 1); s.win(L('Fine del mazzo!', 'End of the deck!')); return; } render(msg, warn); }
    function answer(v) { if (s.done) return; s.moves++; const ok = v === P.answers[i]; if (ok) ctx.feedback?.('correct'); else s.wrong(''); next(ok ? L('Giusto!', 'Right!') : P.answers[i] ? L('No, era uguale. Continua.', 'No, it was the same. Carry on.') : L('No, era diversa. Continua.', 'No, it was different. Carry on.'), !ok); }
    function render(msg, warn) {
      tick(i); st.svg.replaceChildren(); st.box.setAttribute('role', 'img'); st.box.setAttribute('aria-label', L(`Carta ${i + 1}: ${figName(P.cards[i])}`, `Card ${i + 1}: ${figName(P.cards[i])}`)); if (canDraw()) { draw(st.svg, pen('id' + i).rect(55 + i % 2 * 3, 6, 187, 216), 'var(--ink-soft)'); figure(st.svg, P.cards[i], 80, 44, 140); }
      box.replaceChildren(); if (i < 2) { actions(box, [[L('avanti', 'next'), () => next(), 'big id-next']]); p.say(L('Ricordala.', 'Remember it.')); return; }
      options(box, [{ text: L('uguale', 'same') }, { text: L('diversa', 'different') }], 'id', k => answer(k === 0), { label: L('Uguale a due carte fa?', 'Same as two cards ago?') }); p.say(msg || L('È uguale a due carte fa?', 'Is it the same as two cards ago?'), warn);
    }
    ctx.setHint?.(() => { if (s.done || i < 2) return false; p.say(L(`Due carte fa c’era: ${figName(P.cards[i - 2])}.`, `Two cards ago it was: ${figName(P.cards[i - 2])}.`)); return true; });
    render(); return () => s.end();
  },
};
