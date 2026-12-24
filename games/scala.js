import { paper, wordButton, boxButton, later, css, h } from '../ui/kit.js';
/*
 * SCALA — si sale di parola in parola cambiando una sola lettera, guidati da un indizio.
 * Le scale non sono scritte a mano: sono cammini casuali nel grafo delle parole che distano una lettera.
 */
const parse = t => t.trim().split('\n').map(l => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1).trim()]; });
export const FOUR = parse(`
CASA Ci abiti
CASO Coincidenza, cosa non prevista
COSA Oggetto qualsiasi
ROSA Fiore con le spine
POSA La tieni fermo per una foto
DOSE Quantità giusta di una medicina
ROSE Un mazzo per San Valentino
NASO Sta in mezzo al viso
VASO Ci metti i fiori
RASO Tessuto lucido e liscio
CARO Costa molto
CARA Si scrive all’inizio di una lettera a un’amica
CAPO È lui che comanda
FARO Guida le navi di notte
BARO Imbroglia a carte
RARO Difficile da trovare
RARA Così è una moneta da collezione
GARA Vince chi arriva primo
TARA Peso del contenitore vuoto
TANA Rifugio della volpe
RANA Gracida nello stagno
LANA Si ottiene tosando le pecore
LUNA Illumina la notte
DUNA Collina di sabbia
LAMA Parte tagliente del coltello
RAMA Ramo con le sue foglie
RAMO Parte dell’albero
RAME Metallo rossiccio dei fili elettrici
FAME Voglia di mangiare
CANE Abbaia
PANE Esce dal forno del fornaio
PACE Il contrario della guerra
RANE Saltano nello stagno
MANO Ha cinque dita
NANO Biancaneve ne conosceva sette
SANO In buona salute
VANO Stanza, o inutile
MENO Segno della sottrazione
SENO Funzione che va con il coseno
PINO Dà i pinoli
VINO Si versa dalla bottiglia nel calice
FINO Il contrario di grosso, per il sale
VISO Faccia
VIVO Che respira
RISO Chicchi per il risotto
RITO Cerimonia
DITO Ci va l’anello
MITO Racconto di dèi ed eroi
SITO Si visita con il browser
LITE Discussione accesa
MITE Clima né caldo né freddo
VITE Pianta dell’uva
VITA Comincia con la nascita
GITA Escursione di un giorno
DITA Sono dieci nelle mani
DIVA Star del cinema
RIVA Bordo del lago
VIVA Evviva, in breve
DIGA Trattiene l’acqua del fiume
RIGA Si traccia con il righello
RUGA Segno dell’età sul viso
FUGA Evasione
FUNE Corda robusta
FINE Ultima parola di un film
CUBO Ha sei facce quadrate
TUBO Ci scorre l’acqua
CUPO Buio, tetro
LUPO Ulula alla luna
MUSO Faccia dell’animale
MURO È fatto di mattoni
MUTO Così era il cinema senza sonoro
DURO Non è morbido
PURO Senza aggiunte
PERO Albero da frutto
PERA Frutto a forma di lampadina
NERO Colore della notte
VERO Il contrario di falso
ZERO Vale niente
SERA Viene dopo il pomeriggio
CERA Le candele sono fatte di questa
VERA Autentica
VELA Spinge la barca con il vento
MELA Una al giorno toglie il medico di torno
TELA Ci dipinge il pittore
GELO Freddo intenso
PELO Lo perde il gatto sul divano
VELO Lo porta la sposa
MELO Albero con i frutti rossi
MELE Servono per lo strudel
MALE Il contrario di bene
SALE Rende salata la pasta
SOLE Scalda la Terra
SOLO Senza compagnia
SALA Stanza del cinema
PALA Serve per scavare
GALA Serata elegante
GOLA Fa male con il raffreddore
SOLA Senza nessuno accanto
POLO Punto estremo e gelido della Terra
VOLO Lo prendi in aeroporto
VOTO Lo dà il professore
MOTO Ha due ruote e il motore
FOTO Si scatta
NOTO Conosciuto da tutti
NOTA Do, re o mi
NODO Si fa ai lacci
MODO Maniera
MODA Sfila a Milano
SODA Acqua frizzante per cocktail
CODA La agita il cane
CODE Lunghe file in autostrada
SODO Così è l’uovo ben cotto
NUDO Senza vestiti
NOVE Viene dopo otto
DOVE Chiede un luogo
NEVE Cade in fiocchi
NAVE Solca il mare
NOCE Si apre con lo schiaccianoci
VOCE Serve per cantare
FOCE Dove il fiume incontra il mare
FOCA Animale marino con i baffi
RETE Si esulta quando la palla ci entra
SETE Passa bevendo
SETA La producono i bachi
META Traguardo
FEDE Anello degli sposi
SEDE Ufficio principale di un’azienda
CENA Pasto della sera
PENA Condanna
VENA Ci scorre il sangue
BENE Il contrario di male
RENE Organo a forma di fagiolo
BACO Fa la seta
BUCO Sta in mezzo alla ciambella
FICO Frutto dolce di fine estate
LAGO Quello di Garda è il più grande d’Italia
MAGO Ha il cappello a punta e la bacchetta
MARE Ha le onde e la spiaggia
FARE Agire
DARE Il contrario di ricevere
LATO Il quadrato ne ha quattro
DATO Informazione, valore
NATO Venuto al mondo
TORO Carica il drappo rosso
CORO Canta tutto insieme
FORO Piccolo buco
TOPO Ama il formaggio, nei cartoni
DOPO Il contrario di prima
TIPO Genere, specie
TIRO Colpo verso la porta
GIRO Corsa in bici con la maglia rosa
LIRA Moneta italiana prima dell’euro
MIRA Serve per colpire il bersaglio
MORA Frutto nero del rovo
MORE Si raccolgono fra i rovi
PESO Si legge sulla bilancia
ORSO Va in letargo
ARSO Bruciato
ORTO Ci crescono zucchine e pomodori
`).filter(([w]) => w.length === 4);
export const FIVE = parse(`
POSTA La consegna il portalettere
COSTA Striscia di terra lungo il mare
CESTA Contenitore di vimini
CESTO Quello della spesa, intrecciato
TESTA Ci metti il cappello
FESTA Palloncini, torta e amici
RESTO Lo dà il cassiere
TESTO Insieme di parole scritte
PESTO Salsa genovese al basilico
PASTO Pranzo o cena
PASTA Spaghetti, penne o fusilli
PISTA Ci corrono le auto da gara
LISTA Elenco della spesa
VISTA Il senso degli occhi
POSTO Lo prenoti al cinema
COSTO Prezzo
TOSTO Duro, deciso
MOSTO Succo d’uva prima del vino
BUSTO Scultura dalla testa al petto
GUSTO Il senso della lingua
BUSTA Contiene la lettera
BASTA È abbastanza!
LETTO Ci dormi
TETTO Copre la casa
PETTO Torace
DETTO Proverbio
LOTTO Gioco con i numeri e le ruote
ROTTO Non funziona più
SOTTO Il contrario di sopra
MOTTO Frase simbolo di una squadra
MATTO Fa vincere a scacchi, dopo lo scacco
GATTO Fa le fusa
PATTO Accordo
RATTO Più grosso di un topo
FATTO Cosa accaduta
TATTO Il senso delle dita
TUTTO Il contrario di niente
LUTTO Dolore per una perdita
FETTA Porzione di torta
VETTA Cima della montagna
PALLA Rotola e rimbalza
BALLO Valzer o tango
GALLO Canta all’alba
CALLO Dà fastidio al piede
COLLO Ci va la sciarpa
COLLA Attacca la carta
POLLO Si mangia arrosto con le patate
MOLLO Così finisce il bucato, prima di lavarlo
MOLLA Si allunga e torna indietro
FOLLA Tantissima gente
BOLLA È di sapone e scoppia
BALLA Si muove a ritmo
CARTA Ci scrivi sopra
CORTA Non lunga
PORTA Si apre con la maniglia
TORTA Ci stanno le candeline
SARTA Cuce i vestiti
SARTO Taglia e cuce abiti
PARTO Nascita di un bambino
PORTO Ci attraccano le navi
TORTO Il contrario di ragione
CORTO Film brevissimo
CORTE Re, regina e cortigiani
FORTE Ha molti muscoli
SORTE Destino
CORDA Si salta in palestra
CORSA I cento metri piani lo sono
BORSA Ci metti chiavi e telefono
MORSA Stringe i pezzi sul banco da lavoro
MORSO Lo dai alla mela
CORSO Serie di lezioni
SORSO Piccola bevuta
DORSO Stile di nuoto a pancia in su
CANTO Voce in musica
SANTO Ha l’aureola
VANTO Motivo d’orgoglio
VENTO Fa volare l’aquilone
CENTO Dieci volte dieci
LENTO Come una lumaca
MENTO Sta sotto la bocca
MENTA Dà fresco alle gomme da masticare
LENTE Ingrandisce per il detective
GENTE Persone
DENTE Lo cura il dentista
MENTE È la casa dei pensieri
MONTE Il Bianco è il più alto d’Italia
PONTE Attraversa il fiume
FONTE Sorgente d’acqua
CONTE Nobile, sotto il marchese
CONTO Si chiede al ristorante
PUNTO Chiude la frase
PUNTA Estremità della matita
PINTA Mezzo litro abbondante di birra
CAMPO Ci giocano a calcio
LAMPO Arriva prima del tuono
BARCA Ha i remi o la vela
MARCA Nome del prodotto
MARCO Moneta tedesca prima dell’euro
PARCO Verde con giochi e panchine
BANCO Ci studi a scuola
BANCA Custodisce i soldi
PANCA Sedile lungo per più persone
PANDA Mangia bambù
BANDA Suona nelle feste di paese
BOCCA Ha denti e lingua
ROCCA Fortezza
SACCO Lo riempie Babbo Natale
TACCO Rende più alta la scarpa
PACCO Lo consegna il corriere
SECCO Senza acqua
BECCO Bocca dell’uccello
PAZZO Fuori di testa
PEZZO Una parte del puzzle
POZZO Ci cali il secchio per l’acqua
METRO Misura cento centimetri
VETRO Materiale della finestra
RETRO Parte dietro
CASSA Dove paghi al supermercato
TASSA Si paga allo Stato
MASSA Si misura in chili
BASSA Non alta
BASSO Il contrario di alto
SASSO Piccola pietra
TASSO Animale notturno dal muso a strisce
PASSO Lo fai camminando
ROSSO Colore del pomodoro
ROSSA Così è la Ferrari
FOSSA Buca nel terreno
FOSSO Canale lungo la strada
MOSSA Tocca a te negli scacchi
`);
const LEVEL = { beginner: [FOUR, 3, true, 4], easy: [FOUR, 4, true, 6], normal: [FOUR, 5, false, 6], hard: [FIVE, 6, false, 9], expert: [FIVE, 8, false, 12] }; // parole, gradini, lettera segnalata, tasti

