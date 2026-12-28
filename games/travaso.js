import { session, actions, dice, lv, L, h, css, range, CHALKS } from './base.js';
/* TRAVASO — separa i colori: si versa solo su un colore uguale o in un tubo vuoto. */
const LEVEL = [[3, 3], [4, 4], [5, 4], [7, 4], [9, 4]], SIGN = ['●', '▲', '■', '◆', '✚', '○', '△', '□', '◇']; // colori, capienza
const TINT = [...CHALKS.slice(0, 6), '#f1ead6', '#7f9fe0', '#a9b665'];
export const canPour = (t, a, b, cap) => a !== b && t[a].length > 0 && t[b].length < cap && (!t[b].length || t[b].at(-1) === t[a].at(-1));
export function pour(t, a, b, cap) { const out = t.map(x => [...x]), c = out[a].at(-1); while (out[a].at(-1) === c && out[b].length < cap) out[b].push(out[a].pop()); return out; }
export const isSolved = (t, cap) => t.every(x => !x.length || (x.length === cap && x.every(c => c === x[0])));
/** ricerca in profondità con memoria delle posizioni: lista di mosse o null */
export function solve(start, cap, max = 60000) {
  const seen = new Set(), path = []; let n = 0;
  const uniform = x => x.every(c => c === x[0]);
  return (function go(t) {
    if (isSolved(t, cap)) return true; if (++n > max) return false;
    const key = t.map(x => x.join('')).sort().join('|'); if (seen.has(key)) return false; seen.add(key);
    const moves = []; let empty = false;
    for (let b = 0; b < t.length; b++) { if (!t[b].length) { if (empty) continue; empty = true; } for (let a = 0; a < t.length; a++) if (canPour(t, a, b, cap) && !(uniform(t[a]) && (!t[b].length || t[a].length === cap))) moves.push([a, b, t[b].length ? 1 : 0]); }
    moves.sort((x, y) => y[2] - x[2]);
    for (const [a, b] of moves) { path.push([a, b]); if (go(pour(t, a, b, cap))) return true; path.pop(); if (n > max) return false; }
    return false;
  })(start) ? path : null;
}
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [k, cap] = LEVEL[lv(difficulty)], D = dice(seed, 'travaso');
  for (;;) {
    const all = D.shuffle(range(k * cap, i => i % k)), tubes = [...range(k, i => all.slice(i * cap, i * cap + cap)), [], []];
    if (tubes.some(t => t.length && t.every(c => c === t[0]))) continue;
    if (solve(tubes, cap)) return { tubes, cap };
  }
}
export const game = {
  id: 'travaso', title: 'Travaso', subtitle: 'Un colore per provetta', description: 'Versa i colori da una provetta all’altra finché ognuna ne contiene uno solo.', icon: '⚗', accent: '#4f78a8', category: 'logica',
  create(container, ctx) {
    css('travaso', `.trvp .tv-rack{display:grid;grid-template-columns:repeat(var(--tc),minmax(0,1fr));gap:18px 8px;width:min(100%,430px);margin:14px auto 4px}
.trvp .tv-tube{height:calc(var(--cap)*34px + 14px);max-width:60px;width:100%;margin:0 auto;display:flex;flex-direction:column-reverse;justify-content:flex-start;padding:4px;border:2px solid #e6ebd2aa;border-top:0;border-radius:4px 4px 24px 24px;transition:transform .16s}
.trvp .tv-tube[aria-pressed=true]{transform:translateY(-12px);border-color:var(--ai)}.trvp .tv-tube.full{border-color:var(--ai);background:#ffffff0d}
.trvp .tv-tube i{display:grid;place-items:center;height:34px;flex:none;background:var(--c);color:#19322e;font:normal 17px/1 sans-serif;border-top:1px solid #19322e55}
.trvp .tv-tube i:first-child{border-radius:0 0 18px 18px}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), cap = P.cap; let t = P.tubes, from = -1, plan = []; const past = []; // plan: seguito dell'ultimo indizio, così gli indizi non girano in tondo
    const s = session(container, ctx, { cls: 'trvp', category: 'logica', flow: true, note: L('Tocca una provetta e poi dove versare. Puoi versare su un colore uguale o in una provetta vuota.', 'Tap a tube, then where to pour. You can pour onto the same colour or into an empty tube.') }), { p } = s;
    const rack = h('div', 'tv-rack', null, { role: 'group', 'aria-label': L('Provette', 'Tubes') }); rack.style.setProperty('--tc', t.length > 7 ? 6 : t.length > 5 ? Math.ceil(t.length / 2) : t.length); rack.style.setProperty('--cap', cap); p.board.append(rack);
    const tubes = t.map((_, i) => { const b = h('button', 'tv-tube', null, { type: 'button' }); b.addEventListener('click', () => tap(i)); rack.append(b); return b; });
    const [undo, reset] = actions(p.tools, [[L('annulla', 'undo'), () => { if (s.done || !past.length) return; t = past.pop(); from = -1; plan = []; render(); }], [L('ricomincia', 'restart'), () => { if (s.done) return; plan = []; past.length = 0; t = P.tubes; from = -1; render(); }]]);
    function move(a, b) { past.push(t); t = pour(t, a, b, cap); s.moves++; from = -1; render(); if (isSolved(t, cap)) { s.win(L('Colori separati!', 'Colours sorted!')); return; } ctx.feedback?.('tap'); }
    function tap(i) {
      if (s.done) return;
      if (from < 0) { if (t[i].length) { from = i; render(); } return; }
      if (from === i) { from = -1; render(); return; }
      if (canPour(t, from, i, cap)) { plan = []; move(from, i); return; }
      from = t[i].length ? i : -1; render(L('Lì non si può versare.', 'You can’t pour there.'));
    }
    function render(msg) {
      tubes.forEach((b, i) => {
        const full = t[i].length === cap && t[i].every(c => c === t[i][0]); b.className = 'tv-tube' + (full ? ' full' : ''); b.replaceChildren(); t[i].forEach(c => { const x = h('i', '', SIGN[c]); x.style.setProperty('--c', TINT[c]); b.append(x); });
        b.setAttribute('aria-pressed', String(i === from)); b.setAttribute('aria-label', L(`Provetta ${i + 1}, dal fondo: ${t[i].map(c => c + 1).join(', ') || 'vuota'}`, `Tube ${i + 1}, from the bottom: ${t[i].map(c => c + 1).join(', ') || 'empty'}`));
      });
      undo.disabled = reset.disabled = !past.length; p.say(msg || (from < 0 ? L('Scegli da dove versare.', 'Choose where to pour from.') : L('Ora scegli dove versare.', 'Now choose where to pour.')), !!msg);
    }
    ctx.setHint?.(() => { if (s.done) return false; if (!plan.length) plan = solve(t, cap) || []; if (!plan.length) { if (!past.length) return false; t = past.pop(); from = -1; render(); p.say(L('Da qui non si finiva: ho annullato una mossa.', 'That was a dead end: I undid one move.')); return true; } const [a, b] = plan.shift(); move(a, b); if (!s.done) p.say(L(`Dalla ${a + 1} alla ${b + 1}.`, `From ${a + 1} to ${b + 1}.`)); return true; });
    render(); return () => s.end();
  },
};
