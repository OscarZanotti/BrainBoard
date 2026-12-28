// v0.7 — shell «lavagna» (Chalk Edition + account) su DOM sostitutivo (nessun layout); sostituisce shell-v4:
// tutte le route, 50 cartelline per categoria, 5 livelli, preferiti, calendario con risultato salvato, una sfida
// di Sudoku giocata davvero dalla shell, risultato giornaliero unico, record separati per versione delle regole,
// impostazioni, profilo con escaping, classifica, account assente senza API, cancellazione dei dati locali.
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
for (const id of ['app', 'tabs', 'bookmarks', 'toast', 'book']) { const e = new Element('div'); e.setAttribute('id', id); body.appendChild(e); }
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

const bookmarks = body.querySelector('#bookmarks');
const today = day();
await import('../app.js');
const data = await import('../data.js');
const { dailyDifficulty, levelNumber } = await import('../scoring.js');
const { loadGame } = await import('../games/catalog.js');
const groups = { logica: ['torri', 'orbita', 'circuito', 'bilancia', 'corone', 'eclissi', 'codice', 'mine', 'travaso', 'indagine'], visuale: ['sentiero', 'nonogram', 'mosaico', 'riquadri', 'incastro', 'specchi', 'ponti', 'parcheggio', 'simmetria', 'rotazioni'], numeri: ['sudoku', 'somma', 'serie', 'frazioni', 'bersaglio', 'piramide', 'cifrario', 'linea', 'orologi', 'fusione'], memoria: ['eco', 'duo', 'lampo', 'mappa', 'manca', 'indietro', 'bicchieri', 'scatola', 'racconto', 'ritratto'], parole: ['anagrammi', 'lessico', 'alfabeto', 'scala', 'filo', 'segreta', 'intreccio', 'cruciverba', 'contrari', 'proverbi'] };
const levels = ['beginner', 'easy', 'normal', 'hard', 'expert'];

// Lavagna principale al primo avvio: progresso vero (0/17), serie, aree toccabili; segnalibri e filtri.
assert.match(app.className, /view-home/);
assert.match(app.innerHTML, /0<small>\/5<\/small>/);
assert.match(app.innerHTML, /Ciao, Ospite!/); assert.match(app.innerHTML, /0 giorni/);
for (const id of Object.keys(groups)) {
  assert(app.querySelector(`[data-nav="category/${id}"]`)?.tagName === 'BUTTON', 'board area is a real button: ' + id);
  assert(tabs.querySelector(`[data-category-filter="${id}"]`)?.tagName === 'BUTTON', 'category filter: ' + id);
}
for (const nav of ['home', 'calendar', 'favorites', 'friends', 'ranking', 'profile', 'statistics']) assert(bookmarks.querySelector(`[data-nav="${nav}"]`), 'bookmark ' + nav);
navigate('index'); assert.equal(location.hash, '#home', 'old #index route goes to the board');

// Ogni categoria: le sue cartelline (e solo quelle), ognuna apre la pagina del gioco.
for (const [id, list] of Object.entries(groups)) {
  navigate('category/' + id);
  assert.equal(app.getAttribute('data-area'), id);
  assert.deepEqual(app.querySelectorAll('.folder').map(b => b.dataset.game), list);
  for (const g of list) assert(app.querySelector(`[data-nav="practice/${g}"]`));
}
assert.equal(new Set(Object.values(groups).flat()).size, 50);

// Pagina del gioco e allenamento a 5 livelli; nessun timer prima di giocare.
navigate('practice/lampo');
assert.match(app.innerHTML, /data-mode="daily"/); assert(app.querySelector('#world-box'), '«Oggi nel mondo» placeholder');
assert.doesNotMatch(app.innerHTML, /id="timer"/);
press(button('[data-nav="training/lampo"]')); assert.equal(location.hash, '#training/lampo'); navigate('training/lampo');
for (const level of levels) assert(app.querySelector(`[data-difficulty="${level}"]`), level);
press(button('[data-difficulty="expert"]')); assert.equal(location.hash, `#play/lampo/practice/expert/${today}`);
navigate('play/lampo/daily/expert/' + today); assert.match(location.hash, new RegExp(`^#play/lampo/daily/expert/`));
assert.match(app.innerHTML, new RegExp('livello ' + levelNumber(dailyDifficulty('lampo', today))), 'the daily challenge uses the level of the day, whatever the URL says');

