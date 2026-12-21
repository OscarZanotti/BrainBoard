import { el, ink, raw, Pen, bbox } from './pencil.js';
import { MATERIALS, AREAS, applyMaterial, areaFill } from './materials.js';
import { drawBrain, geometry } from './brain.js';
import { icon } from './icons.js';
import { GAMES, PLAYABLE, state, save, today, addDays, fmt, doneToday, streak, gameStats, seedFrom, iso, pad } from './data.js';
import { h, wordButton } from './games/kit.js';
import * as sudoku from './games/sudoku.js';
import * as sentiero from './games/sentiero.js';
import * as nonogram from './games/nonogram.js';
import * as eco from './games/eco.js';

const MODS = { sudoku, sentiero, nonogram, eco };
const $ = s => document.querySelector(s);
const book = $('#book'), pagesEl = $('#pages'), coverEl = $('#cover'), tabsEl = $('#tabs'), toastEl = $('#toast');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let M = applyMaterial(state.material);
const G = id => GAMES.find(g => g.id === id);
const A = id => AREAS.find(a => a.id === id);
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const WD = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const longDate = s => { const d = new Date(s + 'T12:00:00'); return `${WD[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const areaVars = (node, id) => { node.style.setProperty('--a', `var(--a-${id})`); node.style.setProperty('--ai', `var(--ai-${id})`); };
const svgIn = (parent, cls, w, hh) => el('svg', { class: cls, viewBox: `0 0 ${w} ${hh}`, 'aria-hidden': 'true', preserveAspectRatio: 'none' }, parent);
const after = fn => document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(fn)));

/* ---------------- copertina ---------------- */
let coverOpen = false, introTimer = 0;
function renderCover(animate) {
  coverEl.replaceChildren();
  coverEl.classList.add('paper');
  coverEl.classList.toggle('intro', animate);
  coverEl.classList.toggle('static', !animate);
  const pen = new Pen(M.pen, 'copertina' + M.id);
  const frame = svgIn(coverEl, 'cover-frame', 100, 100);
  const label = h('div', 'label');
  label.append(h('h1', '', 'BrainBoard'), h('p', '', `quaderno di ${state.nickname}`));
  const tape = h('span', 'tape'); tape.style.cssText = 'left:-18px;top:-4px;transform:rotate(-24deg)';
  label.append(tape);
  coverEl.append(label, h('p', 'cover-date', longDate(today())));
  const motto = h('p', 'motto'), struck = h('span', 'struck', 'ginnastica');
  motto.append(struck, document.createTextNode(' allenamento per la testa'));
  coverEl.append(motto);
  // il cervello + etichette con frecce
  const stage = h('div', 'stage'), svg = el('svg', { viewBox: '0 0 400 440', 'aria-hidden': 'true' }, stage);
  const bg = el('g', { transform: 'translate(10 76) scale(.95)' }, svg);
  const br = drawBrain(bg, M, { trace: animate, onArea: id => pickArea(id) });
  Object.values(br.fills).forEach(f => f.classList.add('on'));
  Object.entries(br.fills).forEach(([id, f], k) => f.querySelectorAll('.trace,.fade').forEach(p => p.style.setProperty('--d', (0.75 + k * 0.1) + 's')));
  const LBL = { logica: [62, 24, 104, 110], numeri: [196, 18, 232, 92], visuale: [338, 30, 344, 140], parole: [58, 414, 76, 206], memoria: [200, 418, 196, 236] };
  const arrows = el('g', {}, svg);
  AREAS.forEach((a, k) => {
    const [lx, ly, tx, ty] = LBL[a.id], t = [10 + tx * 0.95, 76 + ty * 0.95];
    const done = GAMES.filter(g => g.area === a.id && doneToday(g.id)).length, tot = GAMES.filter(g => g.area === a.id).length;
    const sy = ly < 100 ? ly + (a.id === 'visuale' ? 40 : 24) : ly - 24;
    ink(arrows, pen.arrow(lx + (t[0] > lx ? 8 : -8) * (a.id === 'visuale' ? 0 : 1), sy, t[0], t[1], { head: 6, bend: k % 2 ? 0.18 : -0.18 }), { opacity: 0.8, trace: animate ? { delay: 1.0 + k * 0.06, dur: 0.3 } : undefined });
    const b = h('button', 'area-label', null, { type: 'button', 'aria-label': `${a.name}: ${done} di ${tot} sfide fatte oggi. Apri la cartellina` });
    areaVars(b, a.id); b.style.left = (lx / 4) + '%'; b.style.top = (ly / 4.4) + '%'; b.style.setProperty('--ld', (0.95 + k * 0.07) + 's');
    b.append(h('b', '', a.name), h('i', '', `${done}/${tot} oggi`));
    b.addEventListener('click', e => { e.stopPropagation(); pickArea(a.id); });
    stage.append(b);
  });
  coverEl.append(stage);
  // progresso e serie scritti a mano
  const total = GAMES.length, n = GAMES.filter(g => doneToday(g.id)).length, st = streak();
  const stats = h('div', 'cover-stats');
  const s1 = h('div', 'cstat'); s1.append(h('span', 'k', 'oggi'), h('span', 'v', `${n}/${total}`));
  const boxes = el('svg', { width: 160, height: 32, viewBox: '0 0 160 32', 'aria-hidden': 'true' }, s1);
  for (let i = 0; i < total; i++) {
    const x = 2 + (i % 9) * 17.5, y = i < 9 ? 1 : 20;
    ink(boxes, pen.rect(x, y, 11, 11, { passes: 1, w: 0.7 }), { opacity: 0.6 });
    if (i < n) ink(boxes, pen.cross(x + 5.5, y + 5.5, 5.5), { color: 'var(--ink)', trace: animate ? { delay: 1.15 + i * 0.05, dur: 0.12 } : undefined });
  }
  const s2 = h('div', 'cstat'); s2.append(h('span', 'k', 'serie'), h('span', 'v', `${st} giorni`));
  const tally = el('svg', { width: 110, height: 22, viewBox: '0 0 110 22', 'aria-hidden': 'true' }, s2);
  for (let i = 0; i < st; i++) {
    const grp = Math.floor(i / 5), j = i % 5, x0 = 4 + grp * 40;
    if (j < 4) ink(tally, pen.line(x0 + j * 7, 2, x0 + j * 7 + 1, 20, { passes: 1, w: 1.1 }), { trace: animate ? { delay: 1.2 + i * 0.06, dur: 0.12 } : undefined });
    else ink(tally, pen.line(x0 - 3, 17, x0 + 25, 4, { passes: 1, w: 1.1 }));
  }
  stats.append(s1, s2);
  stats.setAttribute('aria-label', `Oggi ${n} sfide su ${total}. Serie di ${st} giorni.`);
  coverEl.append(stats);
  const hint = h('p', 'cover-hint');
  hint.append(h('span', '', 'tocca per aprire il quaderno'));
  const ha = el('svg', { width: 34, height: 20, viewBox: '0 0 34 20', 'aria-hidden': 'true' }, hint);
  ink(ha, pen.arrow(2, 14, 30, 8, { head: 6, bend: -0.2 }));
  coverEl.append(hint, h('p', 'sample', '(dati di esempio)'));
  after(() => { // cornice e etichetta disegnate alla misura reale
    const W = coverEl.clientWidth - 18, H = coverEl.clientHeight - 16;
    frame.setAttribute('viewBox', `0 0 ${W} ${H}`);
    ink(frame, pen.rect(3, 3, W - 6, H - 6, { w: 1.2 }), { opacity: 0.55 });
    ink(frame, pen.rect(9, 9, W - 18, H - 18, { passes: 1, w: 0.7 }), { opacity: 0.35 });
    const sw = struck.offsetWidth, sh = struck.offsetHeight, ss = svgIn(struck, '', sw, sh), sp = new Pen(M.pen, 'cancella');
    raw(ss, sp.hatch([[0, sh * .38], [sw, sh * .3], [sw, sh * .7], [0, sh * .74]], { angle: -4, gap: 2.6, zigzag: true, inset: -1 }), { w: 1.1, opacity: .8, trace: animate ? { delay: 1.1, dur: .3 } : undefined });
    const ls = svgIn(label, '', label.offsetWidth, label.offsetHeight);
    ink(ls, pen.rect(2, 2, label.offsetWidth - 4, label.offsetHeight - 4, { w: 1.1 }), { trace: animate ? { delay: 0.2, dur: 0.4 } : undefined });
  });
  if (animate) { clearTimeout(introTimer); introTimer = setTimeout(() => coverEl.classList.remove('intro'), 1600); }
}
function skipIntro() { if (!coverEl.classList.contains('intro')) return false; coverEl.classList.remove('intro'); coverEl.classList.add('static'); return true; }
coverEl.addEventListener('click', () => { if (skipIntro()) return; go({ v: 'index' }); });
function pickArea(id) {
  if (skipIntro()) return;
  coverEl.querySelectorAll('.area-fill').forEach(f => f.classList.toggle('picked', f.dataset.area === id));
  coverEl.classList.add('pick');
  setTimeout(() => go({ v: 'section', id }), reduced ? 0 : 260);
}
function showCover(show) {
  coverOpen = !show;
  if (show) { coverEl.classList.remove('gone', 'pick'); coverEl.offsetWidth; coverEl.classList.remove('open'); }
  else { coverEl.classList.add('open'); setTimeout(() => coverOpen && coverEl.classList.add('gone'), reduced ? 60 : 620); }
  coverEl.setAttribute('aria-hidden', String(!show));
  coverEl.inert = !show;
  pagesEl.inert = show;
}

/* ---------------- cartelline ---------------- */
const TABS = [
  { id: 'cover', name: 'copertina', cls: 'tab-cover' },
  ...AREAS.map(a => ({ id: a.id, name: a.id === 'visuale' ? 'Visiva' : a.name, full: a.name })),
  { id: 'calendario', name: 'Calendario', color: 'var(--t-calendario)', sep: true },
  { id: 'preferiti', name: 'Preferiti', color: 'var(--t-preferiti)' },
  { id: 'profilo', name: 'Profilo', color: 'var(--t-profilo)' },
];
function renderTabs() {
  tabsEl.replaceChildren();
  TABS.forEach((t, i) => {
    const b = h('button', 'tab' + (t.sep ? ' sep' : '') + (t.cls ? ' ' + t.cls : ''), null, { type: 'button', 'data-tab': t.id, 'aria-label': t.id === 'cover' ? 'Chiudi il quaderno: copertina' : `Apri la cartellina ${t.full || t.name}` });
    const col = t.color || (AREAS.find(a => a.id === t.id) ? `color-mix(in srgb, var(--a-${t.id}) ${M.fill === 'marker' ? 80 : 50}%, var(--paper))` : 'var(--paper)');
    b.style.setProperty('--tc', col);
    b.style.setProperty('--r', ((i * 37 % 7) - 3) * 0.25 + 'deg');
    if (t.id === 'cover') { const s = el('svg', { viewBox: '0 0 40 30', class: 'mini' }, b); const g0 = geometry(), q = new Pen(M.pen, 'mini'); ink(s, q.curve(g0.O0.filter((_, k) => k % 12 === 0).map(([x, y]) => [x / 10.5 + 1.5, y / 10.5 + 2]), { closed: true, passes: 1, w: .8, per: 3 })); ink(s, q.curve(g0.sylv.filter((_, k) => k % 4 === 0).map(([x, y]) => [x / 10.5 + 1.5, y / 10.5 + 2]), { passes: 1, w: .6 })); }
    else b.append(h('span', '', t.name));
    b.addEventListener('click', () => {
      if (t.id === 'cover') go({ v: 'cover' });
      else if (AREAS.some(a => a.id === t.id)) go({ v: 'section', id: t.id });
      else go({ v: t.id === 'calendario' ? 'calendar' : t.id === 'preferiti' ? 'favorites' : 'profile' });
    });
    tabsEl.append(b);
  });
  after(() => tabsEl.querySelectorAll('.tab').forEach((b, i) => {
    const w = b.offsetWidth, hh = b.offsetHeight, s = svgIn(b, '', w, hh), p = new Pen(M.pen, 'tab' + i);
    ink(s, [...p.line(0, 2, w - 9, 1, { passes: 1, w: 0.8 }), ...p.curve([[w - 10, 1], [w - 2, 6], [w - 1, hh / 2], [w - 2, hh - 6], [w - 10, hh - 1]], { passes: 1, w: 0.8, per: 5 }), ...p.line(w - 9, hh - 1, 0, hh - 2, { passes: 1, w: 0.8 })], { opacity: 0.6 });
  }));
}
function markTab(id) { tabsEl.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === id)); }

/* ---------------- navigazione ---------------- */
let cur = null, curGame = null, depth = 0;
const DEPTH = { cover: 0, index: 1, section: 2, calendar: 2, favorites: 2, profile: 2, game: 3, play: 4 };
function go(r, push = true) {
  if (push) history.pushState(r, '', '#' + r.v + (r.id ? '/' + r.id : ''));
  show(r);
}
addEventListener('popstate', e => show(e.state || { v: 'cover' }, true));
function show(r, fromPop = false) {
  const back = (DEPTH[r.v] ?? 1) < depth || fromPop;
  depth = DEPTH[r.v] ?? 1;
  curGame?.destroy?.(); curGame = null; clearInterval(timerId);
  book.classList.toggle('playing', r.v === 'play');
  if (r.v === 'cover') { renderCover(false); showCover(true); markTab('cover'); cur = r; return; }
  const page = h('article', 'page paper');
  page.setAttribute('aria-label', 'Pagina');
  const V = { index: pIndex, section: pSection, game: pGame, play: pPlay, calendar: pCalendar, favorites: pFavorites, profile: pProfile }[r.v] || pIndex;
  V(page, r);
  const old = [...pagesEl.children];
  page.classList.add('enter'); if (back) page.classList.add('back');
  pagesEl.append(page);
  old.forEach(o => { o.classList.remove('enter'); o.classList.add('leave'); setTimeout(() => o.remove(), 320); });
  setTimeout(() => page.classList.remove('enter', 'back'), 400);
  if (cur?.v === 'cover' || !coverEl.classList.contains('open')) showCover(false);
  markTab(r.v === 'section' ? r.id : r.v === 'game' || r.v === 'play' ? G(r.id).area : r.v === 'calendar' ? 'calendario' : r.v === 'favorites' ? 'preferiti' : r.v === 'profile' ? 'profilo' : '');
  cur = r;
  page.focus?.();
}
function crumbs(page, list) {
  const c = h('nav', 'crumbs', null, { 'aria-label': 'Percorso' });
  const items = [...(list.length < 2 ? [{ t: 'copertina', r: { v: 'cover' } }] : []), { t: 'indice', r: { v: 'index' } }, ...list];
  items.forEach((it, i) => {
    if (i) c.append(h('span', '', '›', { 'aria-hidden': 'true' }));
    if (it.r) { const b = h('button', '', it.t, { type: 'button' }); b.addEventListener('click', () => go(it.r)); c.append(b); }
    else c.append(h('span', '', it.t));
  });
  page.append(c);
}
function title(page, text, areaId, sub) {
  const t = h('h1', 'ptitle', text); page.append(t);
  if (areaId) { areaVars(t, areaId); after(() => { const w = t.offsetWidth + 16, hh = t.offsetHeight + 8, s = svgIn(t, '', w, hh); s.style.zIndex = -1; areaFill(s, [[4, hh * .45], [w * .5, hh * .38], [w - 2, hh * .5], [w - 6, hh - 4], [w * .4, hh - 2], [6, hh - 6]], `var(--a-${areaId})`, M, 'tt' + text, { scale: 1, trace: reduced ? undefined : { dur: .5 } }); }); }
  if (sub) page.append(h('p', 'psub', sub));
  return t;
}
function rule(page) { const s = el('svg', { class: 'hrule', 'aria-hidden': 'true', viewBox: '0 0 300 12', preserveAspectRatio: 'none' }); page.append(s); ink(s, new Pen(M.pen, 'rule' + page.childElementCount).line(2, 6, 298, 6, { passes: 1, w: .8 }), { opacity: .45 }); return s; }

/* ---------------- indice ---------------- */
function pIndex(page) {
  crumbs(page, []);
  title(page, 'Indice', null, longDate(today()));
  const ul = h('ul', 'toc'); let pg = 3;
  AREAS.forEach(a => {
    const games = GAMES.filter(g => g.area === a.id), done = games.filter(g => doneToday(g.id)).length;
    const li = h('li'), b = h('button', '', null, { type: 'button', 'aria-label': `${a.name}: ${games.length} giochi, ${done} fatti oggi` });
    areaVars(b, a.id);
    const sw = el('svg', { class: 'sw', viewBox: '0 0 30 30' }, b);
    areaFill(sw, [[3, 5], [27, 3], [26, 26], [4, 27]], `var(--a-${a.id})`, M, 'sw' + a.id, { scale: .6 });
    ink(sw, new Pen(M.pen, 'swr' + a.id).rect(3, 4, 23, 22, { passes: 1, w: .7 }), { opacity: .6 });
    b.append(h('span', 'nm', a.name), h('span', 'dots'));
    const p = h('span', 'pg'); p.innerHTML = `${done ? `${done}/${games.length} oggi · ` : `${games.length} giochi · `}<b>p. ${pg}</b>`; b.append(p);
    pg += games.length + 1;
    b.addEventListener('click', () => go({ v: 'section', id: a.id }));
    li.append(b); ul.append(li);
  });
  [['calendar', 'Calendario', 'il mese'], ['favorites', 'Preferiti', `${state.favorites.length} giochi`], ['profile', 'Profilo', 'e impostazioni']].forEach(([v, n, s], i) => {
    const li = h('li'), b = h('button', '', null, { type: 'button' });
    const sw = el('svg', { class: 'sw', viewBox: '0 0 30 30' }, b), p = new Pen(M.pen, 'ix' + v);
    if (v === 'calendar') { ink(sw, p.rect(4, 6, 22, 20, { passes: 1 })); ink(sw, p.line(4, 12, 26, 12, { passes: 1 })); ink(sw, p.cross(15, 19, 3.5)); }
    if (v === 'favorites') ink(sw, p.heart(15, 15, 10));
    if (v === 'profile') { ink(sw, p.circle(15, 11, 5, 5, { passes: 1 })); ink(sw, p.curve([[5, 27], [8, 19], [15, 17], [22, 19], [25, 27]], { passes: 1, per: 4 })); }
    b.append(h('span', 'nm', n), h('span', 'dots'));
    const pp = h('span', 'pg'); pp.innerHTML = `${s} · <b>p. ${pg + i * 2}</b>`; b.append(pp);
    b.addEventListener('click', () => go({ v }));
    if (!i) li.style.marginTop = '14px';
    li.append(b); ul.append(li);
  });
  page.append(ul);
  // riquadro "oggi"
  const n = GAMES.filter(g => doneToday(g.id)).length, box = h('div', 'today-box');
  box.innerHTML = `<p class="h2">Oggi</p><p class="psub">${n} sfide su ${GAMES.length} · serie di ${streak()} giorni</p><p class="body">Da fare: ${GAMES.filter(g => !doneToday(g.id)).slice(0, 4).map(g => g.title).join(', ')}…</p><p class="sample" style="margin-top:6px">(dati di esempio)</p>`;
  page.append(box);
  after(() => { const s = svgIn(box, 'bx', box.offsetWidth, box.offsetHeight); ink(s, new Pen(M.pen, 'tbox').rect(2, 2, box.offsetWidth - 4, box.offsetHeight - 4, { w: .9 }), { opacity: .7 }); const t = h('span', 'tape'); t.style.cssText = 'left:-16px;top:-6px;transform:rotate(-28deg)'; box.append(t); });
}

/* ---------------- sezione (cartellina) ---------------- */
function pSection(page, r) {
  const a = A(r.id), games = GAMES.filter(g => g.area === a.id), done = games.filter(g => doneToday(g.id)).length;
  areaVars(page, a.id);
  crumbs(page, [{ t: a.name }]);
  title(page, a.name, a.id, `${a.lobe} · ${done} di ${games.length} fatti oggi`);
  const box = h('div', 'folders');
  games.forEach((g, i) => {
    const b = h('button', 'folder', null, { type: 'button', 'aria-label': `${g.title}: ${g.subtitle}. ${doneToday(g.id) ? 'Sfida di oggi fatta in ' + fmt(doneToday(g.id).t) : 'Sfida di oggi da fare'}${state.favorites.includes(g.id) ? ', preferito' : ''}` });
    const ftab = h('span', 'ftab', g.title); b.append(ftab);
    const body = h('div', 'fbody'), ic = el('svg', { class: 'ic', viewBox: '0 0 64 64', 'aria-hidden': 'true' }, body);
    icon(ic, g.id, M, `var(--a-${a.id})`);
    const tx = h('div'); tx.append(h('p', 'fsub', g.subtitle));
    const d = doneToday(g.id);
    tx.append(h('p', 'fstat' + (d ? ' ok' : ''), d ? `sfida fatta · ${fmt(d.t)}` : PLAYABLE.includes(g.id) ? 'sfida di oggi da fare' : 'sfida di oggi da fare'));
    body.append(tx);
    const mk = el('svg', { class: 'fmark', viewBox: '0 0 46 46', 'aria-hidden': 'true' }, body);
    const mp = new Pen(M.pen, 'mk' + g.id);
    if (d) { ink(mk, mp.circle(23, 23, 18, 17), { color: `var(--ai-${a.id})` }); ink(mk, mp.check(13, 14, 19), { color: `var(--ai-${a.id})` }); }
    else if (state.favorites.includes(g.id)) ink(mk, mp.heart(23, 24, 11), { color: 'var(--red)' });
    b.append(body);
    b.addEventListener('click', () => go({ v: 'game', id: g.id }));
    box.append(b);
    after(() => { // la cartellina: linguetta sfalsata + corpo, campita leggera
      const W = b.offsetWidth, H = b.offsetHeight, tw = Math.min(150, ftab.offsetWidth + 34), tx0 = 6 + (i % 3) * ((W - tw - 12) / 2);
      ftab.style.left = (tx0 + 17) + 'px';
      const s = svgIn(b, 'fart', W, H); b.prepend(s);
      const p = new Pen(M.pen, 'folder' + g.id), T = 28;
      const shape = [[2, T], [tx0, T], [tx0 + 8, 3], [tx0 + tw - 8, 3], [tx0 + tw, T], [W - 2, T], [W - 2, H - 2], [2, H - 2]];
      el('path', { d: 'M' + shape.map(q => q.join(' ')).join('L') + 'Z', fill: `color-mix(in srgb, var(--a-${a.id}) ${M.fill === 'marker' ? 22 : 13}%, var(--paper))` }, s);
      areaFill(s, [[tx0 + 9, 5], [tx0 + tw - 9, 5], [tx0 + tw - 3, T - 1], [tx0 + 3, T - 1]], `var(--a-${a.id})`, M, 'ft' + g.id, { scale: .8 });
      for (let k = 0; k < shape.length - 1; k++) ink(s, p.line(...shape[k], ...shape[k + 1], { passes: 1, w: .95 }));
      ink(s, p.line(...shape.at(-1), ...shape[0], { passes: 1, w: .95 }));
      ink(s, p.line(8, H - 6, W - 6, H - 6, { passes: 1, w: .5 }), { opacity: .3 });
    });
  });
  page.append(box);
}

/* ---------------- pagina del gioco ---------------- */
function pGame(page, r) {
  const g = G(r.id), a = A(g.area), d = doneToday(g.id), st = gameStats(g.id);
  areaVars(page, a.id);
  crumbs(page, [{ t: a.name, r: { v: 'section', id: a.id } }, { t: g.title }]);
  const head = h('div', 'gp-head'), left = h('div'); head.append(left);
  title(left, g.title, a.id, g.subtitle);
  const heart = h('button', 'heart', null, { type: 'button' });
  const drawHeart = () => {
    const on = state.favorites.includes(g.id);
    heart.setAttribute('aria-pressed', String(on)); heart.setAttribute('aria-label', on ? 'Togli dai preferiti' : 'Aggiungi ai preferiti');
    heart.replaceChildren(); const s = el('svg', { viewBox: '0 0 40 40' }, heart), p = new Pen(M.pen, 'heart' + g.id);
    if (on) raw(s, p.hatch([[20, 33], [5, 18], [7, 9], [14, 7], [20, 13], [26, 7], [33, 9], [35, 18]], { gap: 2.4, zigzag: true, inset: .5 }), { color: 'var(--red)', w: 1.2, trace: { dur: .3 } });
    ink(s, p.heart(20, 21, 15), { color: on ? 'var(--red)' : 'var(--ink)' });
  };
  heart.addEventListener('click', () => { const i = state.favorites.indexOf(g.id); i < 0 ? state.favorites.push(g.id) : state.favorites.splice(i, 1); save(); drawHeart(); toast(i < 0 ? 'Aggiunto ai preferiti' : 'Tolto dai preferiti'); });
  drawHeart(); head.append(heart); page.append(head);
  page.append(h('p', 'body gp-desc', g.description));
  rule(page);
  page.append(h('p', 'h2', 'Sfida di oggi'));
  const tp = h('div', 'today-play');
  if (d) {
    const dl = h('p', 'done-line'), s = el('svg', { viewBox: '0 0 34 34' }, dl), p = new Pen(M.pen, 'dl' + g.id);
    ink(s, p.circle(17, 17, 14, 13, { passes: 1 }), { color: `var(--ai-${a.id})` }); ink(s, p.check(9, 10, 15), { color: `var(--ai-${a.id})` });
    const dt = h('span', '', `fatta in ${fmt(d.t)}`); dt.append(h('small', '', d.er ? `${d.er} ${d.er > 1 ? 'errori' : 'errore'}` : 'nessun errore')); dl.append(dt);
    const again = wordButton('rigioca', M, 'rg', { cls: 'small' }); again.addEventListener('click', () => play(g.id, 'daily', 'normal'));
    tp.append(dl, again);
  } else {
    const b = wordButton('Gioca la sfida', M, 'play' + g.id, { cls: 'big', trace: true }); b.addEventListener('click', () => play(g.id, 'daily', 'normal'));
    tp.append(b, h('span', 'psub aside', 'livello normale, uguale per tutti oggi'));
    after(() => b.ring());
  }
  page.append(tp);
  page.append(h('p', 'h2', 'Allenati'));
  const lv = h('div', 'levels');
  [['easy', 'facile'], ['normal', 'normale'], ['hard', 'difficile']].forEach(([k, t]) => {
    const b = wordButton(t, M, 'lv' + k, { box: true }); b.setAttribute('aria-label', `Allenati a livello ${t}`);
    b.addEventListener('click', () => play(g.id, 'train', k)); lv.append(b); after(() => b.ring());
  });
  page.append(lv);
  rule(page);
  const sh = h('p', 'h2', 'Statistiche'); sh.append(h('small', '', 'sfide e allenamenti')); page.append(sh);
  const tbl = h('div', 'stats');
  [[st.played, 'partite'], [st.best != null ? fmt(st.best) : '—', 'migliore'], [st.avg != null ? fmt(st.avg) : '—', 'media'], [st.streak, st.streak === 1 ? 'giorno' : 'giorni']].forEach(([v, k]) => { const c = h('div', 'stat'); c.append(h('b', '', String(v)), h('span', '', k)); tbl.append(c); });
  page.append(tbl);
  after(() => { const W = tbl.offsetWidth, H = tbl.offsetHeight, s = svgIn(tbl, 'tbl', W, H), p = new Pen(M.pen, 'tbl'); ink(s, p.line(0, H - 1, W, H - 1, { passes: 1, w: .8 }), { opacity: .6 }); for (let k = 1; k < 4; k++) ink(s, p.line(W * k / 4, 6, W * k / 4, H - 4, { passes: 1, w: .7 }), { opacity: .45 }); });
  // grafico a matita: tempi delle sfide degli ultimi 14 giorni
  const ch = el('svg', { class: 'chart', viewBox: '0 0 320 120', role: 'img', 'aria-label': `Tempi delle sfide negli ultimi 14 giorni: ${st.last.filter(x => x.t).length} giocate` });
  page.append(ch);
  const cp = new Pen(M.pen, 'chart' + g.id), max = Math.max(60, ...st.last.map(x => x.t || 0));
  ink(ch, cp.line(18, 96, 314, 96, { w: .9 })); ink(ch, cp.line(18, 96, 18, 8, { passes: 1, w: .8 }), { opacity: .6 });
  st.last.forEach((x, i) => {
    const bx = 26 + i * 20.5, bw = 12;
    if (!x.t) { ink(ch, cp.line(bx + 3, 93, bx + bw - 3, 93, { passes: 1, w: .8 }), { opacity: .4 }); return; }
    const bh = 8 + (x.t / max) * 76, poly = [[bx, 96], [bx, 96 - bh], [bx + bw, 96 - bh], [bx + bw, 96]];
    raw(ch, cp.hatch(poly, { gap: M.fill === 'marker' ? 5 : 2.6, zigzag: true, angle: -50, inset: .3 }), { color: `var(--a-${a.id})`, w: M.fill === 'marker' ? 6 : 1, opacity: M.fill === 'marker' ? .6 : .8, cap: M.fill === 'marker' ? 'butt' : 'round', trace: reduced ? undefined : { delay: i * .03, dur: .3 } });
    ink(ch, cp.rect(bx, 96 - bh, bw, bh, { passes: 1, w: .7 }), { opacity: .8 });
  });
  [['14 giorni fa', 26, 'start'], ['oggi', 312, 'end']].forEach(([t, x, an]) => { const tx = el('text', { x, y: 114, 'font-size': 15, 'text-anchor': an }, ch); tx.textContent = t; });
  const yl = el('text', { x: 22, y: 12, 'font-size': 14 }, ch); yl.textContent = `max ${fmt(max)}`;
  if (!PLAYABLE.includes(g.id)) page.append(h('p', 'sample', 'Nel prototipo sono giocabili Sudoku, Sentiero, Nonogram ed Eco.'));
}

/* ---------------- partita sulla pagina ---------------- */
let timerId = 0;
function play(id, mode, diff) {
  if (!PLAYABLE.includes(id)) { toast('Qui parte il gioco. Nel prototipo: Sudoku, Sentiero, Nonogram, Eco.'); return; }
  go({ v: 'play', id, mode, diff });
}
function pPlay(page, r) {
  const g = G(r.id), a = A(g.area), diff = r.diff || 'normal', mode = r.mode || 'train';
  page.classList.add('play'); areaVars(page, a.id);
  const head = h('header', 'play-head');
  const back = wordButton('‹ indietro', M, 'back'); back.setAttribute('aria-label', 'Torna alla pagina del gioco');
  back.addEventListener('click', () => history.length > 1 && history.state?.v === 'play' ? history.back() : go({ v: 'game', id: g.id }));
  const tt = h('div', 'play-title'); tt.append(h('b', '', g.title), h('i', '', mode === 'daily' ? 'sfida di oggi' : 'allenamento · ' + { easy: 'facile', normal: 'normale', hard: 'difficile' }[diff]));
  const timer = h('div', 'timer', null, { 'aria-label': 'Tempo' }), clock = el('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, timer), tv = h('span', '', '0:00'); timer.append(tv);
  const cpn = new Pen(M.pen, 'clock'); ink(clock, cpn.circle(10, 11, 7.5, 7.5, { passes: 1, w: .8 })); ink(clock, cpn.line(10, 11, 10, 6.5, { passes: 1, w: .8 })); ink(clock, cpn.line(10, 11, 13, 12.5, { passes: 1, w: .8 }));
  head.append(back, tt, timer);
  const note = h('p', 'play-note'), board = h('div', 'play-board'), tools = h('div', 'play-tools'), status = h('p', 'play-status', '', { role: 'status', 'aria-live': 'polite' });
  page.append(head, note, board, tools, status);
  after(() => back.ring());
  const t0 = Date.now(); let secs = 0;
  timerId = setInterval(() => { secs = Math.floor((Date.now() - t0) / 1000); tv.textContent = fmt(secs); }, 1000);
  const seed = mode === 'daily' ? seedFrom(today() + '|' + g.id) : (r.seed ?? seedFrom(g.id + '|' + diff + '|' + Date.now() + '|' + Math.random()));
  const ctx = {
    m: M, seed, difficulty: mode === 'daily' ? 'normal' : diff, area: `var(--a-${a.id})`, areaInk: `var(--ai-${a.id})`,
    els: { board, tools, note, status },
    status(msg, bad = false) { status.textContent = msg; status.classList.toggle('bad', bad); },
    complete(res) {
      clearInterval(timerId);
      const t = Math.max(1, Math.round((Date.now() - t0) / 1000)); tv.textContent = fmt(t);
      if (mode === 'daily') { const h0 = state.history[today()] ||= {}; if (!h0[g.id] || t < h0[g.id].t) h0[g.id] = { t, mv: res.moves, er: res.errors }; }
      else state.training.push({ id: g.id, diff, t, mv: res.moves, er: res.errors, d: today() });
      save();
      setTimeout(() => win(page, g, mode, diff, t, res), reduced ? 0 : 450);
    },
  };
  ctx.aspect = 1;
  curGame = MODS[g.id].mount(ctx);
  // la griglia prende tutto lo spazio libero, il resto le sta stretto intorno (niente scroll)
  const fit = () => {
    const cs = getComputedStyle(page), avail = page.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      - [...page.children].filter(c => c !== board && !c.classList.contains('win')).reduce((s, c) => s + c.offsetHeight, 0) - 34;
    const w = board.clientWidth, a = typeof ctx.aspect === 'function' ? ctx.aspect() : ctx.aspect;
    board.style.height = Math.max(120, Math.min(avail, w / a, 560)) + 'px';
  };
  fit(); const ro = new ResizeObserver(fit); ro.observe(page);
  const d0 = curGame.destroy; curGame.destroy = () => { ro.disconnect(); d0?.(); };
}
function win(page, g, mode, diff, t, res) {
  const w = h('div', 'win', null, { role: 'dialog', 'aria-label': 'Partita completata' }), card = h('div', 'win-card');
  const art = el('svg', { class: 'art', viewBox: '0 0 220 150', 'aria-hidden': 'true' }, card), p = new Pen(M.pen, 'vittoria' + Date.now() % 7);
  ink(art, p.circle(110, 78, 96, 52, { passes: 2, w: 1.6 }), { trace: { dur: .5, stagger: .15 } });
  ink(art, p.star(196, 26, 15), { color: 'var(--ai)', trace: { delay: .4, dur: .35 } });
  ink(art, p.line(178, 8, 172, 0, { passes: 1 }), { trace: { delay: .7, dur: .1 } }); ink(art, p.line(206, 4, 210, -4, { passes: 1 }), { trace: { delay: .75, dur: .1 } });
  card.append(h('p', 'fatto', 'Fatto!'));
  const nums = h('div', 'nums');
  [[fmt(t), 'tempo'], [res.moves, 'mosse'], [res.errors, res.errors === 1 ? 'errore' : 'errori']].forEach(([v, k]) => { const d = h('div'); d.append(h('b', '', String(v)), document.createTextNode(k)); nums.append(d); });
  card.append(h('p', 'psub', mode === 'daily' ? 'sfida di oggi segnata sul calendario' : `allenamento ${{ easy: 'facile', normal: 'normale', hard: 'difficile' }[diff]}`), nums);
  const row = h('div', 'row-words'), againB = wordButton(mode === 'daily' ? 'allenati' : 'ancora', M, 'ancora'), backB = wordButton('alla pagina', M, 'pagina');
  againB.addEventListener('click', () => { history.replaceState({ v: 'play', id: g.id, mode: 'train', diff }, ''); show({ v: 'play', id: g.id, mode: 'train', diff }); });
  backB.addEventListener('click', () => go({ v: 'game', id: g.id }));
  row.append(againB, backB); card.append(row); w.append(card); page.append(w);
  card.tabIndex = -1; after(() => { againB.ring(); backB.ring(); card.focus({ preventScroll: true }); });
}

/* ---------------- calendario ---------------- */
let calMonth = null, calDay = null;
function pCalendar(page) {
  crumbs(page, [{ t: 'Calendario' }]);
  const t = today(); calMonth ||= t.slice(0, 7); calDay ||= t;
  const [Y, Mo] = calMonth.split('-').map(Number);
  const hd = h('div', 'cal-head'), prev = wordButton('‹', M, 'cp'), next = wordButton('›', M, 'cn');
  prev.setAttribute('aria-label', 'Mese precedente'); next.setAttribute('aria-label', 'Mese successivo');
  const tl = h('div', 'cal-title'); title(tl, `${MONTHS[Mo - 1][0].toUpperCase() + MONTHS[Mo - 1].slice(1)} ${Y}`, null);
  hd.append(prev, tl, next); page.append(hd);
  page.append(h('p', 'psub', `serie di ${streak()} giorni · una crocetta per ogni giorno giocato`));
  after(() => { prev.ring(); next.ring(); });
  const shift = k => { const d = new Date(Y, Mo - 1 + k, 1); calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; show({ v: 'calendar' }, false); };
  prev.addEventListener('click', () => shift(-1)); next.disabled = calMonth >= t.slice(0, 7); next.addEventListener('click', () => shift(1));
  const cal = h('div', 'cal'), grid = h('div', 'cal-grid', null, { role: 'grid' });
  ['L', 'M', 'M', 'G', 'V', 'S', 'D'].forEach(x => grid.append(h('div', 'cal-wd', x)));
  const first = new Date(Y, Mo - 1, 1), off = (first.getDay() + 6) % 7, days = new Date(Y, Mo, 0).getDate();
  for (let i = 0; i < off; i++) grid.append(h('div', 'day out'));
  const dayBtns = [];
  for (let dd = 1; dd <= days; dd++) {
    const ds = `${Y}-${pad(Mo)}-${pad(dd)}`, hist = state.history[ds], n = hist ? Object.keys(hist).length : 0;
    const b = h('button', 'day', String(dd), { type: 'button', 'aria-label': `${dd} ${MONTHS[Mo - 1]}: ${n ? n + ' sfide fatte' : 'nessuna sfida'}` });
    if (ds > t) b.disabled = true;
    if (n) b.append(h('span', 'n', String(n)));
    b.addEventListener('click', () => { calDay = ds; show({ v: 'calendar' }, false); });
    grid.append(b); dayBtns.push([b, ds, n]);
  }
  cal.append(grid); page.append(cal);
  after(() => {
    const W = cal.offsetWidth, H = cal.offsetHeight, s = svgIn(cal, 'cg', W, H), p = new Pen(M.pen, 'cal' + calMonth);
    const top = grid.querySelector('.day, .day.out')?.offsetTop ?? 30, rows = Math.ceil((off + days) / 7), ch = (H - top) / rows;
    for (let k = 0; k <= rows; k++) ink(s, p.line(0, top + k * ch, W, top + k * ch, { passes: 1, w: .7 }), { opacity: .45 });
    for (let k = 0; k <= 7; k++) ink(s, p.line(W * k / 7, top, W * k / 7, H, { passes: 1, w: .7 }), { opacity: .45 });
    dayBtns.forEach(([b, ds, n]) => {
      const w = b.offsetWidth, hh = b.offsetHeight, ds2 = svgIn(b, '', w, hh), dp = new Pen(M.pen, 'd' + ds);
      if (n) ink(ds2, dp.cross(w * .56, hh * .6, Math.min(w, hh) * .2), { color: 'var(--ink)', scale: 1.15, opacity: .8 });
      if (ds === t) ink(ds2, dp.circle(w / 2, hh / 2, w / 2 - 3, hh / 2 - 3, { passes: 1 }), { color: 'var(--red)' });
      if (ds === calDay && ds !== t) areaFill(ds2, [[3, 3], [w - 3, 3], [w - 3, hh - 3], [3, hh - 3]], 'var(--a-numeri)', M, 'sel' + ds, { scale: .7 });
    });
  });
  // dettaglio del giorno toccato
  const det = h('div', 'cal-detail'), hist = state.history[calDay] || {};
  det.append(h('p', 'h2', longDate(calDay)));
  const ul = h('ul');
  const list = GAMES.slice().sort((x, y) => (hist[y.id] ? 1 : 0) - (hist[x.id] ? 1 : 0));
  list.filter(g => hist[g.id]).forEach(g => { const li = h('li'); li.append(h('span', '', '✓'), h('span', '', g.title), h('span', 't', fmt(hist[g.id].t))); ul.append(li); });
  const missing = list.filter(g => !hist[g.id]).length;
  if (!Object.keys(hist).length) ul.append(h('li', 'no', 'Nessuna sfida in questo giorno.'));
  else if (missing) { const li = h('li', 'no'); li.append(h('span', '', '·'), h('span', '', `altre ${missing} non giocate`), h('span', '', '')); ul.append(li); }
  det.append(ul); page.append(det);
  after(() => { const s = svgIn(det, 'bx', det.offsetWidth, det.offsetHeight); s.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible'; ink(s, new Pen(M.pen, 'det').rect(2, 2, det.offsetWidth - 4, det.offsetHeight - 4, { w: .9 }), { opacity: .6 }); });
}

/* ---------------- preferiti ---------------- */
function pFavorites(page) {
  crumbs(page, [{ t: 'Preferiti' }]);
  title(page, 'Preferiti', null, 'i giochi col cuore');
  const ul = h('ul', 'favs');
  if (!state.favorites.length) page.append(h('p', 'body', 'Ancora nessun cuore: toccalo nella pagina di un gioco.'));
  state.favorites.forEach(id => {
    const g = G(id), li = h('li'), b = h('button', '', null, { type: 'button' });
    const ic = el('svg', { class: 'ic', viewBox: '0 0 64 64', 'aria-hidden': 'true' }, b); icon(ic, id, M, `var(--a-${g.area})`);
    const tx = h('div'); tx.append(h('b', '', g.title), h('span', '', `${A(g.area).name} · ${g.subtitle}`)); b.append(tx);
    const hs = el('svg', { viewBox: '0 0 30 30', width: 28, height: 28, 'aria-hidden': 'true' }, b); ink(hs, new Pen(M.pen, 'fh' + id).heart(15, 16, 10), { color: 'var(--red)' });
    b.addEventListener('click', () => go({ v: 'game', id }));
    li.append(b); ul.append(li);
  });
  page.append(ul);
}

/* ---------------- profilo e impostazioni ---------------- */
function pProfile(page) {
  crumbs(page, [{ t: 'Profilo' }]);
  title(page, 'Profilo', null, 'e impostazioni del quaderno');
  const tag = h('div', 'nametag'); tag.append(h('b', '', state.nickname)); page.append(tag);
  after(() => { const s = svgIn(tag, '', tag.offsetWidth, tag.offsetHeight); ink(s, new Pen(M.pen, 'tag').rect(2, 2, tag.offsetWidth - 4, tag.offsetHeight - 4), {}); });
  const days = Object.values(state.history).filter(x => Object.keys(x).length).length, tot = Object.values(state.history).reduce((s, x) => s + Object.keys(x).length, 0);
  page.append(h('p', 'body', `${days} giorni giocati · ${tot} sfide completate · ${state.training.length} allenamenti · serie di ${streak()} giorni`));
  page.append(h('p', 'sample', '(dati di esempio)'));
  rule(page);
  page.append(h('p', 'h2', 'Carta e strumento'));
  const mats = h('div', 'mats', null, { role: 'radiogroup', 'aria-label': 'Materiale del quaderno' });
  Object.values(MATERIALS).forEach(m => {
    const b = h('button', 'mat', null, { type: 'button', role: 'radio', 'aria-checked': String(m.id === M.id), 'aria-label': `${m.name}: ${m.tool}` });
    const sw = h('div', 'swatch sw-' + m.id), s = el('svg', { viewBox: '0 0 100 110' }, sw), p = new Pen(m.pen, 'sw' + m.id);
    areaFill(s, [[18, 58], [70, 50], [84, 84], [26, 92]], m.area.numeri, m, 'swf' + m.id, { scale: .8 });
    ink(s, p.curve([[12, 30], [30, 18], [52, 30], [72, 20], [90, 28]], { per: 5 }), { color: m.ink });
    ink(s, p.circle(50, 70, 26, 18), { color: m.ink });
    b.append(sw, h('span', 'mn', m.name), h('span', 'mt', m.tool));
    b.style.setProperty('--fm', m.fonts.title);
    b.querySelector('.mn').style.fontFamily = m.fonts.title + ',cursive';
    b.addEventListener('click', () => setMaterial(m.id));
    mats.append(b);
    if (m.id === M.id) after(() => { const sw2 = b.querySelector('.swatch'), W = b.offsetWidth, r = el('svg', { class: 'ring', viewBox: `0 0 ${W + 8} ${b.offsetHeight + 8}`, preserveAspectRatio: 'none' }, b), rp = new Pen(M.pen, 'ring'), y = sw2.offsetHeight + 4;
      ink(r, rp.check(W - 26, y - 30, 26), { color: 'var(--red)', scale: 1.6, trace: { dur: .3 } }); });
  });
  page.append(mats);
  page.append(h('p', 'sample', 'La scelta resta salvata su questo dispositivo.'));
  rule(page);
  page.append(h('p', 'h2', 'Movimento'));
  page.append(h('p', 'body', reduced ? 'Movimento ridotto attivo (dal sistema): niente animazioni di tracciatura.' : 'Le linee si tracciano da sole. Con «riduci movimento» nel sistema compaiono subito.'));
  const reset = h('button', 'linkish', 'ricomincia con i dati di esempio', { type: 'button' });
  reset.addEventListener('click', () => { localStorage.removeItem('bb-matita.v1'); location.hash = ''; location.reload(); });
  page.append(reset);
}

/* ---------------- materiale, toast, avvio ---------------- */
function setMaterial(id) {
  if (!MATERIALS[id]) return;
  state.material = id; save(); M = applyMaterial(id);
  renderTabs(); markTab(tabsEl.querySelector('.tab.on')?.dataset.tab);
  if (cur?.v === 'cover' || !cur) renderCover(false);
  else { coverEl.replaceChildren(); show(cur, false); pagesEl.lastChild?.classList.add('static'); }
}
let toastT = 0;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600); }
addEventListener('keydown', e => { if (e.key === 'Escape' && cur && cur.v !== 'cover') history.back(); });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (cur?.v === 'cover') renderCover(false); else if (cur && cur.v !== 'play') { show(cur, false); pagesEl.lastChild?.classList.add('static'); } renderTabs(); markTab(tabsEl.querySelector('.tab.on')?.dataset.tab); }, 250); });

renderTabs();
history.replaceState({ v: 'cover' }, '', location.pathname);
cur = { v: 'cover' }; renderCover(!reduced); showCover(true); markTab('cover');

window.bb = {
  cover: () => go({ v: 'cover' }),
  home: () => go({ v: 'cover' }),
  index: () => go({ v: 'index' }),
  openSection: id => go({ v: 'section', id }),
  focusArea: id => go({ v: 'section', id }),
  openGamePage: id => go({ v: 'game', id }),
  openGame: (id, mode = 'train', difficulty = 'normal') => play(id, mode, difficulty),
  calendar: () => go({ v: 'calendar' }),
  favorites: () => go({ v: 'favorites' }),
  profile: () => go({ v: 'profile' }),
  setMaterial,
  solve: () => curGame?.solve(),
  demo: () => curGame?.demo?.(),
  puzzle: () => curGame?.puzzle,
  game: () => curGame,
  skipIntro,
};
