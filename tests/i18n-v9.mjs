// v0.9 — inglese: ogni frase fissa della shell e dei giochi tradotti ha una voce nel dizionario; regole con parti variabili; niente doppioni.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CATALOG } from '../games/catalog.js';
import { t, loadEnglish, lang } from '../ui/i18n.js';
import { TABLE } from '../ui/en.js';
assert.equal(lang(), 'it'); assert.equal(t('La sfida di oggi'), 'La sfida di oggi', 'italian passes through');
await loadEnglish();
const src = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const lines = (await src('ui/en.js')).match(/const TEXT = `\n([\s\S]*?)\n`;/)[1].split('\n');
for (const l of lines) assert.equal(l.split('|').length, 2, 'one separator: ' + l);
assert.equal(TABLE.size, lines.length, 'no duplicate entries');
const games = Object.entries(CATALOG).filter(([k]) => k !== 'parole').flatMap(([, l]) => l);
assert.equal(games.length, 40);
const NAMES = new Set(['Nonogram', 'Sudoku', 'Duo']); // uguali in inglese
for (const g of games) for (const k of ['title', 'subtitle', 'description']) assert(TABLE.has(g[k]) || NAMES.has(g[k]), g.id + ' ' + k + ': ' + g[k]);
// frasi fisse tra apici: maiuscola iniziale + almeno due parole, o lettere accentate
const skip = /^(use strict|Offline non|Gioco sconosciuto|Gioco non caricato|Invalid|Inglese non|BrainBoard|Togli dai$|Aggiungi ai$)/;
let checked = 0; const gaps = [];
for (const f of ['app.js', 'stats.js', 'ui/charts.js', ...games.map(g => `games/${g.id}.js`)]) {
  const code = (await src(f)).replace(/const STYLE\s*=\s*`[\s\S]*?`;/g, '').replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, '').replace(/\s\/\/ .*$/gm, '')
    .replace(/\bL\('(?:[^'\\\n]|\\.)*', '(?:[^'\\\n]|\\.)*'\)/g, 'L()') // v0.12: L('italiano', 'english') porta già la traduzione accanto
    .replace(/^ {2}\['[a-z]+', V\(.*$/gm, ''); // Racconto: frasi e domande nelle due lingue
  for (const m of code.matchAll(/(?<![\w\\])'((?:[^'\\\n]|\\.)*)'/g)) {
    if (m[1] !== m[1].trim()) continue; // pezzo di una frase composta: lo copre una regola
    const s = m[1].replace(/\\'/g, "'").trim();
    if (!/^[A-ZÀ-Ú][a-zà-ú’]+[ ,!].*[a-zà-ú.!?]$/.test(s) || /[<>{}=]|\$|rgba|M\d/.test(s) || skip.test(s)) continue;
    checked++; if (t(s) === s) gaps.push(f + ': ' + s);
  }
}
assert.deepEqual(gaps, [], 'missing translations');
assert(checked > 100, 'strings checked: ' + checked);
for (const [it, en] of [
  ['Riga 2, colonna 3: torre, conflitto', 'Row 2, column 3: tower, conflict'], ['3 di 5 torri · 1 mossa', '3 of 5 towers · 1 move'],
  ['  livello 4  ', '  level 4  '], ['Ciao, Ospite!', 'Hello, Guest!'], ['Ciao, Luna!', 'Hello, Luna!'], ['1 giorno', '1 day'], ['12 giorni', '12 days'],
  ['Cerchio pesa meno di Stella.', 'Circle weighs less than Star.'], ['Carta 3: Parola sole, coppia trovata', 'Card 3: word sun, pair found'], ['981 pt', '981 pt'],
]) assert.equal(t(it), en);
console.log(`PASS v0.9 — english: ${TABLE.size} entries, ${checked} fixed strings covered, 40 games, variable phrases.`);
