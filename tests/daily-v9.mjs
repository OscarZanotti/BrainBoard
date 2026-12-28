// v0.9 — percorso del giorno: 5 giochi diversi, uno per categoria, uguali per tutti, rotazione completa; totale; condivisione.
import assert from 'node:assert/strict';
import { CATALOG } from '../games/catalog.js';
import { dailyPath, pathStatus, PATH_SIZE } from '../daily.js';
import { scoreResult } from '../scoring.js';
import { shareText } from '../ui/share.js';
const all = Object.entries(CATALOG).map(([id, games]) => ({ id, games })), noWords = all.filter(c => c.id !== 'parole');
const day = i => new Date(Date.UTC(2026, 11, 28) + i * 86400000).toISOString().slice(0, 10);
const cat = id => all.find(c => c.games.some(g => g.id === id)).id;
const seen = new Map(); let before = [], beforeEn = [];
for (let i = 0; i < 1200; i++) {
  const p = dailyPath(all, day(i)), en = dailyPath(noWords, day(i));
  assert.deepEqual(dailyPath(all, day(i)), p); assert.deepEqual(p.map(cat), all.map(c => c.id), 'one per category');
  assert.equal(new Set(en).size, PATH_SIZE); assert(en.every(id => cat(id) !== 'parole')); assert.deepEqual(en.slice(0, 4), p.slice(0, 4), 'same first four games in both languages');
  assert(!p.some(id => before.includes(id)), 'no game two days running: ' + day(i));
  for (const id of p) seen.set(id, (seen.get(id) || 0) + 1); before = p;
}
assert.equal(seen.size, 50); for (const c of all) { const n = c.games.map(g => seen.get(g.id)); assert(Math.max(...n) - Math.min(...n) <= 2, 'fair rotation (partial first and last round): ' + c.id); }
const d = day(0), path = dailyPath(all, d);
const res = (gameId, extra = {}) => { const r = { id: gameId + (extra.mode || ''), gameId, date: d, mode: 'daily', difficulty: 'normal', time: 10, moves: 4, errors: 0, accuracy: 100, hints: 0, checks: 0, scoringVersion: 2, rulesVersion: 2, name: 'x', createdAt: d + 'T10:00:00Z', ...extra }; return { ...r, ...scoreResult(r) }; };
let s = pathStatus(path, d, []); assert.deepEqual([s.done, s.total, s.next, s.clean], [0, 0, path[0], false]);
const outside = all.flatMap(c => c.games).find(g => !path.includes(g.id)).id;
s = pathStatus(path, d, [res(path[0]), res(path[1], { mode: 'practice' }), res(path[2], { date: day(-1) }), res(outside)]);
assert.deepEqual([s.done, s.next], [1, path[1]], 'practice, other days and other games do not count'); assert.equal(s.total, res(path[0]).score);
s = pathStatus(path, d, path.map(id => res(id))); assert.deepEqual([s.done, s.next, s.clean], [5, null, true]); assert.equal(s.total, path.reduce((t, id) => t + res(id).score, 0));
const nav = value => Object.defineProperty(globalThis, 'navigator', { configurable: true, value }); let copied = null;
const clipboard = { writeText: async x => { copied = x; } }, fail = name => async () => { throw Object.assign(new Error(), { name }); };
nav({ share: async () => {}, clipboard }); assert.equal(await shareText('a', 'u'), 'shared'); assert.equal(copied, null);
nav({ share: fail('AbortError'), clipboard }); assert.equal(await shareText('a', 'u'), 'cancelled'); assert.equal(copied, null);
nav({ share: fail('NotAllowedError'), clipboard }); assert.equal(await shareText('a', 'u'), 'copied'); assert.equal(copied, 'a\nu');
nav({}); assert.equal(await shareText('a', 'u'), 'failed');
console.log('PASS v0.9 — daily path: 1,200 days, fair rotation, no repeats on consecutive days, totals, sharing fallbacks.');
