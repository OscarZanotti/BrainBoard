import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS, getSettings, setSettings, getFavorites, toggleFavorite, setFavorite,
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
  theme:'ocean', background:'#aabbcc', pieces:'#3a89ee', material:'quadretti', motion:true, sound:false, haptics:false,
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
assert.equal(getSettings().material,'quadretti');
setSettings({material:'avorio'}); assert.equal(getSettings().material,'avorio');
setSettings({material:'puntini'}); assert.equal(getSettings().material,'puntini');
setSettings({material:'<script>'}); assert.equal(getSettings().material,'quadretti');
setSettings({material:'avorio'}); setSettings({volume:.4}); assert.equal(getSettings().material,'avorio');
assert.equal(getSettings().theme,'rose','legacy theme kept while material changes');
storage.set('brainboard:settings:v1', JSON.stringify({theme:'lavender',background:'#112233',pieces:'#445566',favorites:['eco'],material:42}));
assert.equal(getSettings().material,'quadretti','v0.3 settings without a valid material default to quadretti');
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
assert.equal(getRanking('eco','2026-02-01','daily','normal')[0].id,'archive');
assert.equal(getRanking('torri',null,'practice','hard')[0].id,'hard');
assert.equal(getRanking('torri',null,'practice','normal').length,0);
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
assert.equal(getRanking('eco',null,'practice','easy')[0].id,record.id);
assert.equal(getResults()[0].id,'old');
assert.equal(saveResult({gameId:'eco',date:'2026-01-03',moves:0,errors:1}).accuracy,0);
assert.throws(() => saveResult({gameId:'<invalid>', time:10}),TypeError);
console.log('PASS: v0.3 settings, favorites, storage failure, v0.2 migration, difficulty, real-day streak, filtered personal analytics and safe markup.');