function rng(seed) {
  let s = Number(seed) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), s | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** posizione dell'unica lettera diversa, -1 se le parole non distano una lettera */
export function changedAt(a, b) {
  if (a.length !== b.length) return -1;
  const d = [...a].flatMap((c, i) => c === b[i] ? [] : [i]); return d.length === 1 ? d[0] : -1;
}
export const isSolved = (from, to, answer) => to === answer && changedAt(from, to) >= 0;
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [bank, steps, mark, nKeys] = LEVEL[difficulty] || LEVEL.normal, r = rng(seed);
  for (;;) {
    const path = [bank[Math.floor(r() * bank.length)]];
    while (path.length <= steps) {
      const cur = path.at(-1)[0], last = path.length > 1 ? changedAt(path.at(-2)[0], cur) : -1;
      const next = bank.filter(([w]) => { const k = changedAt(cur, w); return k >= 0 && !path.some(p => p[0] === w || changedAt(p[0], w) === k && p[0] !== cur); });
      const other = next.filter(([w]) => changedAt(cur, w) !== last), pool = other.length ? other : next;
      if (!pool.length) break;
      path.push(pool[Math.floor(r() * pool.length)]);
    }
    if (path.length <= steps) continue;
    const rungs = path.slice(1).map(([answer, clue], i) => {
      const from = path[i][0], at = changedAt(from, answer), letter = answer[at];
      const extra = shuffle([...'ABCDEFGILMNOPRSTUVZ'].filter(c => c !== letter && c !== from[at]), r).slice(0, nKeys - 1);
      return { from, answer, clue, at, letter, keys: [letter, ...extra].sort() };
    });
    return { start: path[0][0], startClue: path[0][1], mark, rungs };
  }
}

