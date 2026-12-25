import assert from 'node:assert/strict';
import {
  clearDeviceData, DEFAULT_SETTINGS, getSettings, setSettings, getFavorites, toggleFavorite, setFavorite,
  setProfile, getProfile, getResults, saveResult, getRanking, getStats, getAnalytics, getPlayedDate
} from '../data.js';
import {renderAnalytics} from '../stats.js';

const storage = new Map();
let readBlocked = false, writeBlocked = false;
globalThis.localStorage = {
  getItem(key) { if(readBlocked) throw Error('Read blocked'); return storage.get(key) ?? null; },
  setItem(key, value) { if(writeBlocked) throw Error('Write blocked'); storage.set(key,String(value)); },
};

// Defaults and safe persistence, including private-mode storage failures.
assert.deepEqual(getSettings(), DEFAULT_SETTINGS);
assert.equal(getSettings().favorites.length, 0);
setSettings({theme:'ocean', background:'#ABC', pieces:'#3a89EE', sound:false, music:true, volume:3, musicVolume:-2});
assert.deepEqual(getSettings(), {
  theme:'ocean', background:'#aabbcc', pieces:'#3a89ee', material:'chalk', motion:true, sound:false, haptics:false,
  music:true, volume:1, musicVolume:0, favorites:[]
});
setSettings({background:'url(https://evil.invalid)', pieces:'#xyz', theme:'invalid', motion:'no', sound:false, volume:NaN});
assert.equal(getSettings().theme, 'sage');
assert.equal(getSettings().background, null);
assert.equal(getSettings().pieces, null);
assert.equal(getSettings().motion, true);
assert.equal(getSettings().sound, false);
assert.equal(getSettings().volume, DEFAULT_SETTINGS.volume);
assert.deepEqual(toggleFavorite('torri'), ['torri']);
assert.deepEqual(setFavorite('torri',true), ['torri']);
assert.deepEqual(toggleFavorite('eco'), ['torri','eco']);
assert.deepEqual(toggleFavorite('torri'), ['eco']);
assert.deepEqual(toggleFavorite('<button>'), ['eco']);
const favorites = getFavorites();
favorites.push('test');
assert.deepEqual(getFavorites(), ['eco']);
writeBlocked = true;
setSettings({theme:'rose', volume:.2});
assert.equal(getSettings().theme, 'rose');
readBlocked = true;
assert.equal(getSettings().volume, .2);
writeBlocked = false;
readBlocked = false;
setSettings({volume:.4});
assert.equal(getSettings().theme, 'rose');
assert.equal(getSettings().volume, .4);
assert.ok(storage.has('brainboard:settings:v1'));
// v0.4: material of the notebook, validated with a safe default; legacy fields survive.
// v0.6 Chalk: one material only; v0.4 paper materials fall back to the slate.
assert.equal(getSettings().material,'chalk');
setSettings({material:'avorio'}); assert.equal(getSettings().material,'chalk');
setSettings({material:'puntini'}); assert.equal(getSettings().material,'chalk');
setSettings({material:'<script>'}); assert.equal(getSettings().material,'chalk');
setSettings({material:'chalk'}); setSettings({volume:.4}); assert.equal(getSettings().material,'chalk');
assert.equal(getSettings().theme,'rose','legacy theme kept while material changes');
storage.set('brainboard:settings:v1', JSON.stringify({theme:'lavender',background:'#112233',pieces:'#445566',favorites:['eco'],material:42}));
assert.equal(getSettings().material,'chalk','v0.3 settings without a valid material default to chalk');
assert.equal(getSettings().theme,'lavender'); assert.equal(getSettings().background,'#112233'); assert.deepEqual(getFavorites(),['eco']);
setSettings({material:'puntini'});
assert.deepEqual(JSON.parse(storage.get('brainboard:settings:v1')).pieces,'#445566','legacy colours are not deleted');
setSettings({haptics:true}); assert.equal(getSettings().haptics,true);
setSettings({haptics:'yes'}); assert.equal(getSettings().haptics,false);
assert.equal(setProfile('  Mario   Rossi ').name, 'Mario Rossi');
assert.equal(getProfile().name, 'Mario Rossi');

