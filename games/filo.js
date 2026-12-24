import { paper, wordButton, css, h } from '../ui/kit.js';
/*
 * FILO COMUNE — cinque parole, un solo legame. Si scoprono una alla volta, dalla più vaga alla più chiara:
 * prima si indovina, meglio è. Le risposte sbagliate scoprono la parola successiva.
 */
const parse = t => t.trim().split('\n').map(l => { const [title, words] = l.split(':'); return [title.trim(), words.split(',').map(w => w.trim())]; });
export const THEMES = parse(`
Hanno le ruote: valigia, skateboard, carrello, bicicletta, automobile
Si mangiano a colazione: marmellata, latte, cereali, biscotti, cornetto
Stanno in borsa: fazzoletti, ombrello, chiavi, telefono, portafoglio
Si trovano al mare: secchiello, conchiglia, bagnino, ombrellone, sabbia
Sono di vetro: finestra, lampadina, barattolo, bicchiere, bottiglia
Volano: polline, drone, aquilone, mongolfiera, aereo
Hanno le corde: racchetta, altalena, arpa, violino, chitarra
Si aprono: discussione, ombrello, libro, cancello, porta
Sono rotondi: moneta, orologio, pizza, ruota, pallone
Servono per scrivere: tastiera, gesso, pennarello, matita, penna
Sono gialli: girasole, pulcino, limone, banana, sole
Sono freddi: Polo Nord, granita, neve, gelato, ghiaccio
Hanno i denti: ingranaggio, pettine, sega, squalo, coccodrillo
Si trovano in cucina: grembiule, mestolo, frigorifero, pentola, fornelli
Fanno luce: lucciola, faro, candela, torcia, lampadina
Si indossano d’inverno: maglione, stivali, guanti, sciarpa, cappotto
Vivono nella savana: gazzella, zebra, giraffa, elefante, leone
Si trovano in un circo: tendone, giocoliere, trapezio, acrobata, pagliaccio
Sono bianchi: farina, sale, latte, nuvola, neve
Si suonano: citofono, tamburo, tromba, violino, pianoforte
Si trovano a scuola: campanella, corridoio, lavagna, banco, maestra
Si trovano in bagno: accappatoio, specchio, spazzolino, sapone, doccia
Sono da giardino: tosaerba, siepe, aiuola, nano, innaffiatoio
Si contano: soldi, giorni, voti, pecore, numeri
Hanno le ali: mulino, angelo, pipistrello, farfalla, aquila
Vivono nel bosco: gufo, cinghiale, volpe, scoiattolo, lupo
Hanno le foglie: tisana, tè, carciofo, lattuga, albero
Si mettono sulla pizza: rucola, acciughe, funghi, prosciutto, mozzarella
Si trovano in un aeroporto: controllo, valigia, gate, pilota, aereo
Sono sport di squadra: hockey, pallanuoto, rugby, pallavolo, calcio
Si usano per pulire: spugna, secchio, straccio, scopa, aspirapolvere
Sono verdi: smeraldo, rana, prato, basilico, lattuga
Sono dolci di Natale: struffoli, ricciarelli, torrone, pandoro, panettone
Hanno i tasti: telecomando, calcolatrice, fisarmonica, computer, pianoforte
Si trovano in ufficio: riunione, graffette, stampante, scrivania, computer
Sono giochi da tavolo: oca, tombola, dama, scacchi, Monopoli
Stanno in un castello: fossato, torre, ponte levatoio, trono, re
Si trovano nello spazio: cometa, satellite, astronauta, pianeta, stella
Si piantano: chiodo, tenda, bandiera, semi, albero
Si trovano in ospedale: ambulanza, corsia, barella, infermiera, medico
Sono pesci: palombo, orata, sogliola, salmone, tonno
Si trovano in montagna: rifugio, funivia, baita, sentiero, vetta
Si spengono: motore, entusiasmo, incendio, candeline, luce
Si sbucciano: ginocchio, patata, mandarino, mela, banana
`);
export const ADVANCED_THEMES = parse(`
Hanno un collo: bottiglia, camicia, imbuto, giraffa, cigno
Vanno davanti a «d’acqua»: gioco, caduta, specchio, corso, goccia
Vanno dopo «mal di»: mare, gola, schiena, testa, denti
Vanno dopo «carta»: igienica, d’imbarco, stradale, geografica, di credito
Vanno dopo «punto»: esclamativo, di vista, di fuga, interrogativo, e virgola
Vanno dopo «occhio»: clinico, di bue, nero, del ciclone, di falco
Hanno una chiave: enigma, pentagramma, meccanico, cassaforte, serratura
Hanno un letto: camper, ospedale, fiume, albergo, camera
Hanno un ponte: dentista, chitarra, festività, nave, Venezia
Si possono rompere: silenzio, record, promessa, ghiaccio, vetro
Si tirano: somme, conclusioni, freno a mano, dadi, fune
Si possono perdere: tempo, pazienza, filo del discorso, treno, chiavi
Hanno una corona: dente, albero, orologio, re, regina
Hanno le squame: pigna, cipolla, drago, serpente, pesce
Sono anche nomi di monete: corona, sterlina, franco, marco, lira
Hanno una punta: iceberg, stella, scarpetta da ballo, freccia, matita
Sono opere di Verdi: Nabucco, Otello, Rigoletto, Aida, La traviata
Sono opere di Puccini: Manon Lescaut, Gianni Schicchi, Madama Butterfly, Turandot, Tosca
Sono opere di Leonardo: Annunciazione, Uomo vitruviano, Dama con l’ermellino, Cenacolo, Gioconda
Sono opere di Dante: Convivio, De monarchia, Rime, Vita nova, Divina Commedia
Sono isole italiane: Pantelleria, Ponza, Ustica, Capri, Sardegna
Sono vulcani: Cotopaxi, Krakatoa, Stromboli, Etna, Vesuvio
Sono fiumi italiani: Brenta, Ticino, Adige, Arno, Po
Sono laghi italiani: Bolsena, Iseo, Trasimeno, Como, Garda
Sono capitali europee: Vaduz, Tallinn, Lubiana, Vienna, Parigi
Sono formati di pasta: orecchiette, ditalini, rigatoni, fusilli, spaghetti
Sono metalli: mercurio, zinco, stagno, rame, ferro
Sono gas: elio, neon, metano, azoto, ossigeno
Sono venti: garbino, grecale, libeccio, tramontana, scirocco
Sono danze: giga, polca, mazurca, tango, valzer
Sono figure geometriche solide: prisma, cilindro, piramide, sfera, cubo
Sono parti di una nave: chiglia, stiva, prua, poppa, ancora
Sono ossa: ulna, omero, tibia, femore, costola
Sono personaggi di Pinocchio: Mangiafuoco, Lucignolo, Geppetto, il Gatto, la Volpe
Sono personaggi dei Promessi sposi: Griso, Agnese, don Abbondio, Lucia, Renzo
Sono eroi dell’Iliade: Aiace, Patroclo, Agamennone, Ettore, Achille
Sono divinità greche: Efesto, Ermes, Atena, Afrodite, Zeus
Sono segni di punteggiatura: trattino, parentesi, due punti, punto, virgola
Sono linguaggi di programmazione: Go, Swift, Java, C#, Python
Sono scacchi: alfiere, torre, pedone, cavallo, regina
Sono formaggi stranieri: feta, gouda, cheddar, brie, emmental
Sono stili dell’arte: barocco, futurismo, cubismo, gotico, impressionismo
Hanno tre elementi: Cerbero, semaforo, podio, triciclo, triangolo
Sono sette: note, nani, vizi capitali, colori dell’arcobaleno, giorni della settimana
Sono dodici: semitoni, fatiche di Ercole, apostoli, segni zodiacali, mesi
`);
const LEVEL = { beginner: [THEMES, 2, 4], easy: [THEMES, 3, 6], normal: [THEMES, 4, 8], hard: [ADVANCED_THEMES, 3, 6], expert: [ADVANCED_THEMES, 4, 8] }; // temi, turni, risposte

