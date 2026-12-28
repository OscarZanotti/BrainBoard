// v0.12 — i 28 giochi nuovi: generatori deterministici e risolvibili (5 livelli × 30 seed), una partita vinta per livello nel
// DOM finto, partite finite solo a colpi di indizi, sezioni da almeno 10 giochi, impronte congelate (5 livelli × 8 seed).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { DIFFICULTIES, referenceSeconds, minPlausibleSeconds } from '../scoring.js';
import { GAME_IDS } from '../worker/validate.js';
import { CATALOG } from '../games/catalog.js';
import { recipe } from '../dev/ricette.js';
for (const [c, l] of Object.entries(CATALOG)) assert(l.length >= 10, c + ' has at least 10 games');
const listed = Object.values(CATALOG).flat().map(g => g.id); assert.deepEqual([...listed].sort(), [...GAME_IDS].sort(), 'the server knows every game');
const ids = listed.slice().filter(id => !['torri', 'orbita', 'circuito', 'bilancia', 'corone', 'eclissi', 'sentiero', 'nonogram', 'mosaico', 'riquadri', 'sudoku', 'somma', 'serie', 'frazioni', 'eco', 'duo', 'lampo', 'anagrammi', 'lessico', 'alfabeto', 'scala', 'filo'].includes(id)); assert.equal(ids.length, 28);
const icons = await readFile(new URL('../ui/shell-icons.js', import.meta.url), 'utf8'); for (const id of listed) assert(icons.includes(`case '${id}':`), id + ' has an icon');
const M = Object.fromEntries(await Promise.all(ids.map(async id => [id, await import(`../games/${id}.js`)])));

const right = r => r.answer, uniq = l => assert.equal(new Set(l.map(x => JSON.stringify(x))).size, l.length), opts = p => p.rounds.forEach(r => { uniq(r.options); assert(r.answer >= 0 && r.answer < r.options.length); });
const CHECK = {
  codice: (m, p) => m.isSolved(p, p.solution), mine: (m, p) => m.solvable(p) && p.counts[p.start] === 0, travaso: (m, p) => { let t = p.tubes; for (const [a, b] of m.solve(t, p.cap)) { assert(m.canPour(t, a, b, p.cap)); t = m.pour(t, a, b, p.cap); } return m.isSolved(t, p.cap); },
  indagine: (m, p) => m.isSolved(p, p.pos) && p.clues.every(q => m.sentence(q).endsWith('.')), incastro: (m, p) => m.isSolved(p, p.pieces.map(q => q.solution)), specchi: (m, p) => m.isSolved(p, p.solution) && !m.isSolved(p, {}),
  ponti: (m, p) => m.isSolved(p, p.solution), parcheggio: (m, p) => { let q = p.start; const way = m.solve(p, q); assert.equal(way.length, p.best); for (const [k, x] of way) { assert(m.reach(p, q, k).includes(x)); q = [...q]; q[k] = x; } return m.isSolved(p, q); },
  simmetria: (m, p) => p.solution.every((v, i) => v === p.solution[m.twin(i, p.size, p.axis)]), rotazioni: (m, p) => { opts(p); return p.rounds.every(r => r.options.filter(o => m.same(r.shape, o)).length === 1); },
  bersaglio: (m, p) => p.rounds.every(r => m.solve(r.nums, r.target, p.ops)), piramide: (m, p) => m.isSolved(p, p.rows), cifrario: (m, p) => m.isSolved(p, p.solution), linea: (m, p) => m.isSolved(p, p.rounds.map(r => Math.round(r.pos * m.STEPS) / m.STEPS)),
  orologi: (m, p) => { opts(p); return m.isSolved(p, p.rounds.map(right)); }, fusione: (m, p) => { let c = p.cells; for (const k of m.solve(c, p.size)) c = m.slide(c, p.size, k); return m.isSolved(c) && p.best <= p.max; },
  mappa: (m, p) => p.rounds.every(r => { uniq(r.map(o => o.at)); uniq(r.map(o => o.id)); return m.isSolved(r, r.map(o => o.at)); }), manca: (m, p) => { opts(p); return p.rounds.every(r => r.left.length === r.set.length - 1 && r.options.filter(o => r.set.includes(o)).length === 1); },
  indietro: (m, p) => p.answers.some(Boolean) && p.answers.slice(2).some(v => !v), bicchieri: (m, p) => p.rounds.every(r => new Set(m.places(p.n, r.swaps)).size === p.n), scatola: (m, p) => p.rounds.every(r => { uniq(r.options); const b = new Set(); r.steps.forEach(x => { assert.equal(b.has(x.id), !x.in); x.in ? b.add(x.id) : b.delete(x.id); }); return m.isSolved(r, b); }),
  racconto: (m, p) => { opts(p); assert(!m.story(p).join().includes('{')); return m.isSolved(p, p.rounds.map(right)); }, ritratto: (m, p) => p.rounds.every(r => !m.isSolved(r, r.start) && m.isSolved(r, r.target)),
  segreta: (m, p) => /^[ABCDEFGHILMNOPQRSTUVZ]+$/.test(p.answer), intreccio: (m, p) => { uniq(p.words.map(x => x.word)); return p.words.every(x => m.find(p, x.from, x.to) === x) && p.grid.every(c => c.length === 1); },
  cruciverba: (m, p) => { uniq(p.words.map(x => x.word)); const l = {}; p.words.forEach(x => m.cellsOf(p, x).forEach((k, i) => { assert(!l[k] || l[k] === x.word[i]); l[k] = x.word[i]; })); return m.isSolved(p, l) && p.rows <= 9 && p.cols <= 9; },
  contrari: (m, p) => p.rounds.every(r => { uniq([...r.left, ...r.right]); return m.isSolved(r, r.pairs); }), proverbi: (m, p) => { opts(p); uniq(p.rounds.map(r => r.text)); return p.rounds.every(r => r.text.includes('…')); },
};
let made = 0;
for (const id of ids) for (const d of DIFFICULTIES) for (let seed = 0; seed < 30; seed++) {
  const m = M[id], p = m.generatePuzzle(seed, d), tag = `${id} ${d} ${seed}`; assert.deepEqual(m.generatePuzzle(seed, d), p, tag + ' deterministic');
  assert(CHECK[id](m, p), tag + ' solvable'); if (m.countSolutions) assert.equal(m.countSolutions(p), 1, tag + ' unique'); made++;
}

