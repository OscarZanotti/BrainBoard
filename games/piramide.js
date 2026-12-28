import { session, numpad, dice, lv, L, h, css, range } from './base.js';
/* PIRAMIDE — ogni mattone vale la somma dei due su cui poggia. Dati minimi, soluzione unica. */
const LEVEL = [[3, 9, 0], [4, 9, 0], [4, 15, 0], [5, 15, 1], [6, 20, 2]]; // base, massimo alla base, quanti dati «scomodi»
export const build = base => { const rows = [base]; while (rows.at(-1).length > 1) { const r = rows.at(-1); rows.push(r.slice(1).map((v, i) => v + r[i])); } return rows; }; // riga 0 = base
const keyOf = (r, i) => r + ':' + i;
/** riempie per deduzione diretta (somma o differenza di due mattoni vicini) */
export function deduce(n, known) {
  const k = new Map(known); for (let more = true; more;) { more = false; for (let r = 1; r < n; r++) for (let i = 0; i < n - r; i++) { const a = k.get(keyOf(r - 1, i)), b = k.get(keyOf(r - 1, i + 1)), c = k.get(keyOf(r, i)); if (c === undefined && a !== undefined && b !== undefined) { k.set(keyOf(r, i), a + b); more = true; } else if (c !== undefined && a !== undefined && b === undefined) { k.set(keyOf(r - 1, i + 1), c - a); more = true; } else if (c !== undefined && b !== undefined && a === undefined) { k.set(keyOf(r - 1, i), c - b); more = true; } } }
  return k;
}
const binom = (n, k) => { let v = 1; for (let i = 0; i < k; i++) v = v * (n - i) / (i + 1); return Math.round(v); };
const vector = (n, r, i) => range(n, c => c >= i && c <= i + r ? binom(r, c - i) : 0);
export function rank(rows) { const m = rows.map(r => [...r]); let k = 0; for (let c = 0; c < (m[0]?.length || 0) && k < m.length; c++) { const p = m.findIndex((r, i) => i >= k && Math.abs(r[c]) > 1e-9); if (p < 0) continue; [m[k], m[p]] = [m[p], m[k]]; for (let i = k + 1; i < m.length; i++) { const f = m[i][c] / m[k][c]; for (let j = c; j < m[i].length; j++) m[i][j] -= f * m[k][j]; } k++; } return k; }
export function countSolutions(P) { return rank(P.givens.map(([r, i]) => vector(P.n, r, i))) === P.n ? 1 : 2; }
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [n, max, hard] = LEVEL[lv(difficulty)], D = dice(seed, 'piramide'), rows = build(range(n, () => D.int(1, max))), cells = rows.flatMap((r, y) => r.map((_, i) => [y, i]));
  for (let t = 0; ; t++) {
    const givens = []; for (const c of D.shuffle(cells)) { if (givens.length === n) break; if (rank([...givens, c].map(([r, i]) => vector(n, r, i))) === givens.length + 1) givens.push(c); }
    const full = deduce(n, givens.map(([r, i]) => [keyOf(r, i), rows[r][i]])).size === cells.length; if (hard === 0 ? !full : hard === 2 ? full : full && t < 4) continue; // «scomodo»: serve un'equazione
    if (hard === 0 && givens.filter(([r]) => r === 0).length > n - 2 + (n < 4 ? 1 : 0)) continue;
    return { n, rows, givens: givens.sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
  }
}
export const isSolved = (P, rows) => rows.every((r, y) => r.every((v, i) => v > 0 && (!y || v === rows[y - 1][i] + rows[y - 1][i + 1]))) && P.givens.every(([r, i]) => rows[r][i] === P.rows[r][i]);
export const game = {
  id: 'piramide', title: 'Piramide', subtitle: 'Mattone su mattone', description: 'Completa la piramide: ogni mattone è la somma dei due su cui poggia.', icon: '△', accent: '#b98a35', category: 'numeri',
  create(container, ctx) {
    css('piramide', `.pirp .pi-wall{display:flex;flex-direction:column-reverse;gap:5px;margin:12px 0 6px}.pirp .pi-row{display:flex;justify-content:center;gap:5px}.pirp .pi-brick{width:calc((100% - 25px)/var(--n));max-width:92px;min-height:48px;font:var(--num-w) calc(min(25px,150px/var(--n))*var(--num-k))/1 var(--f-num);color:var(--ai);border:1.4px dashed #e6ebd280;border-radius:7px 4px 8px 5px}.pirp .pi-brick.given{color:var(--ink);border:1.6px solid #e6ebd2aa;background:#ffffff0c}.pirp .pi-brick[aria-pressed=true]{border:2px solid var(--ai);background:color-mix(in srgb,var(--a) 18%,transparent)}.pirp .pi-brick.bad{color:var(--red);border-color:var(--red)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), given = new Set(P.givens.map(c => keyOf(...c))), rows = P.rows.map((r, y) => r.map((v, i) => given.has(keyOf(y, i)) ? v : 0)), order = P.rows.flatMap((r, y) => r.map((_, i) => [y, i])).filter(c => !given.has(keyOf(...c))); let sel = order[0], fresh = true, checked = false;
    const s = session(container, ctx, { cls: 'pirp', category: 'numeri', flow: true, note: L('Ogni mattone è la somma dei due sotto. Tocca un mattone vuoto e scrivi il numero.', 'Each brick is the sum of the two below it. Tap an empty brick and write the number.') }), { p } = s;
    const wall = h('div', 'pi-wall'); wall.style.setProperty('--n', P.n); p.board.append(wall);
    const bricks = P.rows.map((r, y) => { const line = h('div', 'pi-row'); wall.append(line); return r.map((_, i) => { const g = given.has(keyOf(y, i)), b = h('button', 'pi-brick' + (g ? ' given' : ''), '', { type: 'button' }); b.disabled = g; b.addEventListener('click', () => { if (s.done) return; sel = [y, i]; fresh = true; render(); }); line.append(b); return b; }); });
    numpad(p.tools, k => {
      if (s.done || !sel) return; const [y, i] = sel;
      if (k === '!') { const at = order.findIndex(c => c[0] === y && c[1] === i), next = [...order.slice(at + 1), ...order.slice(0, at)].find(c => !rows[c[0]][c[1]]); if (next) { sel = next; fresh = true; } check(); render(checked); return; }
      if (k === '<') rows[y][i] = Math.floor(rows[y][i] / 10); else { const v = fresh ? +k : rows[y][i] * 10 + +k; if (v > 999) return; rows[y][i] = v; } fresh = false; checked = false; s.moves++; ctx.feedback?.('tap'); render(); if (isSolved(P, rows)) { sel = null; render(); s.win(L('Piramide completa!', 'The pyramid is complete!')); }
    });
    const badAt = (y, i) => y > 0 && rows[y][i] && rows[y - 1][i] && rows[y - 1][i + 1] && rows[y][i] !== rows[y - 1][i] + rows[y - 1][i + 1];
    function check() { if (checked || rows.some(r => r.includes(0)) || isSolved(P, rows)) return; checked = true; s.wrong(L('I mattoni in rosso non tornano.', 'The red bricks don’t add up.')); }
    function render(keep) { bricks.forEach((r, y) => r.forEach((b, i) => { const v = rows[y][i], g = given.has(keyOf(y, i)); b.textContent = v ? String(v) : ''; b.className = 'pi-brick' + (g ? ' given' : '') + (checked && badAt(y, i) ? ' bad' : ''); b.setAttribute('aria-pressed', String(!!sel && sel[0] === y && sel[1] === i)); b.setAttribute('aria-label', L(`Fila ${y + 1} dal basso, mattone ${i + 1}: ${v || 'vuoto'}`, `Row ${y + 1} from the bottom, brick ${i + 1}: ${v || 'empty'}`)); })); const n = rows.flat().filter(v => !v).length; if (!keep && !s.done) p.say(n ? L(`Mattoni da completare: ${n}`, `Bricks to complete: ${n}`) : L('Tocca → per controllare.', 'Tap → to check.')); }
    ctx.setHint?.(() => { if (s.done) return false; const known = deduce(P.n, P.rows.flatMap((r, y) => r.map((v, i) => [keyOf(y, i), rows[y][i], v])).filter(([, a, v]) => a === v).map(([k, a]) => [k, a])), c = order.find(([y, i]) => rows[y][i] !== P.rows[y][i] && known.has(keyOf(y, i))) || order.find(([y, i]) => rows[y][i] !== P.rows[y][i]); if (!c) return false; const [y, i] = c; rows[y][i] = P.rows[y][i]; sel = order.find(([a, b]) => !rows[a][b]) || c; fresh = true; checked = false; s.moves++; render(); if (isSolved(P, rows)) { sel = null; render(); s.win(L('Piramide completa!', 'The pyramid is complete!')); } else p.say(L(`Qui va ${P.rows[y][i]}.`, `${P.rows[y][i]} goes here.`)); return true; });
    render(); return () => s.end();
  },
};