const STYLE = `
.scp .pp-board{aspect-ratio:auto;container-type:inline-size;min-height:0;display:flex;flex-direction:column;align-items:center;gap:5px;overflow-y:auto}
.scp .sc-word{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:6px;width:min(100%,calc(var(--n)*46px))}
.scp .sc-word span{display:grid;place-items:center;height:30px;font:var(--title-w) 25px/1 var(--f-title);color:var(--ink-soft);border-bottom:1.5px dashed #e6ebd240}
.scp .sc-word span.ch{color:var(--ai)}
.scp .sc-clue{margin:8px 0 4px;text-align:center;font-size:24px;line-height:1.15;color:var(--ink);text-wrap:balance;min-height:2.3em;display:grid;place-items:center}
.scp .sc-now{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:8px;width:min(100%,calc(var(--n)*66px))}
.scp .sc-tile{height:58px;display:grid;place-items:center;font:var(--title-w) 38px/1 var(--f-title);color:var(--ink);border:1.5px dashed #e6ebd280;border-radius:7px 4px 8px 5px}
.scp .sc-tile[aria-pressed=true]{color:var(--ai);border:2px solid var(--ai);background:color-mix(in srgb,var(--a) 16%,transparent)}
.scp .sc-tile.no{border-color:var(--red);color:var(--red)}
.scp .sc-todo{color:var(--ink-soft);opacity:.75;font-size:18px;min-height:1.2em}
.scp .keys{--k:var(--sck)}
.scp .key{font-size:28px;min-height:50px}
`;
export const game = {
  id: 'scala', title: 'Scala', subtitle: 'Una lettera alla volta',
  description: 'Sali di parola in parola cambiando una sola lettera, guidato dagli indizi.',
  icon: '☰', accent: '#a65865', category: 'parole',
  create(container, ctx) {
    css('scala', STYLE);
    const P = generatePuzzle(ctx.seed, ctx.difficulty), n = P.start.length;
    let step = 0, sel = -1, moves = 0, errors = 0, done = false;
    const p = paper(container, { cls: 'scp', category: 'parole', note: P.mark ? 'La parola nuova è uguale alla precedente tranne una lettera, già evidenziata: scegli quella giusta.' : 'La parola nuova è uguale alla precedente tranne una lettera: tocca quella da cambiare, poi scegli la lettera.' });
    p.root.style.setProperty('--n', n);
    const ladder = h('div', 'sc-ladder', null, { 'aria-label': 'Parole trovate' }), clue = h('p', 'sc-clue', null, { 'aria-live': 'polite' }), now = h('div', 'sc-now', null, { role: 'group', 'aria-label': 'Parola da cambiare' }), todo = h('p', 'sc-todo');
    p.board.append(ladder, clue, now, todo);
    const keys = h('div', 'keys'); p.tools.append(keys);
    const tiles = Array.from({ length: n }, (_, i) => { const b = h('button', 'sc-tile', null, { type: 'button' }); b.addEventListener('click', () => { if (done) return; sel = i; render(); }); now.append(b); return b; });
    let unLater = () => {};
    const wordRow = (w, changed = -1) => { const d = h('div', 'sc-word', null, { 'aria-label': w }); [...w].forEach((c, i) => d.append(h('span', i === changed ? 'ch' : '', c))); return d; };
    function rung() {
      const R = P.rungs[step]; sel = P.mark ? R.at : -1;
      ladder.append(step ? wordRow(R.from, P.rungs[step - 1].at) : wordRow(R.from));
      while (ladder.children.length > 3) ladder.children[0].remove(); // restano in vista solo gli ultimi gradini
      keys.replaceChildren(); keys.style.setProperty('--sck', R.keys.length > 6 ? Math.ceil(R.keys.length / 2) : R.keys.length);
      const made = R.keys.map(c => { const b = h('button', 'key sc-key', c, { type: 'button', 'aria-label': 'Lettera ' + c }); b.addEventListener('click', () => press(c)); keys.append(b); return b; });
      unLater(); unLater = later(() => made.forEach((b, i) => boxButton(b, 'sck' + i)));
      clue.textContent = R.clue; render();
    }
    function render(msg, bad) {
      const word = done ? P.rungs.at(-1).answer : P.rungs[step].from;
      tiles.forEach((b, i) => { b.textContent = word[i]; b.disabled = done; b.classList.remove('no'); b.setAttribute('aria-pressed', String(i === sel)); b.setAttribute('aria-label', `Lettera ${i + 1}: ${word[i]}${i === sel ? ', da cambiare' : ''}`); });
      if (bad && sel >= 0) tiles[sel].classList.add('no');
      todo.textContent = done ? '' : `gradino ${step + 1} di ${P.rungs.length}`;
      p.say(msg || (done ? 'Sei in cima!' : sel < 0 ? 'Quale lettera cambia?' : 'Con quale lettera la sostituisci?'), bad);
    }
    function advance() {
      step++;
      if (step === P.rungs.length) { done = true; sel = -1; keys.replaceChildren(); clue.textContent = P.rungs.at(-1).clue; render(); ctx.complete({ moves, errors }); return; }
      ctx.feedback?.('correct'); rung();
    }
    function press(c) {
      if (done) return;
      if (sel < 0) { p.say('Prima tocca la lettera da cambiare.', true); return; }
      const R = P.rungs[step], word = R.from.slice(0, sel) + c + R.from.slice(sel + 1);
      if (word === R.from) return;
      moves++;
      if (isSolved(R.from, word, R.answer)) { advance(); return; }
      errors++; ctx.feedback?.('wrong'); render(sel === R.at ? `${word}? Il posto è giusto, la lettera no.` : `${word} non risponde all’indizio.`, true);
    }
    function onKey(e) {
      if (done || e.altKey || e.metaKey || e.ctrlKey) return;
      if (/^[a-z]$/i.test(e.key) && P.rungs[step].keys.includes(e.key.toUpperCase())) { e.preventDefault(); press(e.key.toUpperCase()); }
    }
    p.root.addEventListener('keydown', onKey);
    ctx.setHint?.(() => { const R = P.rungs[step]; if (done) return false; if (sel !== R.at) { sel = R.at; render(`Cambia la lettera numero ${R.at + 1}.`); } else p.say(`La lettera giusta è ${R.letter}.`); return true; });
    rung();
    return () => { unLater(); p.root.removeEventListener?.('keydown', onKey); p.destroy(); };
  },
};
