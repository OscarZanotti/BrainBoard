// Base comune dei giochi della v0.12: dadi seminati, partita (mosse, errori, timer, pulizia), scelte, tastierini, palco SVG.
// I testi di questi giochi stanno accanto al codice in due lingue: L('italiano', 'english'). La radice porta translate="no",
// quindi il dizionario ui/en.js serve solo per titolo, sottotitolo e descrizione.
import { paper, wordButton, boxButton, later, css, h, el, ink, Pen, material, canDraw } from '../ui/kit.js';
import { lang } from '../ui/i18n.js';
export * from '../ui/kit.js';
export const L = (it, en) => lang() === 'en' ? en : it;
export const lv = d => { const i = ['beginner', 'easy', 'normal', 'hard', 'expert'].indexOf(d); return i < 0 ? 2 : i; };
export const range = (n, fn = i => i) => Array.from({ length: n }, (_, i) => fn(i));

/** generatore deterministico: stesso seme e stesso gioco, stesso puzzle */
export function dice(seed, salt) {
  let s = Number(seed) >>> 0;
  for (const c of salt) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), s | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const shuffle = list => { const v = [...list]; for (let i = v.length - 1; i > 0; i--) { const j = int(0, i); [v[i], v[j]] = [v[j], v[i]]; } return v; };
  return { r, int, shuffle, pick: list => list[int(0, list.length - 1)], chance: p => r() < p };
}

