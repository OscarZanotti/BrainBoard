import assert from 'node:assert/strict';
import {saveResult,getAnalytics,getResults,getStreak} from '../data.js';
import {renderAnalytics} from '../stats.js';
import {dateKey} from '../calendar.js';
const day=dateKey(), categories=[
  {id:'logica',title:'Logica',games:[{id:'torri', title:'Torri'}, {id:'orbita',title:'Orbita'}]},
  {id:'numeri',title:'Numeri',games:[{id:'sudoku', title:'Sudoku'}]}
];
saveResult({gameId:'torri',date:day,mode:'daily',difficulty:'normal',time:18,moves:12,errors:0,accuracy:100});
saveResult({gameId:'torri',date:day,mode:'practice',difficulty:'hard',time:24,moves:15,errors:1,accuracy:90});
saveResult({gameId:'sudoku',date:day,mode:'daily',difficulty:'normal',time:92,moves:70,errors:9,accuracy:80});
const all=getAnalytics(categories), logic=getAnalytics([categories[0]]), numbers=getAnalytics([categories[1]]);
assert.equal(all.summary.completed,3);
assert.equal(logic.summary.completed,2);
assert.equal(logic.summary.averageAccuracy,95);
assert.equal(logic.summary.averageTime,21);
assert.deepEqual(logic.recent.map(r=>r.gameId),['torri','torri']);
assert.equal(logic.activity.at(-1).completed,2);
assert.equal(logic.groups.length,1);
assert.deepEqual(logic.groups[0].games.map(g=>g.id),['torri','orbita']);
assert.equal(numbers.summary.completed,1);
assert.equal(numbers.summary.streak,getStreak(getResults()));
assert.equal(getAnalytics([categories[0]],{mode:'daily'}).summary.completed,1);
assert.equal(getAnalytics([categories[0]],{difficulty:'hard'}).summary.completed,1);
const markup=renderAnalytics([categories[0]]);
assert.match(markup,/Torri/);
assert.match(markup,/Orbita/);
assert.doesNotMatch(markup,/Sudoku|Numeri/);
assert.match(markup,/category-logica" open/);
console.log('Category filter: summary, history, activity, per-game data, combined filters, global streak and markup passed.');