function rng(seed) {
  let s = Number(seed) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), s | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [bank, rounds, nOptions] = LEVEL[difficulty] || LEVEL.normal, r = rng(seed), order = shuffle(bank, r);
  return { rounds: order.slice(0, rounds).map(([answer, words]) => ({
    answer, words: [...words],
    // le altre risposte non condividono parole con questa: nessun tema sbagliato è sostenuto dagli stessi indizi
    options: shuffle([answer, ...shuffle(bank.filter(([t, w]) => t !== answer && !w.some(x => words.includes(x))), r).slice(0, nOptions - 1).map(b => b[0])], r),
  })) };
}
export const isSolved = (round, answer) => answer === round.answer;

const STYLE = `
.flp .pp-board{aspect-ratio:auto;container-type:inline-size;min-height:0;display:flex;flex-direction:column;align-items:stretch;gap:4px}
.flp .fl-word{position:relative;display:grid;grid-template-columns:26px 1fr;align-items:center;gap:8px;min-height:38px;padding:0 10px;font:var(--title-w) 27px/1.05 var(--f-title);color:var(--ink);border-bottom:1.5px dashed #e6ebd233}
.flp .fl-word i{font:normal 19px/1 var(--f-note);color:var(--ink-soft);text-align:center}
.flp .fl-word.hid{color:var(--ink-soft);opacity:.45}
.flp .fl-word.new{animation:fadein .2s ease-out both}
.flp .fl-options{display:grid;grid-template-columns:1fr 1fr;gap:7px;width:100%}
.flp .fl-option{min-height:48px;padding:5px 8px;border:1.5px dashed color-mix(in srgb,var(--a) 65%,transparent);border-radius:7px 4px 8px 5px;font-size:19px;line-height:1.05;text-align:center;color:var(--ink)}
.flp .fl-option.off{opacity:.35;text-decoration:line-through 2px var(--red)}
.flp .fl-option.yes{color:var(--paper);background:var(--a);border-style:solid;opacity:1}
.flp .fl-tools{display:flex;justify-content:center;margin-top:4px}
@media(max-height:700px){.flp .fl-word{min-height:31px;font-size:23px}.flp .fl-options{gap:5px}.flp .fl-option{min-height:44px;font-size:18px;padding:3px 6px}.flp .fl-tools{margin-top:0}}
`;
export const game = {
  id: 'filo', title: 'Filo comune', subtitle: 'Che cosa le unisce?',
  description: 'Le parole si scoprono una alla volta: trova prima che puoi che cosa hanno in comune.',
  icon: '∞', accent: '#a65865', category: 'parole',
  create(container, ctx) {
    css('filo', STYLE);
    const { rounds } = generatePuzzle(ctx.seed, ctx.difficulty);
    let k = 0, shown = 1, moves = 0, errors = 0, found = false, done = false, out = new Set();
    const p = paper(container, { cls: 'flp', category: 'parole', note: 'Che cosa hanno in comune queste parole? Scegli la risposta, oppure scopri la parola successiva.' });
    const list = h('div', 'fl-words', null, { 'aria-live': 'polite' }), options = h('div', 'fl-options'), tools = h('div', 'fl-tools');
    p.board.append(list); p.tools.append(options, tools);
    const more = wordButton('altra parola', 'flmore', { cls: 'small fl-more' });
    more.addEventListener('click', () => {
      if (done) return;
      if (found) { k++; shown = 1; found = false; out = new Set(); build(); return; }
      if (shown < 5) { shown++; moves++; render(`${5 - shown ? 'Ancora ' + (5 - shown) + ' da scoprire.' : 'Sono tutte scoperte.'}`); }
    });
    tools.append(more);
    let buttons = [];
    function build() {
      options.replaceChildren();
      buttons = rounds[k].options.map(o => { const b = h('button', 'fl-option', o, { type: 'button' }); b.addEventListener('click', () => pick(o)); options.append(b); return b; });
      render();
    }
    function render(msg, bad) {
      const R = rounds[k];
      list.replaceChildren(...R.words.map((w, i) => {
        const vis = i < shown || found, d = h('div', 'fl-word' + (vis ? '' : ' hid') + (i === shown - 1 && !found ? ' new' : ''), null, vis ? undefined : { 'aria-hidden': 'true' });
        d.append(h('i', '', String(i + 1)), h('span', '', vis ? w : '· · ·')); return d;
      }));
      buttons.forEach((b, i) => { const o = R.options[i]; b.classList.toggle('off', out.has(o) || found && o !== R.answer); b.classList.toggle('yes', found && o === R.answer); b.disabled = found || out.has(o); });
      const t = more.querySelector?.('.word-t'); if (t) t.textContent = found ? 'avanti' : 'altra parola';
      more.disabled = done || (!found && shown >= 5);
      more.setAttribute('aria-label', found ? 'Prossimo gruppo di parole' : 'Scopri un’altra parola');
      p.say(msg || `gruppo ${k + 1} di ${rounds.length}`, bad);
    }
    function pick(o) {
      if (done || found || out.has(o)) return;
      moves++;
      if (isSolved(rounds[k], o)) {
        found = true;
        if (k === rounds.length - 1) { done = true; render('Filo trovato!'); ctx.complete({ moves, errors }); return; }
        ctx.feedback?.('correct'); render(shown === 1 ? 'Con una parola sola: che occhio!' : `Trovato con ${shown} parole.`); return;
      }
      errors++; out.add(o); if (shown < 5) shown++; ctx.feedback?.('wrong'); render('Non è questo il filo.', true);
    }
    ctx.setHint?.(() => {
      if (done || found) return false;
      const wrong = rounds[k].options.filter(o => o !== rounds[k].answer && !out.has(o)); if (!wrong.length) return false;
      wrong.filter((_, i) => i % 2 === 0).slice(0, 3).forEach(o => out.add(o)); render('Ho cancellato qualche risposta sbagliata.'); return true;
    });
    build();
    return () => { p.destroy(); };
  },
};
