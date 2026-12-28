import { session, rounds, stage, dice, lv, L, h, css, range, draw, pen, text, el, canDraw, wordButton } from './base.js';
/* LINEA — stima: metti la tacca nel punto giusto della retta. Conta il colpo d'occhio, entro una tolleranza. */
const LEVEL = [[4, .08], [5, .065], [5, .05], [6, .04], [6, .035]]; // turni, scarto ammesso (parte della lunghezza)
export const STEPS = 60;
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const l = lv(difficulty), [n, slack] = LEVEL[l], D = dice(seed, 'linea'), used = new Set();
  return { slack, rounds: range(n, i => { for (;;) {
    let a = 0, b, v, q;
    if (l === 0) { b = D.pick([10, 20]); v = D.int(1, b - 1); q = String(v); }
    else if (l === 1) { b = D.pick([50, 100]); v = D.int(3, b - 3); q = String(v); }
    else if (l === 2) { a = D.pick([0, 0, 100, 200]); b = a + D.pick([200, 500, 1000]); v = D.int(a + 12, b - 12); q = String(v); }
    else if (i % 3 === 0) { a = 0; b = D.pick([1, 2]); const m = D.pick([3, 5, 6, 7, 8, 9]), k = D.int(1, m * b - 1); if (k % m === 0 || (k * 2) % m === 0) continue; v = k / m; q = `${k}/${m}`; }
    else if (i % 3 === 1) { const x = D.int(6, l === 4 ? 29 : 19), y = D.int(4, l === 4 ? 19 : 12); v = x * y; b = D.pick([200, 300, 400, 500]); if (v > b * .95) continue; q = `${x} × ${y}`; }
    else if (l === 3) { const c = D.pick([10, 20, 30, 40, 60, 70, 80]), t = D.pick([50, 150, 200, 300, 400]); v = c * t / 100; b = D.pick([100, 200, 400]); if (v > b * .95 || v < b * .05) continue; q = `${c}% di ${t}`; }
    else { a = D.pick([-50, -100, -200]); b = -a * D.pick([1, 2]); v = D.int(a + 5, b - 5); q = String(v).replace('-', '−'); }
    const pos = (v - a) / (b - a); if (pos < .04 || pos > .96 || (l > 0 && Math.abs(pos - .5) < .04) || used.has(q)) continue; used.add(q); return { a, b, v, q, pos };
  } }) };
}
export const isSolved = (P, picks) => P.rounds.every((r, i) => Math.abs(picks[i] - r.pos) <= P.slack);
export const game = {
  id: 'linea', title: 'Linea', subtitle: 'A occhio e croce', description: 'Stima dove cade il numero e segna il punto sulla retta.', icon: '↔', accent: '#b98a35', category: 'numeri',
  create(container, ctx) {
    css('linea', `.linp .bx-stage{touch-action:none;cursor:pointer}.linp .ln-q{text-align:center;font:var(--num-w) calc(48px*var(--num-k))/1.2 var(--f-num);color:var(--ai);margin:6px 0 0}.linp .ln-nudge{display:flex;justify-content:center;gap:14px;align-items:center}.linp .ln-nudge .key{width:64px;border:1.4px dashed #e6ebd266;border-radius:12px 9px 13px 8px}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty); let i = 0, at = STEPS / 2, shown = null, busy = false;
    const s = session(container, ctx, { cls: 'linp', category: 'numeri', note: L('Tocca la retta o trascina la tacca, poi conferma. Un piccolo scarto è ammesso.', 'Tap the line or drag the marker, then confirm. A small margin is allowed.') }), { p } = s, tick = rounds(p, P.rounds.length);
    const q = h('p', 'ln-q'), st = stage(p, 300, 150); if (p.board.before) p.board.before(q); else p.root.append(q); const base = canDraw() ? el('g', {}, st.svg) : null, mark = canDraw() ? el('g', {}, st.svg) : null;
    st.box.setAttribute('role', 'slider'); st.box.setAttribute('tabindex', '0'); st.box.setAttribute('aria-label', L('Posizione sulla retta', 'Position on the line'));
    const row = h('div', 'ln-nudge'), minus = h('button', 'key ln-less', '‹', { type: 'button', 'aria-label': L('Un po’ a sinistra', 'A little to the left') }), plus = h('button', 'key ln-more', '›', { type: 'button', 'aria-label': L('Un po’ a destra', 'A little to the right') }), ok = wordButton(L('conferma', 'confirm'), 'lnok', { cls: 'big ln-ok' }); row.append(minus, ok, plus); p.tools.append(row);
    const move = v => { if (s.done || busy) return; at = Math.max(0, Math.min(STEPS, v)); shown = null; render(); }; minus.addEventListener('click', () => move(at - 1)); plus.addEventListener('click', () => move(at + 1));
    const X = t => 20 + 260 * t, say = v => String(v).replace('-', '−');
    if (canDraw()) { let on = false; const go = e => { const b = st.box.getBoundingClientRect(); move(((e.clientX - b.left) / b.width * 300 - 20) / 260 * STEPS); }; st.box.addEventListener('pointerdown', e => { on = true; e.preventDefault(); try { st.box.setPointerCapture(e.pointerId); } catch {} go(e); }); st.box.addEventListener('pointermove', e => { if (on) go(e); }); for (const k of ['pointerup', 'pointercancel']) st.box.addEventListener(k, () => { on = false; }); st.box.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); move(at + d); } }); }
    function next(msg) { const r = P.rounds[i]; tick(i); at = STEPS / 2; shown = null; q.textContent = r.q.replace(' di ', L(' di ', ' of ')); if (base) { base.replaceChildren(); const w = pen('ln' + i); draw(base, w.line(14, 95, 286, 95), 'var(--ink)'); for (const t of [0, 1]) draw(base, w.line(X(t), 84, X(t), 106, { passes: 1 }), 'var(--ink)'); text(base, X(0) + 4, 132, say(r.a), 22); text(base, X(1) - 4, 132, say(r.b), 22); } render(); p.say(msg || L('Dove va?', 'Where does it go?')); }
    ok.addEventListener('click', () => {
      if (s.done || busy) return; const r = P.rounds[i], d = at / STEPS - r.pos; s.moves++;
      if (Math.abs(d) > P.slack) { s.wrong(d > 0 ? L('Troppo a destra.', 'Too far right.') : L('Troppo a sinistra.', 'Too far left.')); return; }
      shown = r.pos; render(); if (i === P.rounds.length - 1) { tick(i + 1); s.win(L('Che occhio!', 'What an eye!')); return; } s.right(L('Giusto! La tacca chiara è il punto esatto.', 'Right! The light mark is the exact spot.')); busy = true; s.timer(() => { busy = false; i++; next(); }, 900);
    });
    function render() { st.box.setAttribute('aria-valuemin', '0'); st.box.setAttribute('aria-valuemax', String(STEPS)); st.box.setAttribute('aria-valuenow', String(Math.round(at))); if (!mark) return; mark.replaceChildren(); const x = X(at / STEPS); el('path', { d: `M${x} 95L${x - 11} 68A13 13 0 1 1 ${x + 11} 68Z`, fill: 'var(--ai)', opacity: .9 }, mark); el('path', { d: `M${x} 88L${x} 104`, stroke: 'var(--ai)', 'stroke-width': 3, 'stroke-linecap': 'round' }, mark); if (shown !== null) el('path', { d: `M${X(shown)} 80L${X(shown)} 110`, stroke: '#fff', 'stroke-width': 2.5 }, mark); }
    ctx.setHint?.(() => { if (s.done || busy) return false; const r = P.rounds[i], lo = Math.floor(r.pos * 4) / 4; if (base) el('rect', { x: X(lo), y: 82, width: 65, height: 26, fill: 'var(--a)', opacity: .28 }, base); p.say(L('È nella zona colorata.', 'It is in the coloured area.')); return true; });
    next(); return () => s.end();
  },
};