// Preferiti dal cuore.
navigate('practice/lampo');
const heart = button('[data-favorite="lampo"]'); press(heart);
assert.equal(heart.getAttribute('aria-pressed'), 'true'); assert.deepEqual(data.getFavorites(), ['lampo']);
navigate('favorites'); assert(app.querySelector('[data-nav="practice/lampo"]')); assert(!app.querySelector('[data-nav="practice/torri"]'));
press(button('[data-favorite="lampo"]')); assert.deepEqual(data.getFavorites(), []); assert.match(app.innerHTML, /Ancora nessun cuore/);

// Calendario: sfida di ieri salvata, seconda apertura → risultato.
const yesterday = day(-1);
const r = data.saveResult({ gameId: 'lampo', date: yesterday, mode: 'daily', difficulty: 'normal', moves: 6, errors: 1, time: 40, accuracy: 83, scoringVersion: 1 });
navigate('calendar/' + yesterday + '/day');
assert(app.querySelector(`[data-result="${r.id}"]`), 'calendar lists the saved result');
navigate('play/lampo/daily/normal/' + yesterday);
assert.equal(location.hash, '#result/lampo/' + r.id); navigate(location.hash.slice(1));
assert.match(app.innerHTML, /83%/); assert.match(app.innerHTML, new RegExp(r.score + ' pt'));
assert.doesNotMatch(app.innerHTML, /undefined|NaN/, 'score breakdown shown on the result page');
assert.match(app.innerHTML, new RegExp('1000 · tempo −' + r.timeCost + ' · errori −30'));
navigate('home'); assert.match(app.innerHTML, /0<small>\/5<\/small>/, 'archive result not counted in today');
assert.match(app.innerHTML, /1 giorno/, 'streak counts the real play day');

// Una sfida di Sudoku vera dalla shell: seed giornaliero, timer della shell, salvataggio con le regole attuali.
const sudoku = await import('../games/sudoku.js'); await loadGame('sudoku');
const dayLevel = dailyDifficulty('sudoku', today);
const seedFrom = t => { let n = 2166136261; for (const c of t) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; };
navigate('play/sudoku/daily/normal/' + today);
assert.match(app.innerHTML, /id="timer/);
assert.equal(body.querySelector('#book').classList.contains('playing'), true, 'navigation hidden while playing');
const mount = app.querySelector('#game-mount');
const puzzle = sudoku.generatePuzzle(seedFrom(today + '|sudoku'), dayLevel);
for (const [i, v] of puzzle.solution.flat().entries()) if (!puzzle.givens.flat()[i]) { mount.querySelectorAll('.sd-cell')[i].click(); mount.querySelectorAll('.sd-key')[v - 1].click(); }
await sleep(2000);
assert.match(location.hash, /^#result\/sudoku\//, 'completed daily goes to the result');
const saved = data.getResults().find(x => x.gameId === 'sudoku');
assert.deepEqual([saved.mode, saved.date, saved.difficulty, saved.accuracy, saved.rulesVersion, saved.scoringVersion, saved.hints], ['daily', today, dayLevel, 100, 2, 2, 0]);
assert(saved.time > 0 && saved.score > 1000 && saved.clean, 'perfect game: bonus'); navigate(location.hash.slice(1)); assert.match(app.innerHTML, /Senza aiuti/);
assert.equal(body.querySelector('#book').classList.contains('playing'), false);
navigate('play/sudoku/daily/normal/' + today);
assert.equal(location.hash, '#result/sudoku/' + saved.id, 'second opening shows the saved result');
assert.equal(data.getResults().filter(x => x.gameId === 'sudoku').length, 1);
// La sfida di oggi (v0.9): cinque giochi, uno per categoria; il totale somma solo quelli; condivisione.
const { dailyPath } = await import('../daily.js');
const path = dailyPath(Object.entries(groups).map(([id, list]) => ({ id, games: list.map(id => ({ id })) })), today), inPath = path.includes('sudoku') ? 1 : 0;
navigate('home'); assert.match(app.innerHTML, new RegExp(inPath + '<small>/5</small>')); press(button('[data-nav="daily"]')); assert.equal(location.hash, '#daily'); navigate('daily');
assert.deepEqual(app.querySelectorAll('.folder').map(b => b.dataset.game), path); assert.equal(Boolean(app.querySelector('[data-share="path"]')), inPath === 1);
let sum = inPath * saved.score;
for (const id of path) if (id !== 'sudoku') sum += data.saveResult({ gameId: id, date: today, mode: 'daily', difficulty: dailyDifficulty(id, today), time: 30, moves: 5, errors: 0, accuracy: 100, hints: 0, checks: 0 }).score;
navigate('home'); assert.match(app.innerHTML, /5<small>\/5<\/small>/); assert.match(app.innerHTML, /Vedi il totale/);
navigate('daily'); assert.match(app.innerHTML, /Sfida completata!/); assert.match(app.innerHTML, new RegExp(new Intl.NumberFormat('it-IT', { useGrouping: 'always' }).format(sum).replace('.', '\\.')));
let shared = null; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { share: async x => { shared = x; } } });
press(button('[data-share="path"]')); await sleep(5); assert.match(shared.text, /5\/5/); assert.equal(shared.text.split('\n').length, 7);
navigate('result/sudoku/' + saved.id); assert.equal(Boolean(app.querySelector('.path-line')), inPath === 1); press(button('[data-share="result"]')); await sleep(5); assert.match(shared.text, new RegExp(saved.score + ' pt'));
navigate('practice/sudoku'); assert(app.querySelector(`[data-result="${saved.id}"]`));

