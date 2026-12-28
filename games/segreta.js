import { session, keyboard, dice, lv, h, css, range } from './base.js';
/* PAROLA SEGRETA — ogni tentativo dice quali lettere ci sono e quali sono al posto giusto. */
const W = t => t.trim().split(/\s+/);
export const WORDS = {
  4: W(`ALBA ANTA ARCO BACO BICI BUCO CANE CASA CENA COLA CUBO DADO DITO DONO ERBA FARO FILO FOCA FUMO GARA GATO GELO GOLA GUFO LAGO LANA LIMA LINO LUCE LUNA LUPO MARE MELA MIMO MODA MORA MURO NASO NAVE NEVE NIDO NODO NOTE OCRA OLIO ORSO PANE PERA PESO PINO PIPA RAMO RANA REMO RETE RISO ROSA RUGA SALE SERA SETA SOLE TANA TELA TOPO TORO TUBO UOVA URNA VASO VELA VINO VITE VOLO ZOLA`).filter(w => !['GATO', 'ZOLA', 'COLA', 'LIMA'].includes(w)),
  5: W(`ACQUA ALBUM AMICO ANIMA ARENA ARMAO BANCO BARCA BIRRA BOSCO BRODO BURRO CALZA CAMPO CARTA CERVO CIELO CLIMA COLLE CORDA CORSA CREMA CUOCO CUORE CURVA DANZA DENTE DISCO DOLCE DONNA FALCO FARRO FERRO FESTA FIABA FIORE FIUME FOGLIO FORNO FORTE FUNGO GATTO GESSO GIOCO GOMMA GRANO GUIDA ISOLA LATTE LEGNO LENTE LEONE LIBRO LINEA LUCCA MAGIA MANGO MARMO MEDIA MIELE MONDO MONTE MOSCA NONNA NOTTE NUOTO OLIVA OMBRA OPERA PALCO PALLA PANCA PARCO PASTA PEDRO PENNA PESCA PIANO PIUMA PIZZA PONTE PORTA PORTO PRATO QUOTA RADIO REGNO RUOTA SABATO SALTO SAPONE SCALA SCUOLA SEDIA SENSO SERRA SOGNO SPIGA STILE SUONO TAPPO TERRA TIGRE TORTA TRENO TRONO UNGHIA VAPORE VENTO VERDE VETRO VISTA VOLPE ZEBRA ZUCCA ZAINO`).filter(w => w.length === 5 && !['ARMAO', 'LUCCA', 'PEDRO'].includes(w)),
  6: W(`ALBERO AQUILA ARGINE AUTORE BALENA BANANA BOTOLA CAMERA CAMINO CANOTO CAROTA CASTOR CAVOLO CEREZO CESTINO CIGNO CINEMA COLORE CORONA CUCINA CUGINO CUPOLA DIVANO DOMINO ESTATE FAGIANO FARINA FAVOLA FEBBRE FIGURA FINALE FRUTTO GELATO GHIACCIO GIRAFFA GIUGNO GONDOLA INSETTO INVITO LAVORO LIMONE LUCIDO MAGLIA MAIALE MANICO MARTELLO MATITA MEDICO MELONE MONETA MOTORE MUSICA NATURA NUMERO NUVOLA OSTRICA PANINO PAROLA PATATA PEPITA PIRATA POLLICE PREMIO QUADRO RADICE RAGAZZO REGALO SALUTO SAPONE SCALZO SECOLO SIRENA SPIGOLA STELLA STRADA TAVOLO TEATRO TESORO TULIPANO VALIGIA VAPORE VELENO VIOLINO VIRGOLA VULCANO ZENZERO ZUCCHERO CASTELLO`).filter(w => w.length === 6 && !['CANOTO', 'CASTOR', 'CEREZO'].includes(w)),
};
const LEVEL = [[4, 9, true], [4, 8, false], [5, 7, false], [5, 6, false], [6, 6, false]]; // lettere, tentativi senza errori, prima lettera data
export function generatePuzzle(seed = 0, difficulty = 'normal') { const [n, tries, first] = LEVEL[lv(difficulty)], D = dice(seed, 'segreta'); return { answer: D.pick(WORDS[n]), tries, first }; }
/** 2 al posto giusto, 1 presente altrove, 0 assente */
export function marks(guess, answer) { const out = [...guess].map((c, i) => c === answer[i] ? 2 : 0), left = [...answer].filter((c, i) => guess[i] !== c); [...guess].forEach((c, i) => { if (!out[i]) { const k = left.indexOf(c); if (k >= 0) { out[i] = 1; left.splice(k, 1); } } }); return out; }
export const isSolved = (P, guess) => guess === P.answer;
export const game = {
  id: 'segreta', title: 'Parola segreta', subtitle: 'Indovina in pochi tentativi', description: 'Trova la parola nascosta: ogni tentativo dice quali lettere sono giuste.', icon: '✉', accent: '#a65865', category: 'parole',
  create(container, ctx) {
    css('segreta', `.segp .se-grid{display:grid;gap:6px;justify-content:center;margin:6px 0;align-content:start}.segp .se-row{display:grid;grid-template-columns:repeat(var(--n),minmax(0,50px));gap:6px;justify-content:center}.segp .se-t{height:48px;width:50px;max-width:100%;display:grid;place-items:center;font:var(--title-w) 30px/1 var(--f-title);border:1.5px dashed #e6ebd266;border-radius:8px 5px 9px 6px;position:relative}
.segp .m2{background:#5d9c7d;color:#fff;border:1.5px solid #a5e5c7}.segp .m1{border:2.4px solid #ffde9e;color:#ffde9e}.segp .m0{opacity:.5;border-style:solid}.segp .se-row.now .se-t{border:1.8px solid #e6ebd2aa}.segp .se-row.now .se-t.ghost{color:var(--ink-soft);opacity:.7}.segp .key.m0{opacity:.32}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), n = P.answer.length, tried = [], given = new Set(P.first ? [0] : []); let cur = '';
    const s = session(container, ctx, { cls: 'segp', category: 'parole', flow: true, note: `Lettera piena: al posto giusto. Lettera cerchiata: c’è, ma altrove. Hai ${P.tries} tentativi: quelli in più contano come errori.` }), { p } = s;
    const grid = h('div', 'se-grid'); grid.style.setProperty('--n', n); p.board.append(grid);
    const keys = keyboard(p.tools, k => {
      if (s.done) return; if (k === '<') { cur = cur.slice(0, -1); render(); return; } if (k !== '!') { if (cur.length < n) cur += k; render(); return; }
      if (cur.length < n) { p.say(`Servono ${n} lettere.`, true); return; } if (tried.includes(cur)) { p.say('L’hai già provata.', true); return; }
      const g = cur; cur = ''; tried.push(g); s.moves++; render(); if (isSolved(P, g)) { s.win(tried.length === 1 ? 'Al primo colpo!' : `Trovata in ${tried.length} tentativi!`); return; }
      if (tried.length >= P.tries) s.wrong('Tentativi finiti: ogni altra prova è un errore.'); else { ctx.feedback?.('tap'); p.say(`Tentativi rimasti: ${P.tries - tried.length}`); }
    }, { enter: 'prova' }); s.off(keys.off);
    function render() {
      grid.replaceChildren(); const best = {}; const names = ['assente', 'altrove', 'giusta'];
      tried.forEach(g => { const m = marks(g, P.answer); [...g].forEach((c, i) => { best[c] = Math.max(best[c] ?? -1, m[i]); }); }); // la tastiera ricorda il segno migliore
      tried.slice(-6).forEach(g => { const m = marks(g, P.answer), r = h('div', 'se-row', null, { role: 'img', 'aria-label': [...g].map((c, i) => `${c} ${names[m[i]]}`).join(', ') }); [...g].forEach((c, i) => r.append(h('span', 'se-t m' + m[i], c))); grid.append(r); });
      if (!s.done && tried.at(-1) !== P.answer) { const r = h('div', 'se-row now', null, { 'aria-label': 'Tentativo: ' + (cur || 'vuoto') }); range(n, i => r.append(h('span', 'se-t' + (!cur[i] && given.has(i) ? ' ghost' : ''), cur[i] || (given.has(i) ? P.answer[i] : '')))); grid.append(r); }
      for (const c in keys) if (keys[c].classList) { keys[c].classList.remove('m0', 'm1', 'm2'); if (best[c] !== undefined) keys[c].classList.add('m' + best[c]); }
    }
    ctx.setHint?.(() => { if (s.done) return false; const i = range(n).find(k => !given.has(k) && !tried.some(g => g[k] === P.answer[k])); if (i === undefined) return false; given.add(i); render(); p.say(`La lettera ${i + 1} è ${P.answer[i]}.`); return true; });
    render(); p.say(P.first ? 'La prima lettera è data.' : `Scrivi una parola di ${n} lettere.`); return () => s.end();
  },
};
