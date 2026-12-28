import { session, actions, rounds, dice, lv, L, h, css, range } from './base.js';
/* BERSAGLIO — usa tutti i numeri e le quattro operazioni per arrivare esattamente al totale. */
const LEVEL = [[2, 3, 6, '+-'], [3, 3, 9, '+-×'], [3, 4, 9, '+-×'], [3, 4, 12, '+-×÷'], [3, 5, 12, '+-×÷']]; // turni, numeri, massimo, operazioni
export const calc = (a, op, b) => op === '+' ? a + b : op === '-' ? (a > b ? a - b : null) : op === '×' ? a * b : b && a % b === 0 ? a / b : null;
/** passi [i, op, j] che portano al bersaglio usando tutti i numeri, o null */
export function solve(nums, target, ops) {
  if (nums.length === 1) return nums[0] === target ? [] : null;
  for (let i = 0; i < nums.length; i++) for (let j = 0; j < nums.length; j++) { if (i === j) continue; for (const op of ops) { if (i > j && '+×'.includes(op)) continue; const v = calc(nums[i], op, nums[j]); if (v === null || v > 5000) continue; const rest = nums.filter((_, k) => k !== i && k !== j), way = solve([...rest, v], target, ops); if (way) return [[i, op, j], ...way]; } }
  return null;
}
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const l = lv(difficulty), [n, k, max, ops] = LEVEL[l], D = dice(seed, 'bersaglio');
  return { ops, rounds: range(n, () => { for (;;) {
    const nums = range(k, () => D.int(l ? 2 : 1, max)); let v = [...nums]; const used = new Set();
    while (v.length > 1) { v = D.shuffle(v); const op = D.pick([...ops]), r = calc(v[0], op, v[1]); if (r === null || r === 0) continue; used.add(op); v = [...v.slice(2), r]; }
    if (v[0] < 5 || v[0] > [20, 60, 100, 150, 300][l] || nums.includes(v[0]) || used.size < Math.min(k - 1, l < 1 ? 1 : 2) || (l > 0 && nums.reduce((a, b) => a + b) === v[0])) continue;
    return { nums, target: v[0] };
  } }) };
}
export const isSolved = (r, left) => left.length === 1 && left[0] === r.target;
export const game = {
  id: 'bersaglio', title: 'Bersaglio', subtitle: 'Quattro operazioni', description: 'Combina tutti i numeri con le operazioni e arriva al totale esatto.', icon: '◎', accent: '#b98a35', category: 'numeri',
  create(container, ctx) {
    css('bersaglio', `.berp .be-goal{text-align:center;font:var(--num-w) calc(58px*var(--num-k))/1.1 var(--f-num);color:var(--ai);margin:8px 0}.berp .be-goal small{display:block;font:17px/1 var(--f-note);color:var(--ink-soft)}
.berp .be-nums,.berp .be-ops{display:flex;justify-content:center;flex-wrap:wrap;gap:9px;margin:8px 0}.berp .be-num{min-width:62px;min-height:62px;padding:4px 10px;font:var(--num-w) calc(30px*var(--num-k))/1 var(--f-num);border:1.6px solid #e6ebd299;border-radius:12px 8px 13px 9px}.berp .be-op{width:58px;height:54px;font:var(--num-w) calc(32px*var(--num-k))/1 var(--f-num);border:1.4px dashed #e6ebd266;border-radius:50%}
.berp [aria-pressed=true]{color:var(--ai);border:2.4px solid var(--ai);background:color-mix(in srgb,var(--a) 18%,transparent)}.berp .be-log{text-align:center;min-height:2.6em;font:18px/1.3 var(--f-note);color:var(--ink-soft)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty); let i = 0, nums = [], a = -1, op = '', past = [], log = [];
    const s = session(container, ctx, { cls: 'berp', category: 'numeri', flow: true, note: L('Tocca un numero, un’operazione e un altro numero: il risultato prende il loro posto. Vanno usati tutti.', 'Tap a number, an operation and another number: the result takes their place. You must use them all.') }), { p } = s, tick = rounds(p, P.rounds.length);
    const goal = h('div', 'be-goal'), row = h('div', 'be-nums'), opsRow = h('div', 'be-ops'), out = h('div', 'be-log'); p.board.append(goal, row, opsRow, out);
    const label = { '+': L('più', 'plus'), '-': L('meno', 'minus'), '×': L('per', 'times'), '÷': L('diviso', 'divided by') };
    const opB = [...P.ops].map(o => { const b = h('button', 'be-op', o === '-' ? '−' : o, { type: 'button', 'aria-label': label[o] }); b.addEventListener('click', () => { if (s.done) return; if (a < 0) { p.say(L('Prima scegli un numero.', 'Choose a number first.')); return; } op = o; render(); }); opsRow.append(b); return b; });
    const [undo] = actions(p.tools, [[L('annulla', 'undo'), () => { if (s.done || !past.length) return; nums = past.pop(); log.pop(); a = -1; op = ''; render(); }], [L('ricomincia', 'restart'), () => { if (!s.done) start(); }]]);
    function start(msg) { nums = [...P.rounds[i].nums]; past = []; log = []; a = -1; op = ''; tick(i); goal.replaceChildren(h('small', '', L('arriva a', 'make')), h('span', '', String(P.rounds[i].target))); render(msg); }
    function step(x, o, y) {
      const v = calc(nums[x], o, nums[y]); if (v === null) { a = -1; op = ''; render(o === '÷' ? L('La divisione deve essere esatta.', 'The division must be exact.') : L('Il risultato deve essere più di zero.', 'The result must be more than zero.')); return; }
      past.push(nums); log.push(`${nums[x]} ${o === '-' ? '−' : o} ${nums[y]} = ${v}`); nums = [...nums.filter((_, k) => k !== x && k !== y), v]; s.moves++; a = nums.length > 1 ? nums.length - 1 : -1; op = '';
      if (nums.length > 1) { ctx.feedback?.('tap'); render(); return; }
      if (!isSolved(P.rounds[i], nums)) { render(); s.wrong(L(`Hai fatto ${v}, ma serve ${P.rounds[i].target}. Annulla e riprova.`, `You made ${v}, but you need ${P.rounds[i].target}. Undo and try again.`)); return; }
      if (++i === P.rounds.length) { i--; render(); tick(i + 1); s.win(L('Bersaglio centrato!', 'Bullseye!')); return; } s.right(); start(L('Centrato! Ecco il prossimo.', 'Bullseye! Here’s the next one.'));
    }
    function tap(k) { if (s.done) return; if (a < 0 || !op || a === k) { a = a === k ? -1 : k; op = ''; render(); return; } step(a, op, k); }
    function render(msg) {
      row.replaceChildren(); nums.forEach((v, k) => { const b = h('button', 'be-num', String(v), { type: 'button', 'aria-pressed': String(k === a) }); b.addEventListener('click', () => tap(k)); row.append(b); });
      opB.forEach((b, k) => b.setAttribute('aria-pressed', String(op === P.ops[k]))); out.replaceChildren(); log.forEach(t => out.append(h('div', '', t))); undo.disabled = !past.length;
      if (!s.done) p.say(msg || (a < 0 ? L('Scegli un numero.', 'Choose a number.') : !op ? L('Scegli l’operazione.', 'Choose the operation.') : L('Ora l’altro numero.', 'Now the other number.')));
    }
    ctx.setHint?.(() => { if (s.done) return false; let way = nums.length > 1 ? solve(nums, P.rounds[i].target, P.ops) : null; while (!way && past.length) { nums = past.pop(); log.pop(); way = solve(nums, P.rounds[i].target, P.ops); } if (!way?.length) return false; const [x, o, y] = way[0], t = `${nums[x]} ${o === '-' ? '−' : o} ${nums[y]}`, last = nums.length === 2; step(x, o, y); if (!last) p.say(L(`Comincia con ${t}.`, `Start with ${t}.`)); return true; });
    start(); return () => s.end();
  },
};