// Allenamento: seed variabile, livello esperto più grande del principiante; uscita pulita.
navigate('play/sudoku/practice/beginner/' + today);
const small = app.querySelector('#game-mount').querySelectorAll('.sd-cell').length;
navigate('play/sudoku/practice/expert/' + today);
assert(app.querySelector('#game-mount').querySelectorAll('.sd-cell').length > small, 'expert board larger than beginner');
navigate('practice/sudoku'); assert.doesNotMatch(app.innerHTML, /id="timer"/);
// Gioco non ancora in memoria: la pagina si apre subito, il gioco arriva dopo; uscendo prima non parte nulla.
navigate('play/filo/practice/easy/' + today); assert.equal(app.querySelector('#game-mount').querySelectorAll('.fl-option').length, 0);
await loadGame('filo'); await sleep(5); assert(app.querySelector('#game-mount').querySelectorAll('.fl-option').length > 3, 'lazy game mounted');
navigate('play/scala/practice/easy/' + today); navigate('home'); await loadGame('scala'); await sleep(5); assert.match(app.className, /view-home/); assert.equal(app.querySelectorAll('.sc-tile').length, 0);

// Indizi illimitati a costo crescente e pausa in secondo piano.
navigate('play/sudoku/practice/beginner/' + today);
for (const cost of [20, 40, 60, 80, 100]) { assert.equal(app.querySelector('#game-hint').textContent, 'Indizio · −' + cost); app.querySelector('#game-hint').click(); app.querySelector('#game-hint').click(); await sleep(520); }
assert.equal(app.querySelector('#game-hint').textContent, 'Indizio · −120', 'a double tap is charged once');
const live = () => parseInt(app.querySelector('#score-v').textContent); await sleep(260);
assert(live() < 700 && live() > 600, 'live score ' + live());
document.hidden = true; for (const fn of docListeners.get('visibilitychange')) fn(); await sleep(260); const frozen = live(); await sleep(1200); assert.equal(live(), frozen, 'clock paused in background');
document.hidden = false; for (const fn of docListeners.get('visibilitychange')) fn(); await sleep(1200); assert(live() < frozen, 'clock resumed'); navigate('home');

// Regole precedenti: un vecchio record (v0.4) non è confrontato con le partite Chalk.
const legacy = { id: 'legacy-x', gameId: 'torri', date: yesterday, mode: 'practice', difficulty: 'hard', time: 5, moves: 4, errors: 0, accuracy: 100, createdAt: new Date().toISOString() };
store.set('brainboard:results:v1', JSON.stringify([...JSON.parse(store.get('brainboard:results:v1')), legacy]));
navigate('training/torri'); assert.match(app.innerHTML, /Nessun record ancora/, 'legacy result not shown as a Chalk record');
navigate('ranking'); assert(!app.querySelector('[data-result="legacy-x"]'));
assert(data.getResults().some(x => x.id === 'legacy-x' && x.rulesVersion === 1), 'legacy result kept');

