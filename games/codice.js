import { session, actions, dice, lv, L, range, h, css } from './base.js';
/* CODICE — deduci la combinazione dai tentativi già fatti: per ognuno si sa quante cifre sono giuste e quante fuori posto. */
const LEVEL = [[3, 4, false], [3, 5, false], [4, 6, false], [4, 7, true], [5, 7, true]]; // cifre, cifre possibili, ripetizioni
export function score(a, b) {
  let good = 0; const x = {}, y = {};
  a.forEach((v, i) => { if (v === b[i]) good++; else { x[v] = (x[v] || 0) + 1; y[b[i]] = (y[b[i]] || 0) + 1; } });
  return [good, Object.keys(x).reduce((t, k) => t + Math.min(x[k], y[k] || 0), 0)];
}
export const fits = (code, clue) => { const s = score(clue.code, code); return s[0] === clue.good && s[1] === clue.near; };
function allCodes(len, n, rep) { let out = [[]]; for (let i = 0; i < len; i++) out = out.flatMap(c => range(n, k => k + 1).filter(v => rep || !c.includes(v)).map(v => [...c, v])); return out; }
export const countSolutions = P => allCodes(P.len, P.max, P.rep).filter(c => P.clues.every(q => fits(c, q))).length;
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [len, max, rep] = LEVEL[lv(difficulty)], D = dice(seed, 'codice'), all = allCodes(len, max, rep), solution = D.pick(all);
  let left = all, clues = [];
  while (left.length > 1) {
    const code = D.pick(all), [good, near] = score(code, solution), q = { code, good, near }; if (good === len) continue;
    const next = left.filter(c => fits(c, q)); if (next.length === left.length) continue; left = next; clues.push(q);
  }
  for (const q of [...clues]) { const rest = clues.filter(x => x !== q); if (all.filter(c => rest.every(x => fits(c, x))).length === 1) clues = rest; }
  return { len, max, rep, clues, solution };
}
export const isSolved = (P, code) => code.length === P.len && P.clues.every(q => fits(code, q));
export const game = {
  id: 'codice', title: 'Codice', subtitle: 'Apri la cassaforte', description: 'Deduci la combinazione segreta dai tentativi già fatti.', icon: '✱', accent: '#4f78a8', category: 'logica',
  create(container, ctx) {
    const P = generatePuzzle(ctx.seed, ctx.difficulty), code = Array(P.len).fill(0); let sel = 0;
    const s = session(container, ctx, { cls: 'codp', category: 'logica', flow: true, note: L('Punto pieno: una cifra giusta al posto giusto. Cerchio vuoto: una cifra giusta ma fuori posto.', 'Full dot: a right digit in the right place. Empty ring: a right digit in the wrong place.') + ' ' + (P.rep ? L('Le cifre possono ripetersi.', 'Digits can repeat.') : L('Le cifre sono tutte diverse.', 'All digits are different.')) }), { p } = s;
    style();
    const rows = P.clues.map(q => {
      const r = h('div', 'cod-row', null, { role: 'img', 'aria-label': L(`${q.code.join(' ')}: ${q.good} al posto giusto, ${q.near} fuori posto`, `${q.code.join(' ')}: ${q.good} in the right place, ${q.near} in the wrong place`) });
      q.code.forEach(v => r.append(h('span', 'cod-d', String(v)))); const pegs = h('span', 'cod-pegs');
      range(q.good, () => pegs.append(h('i', 'full'))); range(q.near, () => pegs.append(h('i'))); if (!q.good && !q.near) pegs.append(h('span', 'cod-none', L('nessuna', 'none')));
      r.append(pegs); p.board.append(r); return r;
    });
    const now = h('div', 'cod-row cod-now', null, { role: 'group', 'aria-label': L('La tua combinazione', 'Your combination') });
    const slots = code.map((_, i) => { const b = h('button', 'cod-slot', '', { type: 'button' }); b.addEventListener('click', () => { sel = i; render(); }); now.append(b); return b; }); p.board.append(now);
    const keys = h('div', 'keys'); keys.style.setProperty('--k', P.max); p.tools.append(keys);
    range(P.max, k => { const b = h('button', 'key cod-key', String(k + 1), { type: 'button' }); b.addEventListener('click', () => put(k + 1)); keys.append(b); });
    actions(p.tools, [[L('svuota', 'clear'), () => { if (s.done) return; code.fill(0); sel = 0; render(); }]]);
    function put(v) {
      if (s.done) return; code[sel] = v; s.moves++; rows.forEach(r => r.classList.remove('bad'));
      const free = code.indexOf(0);
      if (free < 0) {
        if (isSolved(P, code) && (P.rep || new Set(code).size === P.len)) { sel = -1; render(); s.win(L('Cassaforte aperta!', 'The safe is open!')); return; }
        const bad = P.clues.findIndex(q => !fits(code, q)); if (bad >= 0) rows[bad].classList.add('bad');
        s.wrong(bad >= 0 ? L(`Non va d’accordo con la riga ${bad + 1}.`, `It doesn’t agree with row ${bad + 1}.`) : L('Le cifre devono essere tutte diverse.', 'The digits must all be different.')); render(true); return;
      }
      sel = code[(sel + 1) % P.len] ? free : (sel + 1) % P.len; render();
    }
    function render(keep) { slots.forEach((b, i) => { b.textContent = code[i] ? String(code[i]) : ''; b.setAttribute('aria-pressed', String(i === sel)); b.setAttribute('aria-label', L(`Posizione ${i + 1}: ${code[i] || 'vuota'}`, `Position ${i + 1}: ${code[i] || 'empty'}`)); }); if (!keep && !s.done) p.say(L('Scegli le cifre.', 'Choose the digits.')); }
    ctx.setHint?.(() => { const i = P.solution.findIndex((v, k) => code[k] !== v); if (i < 0 || s.done) return false; sel = i; put(P.solution[i]); if (!s.done) p.say(L(`La cifra ${i + 1} è ${P.solution[i]}.`, `Digit ${i + 1} is ${P.solution[i]}.`)); return true; });
    render(); return () => s.end();
  },
};
const style = () => css('codice', `
.codp .cod-row{display:flex;align-items:center;justify-content:center;gap:9px;padding:2px 0;border-radius:8px}
.codp .cod-row.bad{background:#f6a0a126}
.codp .cod-d{width:36px;height:36px;display:grid;place-items:center;font:var(--num-w) calc(25px*var(--num-k))/1 var(--f-num);border:1.3px solid #e6ebd266;border-radius:8px 6px 9px 5px}
.codp .cod-pegs{width:92px;display:flex;gap:6px;padding-left:10px;align-items:center;font:16px/1 var(--f-note);color:var(--ink-soft)}
.codp .cod-pegs i{width:12px;height:12px;border-radius:50%;border:2px solid var(--ai)}.codp .cod-pegs i.full{background:var(--ai)}
.codp .cod-now{margin-top:10px;padding-top:12px;border-top:1.5px dashed #e6ebd240;border-radius:0}
.codp .cod-slot{width:52px;height:56px;font:var(--num-w) calc(33px*var(--num-k))/1 var(--f-num);color:var(--ai);border:1.6px dashed #e6ebd280;border-radius:9px 6px 10px 7px}
.codp .cod-slot[aria-pressed=true]{border:2px solid var(--ai);background:color-mix(in srgb,var(--a) 16%,transparent)}`);
