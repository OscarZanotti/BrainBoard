import { session, rounds, stage, actions, dice, lv, L, h, css, range, draw, pen, el, canDraw } from './base.js';
/* BICCHIERI — segui con gli occhi il bicchiere che nasconde la pallina. */
const LEVEL = [[3, 3, 720, 3], [3, 5, 560, 3], [3, 7, 430, 4], [4, 8, 390, 4], [5, 10, 340, 4]]; // bicchieri, scambi, durata, turni
export const PAUSE = 90;
export function generatePuzzle(seed = 0, difficulty = 'normal') { const [n, k, ms, t] = LEVEL[lv(difficulty)], D = dice(seed, 'bicchieri'); return { n, ms, rounds: range(t, i => { const swaps = []; let last = ''; while (swaps.length < k + i) { const [a, b] = D.shuffle(range(n)).slice(0, 2).sort((x, y) => x - y); if (a + '-' + b === last && n > 2 && D.chance(.8)) continue; last = a + '-' + b; swaps.push([a, b]); } return { ball: D.int(0, n - 1), swaps }; }) }; }
/** posto finale di ogni bicchiere */
export function places(n, swaps) { const at = range(n); for (const [a, b] of swaps) { const x = at.indexOf(a), y = at.indexOf(b); at[x] = b; at[y] = a; } return at; }
export const isSolved = (P, picks) => P.rounds.every((r, i) => picks[i] === r.ball);
export const game = {
  id: 'bicchieri', title: 'Bicchieri', subtitle: 'Occhio alla pallina', description: 'Segui il bicchiere che nasconde la pallina mentre si mescolano.', icon: '∩', accent: '#8865ad', category: 'memoria',
  create(container, ctx) {
    css('bicchieri', `.bicp .bc-cup{position:absolute;top:22%;left:0;width:calc(100%/var(--n));height:62%;transform:translateX(calc(var(--at)*100%));transition:transform var(--ms,0ms) ease-in-out;z-index:1}.bicp .bc-cup.front{z-index:2}.bicp .bc-cup svg{width:100%;height:100%;overflow:visible}.bicp .bc-cup.up .bc-g{transform:translateY(-34px)}.bicp .bc-g{transition:transform .2s}.bicp .bc-cup.no{opacity:.4}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), { n } = P; let i = 0, phase = 'show';
    const s = session(container, ctx, { cls: 'bicp', category: 'memoria', note: L('La pallina è sotto un bicchiere. Tocca «mescola», segui il bicchiere e poi indicalo.', 'The ball is under one cup. Tap “shuffle”, follow the cup, then point to it.') }), { p } = s, tick = rounds(p, P.rounds.length), st = stage(p, 300, 190), box = h('div'); p.tools.append(box); st.box.style.setProperty('--n', n);
    const cups = range(n, k => { const b = h('button', 'bc-cup', null, { type: 'button' }), v = el('svg', { viewBox: '0 0 100 130', 'aria-hidden': 'true' }), ball = el('circle', { cx: 50, cy: 112, r: 13, fill: '#e58f6d', class: 'bc-ball' }, v), g = el('g', { class: 'bc-g' }, v); if (canDraw()) { el('path', { d: 'M24 18L76 18L90 124L10 124Z', fill: '#2b5048' }, g); const q = pen('bc' + k); for (const a of [[24, 18, 76, 18], [76, 18, 90, 124], [90, 124, 10, 124], [10, 124, 24, 18], [20, 46, 80, 46]]) draw(g, q.line(...a, { passes: 1 }), 'var(--ai)'); } b.append(v); b.addEventListener('click', () => pick(k)); st.box.append(b); return { b, ball }; });
    const seat = (at, ms) => cups.forEach(({ b }, k) => { b.style.setProperty('--ms', ms + 'ms'); b.style.setProperty('--at', at[k]); });
    function show(msg) { phase = 'show'; tick(i); seat(range(n), 0); cups.forEach(({ b, ball }, k) => { b.className = 'bc-cup' + (k === P.rounds[i].ball ? ' up' : ''); b.disabled = true; ball.setAttribute('opacity', k === P.rounds[i].ball ? 1 : 0); b.setAttribute('aria-label', L(`Bicchiere ${k + 1}${k === P.rounds[i].ball ? ', con la pallina' : ''}`, `Cup ${k + 1}${k === P.rounds[i].ball ? ', with the ball' : ''}`)); }); box.replaceChildren(); actions(box, [[L('mescola', 'shuffle'), run, 'big bc-go']]); p.say(msg || L('Guarda dov’è la pallina.', 'See where the ball is.')); }
    function run() {
      if (phase !== 'show') return; phase = 'run'; box.replaceChildren(); const r = P.rounds[i]; p.say(L('Seguila…', 'Follow it…')); cups.forEach(({ b }) => b.classList.remove('up'));
      let k = 0; const step = () => { cups.forEach(({ b }) => b.classList.remove('front')); cups.forEach(({ ball }) => ball.setAttribute('opacity', 0)); if (k === r.swaps.length) { ready(); return; } const before = places(n, r.swaps.slice(0, k)), at = places(n, r.swaps.slice(0, k + 1)), [a] = r.swaps[k]; cups[before.indexOf(a)].b.classList.add('front'); seat(at, P.ms); k++; s.timer(step, P.ms + PAUSE); }; s.timer(step, 350);
    }
    function ready() { phase = 'pick'; const at = places(n, P.rounds[i].swaps); cups.forEach(({ b }, k) => { b.disabled = false; b.setAttribute('aria-label', L(`Posto ${at[k] + 1}`, `Place ${at[k] + 1}`)); }); p.say(L('Sotto quale bicchiere è?', 'Which cup is it under?')); }
    function pick(k) {
      if (s.done || phase !== 'pick') return; s.moves++; const { b, ball } = cups[k]; b.classList.add('up'); if (k !== P.rounds[i].ball) { b.disabled = true; b.classList.add('no'); s.wrong(L('Vuoto! Riprova.', 'Empty! Try again.')); return; }
      ball.setAttribute('opacity', 1); phase = 'over'; if (i === P.rounds.length - 1) { tick(i + 1); s.win(L('Non ti è sfuggita!', 'You never lost it!')); return; } s.right(L('Eccola!', 'There it is!')); s.timer(() => { i++; show(); }, 850);
    }
    ctx.setHint?.(() => { if (s.done || phase !== 'pick') return false; const k = cups.findIndex(({ b }, j) => !b.disabled && j !== P.rounds[i].ball); if (k < 0) return false; cups[k].b.disabled = true; cups[k].b.classList.add('up', 'no'); p.say(L('Questo è vuoto.', 'This one is empty.')); return true; });
    show(); return () => s.end();
  },
};