// Impostazioni: un solo materiale (lavagna), movimento e suoni; i campi legacy restano.
navigate('settings');
assert.equal(data.getSettings().material, 'chalk'); assert.equal(html.getAttribute('data-material'), 'chalk');
assert.equal(data.getSettings().theme, 'sage', 'legacy theme field untouched');
press(button('[data-setting="motion"]')); assert.equal(data.getSettings().motion, false); assert.equal(html.getAttribute('data-motion'), 'reduced');
press(button('[data-setting="music"]')); assert.equal(data.getSettings().music, true);
press(button('[data-setting="sound"]')); assert.equal(data.getSettings().sound, false);

// Profilo con escaping; statistiche; classifica.
data.setProfile('<img src=x onerror=alert(1)>');
navigate('profile'); assert.doesNotMatch(app.innerHTML, /<img src=x onerror=alert/);
navigate('home'); assert.doesNotMatch(app.innerHTML, /<img src=x/);
navigate('statistics'); assert.match(app.innerHTML, /analytics/);
navigate('ranking'); for (const id of Object.values(groups).flat()) assert.match(app.innerHTML, new RegExp('<option value="' + id + '"'));
navigate('practice/sudoku'); press(button('[data-rank="sudoku"]')); assert.equal(location.hash, '#ranking'); navigate('ranking');
assert(app.querySelector(`[data-result="${saved.id}"]`), 'ranking lists the saved daily result');
navigate('friends'); assert.match(app.innerHTML, /non sono ancora disponibili/); assert.doesNotMatch(app.innerHTML, /dimostrativ/);
for (const bad of ['result/sudoku/nonexistent', 'unknown', 'practice/nonexistent', 'privacy', 'terms']) { navigate(bad); assert.match(app.className, /view-home/, bad); }

// Account: senza API (DOM sostitutivo, nessun document.baseURI) non compare; link alle informative sempre presenti.
navigate('profile'); await sleep(10); navigate('profile');
assert(app.querySelector('[href="legal/privacy-it.html"]') && app.querySelector('[href="legal/termini-it.html"]'), 'privacy and terms links in profile');
assert(!app.querySelector('[data-account="login"]'), 'no sign-in without a configured API');
assert(!app.querySelector('[data-account="guest-accept"]'), 'no guest import without an account');
// Cancella i dati da questo dispositivo, con conferma.
store.set('unrelated', 'keep');
press(button('[data-device="clear-open"]')); assert(app.querySelector('[data-device="clear-confirm"]'), 'confirmation shown');
assert.match(app.innerHTML, /Non si può annullare/); assert(data.getResults().length > 0, 'nothing deleted before confirming');
press(button('[data-device="clear-close"]')); assert(!app.querySelector('[data-device="clear-confirm"]'));
press(button('[data-device="clear-open"]')); press(button('[data-device="clear-confirm"]')); await sleep(20);
assert.deepEqual(data.getResults(), []); assert.equal(data.getProfile().name, 'Ospite'); assert.equal(store.get('unrelated'), 'keep');
assert(![...store.keys()].some(k => k.startsWith('brainboard:')), 'no brainboard:* key left');
navigate('account-new'); assert.match(app.innerHTML, /Nuovo account/);
assert.doesNotMatch(app.innerHTML, /signup-form/, 'no signup form when the account is unavailable');
assert(app.querySelector('[href="legal/privacy-it.html"]') && app.querySelector('[href="legal/termini-it.html"]'), 'privacy and terms links on #account-new');
console.log('PASS v0.7 — chalk shell: every route, 50 folders by category, five training levels, favorites, calendar, a real Sudoku daily played through the shell (rules 2, score), daily level of the day, lazy games, single daily result, legacy records kept apart, settings, escaping, ranking, no account UI without API, device data clearing (DOM stub).');
process.exit(0);
