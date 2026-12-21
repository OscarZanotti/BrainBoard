// v0.4 — shell "quaderno" su DOM sostitutivo (nessun layout): tutte le route, le 17 cartelline per
// categoria, preferiti, calendario con risultato salvato, partita reale di Sudoku giocata dalla shell,
// risultato giornaliero unico, impostazioni (materiale, movimento, suoni), profilo con escaping, classifica.
import assert from 'node:assert/strict';

const store = new Map(), docListeners = new Map(), winListeners = new Map();
class Element {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.dataset = {}; this.attributes = {}; this.className = ''; this.disabled = false; this._text = ''; this.events = {}; this.parent = null; this.scrollTop = 0;
    this.style = { setProperty: (k, v) => { this.style[k] = v; }, removeProperty: k => { delete this.style[k]; } };
    this.classList = {
      add: (...a) => a.forEach(x => this.classList.toggle(x, true)),
      remove: (...a) => a.forEach(x => this.classList.toggle(x, false)),
      toggle: (v, f) => { const s = new Set(this.className.split(/\s+/).filter(Boolean)); const n = f ?? !s.has(v); n ? s.add(v) : s.delete(v); this.className = [...s].join(' '); return n; },
      contains: x => this.className.split(/\s+/).includes(x),
    };
  }
  get id() { return this.attributes.id || ''; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this._text = String(v ?? ''); this.children = []; }
  get innerHTML() { return this._html ?? ''; }
  set innerHTML(html) {
    this._html = html; this.children = []; this._text = '';
    const stack = [this];
    for (const m of String(html).replace(/<style>[\s\S]*?<\/style>/g, '').matchAll(/<(\/?)([\w-]+)([^>]*)>/g)) {
      const [, closing, tag, attrs] = m;
      if (closing) { if (stack.length > 1) stack.pop(); continue; }
      const node = new Element(tag);
      for (const a of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
        const [, key, value = ''] = a;
        if (key === 'class') node.className = value;
        else node.setAttribute(key, value);
      }
      if (node.attributes.disabled !== undefined) node.disabled = true;
      stack.at(-1).appendChild(node);
      if (!['br', 'img', 'input', 'hr', 'meta', 'link'].includes(tag) && !/\/$/.test(attrs)) stack.push(node);
    }
  }
  append(...n) { n.forEach(x => this.appendChild(x)); }
  prepend(...n) { n.forEach(x => { x.parent = this; }); this.children.unshift(...n); }
  appendChild(n) { n.parent = this; this.children.push(n); return n; }
  replaceChildren(...n) { this.children = []; this.append(...n); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(x => x !== this); }
  before() {}
  setAttribute(k, v) { this.attributes[k] = String(v); if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = String(v); }
  getAttribute(k) { return this.attributes[k] ?? null; }
  removeAttribute(k) { delete this.attributes[k]; if (k.startsWith('data-')) delete this.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())]; }
  addEventListener(t, fn) { this.events[t] = fn; }
  removeEventListener(t) { delete this.events[t]; }
  click() { if (!this.disabled) this.events.click?.({ target: this }); }
  matches(s) {
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    if (s.startsWith('#')) return this.id === s.slice(1);
    const a = s.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/); if (a) return a[2] === undefined ? a[1] in this.attributes : this.attributes[a[1]] === a[2];
    return this.tagName === s.toUpperCase();
  }
  querySelectorAll(s) { return this.children.flatMap(x => [...(x.matches(s) ? [x] : []), ...x.querySelectorAll(s)]); }
  querySelector(s) { return this.querySelectorAll(s)[0] ?? null; }
  closest(s) { let n = this; while (n) { if (n.matches?.(s)) return n; n = n.parent; } return null; }
  focus() {}
}
const body = new Element('body'), html = new Element('html');
for (const id of ['app', 'tabs', 'toast', 'book']) { const e = new Element('div'); e.setAttribute('id', id); body.appendChild(e); }
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.document = {
  documentElement: html, body, createElement: t => new Element(t),
  querySelector: s => body.querySelector(s), querySelectorAll: s => body.querySelectorAll(s),
  addEventListener: (t, fn) => { if (!docListeners.has(t)) docListeners.set(t, []); docListeners.get(t).push(fn); },
};
let hash = '';
globalThis.location = { get hash() { return hash; }, set hash(v) { hash = String(v).startsWith('#') ? String(v) : '#' + v; } };
globalThis.window = { addEventListener: (k, cb) => winListeners.set(k, cb), scrollTo() {}, scrollY: 0 };
globalThis.history = { length: 1, replaceState(_a, _b, url) { location.hash = url; }, back() {} };