// DOM finto: come tests/gameplay-five-levels.mjs, con i timer virtuali fatti scattare in ordine
class El {
  constructor(t) { this.tagName = t.toUpperCase(); this.children = []; this.events = {}; this.dataset = {}; this.attributes = {}; this.className = ''; this.textContent = ''; this.disabled = false; this.style = { setProperty: (k, v) => { this.style[k] = v; } }; const set = () => new Set(this.className.split(/\s+/).filter(Boolean)); this.classList = { contains: c => set().has(c), add: (...a) => a.forEach(c => this.classList.toggle(c, true)), remove: (...a) => a.forEach(c => this.classList.toggle(c, false)), toggle: (c, on) => { const s = set(), v = on ?? !s.has(c); v ? s.add(c) : s.delete(c); this.className = [...s].join(' '); return v; } }; }
  append(...n) { for (const x of n) { assert(x instanceof El, 'only elements are appended'); this.children.push(x); x.parent = this; } } appendChild(n) { this.append(n); return n; } replaceChildren(...n) { this.children = []; this.append(...n); } remove() { if (this.parent) this.parent.children = this.parent.children.filter(x => x !== this); }
  setAttribute(k, v) { this.attributes[k] = String(v); } getAttribute(k) { return this.attributes[k] ?? null; } removeAttribute(k) { delete this.attributes[k]; } addEventListener(k, f) { this.events[k] = f; } removeEventListener(k) { delete this.events[k]; }
  click() { if (!this.disabled) this.events.click?.({ target: this }); } focus() {} querySelectorAll(s) { return this.children.flatMap(x => [...(x.classList.contains(s.slice(1)) ? [x] : []), ...x.querySelectorAll(s)]); } querySelector(s) { return this.querySelectorAll(s)[0] ?? null; }
}
globalThis.document = { createElement: t => new El(t) };
let timers = new Map(), n = 0; globalThis.setTimeout = f => { timers.set(++n, f); return n; }; globalThis.clearTimeout = i => timers.delete(i);
const flush = () => { for (let k = 0; timers.size && k < 500; k++) { const [i, f] = [...timers][0]; timers.delete(i); f(); } };
let played = 0;
for (const id of ids) for (const difficulty of DIFFICULTIES) for (const mode of ['ricetta', 'indizi', 'a caso']) {
  const seed = mode === 'a caso' ? 7 : 42, m = M[id], root = new El('main'), tag = `${id} ${difficulty} ${mode}`; let result = null, hint, wrong = 0;
  const dispose = m.game.create(root, { seed, difficulty, complete: r => { assert(!result, tag + ' completes once'); result = r; }, feedback: k => { if (k === 'wrong') wrong++; }, setHint: f => { hint = f; }, notify() {} }); assert.equal(typeof hint, 'function', tag);
  if (mode === 'ricetta') {
    for (const st of await recipe(id, m, m.generatePuzzle(seed, difficulty))) { if (st.wait) { flush(); continue; } const b = root.querySelectorAll(st.s)[st.i]; assert(b, `${tag}: missing ${st.s} ${st.i}`); assert(!b.disabled, `${tag}: disabled ${st.s} ${st.i}`); b.click(); }
    assert(result, tag + ' completed'); assert.equal(result.errors, 0, tag + ' no errors on the right path'); assert(result.moves > 0 && minPlausibleSeconds(id, difficulty, result.moves) < referenceSeconds(id, difficulty), tag + ' plausible: ' + result.moves);
  } else if (mode === 'indizi') { // l'indizio porta sempre avanti: non peggiora, non segna errori, e dove dà la mossa chiude la partita
    for (let k = 0; k < 400 && !result; k++) { flush(); if (hint() === false) { const go = ['.bx-ready', '.bc-go', '.id-next', '.sc-next'].map(s => root.querySelector(s)).find(b => b && !b.disabled); if (!go) break; go.click(); } } assert.equal(wrong, 0, tag + ' hints never add mistakes');
    if (['codice', 'travaso', 'indagine', 'incastro', 'specchi', 'ponti', 'parcheggio', 'simmetria', 'bersaglio', 'piramide', 'cifrario', 'fusione', 'mappa', 'scatola', 'cruciverba', 'contrari'].includes(id)) assert(result, tag + ' finishes');
  } else { // tocchi a caso: niente eccezioni, errori coerenti con quelli segnalati
    let r = 12345; const next = k => (r = (Math.imul(r, 1103515245) + 12345) >>> 0) % k; for (let k = 0; k < 250 && !result; k++) { flush(); const all = []; (function walk(e) { if (e.events.click && !e.disabled) all.push(e); e.children.forEach(walk); })(root); if (!all.length) break; all[next(all.length)].click(); if (k % 40 === 39 && !result) hint(); } if (result) assert.equal(result.errors, wrong, tag + ' errors reported once');
  }
  dispose(); assert.equal(timers.size, 0, tag + ' timers cleaned'); assert.equal(root.children.length, 0, tag + ' removed'); played++;
}

const seeds = [0, 1, 2, 7, 100, 12345, 20261220, 4294967295], hash = (id, d) => createHash('sha256').update(JSON.stringify(seeds.map(s => M[id].generatePuzzle(s, d)))).digest('hex').slice(0, 24);
const now = Object.fromEntries(ids.map(id => [id, DIFFICULTIES.map(d => hash(id, d))])), file = new URL('./legacy-seeds-v12.json', import.meta.url);
if (process.argv.includes('--freeze')) await (await import('node:fs/promises')).writeFile(file, JSON.stringify(now, null, 1) + '\n'); // solo prima di pubblicare un gioco nuovo
assert.deepEqual(now, JSON.parse(await readFile(file, 'utf8')), 'puzzles changed: past challenges would change');
console.log(`PASS v0.12 — 28 new games: ${made} puzzles, ${played} games played, 1,120 fingerprints, ${listed.length} games in five sections.`);
