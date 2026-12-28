import { session, dice, lv, L, h, css, range } from './base.js';
/* CIFRARIO — un'addizione in codice: a ogni lettera una cifra diversa. La soluzione è una sola. */
const LEVEL = [[2, 4], [2, 6], [3, 7], [3, 9], [4, 10]], ALFA = 'ABCDEFGHKLMNPRSTUVXZ'; // cifre degli addendi, lettere diverse al massimo
export function countSolutions(P, limit = 2) {
  const map = { ...P.givens }, used = new Set(Object.values(map)), lead = new Set(P.words.map(w => w[0])), W = P.words, len = W[2].length; let n = 0;
  const at = (w, c) => w[w.length - 1 - c];
  (function col(c, row, carry, sum) {
    if (n >= limit) return; if (c === len) { if (!carry) n++; return; }
    const ch = at(W[row], c), assign = (v, next) => { const had = ch in map; if (had ? map[ch] !== v : used.has(v) || (v === 0 && lead.has(ch))) return; if (!had) { map[ch] = v; used.add(v); } next(); if (!had) { delete map[ch]; used.delete(v); } };
    if (row === 2) { const t = sum + carry; assign(t % 10, () => col(c + 1, 0, Math.floor(t / 10), 0)); return; }
    if (ch === undefined) { col(c, row + 1, carry, sum); return; } if (ch in map) { col(c, row + 1, carry, sum + map[ch]); return; } for (let v = 0; v < 10 && n < limit; v++) assign(v, () => col(c, row + 1, carry, sum + v));
  })(0, 0, 0, 0);
  return n;
}
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const l = lv(difficulty), [k, max] = LEVEL[l], D = dice(seed, 'cifrario'), lo = 10 ** (k - 1), hi = 10 ** k - 1;
  for (;;) {
    const a = D.int(lo, hi), b = D.int(lo, hi), nums = [a, b, a + b].map(String), digits = [...new Set(nums.join(''))]; if (digits.length > max || digits.length < Math.min(max, k * 2 + 1) - 1 || a === b) continue;
    const letters = D.shuffle([...ALFA]).slice(0, digits.length), to = Object.fromEntries(digits.map((d, i) => [d, letters[i]])), P = { words: nums.map(x => [...x].map(d => to[d]).join('')), solution: Object.fromEntries(digits.map((d, i) => [letters[i], +d])), givens: {} };
    const most = [2, 2, 3, 3, 3][l]; for (const c of D.shuffle(letters)) { if (countSolutions(P) === 1) break; P.givens[c] = P.solution[c]; }
    if (Object.keys(P.givens).length > most || (l < 2 && !Object.keys(P.givens).length)) continue; return P;
  }
}
export function isSolved(P, map) { const v = Object.values(map), n = P.words.map(w => +[...w].map(c => map[c]).join('')); return P.words.join('').split('').every(c => map[c] !== undefined) && new Set(v).size === v.length && P.words.every(w => map[w[0]] !== 0) && n[0] + n[1] === n[2]; }
export const game = {
  id: 'cifrario', title: 'Cifrario', subtitle: 'Numeri travestiti', description: 'Ogni lettera nasconde una cifra diversa: fai tornare l’addizione.', icon: 'A=1', accent: '#b98a35', category: 'numeri',
  create(container, ctx) {
    css('cifrario', `.cifp .ci-sum{display:grid;gap:6px;justify-content:end;width:fit-content;margin:16px auto}.cifp .ci-row{display:flex;justify-content:flex-end;gap:6px}.cifp .ci-row.tot{border-top:2.4px solid var(--ink);padding-top:9px}.cifp .ci-plus{align-self:center;font-size:32px;margin-right:8px;color:var(--ink-soft)}
.cifp .ci-cell{width:52px;height:68px;display:grid;grid-template-rows:20px 1fr;place-items:center;border:1.5px dashed #e6ebd280;border-radius:9px 6px 10px 7px;font:var(--num-w) calc(33px*var(--num-k))/1 var(--f-num);color:var(--ai)}.cifp .ci-cell small{font:18px/1 var(--f-title);color:var(--ink-soft)}.cifp .ci-cell.given{color:var(--ink);border-style:solid}.cifp .ci-cell[aria-pressed=true]{border:2px solid var(--ai);background:color-mix(in srgb,var(--a) 18%,transparent)}.cifp .key.used{opacity:.35}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), map = { ...P.givens }, letters = [...new Set(P.words.join(''))], todo = () => letters.find(c => map[c] === undefined); let sel = todo();
    const s = session(container, ctx, { cls: 'cifp', category: 'numeri', flow: true, note: L('Lettere uguali, cifre uguali; lettere diverse, cifre diverse. Nessun numero comincia con zero.', 'Same letter, same digit; different letters, different digits. No number starts with zero.') }), { p } = s;
    const sum = h('div', 'ci-sum'), cells = []; p.board.append(sum);
    P.words.forEach((w, r) => { const row = h('div', 'ci-row' + (r === 2 ? ' tot' : '')); if (r === 1) row.append(h('span', 'ci-plus', '+')); for (const c of w) { const b = h('button', 'ci-cell' + (c in P.givens ? ' given' : ''), null, { type: 'button' }), v = h('span', ''); b.append(h('small', '', c), v); b.disabled = c in P.givens; b.addEventListener('click', () => { if (!s.done) { sel = c; render(); } }); row.append(b); cells.push([c, b, v]); } sum.append(row); });
    const keys = h('div', 'keys'); keys.style.setProperty('--k', 5); p.tools.append(keys); const kb = range(10, k => { const v = (k + 1) % 10, b = h('button', 'key ci-key', String(v), { type: 'button' }); b.addEventListener('click', () => put(v)); keys.append(b); return [v, b]; });
    function put(v) {
      if (s.done || !sel) return; if (Object.keys(P.givens).some(c => P.givens[c] === v)) { p.say(L('Questa cifra è già assegnata.', 'This digit is already taken.'), true); return; }
      s.moves++; const same = map[sel] === v; for (const c of letters) if (map[c] === v) delete map[c]; if (same) { render(); return; } map[sel] = v; const next = todo();
      if (next) { sel = next; ctx.feedback?.('tap'); render(); return; }
      render(true); if (isSolved(P, map)) { sel = null; render(); s.win(L('Codice decifrato!', 'Code cracked!')); } else s.wrong(P.words.some(w => map[w[0]] === 0) ? L('Un numero comincia con zero.', 'A number starts with zero.') : L('L’addizione non torna.', 'The sum doesn’t work out.'));
    }
    function render(keep) { cells.forEach(([c, b, v]) => { v.textContent = map[c] === undefined ? '' : String(map[c]); b.setAttribute('aria-pressed', String(c === sel)); b.setAttribute('aria-label', L(`Lettera ${c}: ${map[c] ?? 'da trovare'}`, `Letter ${c}: ${map[c] ?? 'to find'}`)); }); kb.forEach(([v, b]) => b.classList.toggle('used', Object.values(map).includes(v))); if (!keep && !s.done && sel) p.say(L(`Che cifra è ${sel}?`, `Which digit is ${sel}?`)); }
    ctx.setHint?.(() => { if (s.done) return false; const c = letters.find(x => map[x] !== P.solution[x]); if (!c) return false; delete map[c]; sel = c; put(P.solution[c]); if (!s.done && todo()) p.say(L(`${c} vale ${P.solution[c]}.`, `${c} is ${P.solution[c]}.`)); return true; });
    render(); return () => s.end();
  },
};
