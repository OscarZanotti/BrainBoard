import { session, dice, lv, h, css, range, gridBoard, pointerCells, el, canDraw, CHALKS } from './base.js';
/* INTRECCIO — parole nascoste nella griglia: si trascina dalla prima all'ultima lettera. */
export const THEMES = `Mare: ONDA SCOGLIO CONCHIGLIA PORTO VELA ALGA GRANCHIO SABBIA FARO MAREA ANCORA GABBIANO
Cucina: PENTOLA MESTOLO FORNO TEGAME COLTELLO PIATTO GRATTUGIA SALE FRUSTA TAZZA IMBUTO TAGLIERE
Bosco: QUERCIA FUNGO MUSCHIO VOLPE GHIANDA SENTIERO FELCE RICCIO TRONCO PINO GUFO CASTAGNA
Musica: VIOLINO TAMBURO NOTA CORO ARPA FLAUTO CHITARRA RITMO OPERA TROMBA ORGANO BANDA
Scuola: LAVAGNA GESSO ZAINO BANCO PENNA MAPPA RIGHELLO LIBRO DIARIO GOMMA COMPASSO ESAME
Frutta: MELA CILIEGIA FRAGOLA LIMONE PESCA UVA BANANA ALBICOCCA FICO MELONE PRUGNA KIWI
Animali: CAVALLO LUPO GIRAFFA TOPO ELEFANTE RANA CERVO TIGRE CONIGLIO PECORA ORSO LEPRE
Casa: DIVANO PORTA TETTO SCALA TAPPETO LAMPADA BALCONE LETTO SEDIA CAMINO TENDA CHIAVE
Viaggio: VALIGIA TRENO BIGLIETTO HOTEL AEREO MAPPA MUSEO TRAGHETTO ZAINO DOGANA GUIDA STAZIONE
Orto: CAROTA ZUCCA LATTUGA SEDANO CIPOLLA PISELLO POMODORO RAPA BASILICO CAVOLO SEME VANGA
Cielo: STELLA LUNA NUVOLA COMETA PIANETA ALBA ECLISSI VENTO TUONO AURORA SOLE GALASSIA
Montagna: VETTA RIFUGIO NEVE GHIACCIAIO CAPANNA AQUILA FUNIVIA VALLE CORDA PASCOLO SCI MARMOTTA
Mestieri: MEDICO FORNAIO PILOTA SARTO CUOCO IDRAULICO MAESTRA PITTORE ATTORE POSTINO GIUDICE FABBRO
Vestiti: GIACCA SCIARPA CALZE CAPPELLO GONNA MAGLIA GUANTO STIVALE CAMICIA CINTURA PIGIAMA SANDALO
Sport: CALCIO NUOTO TENNIS SCHERMA RUGBY VELA CICLISMO PALLAVOLO JUDO REMO ATLETICA GOLF
Città: PIAZZA SEMAFORO MERCATO TRAM PONTE FONTANA PALAZZO VICOLO TORRE GIARDINO EDICOLA STATUA`.split('\n').map(l => { const [t, w] = l.split(': '); return [t, w.split(' ').filter(x => !/[KWXYJ]/.test(x))]; });
const LEVEL = [[6, 4, 5, [[0, 1], [1, 0]]], [7, 5, 6, [[0, 1], [1, 0]]], [8, 6, 8, [[0, 1], [1, 0], [1, 1]]], [9, 8, 9, [[0, 1], [1, 0], [1, 1], [-1, 1]]], [10, 9, 10, [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]]]; // lato, parole, lunghezza massima, versi
export function lineOf(a, b, N) { const r = Math.floor(b / N) - Math.floor(a / N), c = b % N - a % N, n = Math.max(Math.abs(r), Math.abs(c)); return n && (r === 0 || c === 0 || Math.abs(r) === Math.abs(c)) ? range(n + 1, k => a + k * (Math.sign(r) * N + Math.sign(c))) : null; }
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, k, max, dirs] = LEVEL[lv(difficulty)], D = dice(seed, 'intreccio');
  for (;;) {
    const [theme, all] = D.pick(THEMES), pool = D.shuffle(all.filter(w => w.length <= max && w.length > 2)).filter((w, i, a) => !a.some(x => x !== w && x.includes(w))), grid = Array(N * N).fill(''), words = [];
    for (const w of pool) {
      if (words.length === k) break; let ok = false;
      for (let t = 0; t < 120 && !ok; t++) { const [dr, dc] = D.pick(dirs), r = D.int(0, N - 1), c = D.int(0, N - 1), er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1); if (er < 0 || ec < 0 || er >= N || ec >= N) continue; const cells = range(w.length, i => (r + dr * i) * N + c + dc * i); if (cells.some((i, j) => grid[i] && grid[i] !== w[j]) || cells.every(i => grid[i])) continue; cells.forEach((i, j) => { grid[i] = w[j]; }); words.push({ word: w, from: cells[0], to: cells.at(-1) }); ok = true; }
    }
    if (words.length < k) continue; grid.forEach((c, i) => { if (!c) grid[i] = D.pick([...'AAEEIIOOLNRSTCDMPGBUFV']); }); words.sort((a, b) => a.word < b.word ? -1 : 1); return { size: N, theme, grid, words };
  }
}
/** parola letta fra due caselle, se è una di quelle da trovare */
export function find(P, a, b) { const line = lineOf(a, b, P.size); if (!line) return null; const t = line.map(i => P.grid[i]).join(''), back = [...t].reverse().join(''); return P.words.find(w => w.word === t || w.word === back) || null; }
export const isSolved = (P, found) => P.words.every(w => found.has(w.word));
export const game = {
  id: 'intreccio', title: 'Intreccio', subtitle: 'Parole nascoste', description: 'Trova nella griglia tutte le parole dell’elenco.', icon: '▦', accent: '#a65865', category: 'parole',
  create(container, ctx) {
    css('intreccio', `.intp .it-cell{transform:none;font:var(--title-w) calc(min(100cqw,100cqh)/var(--cols)*.62)/1 var(--f-title);color:var(--ink)}.intp .it-cell.now{color:var(--ai)}.intp .it-list{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 14px;font:var(--title-w) 19px/1.35 var(--f-title);max-width:480px;margin:0 auto}.intp .it-list .ok{color:var(--ai);text-decoration:line-through;opacity:.7}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), N = P.size, found = new Set(); let start = -1, end = -1, drag = false;
    const s = session(container, ctx, { cls: 'intp', category: 'parole', note: `Tema: ${P.theme}. Trascina dalla prima all’ultima lettera di ogni parola, oppure toccale.` }), { p } = s;
    const sq = h('div'); p.board.append(sq); const g = gridBoard(sq, N, 'intreccio' + N, { cellClass: 'it-cell', noLines: true, label: `Griglia di lettere ${N} per ${N}` }); g.cells.forEach((b, i) => { b.textContent = P.grid[i]; b.setAttribute('aria-label', `${P.grid[i]}, riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}`); });
    const list = h('div', 'it-list', null, { 'aria-label': 'Parole da trovare' }), items = P.words.map(w => { const e = h('span', '', w.word.toLowerCase()); list.append(e); return e; }); p.tools.append(list);
    const live = canDraw() ? el('g', {}, g.under) : null, band = (into, a, b, color, o) => { const [x1, y1] = g.center(a), [x2, y2] = g.center(b); el('path', { d: `M${x1} ${y1}L${x2 + .01} ${y2}`, stroke: color, 'stroke-width': g.c * .74, 'stroke-linecap': 'round', opacity: o }, into); };
    function preview() { const line = start >= 0 ? lineOf(start, end, N) || [start] : []; g.cells.forEach((b, i) => b.classList.toggle('now', line.includes(i))); if (!live) return; live.replaceChildren(); if (line.length) band(live, line[0], line.at(-1), '#f1ead6', .16); }
    function hit(w) { found.add(w.word); const k = P.words.indexOf(w); items[k].className = 'ok'; if (canDraw()) band(g.under, w.from, w.to, CHALKS[k % 8], .34); if (isSolved(P, found)) s.win('Tutte trovate!'); else { ctx.feedback?.('correct'); p.say(`${found.size} di ${P.words.length} parole trovate`); } }
    function test(a, b) { s.moves++; const w = find(P, a, b); if (w && !found.has(w.word)) hit(w); else if (w) p.say('Questa l’hai già trovata.'); else s.wrong('Non è una parola dell’elenco.'); }
    s.off(pointerCells(sq, g, {
      down(i) { if (s.done) return; drag = false; if (start >= 0 && start !== i) { const a = start; start = end = -1; preview(); if (lineOf(a, i, N)) test(a, i); else { start = end = i; preview(); } return; } if (start === i) { start = end = -1; preview(); return; } start = end = i; preview(); },
      move(i) { if (s.done || start < 0) return; drag = true; end = i; preview(); },
      up(i, e) { if (!drag || s.done || start < 0) return; drag = false; const a = start, b = end; start = end = -1; preview(); if (e?.type !== 'pointercancel' && a !== b && lineOf(a, b, N)) test(a, b); },
    }));
    ctx.setHint?.(() => { if (s.done) return false; const w = P.words.find(x => !found.has(x.word)); start = end = w.from; preview(); p.say(`${w.word.toLowerCase()} comincia qui.`); return true; });
    p.say(`${P.words.length} parole da trovare`); return () => s.end();
  },
};