const STYLE = `
.bx .bx-head{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0 4px;font:calc(17px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.bx .bx-ticks{display:flex;gap:7px;min-height:16px;align-items:center}
.bx .bx-ticks i{display:block;width:4px;height:16px;border-radius:2px;background:var(--faint);transform:rotate(6deg)}
.bx .bx-ticks i.done{background:var(--ai)}.bx .bx-ticks i.now{background:var(--ink)}
.bx .bx-stage{position:relative;width:min(100cqw,100cqh*var(--w)/var(--h));aspect-ratio:var(--w)/var(--h)}
.bx .bx-stage>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.bx.bx-flow .pp-board{aspect-ratio:auto;container-type:inline-size;min-height:0;display:flex;flex-direction:column;align-items:stretch;gap:6px;overflow-y:auto;overflow-x:hidden}
.bx .bx-opts{display:grid;grid-template-columns:repeat(var(--k,2),minmax(0,1fr));gap:8px;width:100%;max-width:480px;margin:0 auto}
.bx .bx-opt{position:relative;min-height:54px;padding:8px 10px;display:grid;place-items:center;text-align:center;font:var(--num-w) calc(22px*var(--num-k))/1.12 var(--f-num);color:var(--ink);overflow-wrap:anywhere}
.bx .bx-opts.long .bx-opt{min-height:48px;font-size:calc(18px*var(--num-k))}
.bx .bx-opt>.bx-pic{width:min(100%,96px);aspect-ratio:1;overflow:visible}
.bx .bx-opts.pics .bx-opt{padding:4px}
.bx .bx-opt.no{opacity:.3;text-decoration:line-through}
.bx .bx-opt[aria-pressed=true]{color:var(--ai);background:color-mix(in srgb,var(--a) 20%,transparent);border-radius:10px}
.bx .bx-ask{margin:0 0 8px;text-align:center;font:var(--title-w) calc(21px*var(--title-k))/1.15 var(--f-title);color:var(--ink);text-wrap:balance}
.bx .bx-ask:empty{display:none}
.bx .bx-kb{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;width:100%;max-width:480px;margin:0 auto}
.bx .bx-kb .key{min-height:46px;font-size:calc(22px*var(--num-k));border:1px solid #e6ebd233;border-radius:7px 5px 8px 5px}
.bx .bx-kb .wide{grid-column:span var(--span,2)}
.bx .bx-pad{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;width:100%;max-width:440px;margin:0 auto}
.bx .bx-pad .key{min-height:48px;border:1px solid #e6ebd233;border-radius:7px 5px 8px 5px}
.bx .row-words{margin-top:4px}
.bx button{text-align:center}.bx button:disabled{cursor:default}
`;
/** partita: impaginazione più contabilità di mosse, errori, timer e pulizia */
export function session(container, ctx, o) {
  css('bx', STYLE);
  const p = paper(container, { cls: `bx ${o.flow ? 'bx-flow ' : ''}${o.cls}`, category: o.category, note: o.note, aspect: o.aspect });
  p.root.setAttribute('translate', 'no');
  const timers = new Set(), offs = [];
  const s = {
    p, ctx, moves: 0, errors: 0, done: false,
    wrong(msg) { s.errors++; if (s.moves < s.errors) s.moves = s.errors; ctx.feedback?.('wrong'); p.say(msg, true); },
    right(msg = '') { ctx.feedback?.('correct'); p.say(msg); },
    win(msg, holdMs) { if (s.done) return; s.done = true; p.say(msg); ctx.complete({ moves: Math.max(1, s.moves), errors: s.errors, holdMs }); },
    timer(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; },
    stop() { for (const id of timers) clearTimeout(id); timers.clear(); },
    off: fn => offs.push(fn),
    end() { s.stop(); offs.forEach(f => f()); p.destroy(); },
  };
  return s;
}
/** riga «turno 1 di 5» con le stanghette */
export function rounds(p, n, name = L('turno', 'round')) {
  const head = h('div', 'bx-head'), t = h('span', 'bx-round'), ticks = h('span', 'bx-ticks', null, { 'aria-hidden': 'true' });
  const marks = range(n, () => { const i = h('i'); ticks.append(i); return i; });
  head.append(t, ticks); p.root.append(head); if (p.board.before) p.board.before(head);
  return i => { t.textContent = `${name} ${Math.min(i + 1, n)} ${L('di', 'of')} ${n}`; marks.forEach((m, k) => { m.className = k < i ? 'done' : k === i ? 'now' : ''; }); };
}
/** palco SVG w×h che riempie la tavola */
export function stage(p, w, hh, cls = '') {
  p.setAspect(w / hh);
  const box = h('div', 'bx-stage ' + cls); box.style.setProperty('--w', w); box.style.setProperty('--h', hh);
  const svg = el('svg', { viewBox: `0 0 ${w} ${hh}`, 'aria-hidden': 'true' }); box.append(svg); p.board.append(box);
  return { box, svg };
}
export const pen = seed => new Pen(material().pen, seed);
export const text = (g, x, y, s, size = 16, o = {}) => { const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', fill: 'var(--ink)', 'font-family': 'var(--f-num)', 'font-weight': 'var(--num-w)', ...o }, g); t.textContent = s; return t; };
/** pulsanti di scelta. items: [{ text } | { draw(svg), label }] */
export function options(parent, items, seed, onPick, o = {}) {
  const box = h('div', `bx-opts ${o.cls || ''}`, null, { role: 'group', 'aria-label': o.label || L('Scelte', 'Choices') });
  box.style.setProperty('--k', o.cols || 2);
  const btns = items.map((it, i) => {
    const b = h('button', 'bx-opt', null, { type: 'button' });
    if (it.label) b.setAttribute('aria-label', it.label);
    if (it.draw) { const s = el('svg', { viewBox: '0 0 100 100', class: 'bx-pic', 'aria-hidden': 'true' }); if (canDraw()) it.draw(s); b.append(s); } else b.append(h('span', 'bx-t', it.text));
    b.addEventListener('click', () => { if (!b.disabled) onPick(i, b); }); box.append(b); return b;
  });
  parent.append(box);
  later(() => btns.forEach((b, i) => boxButton(b, seed + '-' + i)));
  return btns;
}
export function actions(parent, list) {
  const row = h('div', 'row-words');
  const out = list.map(([label, fn, cls = 'small']) => { const b = wordButton(label, 'bx' + label, { cls }); b.addEventListener('click', () => { if (!b.disabled) fn(b); }); row.append(b); return b; });
  parent.append(row); return out;
}
const LETTERS = 'ABCDEFGHILMNOPQRSTUVZ';
export function keyboard(parent, onKey, { enter } = {}) {
  const box = h('div', 'bx-kb', null, { role: 'group', 'aria-label': 'Tastiera' }), keys = {};
  const add = (k, label, cls = '') => { const b = h('button', 'key bx-key ' + cls, label, { type: 'button', 'aria-label': k === '<' ? 'Cancella' : k === '!' ? 'Conferma' : k }); b.addEventListener('click', () => onKey(k)); box.append(b); keys[k] = b; return b; };
  for (const c of LETTERS) add(c, c);
  add('<', 'cancella', 'small wide').style.setProperty('--span', enter ? 3 : 7);
  if (enter) add('!', enter, 'small wide').style.setProperty('--span', 4);
  parent.append(box);
  if (canDraw()) { const f = e => { const k = e.key === 'Backspace' ? '<' : e.key === 'Enter' && enter && !e.target?.closest?.('button') ? '!' : e.key?.toUpperCase(); if (keys[k] && !e.ctrlKey && !e.metaKey) { e.preventDefault(); onKey(k); } }; document.addEventListener('keydown', f); keys.off = () => document.removeEventListener('keydown', f); } else keys.off = () => {};
  return keys;
}
export function numpad(parent, onKey) {
  const box = h('div', 'bx-pad', null, { role: 'group', 'aria-label': L('Cifre', 'Digits') });
  const keys = ['1', '2', '3', '4', '5', '<', '6', '7', '8', '9', '0', '!'].filter(Boolean).map(k => {
    const b = h('button', 'key bx-key', k === '<' ? '←' : k === '!' ? '→' : k, { type: 'button', 'aria-label': k === '<' ? L('Cancella', 'Delete') : k === '!' ? L('Avanti', 'Next') : k });
    b.addEventListener('click', () => onKey(k)); box.append(b); return b;
  });
  parent.append(box); return keys;
}
/**
 * Gioco a turni con una risposta giusta fra più scelte. Con study: true prima si osserva e poi, toccando «sono pronto», si risponde.
 * o: { cls, category, note, rounds, w, h, draw(svg, round, fase, i), ask(round), items(round), answer(round), cols(round), optCls, study, good, bad }
 */
export function choiceGame(container, ctx, o) {
  const s = session(container, ctx, o), { p } = s, tick = rounds(p, o.rounds.length);
  const st = o.w ? stage(p, o.w, o.h) : null, ask = h('p', 'bx-ask'), box = h('div', 'bx-choices'); p.tools.append(ask, box);
  let i = 0, btns = [], phase;
  function render(msg) {
    const r = o.rounds[i]; tick(i); phase = o.study && phase !== 'ready' ? 'study' : 'ask'; box.replaceChildren(); btns = [];
    if (st) { st.svg.replaceChildren(); if (canDraw()) o.draw(st.svg, r, phase, i); } else o.draw?.(p.board, r, phase, i);
    if (phase === 'study') { ask.textContent = ''; actions(box, [[L('sono pronto', 'I’m ready'), () => { phase = 'ready'; render(); }, 'big bx-ready']]); p.say(msg || L('Prenditi il tempo che serve.', 'Take all the time you need.')); return; }
    ask.textContent = o.ask?.(r) || '';
    btns = options(box, o.items(r), o.cls + i, choose, { cols: o.cols?.(r) || 2, cls: o.optCls }); if (msg) p.say(msg); else p.say('');
  }
  function choose(k, b) {
    if (s.done) return; s.moves++; const r = o.rounds[i];
    if (k !== o.answer(r)) { b.disabled = true; b.classList.add('no'); s.wrong(o.bad?.(r, k) || L('Non è questa. Riprova!', 'Not this one. Try again!')); return; }
    if (++i === o.rounds.length) { tick(i); btns.forEach((x, j) => { x.disabled = true; if (j === k) x.setAttribute('aria-pressed', 'true'); }); s.win(o.end || L('Tutto giusto!', 'All correct!')); return; }
    s.right(); phase = null; render(o.good?.(r) || L('Giusto! Avanti così.', 'Right! Keep going.'));
  }
  ctx.setHint?.(() => { // toglie una risposta sbagliata
    if (s.done || phase === 'study') return false; const r = o.rounds[i], wrong = btns.findIndex((b, k) => !b.disabled && k !== o.answer(r)); if (wrong < 0) return false;
    btns[wrong].disabled = true; btns[wrong].classList.add('no'); p.say(L('Una risposta in meno.', 'One answer fewer.')); return true;
  });
  render(); return () => s.end();
}
/** tratti dentro un gruppo, colore e spessore opzionali */
export const draw = (g, strokes, color = 'var(--ink)', o = {}) => ink(g, strokes, { color, ...o });
export const CHALKS = ['#f3cc81', '#9dc7f2', '#efacbd', '#91d9ba', '#c9b0ee', '#e58f6d', '#f1ead6', '#6fb7b7'];
