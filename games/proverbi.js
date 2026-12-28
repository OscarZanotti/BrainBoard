import { choiceGame, dice, lv, h, css, range } from './base.js';
/* PROVERBI — completa il modo di dire. Proverbi della tradizione popolare; le alternative sono inventate. */
// inizio … fine | parte mancante | tre alternative
const parse = t => t.trim().split('\n').map(l => { const [text, right, wrong] = l.split('|'); return [text, right, wrong.split(';')]; });
export const COMMON = parse(`Chi dorme non piglia …|pesci|sonno;treni;farfalle
Chi va piano va sano e va …|lontano|a casa;leggero;contento
Tanto va la gatta al lardo che ci lascia lo …|zampino|spuntino;stivale;scalino
Can che abbaia non …|morde|dorme;corre;mangia
Una rondine non fa …|primavera|rumore;il nido;l’estate
Chi trova un amico trova un …|tesoro|fratello;vicino;aiuto
L’abito non fa il …|monaco|sarto;signore;padrone
A caval donato non si guarda in …|bocca|faccia;tasca;sella
Il lupo perde il pelo ma non il …|vizio|passo;fiuto;coraggio
Meglio tardi che …|mai|presto;soli;domani
Rosso di sera, … si spera|bel tempo|buon vento;poca neve;lunga estate
Tra il dire e il fare c’è di mezzo il …|mare|monte;sale;tempo
Non è tutto oro quel che …|luccica|si trova;si vende;pesa
Quando il gatto non c’è i topi …|ballano|dormono;mangiano;scappano
Chi semina vento raccoglie …|tempesta|sabbia;foglie;grano
L’appetito vien …|mangiando|cucinando;dormendo;la sera
Una mela al giorno toglie il … di torno|medico|vicino;verme;sonno
Il mattino ha l’… in bocca|oro|acqua;aria;erba
Chi fa da sé fa per …|tre|due;tutti;sempre
Chi la fa, l’…|aspetti|aggiusti;ascolti;impari
Occhio non vede, … non duole|cuore|dente;testa;schiena
Le bugie hanno le … corte|gambe|ali;dita;orecchie
Paese che vai, … che trovi|usanza|strada;gente;amico
Cielo a pecorelle, pioggia a …|catinelle|scodelle;novelle;gocce
Chi ben comincia è a metà dell’…|opera|anno;orto;estate
Ride bene chi ride …|ultimo|forte;spesso;da solo
Natale con i tuoi, … con chi vuoi|Pasqua|Capodanno;ferie;Carnevale`);
export const RARE = parse(`Chi troppo vuole nulla …|stringe|trova;merita;perde
Il diavolo fa le pentole ma non i …|coperchi|manici;fornelli;mestoli
Non svegliare il can che …|dorme|abbaia;sogna;aspetta
A buon intenditor … parole|poche|belle;dolci;nuove
La gatta frettolosa fece i gattini …|ciechi|piccoli;neri;zoppi
Tutti i nodi vengono al …|pettine|fazzoletto;dito;mare
Gallina vecchia fa buon …|brodo|uovo;nido;sonno
Chi di spada ferisce di spada …|perisce|guarisce;capisce;finisce
L’erba del vicino è sempre più …|verde|alta;fresca;buona
Mal comune, mezzo …|gaudio|danno;rimedio;destino
Il gioco è bello quando dura …|poco|molto;tanto;un giorno
Non dire gatto se non ce l’hai nel …|sacco|cortile;letto;cesto
Moglie e buoi dei paesi …|tuoi|lontani;vicini;belli
Tanti galli a cantar non fa mai …|giorno|sera;festa;silenzio
Chi va con lo zoppo impara a …|zoppicare|camminare;aspettare;cadere
Goccia a goccia si scava la …|roccia|fossa;sabbia;strada
Chi non risica non …|rosica|risponde;riposa;ritorna
Patti chiari, … lunga|amicizia|strada;vita;cena
La lingua batte dove il dente …|duole|cade;manca;ride
Aiutati che il ciel t’…|aiuta|ascolta;aspetta;illumina
Ogni promessa è …|debito|dono;segreto;speranza
Chi rompe paga e i … sono suoi|cocci|soldi;guai;piatti
Al cuor non si …|comanda|parla;mente;chiede
Il bue dice cornuto all’…|asino|agnello;oca;aratro
Una ciliegia tira l’…|altra|albero;estate;appetito
Sotto la neve …, sotto la pioggia fame|pane|fiori;sonno;silenzio
Aprile, dolce …|dormire|fiorire;partire;sentire
Batti il ferro finché è …|caldo|duro;nuovo;tuo
Quando la volpe non arriva all’uva dice che è …|acerba|poca;secca;amara
Acqua passata non macina …|più|bene;grano;pietre
Nella botte piccola c’è il vino …|buono|vecchio;rosso;forte`);
const LEVEL = [[4, 3, 0], [5, 4, .1], [6, 4, .4], [7, 4, .8], [8, 4, 1]]; // proverbi, scelte, quota dei meno comuni
export function generatePuzzle(seed = 0, difficulty = 'normal') { const [n, o, q] = LEVEL[lv(difficulty)], D = dice(seed, 'proverbi'), hard = Math.round(n * q), set = D.shuffle([...D.shuffle(RARE).slice(0, hard), ...D.shuffle(COMMON).slice(0, n - hard)]); return { rounds: set.map(([text, right, wrong]) => { const options = D.shuffle([right, ...D.shuffle(wrong).slice(0, o - 1)]); return { text, options, answer: options.indexOf(right) }; }) }; }
export const isSolved = (P, picks) => P.rounds.every((r, i) => picks[i] === r.answer);
export const game = {
  id: 'proverbi', title: 'Proverbi', subtitle: 'Come finisce?', description: 'Completa i proverbi scegliendo la parola che manca.', icon: '❝', accent: '#a65865', category: 'parole',
  create(container, ctx) {
    css('proverbi', `.prop .pv-text{margin:30px 8px 22px;text-align:center;font:var(--title-w) 29px/1.3 var(--f-title);color:var(--ink);text-wrap:balance}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty);
    return choiceGame(container, ctx, { cls: 'prop', category: 'parole', flow: true, rounds: P.rounds, note: 'Scegli la parola che completa il proverbio.', draw: (board, r) => board.replaceChildren(h('p', 'pv-text', r.text.replace('…', '……'))), items: r => r.options.map(text => ({ text })), answer: r => r.answer, cols: r => r.options.length === 3 ? 1 : 2, bad: () => 'Non finisce così. Riprova!', end: 'Saggezza popolare!' });
  },
};
