import { session, keyboard, dice, lv, h, css, range } from './base.js';
/* CRUCIVERBA — schemi piccoli che si incrociano, con definizioni scritte per BrainBoard. */
export const BANK = `ALBA|Il primo chiarore del giorno
AMO|Il gancetto del pescatore
ANELLO|Si scambia il giorno delle nozze
ANCORA|Tiene ferma la nave
APE|Vola di fiore in fiore e fa il miele
ARCO|Scaglia le frecce
ARIA|La respiriamo senza vederla
ASINO|Raglia e ha le orecchie lunghe
ATLANTE|Una raccolta di carte geografiche
AUTUNNO|La stagione delle foglie che cadono
BACIO|Si dà con le labbra
BARCA|Va a remi o a vela
BIRRA|Bevanda di malto e luppolo
BOTTE|Ci invecchia il vino
BRINA|Imbianca i prati nelle mattine fredde
CALZA|La Befana la riempie di dolci
CAMINO|Da qui esce il fumo di casa
CASCO|Protegge la testa del motociclista
CERVO|Ha corna ramificate
CHIODO|Si pianta col martello
CIGNO|Da piccolo era il brutto anatroccolo
CODA|Il cane la muove quando è contento
COLLA|Tiene insieme i pezzi
CORDA|Si salta o si tira in due squadre
CORO|Tante voci che cantano insieme
CUOCO|Lavora tra pentole e fornelli
DADO|Ha sei facce e tanti puntini
DENTE|Si cura dal dentista
DIARIO|Custodisce i segreti di ogni giorno
DITO|Ce ne sono cinque per mano
DUNA|Collina di sabbia
ECO|Ripete la voce in montagna
EDERA|Si arrampica sui muri
ERBA|La taglia il giardiniere
ESTATE|La stagione delle vacanze al mare
FALCO|Rapace velocissimo in picchiata
FARO|Guida le navi con la luce
FATA|Ha la bacchetta magica
FERRO|Il metallo che attira la calamita
FIENO|Erba secca per le mucche
FILO|Passa nella cruna dell’ago
FOCA|Mammifero marino con le pinne e i baffi
FORNO|Ci si cuoce il pane
FUMO|Non c’è senza arrosto, o quasi
GALLO|Canta all’alba
GELO|Freddo da zero gradi in giù
GESSO|Scrive sulla lavagna
GHIRO|Dorme quasi tutto l’anno
GONDOLA|La barca tipica di Venezia
GRANO|Diventa farina
IDEA|Si accende come una lampadina
IGLOO|Casa fatta di blocchi di neve
INVERNO|Comincia a dicembre
ISOLA|Terra con il mare tutto intorno
LAGO|Il Garda, per esempio
LANA|La dà la pecora
LATTE|Lo produce la mucca
LEGNO|Il materiale di Pinocchio
LENTE|Ingrandisce ciò che si guarda
LEVA|Con un punto d’appoggio solleva il mondo
LUCE|Si accende quando fa buio
LUPO|Perde il pelo ma non il vizio
MAGO|Tira fuori conigli dal cilindro
MAPPA|Porta al tesoro dei pirati
MARE|Adriatico o Tirreno
MIELE|Dolce e dorato, viene dall’alveare
MOLO|Ci attraccano le barche
MULINO|Trasforma il grano in farina
MURO|Fatto di mattoni e calce
MUSEO|Espone opere d’arte
NASO|A Pinocchio si allunga
NEBBIA|Riduce la vista di chi guida
NIDO|La casa degli uccelli
NODO|Si fa ai lacci delle scarpe
NOTTE|Porta consiglio
NUMERO|Pari o dispari
OCA|Protagonista di un gioco con le caselle
OLIO|Si ricava dalle olive
OMBRA|Ci segue nelle giornate di sole
ONDA|La cavalca il surfista
ORA|Dura sessanta minuti
ORMA|Il segno lasciato dal piede
ORO|La medaglia del vincitore
ORTO|Ci crescono zucchine e pomodori
OSSO|Il cane lo sotterra
PALA|Serve per scavare
PANE|Si compra dal fornaio
PATATA|Tubero buono anche fritto
PENNA|Scrive, ma sta anche sulle ali
PEPE|Sta sempre accanto al sale
PIANO|Si suona, ma è anche il contrario di forte
PINO|Albero con aghi e pigne
PIRATA|Ha la benda e cerca tesori
POLLO|Finisce spesso allo spiedo
PONTE|Unisce due rive
RADIO|Si ascolta anche in macchina
RAGNO|Tesse la tela con otto zampe
RAMO|Parte dal tronco
REGALO|Si scarta il giorno del compleanno
REMO|Fece coppia con Romolo
RISO|Il cereale del risotto
RIVA|Il bordo del fiume
ROSA|Fiore con le spine
RUOTA|Il cerchio che fa andare la bici
SALE|Rende salata l’acqua del mare
SCALA|Si sale un gradino alla volta
SCOPA|Pulisce il pavimento, o fa volare le streghe
SERA|Viene dopo il pomeriggio
SETA|Il tessuto prodotto dal baco
SOGNO|Arriva mentre si dorme
SOLE|La stella più vicina a noi
SPIGA|Porta i chicchi di grano
TANA|Il rifugio della volpe
TEATRO|Ha palco, platea e sipario
TELA|Ci dipinge il pittore
TIGRE|Felino a strisce
TOPO|Va matto per il formaggio, si dice
TORRE|A Pisa è pendente
TRENO|Si prende in stazione
TROMBA|Strumento a fiato in ottone
TUONO|Segue il lampo
UOVO|A Pasqua è di cioccolato
UVA|Cresce in grappoli
VASO|Contiene i fiori
VELA|La gonfia il vento
VENTO|Fa volare gli aquiloni
VETRO|Il materiale delle finestre
VIOLINO|Si suona con l’archetto
VOLPE|Furba e con la coda folta
VULCANO|L’Etna, per esempio
ZAINO|Va a scuola sulle spalle
ZEBRA|Cavallo col pigiama a righe
ZERO|Il numero che da solo non vale nulla
ZIO|Il fratello di papà o di mamma
ZUCCA|Diventò la carrozza di Cenerentola`.split('\n').map(l => l.split('|'));
const LEVEL = [[6, 4, 5], [7, 5, 6], [7, 7, 6], [8, 9, 7], [9, 11, 7]]; // lato massimo, parole, lunghezza massima
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [N, want, max] = LEVEL[lv(difficulty)], D = dice(seed, 'cruciverba');
  for (;;) {
    const pool = D.shuffle(BANK.filter(([w]) => w.length <= max)), grid = new Map(), words = [], at = (r, c) => grid.get(r + ',' + c); let box = [0, 0, 0, 0];
    const put = ([word, clue], r, c, down) => { range(word.length, i => grid.set((down ? r + i : r) + ',' + (down ? c : c + i), word[i])); words.push({ word, clue, r, c, down }); box = [Math.min(box[0], r), Math.min(box[1], c), Math.max(box[2], down ? r + word.length - 1 : r), Math.max(box[3], down ? c : c + word.length - 1)]; };
    const first = pool.findIndex(([w]) => w.length >= max - 1); put(pool.splice(first, 1)[0], 0, 0, false);
    for (let pass = 0; pass < 3 && words.length < want; pass++) for (const q of pool) {
      if (words.length === want) break; if (words.some(x => x.word === q[0])) continue; const [w] = q, spots = [];
      for (const x of words) for (let i = 0; i < x.word.length; i++) for (let j = 0; j < w.length; j++) if (x.word[i] === w[j]) {
        const down = !x.down, r = down ? x.r - j : x.r + i, c = down ? x.c + i : x.c - j, nb = [Math.min(box[0], r), Math.min(box[1], c), Math.max(box[2], down ? r + w.length - 1 : r), Math.max(box[3], down ? c : c + w.length - 1)];
        if (nb[2] - nb[0] >= N || nb[3] - nb[1] >= N) continue; const step = down ? [1, 0] : [0, 1], side = down ? [0, 1] : [1, 0]; if (at(r - step[0], c - step[1]) || at(r + step[0] * w.length, c + step[1] * w.length)) continue;
        let cross = 0, ok = true; for (let k = 0; ok && k < w.length; k++) { const a = r + step[0] * k, b = c + step[1] * k, v = at(a, b); if (v) { if (v !== w[k]) ok = false; cross++; } else if (at(a + side[0], b + side[1]) || at(a - side[0], b - side[1])) ok = false; } if (ok && cross < w.length) spots.push([cross + D.r() * .9, r, c, down]);
      }
      if (spots.length) { spots.sort((a, b) => b[0] - a[0]); const [, r, c, down] = spots[0]; put(q, r, c, down); }
    }
    if (words.length < want) continue; words.forEach(w => { w.r -= box[0]; w.c -= box[1]; }); const starts = [...new Set(words.map(w => w.r * 100 + w.c))].sort((a, b) => a - b); words.forEach(w => { w.n = starts.indexOf(w.r * 100 + w.c) + 1; }); words.sort((a, b) => a.down - b.down || a.n - b.n);
    return { rows: box[2] - box[0] + 1, cols: box[3] - box[1] + 1, words };
  }
}
export const cellsOf = (P, w) => range(w.word.length, i => (w.r + (w.down ? i : 0)) * P.cols + w.c + (w.down ? 0 : i));
export const isSolved = (P, letters) => P.words.every(w => cellsOf(P, w).every((k, i) => letters[k] === w.word[i]));
export const game = {
  id: 'cruciverba', title: 'Cruciverba', subtitle: 'Piccolo ma incrociato', description: 'Riempi lo schema seguendo le definizioni.', icon: '#', accent: '#a65865', category: 'parole',
  create(container, ctx) {
    css('cruciverba', `.crup.bx-flow .pp-board{align-items:center;gap:8px}.crup .cv-grid{display:grid;grid-template-columns:repeat(var(--c),minmax(0,1fr));gap:3px;width:min(100%,calc(var(--c)*46px))}.crup .cv-cell{aspect-ratio:1;position:relative;display:grid;place-items:center;border:1.3px solid #e6ebd288;border-radius:5px 3px 6px 4px;font:var(--title-w) min(27px,calc(170px/var(--c)))/1 var(--f-title);color:var(--ai)}.crup .cv-cell small{position:absolute;left:3px;top:1px;font:12px/1 var(--f-note);color:var(--ink-soft)}.crup .cv-cell.in{background:color-mix(in srgb,var(--a) 17%,transparent)}.crup .cv-cell.now{background:color-mix(in srgb,var(--a) 42%,transparent);border:2px solid var(--ai)}.crup .cv-cell.fix{color:var(--ink)}.crup .cv-cell.bad{color:var(--red);border-color:var(--red)}
.crup .cv-clue{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;gap:4px;width:100%;min-height:52px;text-align:center;font:var(--title-w) 21px/1.15 var(--f-title);text-wrap:balance}.crup .cv-clue button{min-height:44px;font-size:28px}.crup .cv-clue small{display:block;font:15px/1 var(--f-note);color:var(--ink-soft)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), letters = {}, fixed = new Set(), cellWords = new Map(); P.words.forEach((w, k) => cellsOf(P, w).forEach(i => cellWords.set(i, [...(cellWords.get(i) || []), k]))); const all = [...cellWords.keys()], answer = {}; P.words.forEach(w => cellsOf(P, w).forEach((k, i) => { answer[k] = w.word[i]; })); let word = 0, cur = cellsOf(P, P.words[0])[0], bad = false;
    const s = session(container, ctx, { cls: 'crup', category: 'parole', flow: true, note: 'Tocca una casella e scrivi. Un secondo tocco cambia verso.' }), { p } = s;
    const grid = h('div', 'cv-grid', null, { role: 'group', 'aria-label': 'Schema' }); grid.style.setProperty('--c', P.cols); const cells = new Map(); range(P.rows * P.cols, i => { if (!cellWords.has(i)) { grid.append(h('span', 'cv-void')); return; } const b = h('button', 'cv-cell', null, { type: 'button' }), n = P.words.find(w => cellsOf(P, w)[0] === i)?.n, t = h('span', 'cv-l'); if (n) b.append(h('small', '', String(n))); b.append(t); b.addEventListener('click', () => { if (s.done) return; const ws = cellWords.get(i); if (cur === i && ws.length > 1) word = ws.find(k => k !== word); else if (!ws.includes(word)) word = ws[0]; cur = i; render(); }); grid.append(b); cells.set(i, { b, t }); });
    const bar = h('div', 'cv-clue'), prev = h('button', '', '‹', { type: 'button', 'aria-label': 'Definizione precedente' }), next = h('button', '', '›', { type: 'button', 'aria-label': 'Definizione successiva' }), clue = h('span', 'cv-text', null, { 'aria-live': 'polite' }); bar.append(prev, clue, next); p.board.append(grid); p.tools.append(bar);
    const go = d => { if (s.done) return; word = (word + d + P.words.length) % P.words.length; const c = cellsOf(P, P.words[word]); cur = c.find(i => !letters[i]) ?? c[0]; render(); }; prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
    const keys = keyboard(p.tools, k => {
      if (s.done) return; const line = cellsOf(P, P.words[word]), at = line.indexOf(cur); bad = false;
      if (k === '<') { if (letters[cur] && !fixed.has(cur)) delete letters[cur]; else if (at > 0) { cur = line[at - 1]; if (!fixed.has(cur)) delete letters[cur]; } render(); return; }
      if (!fixed.has(cur)) { letters[cur] = k; s.moves++; } step(line, at);
    }); s.off(keys.off);
    function step(line, at) {
      if (isSolved(P, letters)) { render(); s.win('Schema completo!'); return; }
      if (all.every(i => letters[i])) { bad = true; render(); s.wrong('Le lettere in rosso non vanno.'); return; }
      const free = line.slice(at + 1).find(i => !letters[i]) ?? line.find(i => !letters[i]); if (free !== undefined) { cur = free; render(); return; }
      if (line.every((i, j) => letters[i] === P.words[word].word[j])) ctx.feedback?.('tap'); const n = range(P.words.length, i => (word + 1 + i) % P.words.length).find(k => cellsOf(P, P.words[k]).some(i => !letters[i])); word = n; cur = cellsOf(P, P.words[n]).find(i => !letters[i]); render();
    }
    function render() { const line = s.done ? [] : cellsOf(P, P.words[word]), w = P.words[word]; cells.forEach(({ b, t }, i) => { t.textContent = letters[i] || ''; b.className = 'cv-cell' + (line.includes(i) ? ' in' : '') + (i === cur && !s.done ? ' now' : '') + (fixed.has(i) ? ' fix' : '') + (bad && letters[i] !== answer[i] ? ' bad' : ''); b.setAttribute('aria-label', `Riga ${Math.floor(i / P.cols) + 1}, colonna ${i % P.cols + 1}: ${letters[i] || 'vuota'}`); }); clue.replaceChildren(h('small', '', `${w.n} ${w.down ? 'verticale' : 'orizzontale'} · ${w.word.length} lettere`), h('span', '', w.clue)); if (!s.done) cells.get(cur)?.b.scrollIntoView?.({ block: 'nearest' }); if (!s.done && !bad) p.say(`Caselle da riempire: ${all.filter(i => !letters[i]).length}`); }
    ctx.setHint?.(() => { if (s.done) return false; let line = cellsOf(P, P.words[word]), i = letters[cur] !== answer[cur] ? cur : line.find(k => letters[k] !== answer[k]) ?? all.find(k => letters[k] !== answer[k]); if (i === undefined) return false; if (!line.includes(i)) { word = cellWords.get(i)[0]; line = cellsOf(P, P.words[word]); } cur = i; letters[i] = answer[i]; fixed.add(i); bad = false; step(line, line.indexOf(i)); return true; });
    render(); return () => s.end();
  },
};
