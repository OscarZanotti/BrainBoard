import { session, rounds, stage, actions, options, dice, lv, L, h, css, range, draw, pen, canDraw } from './base.js';
import { FIGURES, figure, figName } from './figures.js';
/* SCATOLA — gli oggetti entrano ed escono uno alla volta: alla fine, che cosa c'è dentro? */
const LEVEL = [[4, 2], [6, 2], [9, 3], [12, 4], [15, 5]]; // passaggi e oggetti che restano: stessa parità
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const l = lv(difficulty), [n, keep] = LEVEL[l], D = dice(seed, 'scatola'), ids = D.shuffle(FIGURES.map(f => f.id)); let used = 0;
  return { rounds: range(2, () => { for (;;) {
    const pool = ids.slice(used, used + 12), box = new Set(), steps = []; let k = 0;
    while (steps.length < n) { const outs = [...box], left = n - steps.length, go = box.size - keep, back = steps.filter(x => !x.in && !box.has(x.id)).map(x => x.id); if (outs.length && (go >= left || (box.size > 1 && D.chance(.42)))) { const id = D.pick(outs); box.delete(id); steps.push({ id, in: false }); } else { const id = l > 2 && back.length && D.chance(.25) ? D.pick(back) : pool[k++]; if (!id) break; box.add(id); steps.push({ id, in: true }); } }
    if (steps.length < n || box.size !== keep || steps.every(x => x.in)) continue; const seen = [...new Set(steps.map(x => x.id))], extra = pool.slice(k, k + Math.max(0, Math.min(8, seen.length + 2) - seen.length)); used += 12; return { steps, inside: [...box].sort(), options: D.shuffle([...seen, ...extra]) };
  } }) };
}
export const isSolved = (r, picks) => JSON.stringify([...picks].sort()) === JSON.stringify(r.inside);
export const game = {
  id: 'scatola', title: 'Scatola', subtitle: 'Chi entra e chi esce', description: 'Tieni il conto degli oggetti che entrano ed escono: che cosa resta dentro?', icon: '▤', accent: '#8865ad', category: 'memoria',
  create(container, ctx) {
    css('scatola', `.scap .bx-opt>.bx-pic{width:min(100%,66px)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty); let i = 0, k = 0, found, btns = [];
    const s = session(container, ctx, { cls: 'scap', category: 'memoria', note: L('Tocca «avanti» e tieni il conto a mente: alla fine indica tutto ciò che è rimasto nella scatola.', 'Tap “next” and keep track in your head: at the end, point to everything left in the box.') }), { p } = s, tick = rounds(p, P.rounds.length), st = stage(p, 300, 200), box = h('div'); p.tools.append(box);
    function paint() {
      const r = P.rounds[i], x = r.steps[k]; st.svg.replaceChildren(); st.box.setAttribute('role', 'img'); st.box.setAttribute('aria-label', x ? (x.in ? L('Entra: ', 'In: ') : L('Esce: ', 'Out: ')) + figName(x.id) : L('La scatola è chiusa', 'The box is closed')); if (!canDraw()) return;
      const g = st.svg, q = pen('sc' + k), O = 'var(--ink)'; draw(g, q.rect(x?.in === false ? 24 : 172, 92, 104, 84), O); const bx = x?.in === false ? 24 : 172; if (x) { draw(g, [...q.line(bx, 92, bx - 20, 70, { passes: 1 }), ...q.line(bx + 104, 92, bx + 124, 70, { passes: 1 })], O); figure(g, x.id, x.in ? 20 : 178, 62, 104); draw(g, q.arrow(x.in ? 112 : 118, x.in ? 60 : 72, x.in ? 214 : 190, x.in ? 72 : 60, { bend: -.35, head: 11, w: 1.5 }), x.in ? '#a5e5c7' : '#ffc0d0'); } else { g.replaceChildren(); draw(g, pen('scx').rect(88, 62, 124, 104), O); draw(g, pen('scy').line(88, 88, 212, 88), O); draw(g, pen('scz').line(150, 62, 150, 88), O); }
    }
    function render(msg) {
      const r = P.rounds[i], x = r.steps[k]; tick(i); paint(); box.replaceChildren(); btns = [];
      if (x) { actions(box, [[L('avanti', 'next'), () => { k++; ctx.feedback?.('tap'); render(); }, 'big sc-next']]); p.say(msg || `${x.in ? L('Entra', 'In') : L('Esce', 'Out')}: ${figName(x.id)} · ${k + 1}/${r.steps.length}`); return; }
      found = new Set(); box.append(h('p', 'bx-ask', L(`Tocca le ${r.inside.length} cose rimaste dentro.`, `Tap the ${r.inside.length} things left inside.`))); btns = options(box, r.options.map(id => ({ label: figName(id), draw: g => figure(g, id, 6, 6, 88) })), 'sc' + i, choose, { cols: r.options.length > 8 ? 5 : 4, cls: 'pics' }); p.say('');
    }
    function choose(j, b) {
      const r = P.rounds[i], id = r.options[j]; if (s.done || found.has(id)) return; s.moves++; if (!r.inside.includes(id)) { b.disabled = true; b.classList.add('no'); s.wrong(L('Questo non è nella scatola.', 'This isn’t in the box.')); return; }
      found.add(id); b.setAttribute('aria-pressed', 'true'); if (found.size < r.inside.length) { s.right(L('Giusto, c’è!', 'Yes, it’s there!')); return; } if (i === P.rounds.length - 1) { tick(i + 1); s.win(L('Scatola senza segreti!', 'No secrets left in the box!')); return; } i++; k = 0; s.right(); render(L('Bene! Ecco un’altra scatola.', 'Well done! Here’s another box.'));
    }
    ctx.setHint?.(() => { if (s.done || !btns.length) return false; const r = P.rounds[i], j = r.options.findIndex(id => r.inside.includes(id) && !found.has(id)); choose(j, btns[j]); return true; });
    render(); return () => s.end();
  },
};