// Existing v0.2 records use their original IDs and default to normal difficulty.
// Challenge dates and actual play dates differ for archived daily attempts.
const categories = [
  {id:'logica', title:'Logica', games:[{id:'torri', title:'Torri'}, {id:'orbita', title:'Orbita'}]},
  {id:'memoria', title:'Memoria', games:[{id:'eco', title:'Eco'}]},
];
const now = new Date('2026-03-10T18:00:00');
const row = (id, gameId, date, played, extra = {}) => ({
  id, gameId, date, mode:'daily', time:20, moves:10, errors:2, accuracy:80,
  name:'Mario Rossi', createdAt:new Date(played + 'T12:00:00').toISOString(), ...extra
});
storage.set('brainboard:results:v1', JSON.stringify([
  row('old','torri','2026-03-09','2026-03-09'),
  row('hard','torri','2026-03-10','2026-03-10',{mode:'practice',difficulty:'hard',time:40,moves:12,errors:0,accuracy:100}),
  row('archive','eco','2026-02-01','2026-03-10',{time:30,difficulty:'normal',moves:8,errors:3,accuracy:50}),
  row('archive-2','eco','2026-02-02','2026-03-10',{time:30,difficulty:'normal',moves:8,errors:3,accuracy:50}),
  row('outside','eco','2026-02-15','2026-02-15',{time:50,difficulty:'normal',moves:8,errors:1,accuracy:100}),
  {gameId:'torri',date:'2026-02-31'}, null
]));
assert.equal(getResults().length,5);
assert.equal(getResults()[0].id,'old');
assert.equal(getResults()[0].difficulty,'normal');
assert.equal(getPlayedDate(getResults()[2]),'2026-03-10');
// v0.6: records compare only results played with the same rules; older ones are kept (rulesVersion 1, no bonus).
assert.deepEqual([getResults()[0].rulesVersion, getResults()[0].scoringVersion, getResults()[0].hints, getResults()[0].checks], [1,0,0,0]);
assert(getResults().every(r => Number.isInteger(r.score) && r.score >= 0 && r.score <= 1000));
assert.equal(getRanking('eco','2026-02-01','daily','normal').length,0,'pre-Chalk results are not ranked with current ones');
assert.equal(getRanking('eco','2026-02-01','daily','normal',1)[0].id,'archive');
assert.equal(getRanking('torri',null,'practice','hard','all')[0].id,'hard');
assert.equal(getRanking('torri',null,'practice','normal','all').length,0);
const all = getAnalytics(categories,{now});
assert.equal(all.summary.completed,5);
assert.equal(all.summary.dailyCompleted,4);
assert.equal(all.summary.practiceCompleted,1);
assert.equal(all.summary.streak,2);
assert.equal(all.summary.daysPlayed,3);
assert.equal(all.summary.totalGames,2);
assert.equal(all.summary.averageTime,34);
assert.equal(all.summary.averageAccuracy,76);
assert.equal(all.summary.bestTime,20);
assert.equal(all.groups[0].averageTime,30);
assert.equal(all.groups[0].totalGames,1);
assert.equal(all.groups[0].games[0].averageAccuracy,90);
assert.equal(all.groups[0].games[0].averageErrors,1);
assert.equal(all.groups[0].games[0].averageMoves,11);
assert.equal(all.groups[0].games[1].averageTime,null);
assert.equal(all.groups[0].games[1].bestTime,null);
assert.equal(all.activity.length,7);
assert.equal(all.activity.at(-1).completed,3);
assert.equal(all.activity.at(-2).completed,1);
assert.equal(getStats({now}).streak,2);
assert.equal(getStats({period:'week',now}).completed,4);
assert.equal(getStats({period:'month',now}).completed,5);
assert.equal(getStats({mode:'daily',difficulty:'normal',period:'week',now}).completed,3);
assert.equal(getStats({mode:'practice',difficulty:'easy',now}).completed,0);
assert.equal(getStats({mode:'practice',difficulty:'easy',now}).averageAccuracy,null);
assert.equal(getStats({mode:'practice',difficulty:'easy',now}).averageTime,null);

const html = renderAnalytics(categories,{mode:'practice',difficulty:'hard',period:'week',now});
assert.match(html, /data-analytics-mode/);
assert.match(html, /data-analytics-period/);
assert.match(html, /data-analytics-difficulty/);
assert.match(html, /value="practice" selected/);
assert.match(html, /value="week" selected/);
assert.match(html, /value="hard" selected/);
assert.match(html, /00:40/);
assert.match(html, /100%/);
assert.match(html, /Torri/);
assert.match(html, /Non ancora giocato/);
assert.match(renderAnalytics([{id:'x',title:'<script>x</script>',games:[]}],{now}),/&lt;script&gt;/);
assert.doesNotMatch(html, /NaN|undefined/);
assert.match(renderAnalytics(categories,{mode:'practice',difficulty:'easy',now}),/Nessuna partita nel periodo selezionato/);

