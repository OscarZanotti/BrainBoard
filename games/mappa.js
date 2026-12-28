import { session, rounds, actions, dice, lv, L, h, css, range, gridBoard, pointerCells, el, canDraw, draw } from './base.js';
import { FIGURES, figure, figName } from './figures.js';
/* MAPPA — ricorda dove stavano gli oggetti: si osserva senza fretta, poi si rimettono al loro posto. */
const LEVEL = [[3, 3, 2], [3, 4, 2], [4, 5, 2], [4, 7, 2], [5, 9, 2]]; // lato, oggetti, mappe
export function generatePuzzle(seed = 0, difficulty = 'normal') { const [N, k, n] = LEVEL[lv(difficulty)], D = dice(seed, 'mappa'), figs = D.shuffle(FIGURES.map(f => f.id)); return { size: N, rounds: range(n, i => { const at = D.shuffle(range(N * N)); return range(k, j => ({ id: figs[i * k + j], at: at[j] })); }) }; }
export const isSolved = (r, picks) => r.every((o, i) => picks[i] === o.at);
export const game = {
  id: 'mappa', title: 'Mappa', subtitle: 'Dov’era?', description: 'Guarda dove sono gli oggetti, poi rimettili al loro posto a memoria.', icon: '⌖', accent: '#8865ad', category: 'memoria',
  create(container, ctx) {
    css('mappa', `.mapp .mp-cell{transform:none}.mapp .mp-ask{display:flex;align-items:center;justify-content:center;gap:12px;font:var(--title-w) calc(23px*var(--title-k))/1.1 var(--f-title);min-height:70px}.mapp .mp-ask svg{width:66px;height:66px}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size; let i = 0, k = 0, study = true, bad = -1;
    const s = session(container, ctx, { cls: 'mapp', category: 'memoria', note: L('Osserva la mappa quanto vuoi, poi tocca «sono pronto»: gli oggetti spariscono e li rimetti a posto uno alla volta.', 'Study the map for as long as you like, then tap “I’m ready”: the objects vanish and you put them back one by one.') }), { p } = s, tick = rounds(p, P.rounds.length, L('mappa', 'map'));
    const sq = h('div'); p.board.append(sq); const g = gridBoard(sq, N, 'mappa' + N, { cellClass: 'mp-cell', label: L('Mappa', 'Map') }), tools = h('div'); p.tools.append(tools);
    s.off(pointerCells(sq, g, { down(c) {
      const r = P.rounds[i]; if (s.done || study || r.slice(0, k).some(o => o.at === c)) return; s.moves++;
      if (c !== r[k].at) { bad = c; render(); s.wrong(L('Non era qui. Riprova!', 'It wasn’t here. Try again!')); return; } put();
    } }));
    function put(msg) { bad = -1; const r = P.rounds[i]; if (++k < r.length) { ctx.feedback?.('correct'); render(msg || L('Giusto!', 'Right!')); return; } if (i === P.rounds.length - 1) { render(); tick(i + 1); s.win(L('Mappa ricostruita!', 'Map rebuilt!')); return; } i++; k = 0; study = true; s.right(); render(L('Bene! Ecco un’altra mappa.', 'Well done! Here’s another map.')); }
    function render(msg) {
      const r = P.rounds[i]; tick(i); g.cells.forEach((b, c) => { const j = r.findIndex(o => o.at === c), on = j >= 0 && (study || j < k); b.setAttribute('aria-label', L(`Riga ${Math.floor(c / N) + 1}, colonna ${c % N + 1}: ${on ? figName(r[j].id) : 'vuota'}`, `Row ${Math.floor(c / N) + 1}, column ${c % N + 1}: ${on ? figName(r[j].id) : 'empty'}`)); g.mark(c, on ? mg => { const { x, y, s: z } = g.rect(c); figure(mg, r[j].id, x + z * .1, y + z * .1, z * .8); } : c === bad ? (mg, q) => { const [x, y] = g.center(c); draw(mg, q.cross(x, y, g.c * .2), 'var(--red)'); } : null); });
      tools.replaceChildren(); if (study) actions(tools, [[L('sono pronto', 'I’m ready'), () => { study = false; render(); }, 'big bx-ready']]);
      else if (k < r.length) { const a = h('div', 'mp-ask'), v = el('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }); if (canDraw()) figure(v, r[k].id, 0, 0, 100); a.append(v, h('span', '', L(`Dov’era: ${figName(r[k].id)}?`, `Where was the ${figName(r[k].id)}?`))); tools.append(a); }
      if (!s.done) p.say(msg || (study ? L('Memorizza le posizioni.', 'Memorise the positions.') : L('Tocca la casella giusta.', 'Tap the right square.')));
    }
    ctx.setHint?.(() => { if (s.done || study) return false; s.moves++; put(L('Ecco dov’era.', 'Here’s where it was.')); return true; });
    render(); return () => s.end();
  },
};