const app = body.querySelector('#app'), tabs = body.querySelector('#tabs');
const navigate = route => { location.hash = route; winListeners.get('hashchange')?.(); };
const press = node => { for (const fn of docListeners.get('click') || []) fn({ target: node }); };
const button = sel => { const b = app.querySelector(sel); assert(b, 'missing ' + sel); return b; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pad = n => String(n).padStart(2, '0');
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const today = day();

await import('../app.js');
const data = await import('../data.js');

// Copertina al primo avvio: progresso vero, serie, aree toccabili, linguette, stato vuoto.
assert.match(app.className, /view-home/);
assert.match(app.innerHTML, /0\/17/);
assert.match(app.innerHTML, /nessuna partita ancora/);
assert.match(app.innerHTML, /0 giorni/);
const groups = { logica: ['torri', 'orbita', 'circuito', 'bilancia'], visuale: ['sentiero', 'nonogram', 'mosaico'], numeri: ['sudoku', 'somma', 'serie', 'frazioni'], memoria: ['eco', 'duo', 'lampo'], parole: ['anagrammi', 'lessico', 'alfabeto'] };
for (const id of Object.keys(groups)) {
  assert(app.querySelector(`[data-nav="category/${id}"]`)?.tagName === 'BUTTON', 'cover area is a real button: ' + id);
  assert(tabs.querySelector(`[data-nav="category/${id}"]`)?.tagName === 'BUTTON', 'tab is a real button: ' + id);
}
for (const nav of ['home', 'calendar', 'favorites', 'profile']) assert(tabs.querySelector(`[data-nav="${nav}"]`), 'tab ' + nav);
assert.equal(tabs.querySelector('[data-tab="cover"]').classList.contains('on'), true);
press(button('[data-nav="index"]')); assert.equal(location.hash, '#index'); navigate('index');
assert.match(app.innerHTML, /class="toc"/); assert.match(app.innerHTML, /Nessuna partita ancora/);

// Ogni categoria: le sue cartelline (e solo quelle), ognuna apre la pagina del gioco.
for (const [id, list] of Object.entries(groups)) {
  navigate('category/' + id);
  assert.equal(app.getAttribute('data-area'), id);
  const folders = app.querySelectorAll('.folder').map(b => b.dataset.game);
  assert.deepEqual(folders, list);
  for (const g of list) assert(app.querySelector(`[data-nav="practice/${g}"]`));
  assert.equal(tabs.querySelector(`[data-tab="${id}"]`).classList.contains('on'), true);
}
assert.equal(new Set(Object.values(groups).flat()).size, 17);

// Pagina del gioco: sfida di oggi, tre livelli, statistiche vuote, nessun timer.
navigate('practice/lampo');
assert.match(app.innerHTML, /data-mode="daily"/);
for (const level of ['easy', 'normal', 'hard']) assert(app.querySelector(`[data-difficulty="${level}"]`), level);
assert.doesNotMatch(app.innerHTML, /id="timer"/, 'timer started before playing');
assert.match(app.innerHTML, /nessuna partita ancora/);
press(button('[data-difficulty="hard"]')); assert.equal(location.hash, `#play/lampo/practice/hard/${today}`);

// Preferiti dal cuore della pagina del gioco.
navigate('practice/lampo');
const heart = button('[data-favorite="lampo"]'); press(heart);
assert.equal(heart.getAttribute('aria-pressed'), 'true'); assert.deepEqual(data.getFavorites(), ['lampo']);
navigate('favorites'); assert(app.querySelector('[data-nav="practice/lampo"]')); assert(!app.querySelector('[data-nav="practice/torri"]'));
press(button('[data-favorite="lampo"]')); assert.deepEqual(data.getFavorites(), []); assert.match(app.innerHTML, /Ancora nessun cuore/);

// Calendario: archivio di ieri, risultato salvato, seconda apertura → risultato, date future non giocabili.
const yesterday = day(-1);
navigate('calendar/' + yesterday);
assert(app.querySelector('.cal-grid')); assert(app.querySelectorAll('[data-play="lampo"]').some(b => b.dataset.date === yesterday));
const r = data.saveResult({ gameId: 'lampo', date: yesterday, mode: 'daily', difficulty: 'normal', moves: 6, errors: 1, time: 40, accuracy: 83 });
navigate('calendar/' + yesterday);
assert(app.querySelector(`[data-result="${r.id}"]`));
assert.equal(app.querySelector(`[data-date="${today}"]`).getAttribute('data-played'), '1', 'calendar uses the real play day (createdAt)');
navigate('play/lampo/daily/normal/' + yesterday);
assert.equal(location.hash, '#result/lampo/' + r.id); assert.match(app.innerHTML, /83%/); assert.match(app.innerHTML, /Fatto!/);
assert.equal(data.getResults().length, 1);
navigate('home'); assert.match(app.innerHTML, /0\/17/, 'archive result not counted in today');
assert.match(app.innerHTML, /1 giorno/, 'streak counts the real play day');
navigate('calendar/' + day(40)); assert.match(app.innerHTML, /data-today="1"/, 'future date falls back to today');
navigate('play/sudoku/daily/normal/' + day(3)); assert.match(location.hash, new RegExp(`^#play/sudoku/daily/normal/${day(3)}`));
assert.match(app.innerHTML, /sfida di oggi/, 'future daily challenge is played as today');

// Partita vera di Sudoku dalla shell: seed giornaliero, timer della shell, salvataggio, risultato unico.
const sudoku = await import('../games/sudoku.js');
const seedFrom = t => { let n = 2166136261; for (const c of t) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; };
navigate('play/sudoku/daily/normal/' + today);
assert.match(app.innerHTML, /id="timer"/);
assert.equal(body.querySelector('#book').classList.contains('playing'), true, 'tabs hidden while playing');
const mount = app.querySelector('#game-mount');
const puzzle = sudoku.generatePuzzle(seedFrom(today + '|sudoku'), 'normal');
for (const [i, v] of puzzle.solution.flat().entries()) if (!puzzle.givens.flat()[i]) { mount.querySelectorAll('.sd-cell')[i].click(); mount.querySelectorAll('.sd-key')[v - 1].click(); }
await sleep(700);
assert.match(location.hash, /^#result\/sudoku\//, 'completed daily goes to the result');
const saved = data.getResults().find(x => x.gameId === 'sudoku');
assert.equal(saved.mode, 'daily'); assert.equal(saved.date, today); assert.equal(saved.difficulty, 'normal'); assert.equal(saved.accuracy, 100); assert(saved.time > 0);
assert.equal(body.querySelector('#book').classList.contains('playing'), false);
navigate('play/sudoku/daily/normal/' + today);
assert.equal(location.hash, '#result/sudoku/' + saved.id, 'second opening shows the saved result');
assert.equal(data.getResults().filter(x => x.gameId === 'sudoku').length, 1);
navigate('home'); assert.match(app.innerHTML, /1\/17/);
navigate('category/numeri'); assert.match(app.innerHTML, /sfida fatta/);
navigate('practice/sudoku'); assert(app.querySelector(`[data-result="${saved.id}"]`)); assert.match(app.innerHTML, /fatta in/);
navigate('calendar/' + today); assert(app.querySelector(`[data-result="${saved.id}"]`));

// Allenamento: seed variabile, nessun conflitto con il giornaliero; cleanup all'uscita.
navigate('play/sudoku/practice/hard/' + today);
assert.equal(app.querySelector('#game-mount').querySelectorAll('.sd-cell').length, 36);
navigate('practice/sudoku'); assert.doesNotMatch(app.innerHTML, /id="timer"/);

// Impostazioni: materiale (nuovo campo), movimento, suoni; i campi legacy restano.
navigate('settings');
for (const m of ['quadretti', 'avorio', 'puntini']) assert(app.querySelector(`[data-material="${m}"]`));
press(button('[data-material="avorio"]'));
assert.equal(data.getSettings().material, 'avorio'); assert.equal(html.getAttribute('data-material'), 'avorio');
assert.equal(data.getSettings().theme, 'sage', 'legacy theme field untouched');
press(button('[data-setting="motion"]')); assert.equal(data.getSettings().motion, false); assert.equal(html.getAttribute('data-motion'), 'reduced');
press(button('[data-setting="music"]')); assert.equal(data.getSettings().music, true);
press(button('[data-setting="sound"]')); assert.equal(data.getSettings().sound, false);

// Profilo: nickname con escaping, statistiche, materiali; classifica personale.
data.setProfile('<img src=x onerror=alert(1)>');
navigate('profile');
assert.match(app.innerHTML, /Tempo medio/); assert.match(app.innerHTML, /Per gioco/); assert.match(app.innerHTML, /Per categoria/);
assert.doesNotMatch(app.innerHTML, /<img src=x onerror=alert/); assert(app.querySelector('[data-material="puntini"]'));
navigate('home'); assert.doesNotMatch(app.innerHTML, /<img src=x/);
navigate('ranking'); for (const id of Object.values(groups).flat()) assert.match(app.innerHTML, new RegExp('<option value="' + id + '"'));
navigate('practice/sudoku'); press(button('[data-rank="sudoku"]')); assert.equal(location.hash, '#ranking'); navigate('ranking');
assert(app.querySelector(`[data-result="${saved.id}"]`), 'ranking lists the saved daily result');
navigate('result/sudoku/nonexistent'); assert.match(app.className, /view-home/);
navigate('unknown'); assert.match(app.className, /view-home/);
navigate('practice/nonexistent'); assert.match(app.className, /view-home/);
// v0.5: senza API (DOM sostitutivo, nessun document.baseURI) l'account non compare; link a privacy e termini sempre presente.
navigate('profile'); await sleep(10); navigate('profile');
assert(app.querySelector('[href="legal/privacy-it.html"]') && app.querySelector('[href="legal/termini-it.html"]'), 'privacy and terms links in profile');
assert(!app.querySelector('[data-account="login"]'), 'no sign-in without a configured API');
// v0.5: cancella i dati da questo dispositivo, con conferma
data.saveResult({ gameId: 'eco', date: today, mode: 'practice', difficulty: 'easy', moves: 3, errors: 0, time: 9, accuracy: 100 });
store.set('unrelated', 'keep');
press(button('[data-device="clear-open"]')); assert(app.querySelector('[data-device="clear-confirm"]'), 'confirmation shown');
assert.match(app.innerHTML, /Non si può annullare/); assert(data.getResults().length > 0, 'nothing deleted before confirming');
press(button('[data-device="clear-close"]')); assert(!app.querySelector('[data-device="clear-confirm"]'));
press(button('[data-device="clear-open"]')); press(button('[data-device="clear-confirm"]')); await sleep(20);
assert.deepEqual(data.getResults(), []); assert.equal(data.getProfile().name, 'Ospite'); assert.equal(store.get('unrelated'), 'keep');
assert(![...store.keys()].some(k => k.startsWith('brainboard:')), 'no brainboard:* key left');
assert.match(app.innerHTML, /Nessuna partita ancora/);
navigate('account-new'); assert.match(app.innerHTML, /Nuovo account/); assert.equal(tabs.querySelector('[data-tab="profilo"]').classList.contains('on'), true);
assert.doesNotMatch(app.innerHTML, /signup-form/, 'no signup form when the account is unavailable');
assert(app.querySelector('[href="legal/privacy-it.html"]') && app.querySelector('[href="legal/termini-it.html"]'), 'privacy and terms links on #account-new');
console.log('PASS v0.4 — notebook shell: every route, 17 folders by category, favorites, calendar with real play day, a real Sudoku daily played through the shell, single daily result, material/motion/sound settings, escaping and ranking (DOM stub).');