const record = saveResult({gameId:'eco',date:'2026-01-03',mode:'practice',difficulty:'easy',time:15,moves:4,errors:1});
assert.equal(record.difficulty,'easy');
assert.equal(record.accuracy,75);
assert.deepEqual([record.rulesVersion, record.scoringVersion], [2,2], 'new results use the current rules and scoring');
const expert = saveResult({gameId:'eco',date:'2026-01-03',mode:'practice',difficulty:'expert',time:60,moves:10,errors:0,hints:9,checks:-3,score:5000});
assert.deepEqual([expert.difficulty, expert.hints, expert.checks], ['expert', 9, 0], 'five levels; hints and checks clamped');
const {scoreResult} = await import('../scoring.js');
assert.equal(expert.score, scoreResult(expert).score, 'score is always recomputed, never read from the record');
assert.equal(getRanking('eco',null,'practice','easy')[0].id,record.id);
{ // punteggio precedente: conservato con la sua formula, ma fuori da record e classifica
  const kept = JSON.parse(storage.get('brainboard:results:v1'));
  storage.set('brainboard:results:v1', JSON.stringify([...kept, {gameId:'duo',date:'2026-01-03',mode:'practice',difficulty:'easy',time:20,moves:4,errors:0,scoringVersion:1,rulesVersion:2,id:'v1'}]));
  const old = getResults().find(r => r.id === 'v1');
  assert.deepEqual([old.scoringVersion, old.precision, old.clean], [1, 500, undefined]);
  assert.equal(getRanking('duo',null,'practice','easy').length, 0);
  assert.equal(getAnalytics([{id:'m',title:'M',games:[{id:'duo',title:'Duo'}]}],{now}).summary.bestScore, null);
  storage.set('brainboard:results:v1', JSON.stringify(kept));
}
assert.equal(getResults()[0].id,'old');
assert.equal(saveResult({gameId:'eco',date:'2026-01-03',moves:0,errors:1}).accuracy,0);
assert.throws(() => saveResult({gameId:'<invalid>', time:10}),TypeError);
// v0.5: «Cancella i dati da questo dispositivo» — solo le chiavi brainboard:*, anche senza storage enumerabile.
readBlocked = false; writeBlocked = false;
globalThis.localStorage.removeItem = key => { storage.delete(key); };
storage.set('brainboard:sync:v1', '{"v":1}'); storage.set('brainboard:future:v9', 'x'); storage.set('other-app', 'keep'); storage.set('brainboardish', 'keep');
setProfile('Ada'); setSettings({volume:.3});
assert(getResults().length > 0);
clearDeviceData();
for (const k of ['brainboard:profile:v1', 'brainboard:results:v1', 'brainboard:settings:v1', 'brainboard:sync:v1']) assert(!storage.has(k), 'cleared ' + k);
assert.equal(storage.get('other-app'), 'keep'); assert.equal(storage.get('brainboardish'), 'keep');
assert.deepEqual(getResults(), []); assert.equal(getProfile().name, 'Ospite'); assert.deepEqual(getSettings(), DEFAULT_SETTINGS);
// con uno storage enumerabile cancella anche chiavi brainboard:* non note
const enumerable = new Map([['brainboard:future:v9', 'x'], ['brainboard:results:v1', '[]'], ['other-app', 'keep']]);
const saved = globalThis.localStorage;
globalThis.localStorage = { get length() { return enumerable.size; }, key: i => [...enumerable.keys()][i] ?? null, getItem: k => enumerable.get(k) ?? null, setItem: (k, v) => enumerable.set(k, String(v)), removeItem: k => enumerable.delete(k) };
const removed = clearDeviceData();
assert(removed.includes('brainboard:future:v9')); assert.deepEqual([...enumerable.keys()], ['other-app']);
// storage bloccato: nessuna eccezione, la memoria di riserva viene svuotata
globalThis.localStorage = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); }, removeItem() { throw Error('blocked'); } };
setProfile('Memo'); assert.equal(getProfile().name, 'Memo');
clearDeviceData(); assert.equal(getProfile().name, 'Ospite');
globalThis.localStorage = saved;
console.log('PASS: v0.6 chalk material, five levels, hints/checks/score/rules version, v0.3 settings, favorites, storage failure, v0.2 migration, difficulty, real-day streak, filtered personal analytics, safe markup and device data clearing (brainboard:* only).');
