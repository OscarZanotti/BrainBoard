import { session, rounds, stage, actions, wordButton, dice, lv, L, h, css, range, draw, pen, el, canDraw } from './base.js';
/* RITRATTO — osserva il robot e poi ricostruiscilo pezzo per pezzo. */
export const PARTS = [
  ['testa', 'head', [['tonda', 'round'], ['quadrata', 'square'], ['a triangolo', 'triangular'], ['larga', 'wide']]], ['occhi', 'eyes', [['puntini', 'dots'], ['cerchi', 'circles'], ['croci', 'crosses'], ['lineette', 'dashes']]],
  ['bocca', 'mouth', [['sorriso', 'smile'], ['dritta', 'straight'], ['a zigzag', 'zigzag'], ['aperta', 'open']]], ['antenne', 'aerials', [['una', 'one'], ['due', 'two'], ['a molla', 'spring'], ['nessuna', 'none']]],
  ['corpo', 'body', [['vuoto', 'plain'], ['a righe', 'striped'], ['un cuore', 'a heart'], ['tre bottoni', 'three buttons']]], ['braccia', 'arms', [['in alto', 'up'], ['in basso', 'down'], ['aperte', 'out'], ['piegate', 'bent']]], ['piedi', 'feet', [['ruote', 'wheels'], ['scarpe', 'shoes'], ['a molla', 'springs'], ['una ruota', 'one wheel']]],
];
const LEVEL = [[3, 3, 2], [4, 3, 2], [5, 3, 2], [6, 4, 2], [7, 4, 3]]; // parti da ricordare, varianti, robot
export function generatePuzzle(seed = 0, difficulty = 'normal') { const [k, v, n] = LEVEL[lv(difficulty)], D = dice(seed, 'ritratto'); return { variants: v, rounds: range(n, () => { const target = PARTS.map(() => D.int(0, v - 1)), ask = D.shuffle(range(PARTS.length)).slice(0, k).sort((a, b) => a - b); return { target, ask, start: target.map((x, i) => ask.includes(i) ? (x + D.int(1, v - 1)) % v : x) }; }) }; }
export const isSolved = (r, now) => r.target.every((v, i) => now[i] === v);
function robot(g, [head, eyes, mouth, ant, body, arms, feet]) {
  const q = pen('robot'), P1 = { passes: 1 }, ink = 'var(--ink)', hot = 'var(--ai)', ln = (a, c = ink, o = P1) => draw(g, q.line(...a, o), c), ci = (x, y, r, c = ink, ry = r) => draw(g, q.circle(x, y, r, ry, P1), c), spring = (x, y, d, n) => range(n, i => ln([x + (i % 2 ? 7 : -7), y + i * d, x + (i % 2 ? -7 : 7), y + (i + 1) * d], hot));
  if (ant === 0) { ln([150, 40, 150, 18], hot); ci(150, 13, 5, hot); } else if (ant === 1) { ln([136, 41, 122, 18], hot); ln([164, 41, 178, 18], hot); ci(120, 13, 5, hot); ci(180, 13, 5, hot); } else if (ant === 2) { spring(150, 12, 7, 4); }
  if (head === 0) ci(150, 72, 40, ink, 33); else if (head === 1) draw(g, q.rect(114, 41, 72, 62), ink); else if (head === 2) { ln([150, 38, 198, 104]); ln([198, 104, 102, 104]); ln([102, 104, 150, 38]); } else draw(g, q.rect(94, 48, 112, 52), ink);
  for (const x of [134, 166]) { if (eyes === 0) el('circle', { cx: x, cy: 70, r: 4.5, fill: hot }, g); else if (eyes === 1) ci(x, 70, 8, hot); else if (eyes === 2) draw(g, q.cross(x, 70, 6), hot); else ln([x - 8, 70, x + 8, 70], hot, { passes: 1, w: 1.6 }); }
  if (mouth === 0) draw(g, q.curve([[134, 86], [150, 95], [166, 86]], P1), hot); else if (mouth === 1) ln([134, 90, 166, 90], hot); else if (mouth === 2) for (const [a, b] of [[132, 88], [144, 94], [156, 88]]) ln([a, b, a + 12, b === 88 ? 94 : 88], hot); else ci(150, 90, 8, hot, 6);
  ln([150, 104, 150, 114]); draw(g, q.rect(108, 114, 84, 72), ink);
  if (body === 1) for (const y of [130, 146, 162, 176]) ln([112, y, 188, y], hot); else if (body === 2) draw(g, q.heart(150, 150, 19), hot); else if (body === 3) for (const y of [132, 150, 168]) ci(150, y, 5, hot);
  for (const d of [-1, 1]) { const x = 150 + d * 42, a = (...v) => ln(v.map((n, i) => i % 2 ? n : x + d * n), hot, { passes: 1, w: 1.4 }); if (arms === 0) a(0, 128, 30, 92); else if (arms === 1) a(0, 128, 24, 172); else if (arms === 2) a(0, 134, 42, 134); else { a(0, 128, 28, 142); a(28, 142, 2, 164); } }
  if (feet === 0) { ci(126, 202, 13, hot); ci(174, 202, 13, hot); } else if (feet === 1) for (const x of [124, 176]) { ln([x, 188, x, 206], hot); ln([x - 14, 208, x + 14, 208], hot, { passes: 1, w: 2 }); } else if (feet === 2) { spring(126, 188, 7, 4); spring(174, 188, 7, 4); } else ci(150, 204, 16, hot);
}
export const game = {
  id: 'ritratto', title: 'Ritratto', subtitle: 'Un robot a memoria', description: 'Osserva il robot, poi ricostruiscilo a memoria pezzo per pezzo.', icon: '☻', accent: '#8865ad', category: 'memoria',
  create(container, ctx) {
    css('ritratto', `.ritp .ri-parts{display:grid;grid-template-columns:1fr 1fr;gap:5px;max-width:470px;margin:0 auto}.ritp .ri-part{min-height:46px;padding:4px 8px;border:1.4px dashed #e6ebd280;border-radius:10px 7px 11px 8px;font:var(--num-w) calc(18px*var(--num-k))/1.05 var(--f-num);color:var(--ai);display:flex;justify-content:space-between;align-items:center;gap:6px}.ritp .ri-part small{font:16px/1 var(--f-note);color:var(--ink-soft)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty); let i = 0, now, study = true;
    const s = session(container, ctx, { cls: 'ritp', category: 'memoria', note: L('Osserva ogni dettaglio, poi tocca «sono pronto». Dopo, tocca le parti per cambiarle finché il robot torna com’era.', 'Look at every detail, then tap “I’m ready”. After that, tap the parts to change them until the robot is as it was.') }), { p } = s, tick = rounds(p, P.rounds.length, 'robot'), st = stage(p, 300, 224), box = h('div'); p.tools.append(box);
    function render(msg) {
      const r = P.rounds[i]; tick(i); st.svg.replaceChildren(); const v = study ? r.target : now; if (canDraw()) robot(st.svg, v); st.box.setAttribute('role', 'img'); st.box.setAttribute('aria-label', PARTS.map((q, k) => `${L(q[0], q[1])}: ${L(...q[2][v[k]])}`).join(', ')); box.replaceChildren();
      if (study) { actions(box, [[L('sono pronto', 'I’m ready'), () => { study = false; now = [...r.start]; render(); }, 'big bx-ready']]); p.say(msg || L('Memorizza il robot.', 'Memorise the robot.')); return; }
      const list = h('div', 'ri-parts'); r.ask.forEach(k => { const q = PARTS[k], b = h('button', 'ri-part', null, { type: 'button', 'aria-label': `${L(q[0], q[1])}: ${L(...q[2][now[k]])}` }); b.append(h('small', '', L(q[0], q[1])), h('span', '', L(...q[2][now[k]]))); b.addEventListener('click', () => { if (s.done) return; now[k] = (now[k] + 1) % P.variants; s.moves++; ctx.feedback?.('tap'); render(); }); list.append(b); });
      const row = h('div', 'row-words'), ok = wordButton(L('conferma', 'confirm'), 'riok', { cls: 'big ri-ok' }); ok.addEventListener('click', confirm); row.append(ok); box.append(list, row); p.say(msg || L('Com’era?', 'What was it like?'));
    }
    function confirm() { if (s.done) return; const r = P.rounds[i], n = r.target.filter((v, k) => v !== now[k]).length; s.moves++; if (n) { s.wrong(n === 1 ? L('Una parte non torna.', 'One part is wrong.') : L(`${n} parti non tornano.`, `${n} parts are wrong.`)); return; } if (i === P.rounds.length - 1) { tick(i + 1); s.win(L('Identico!', 'Identical!')); return; } i++; study = true; s.right(); render(L('Identico! Ecco un altro robot.', 'Identical! Here’s another robot.')); }
    ctx.setHint?.(() => { if (s.done || study) return false; const r = P.rounds[i], k = r.ask.find(j => now[j] !== r.target[j]); if (k === undefined) return false; now[k] = r.target[k]; render(L(`Sistemato: ${PARTS[k][0]}.`, `Fixed: ${PARTS[k][1]}.`)); return true; });
    render(); return () => s.end();
  },
};
