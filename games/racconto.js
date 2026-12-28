import { choiceGame, dice, lv, L, range, h, css } from './base.js';
/* RACCONTO — leggi una piccola storia, poi rispondi senza rileggerla. Frasi componibili: ogni storia è diversa. */
const V = t => t.split(',').map(x => { const [it, en] = x.split('/'); return [it.trim(), (en || it).trim()]; });
// chiave: valori, frase (it, en), domanda (it, en). {n} è il nome del protagonista, {} il valore.
const FACTS = [
  ['day', V('lunedì/Monday,martedì/Tuesday,mercoledì/Wednesday,giovedì/Thursday,venerdì/Friday,sabato/Saturday'), '{n} aspettava {} da una settimana.', '{n} had been waiting for {} all week.', 'Che giorno era?', 'What day was it?'],
  ['wake', V('6:15,6:40,7:10,7:25,8:05,8:30'), 'La sveglia suonò alle {}.', 'The alarm went off at {}.', 'A che ora suonò la sveglia?', 'What time did the alarm go off?'],
  ['weather', V('pioveva/it was raining,nevicava/it was snowing,c’era nebbia/it was foggy,tirava vento/it was windy,c’era il sole/it was sunny,tuonava/it was thundering'), 'Fuori {}, ma non importava.', 'Outside {}, but that didn’t matter.', 'Che tempo faceva?', 'What was the weather like?'],
  ['coat', V('rossa/red,verde/green,gialla/yellow,blu/blue,arancione/orange,viola/purple'), 'Sulla sedia era pronta una sciarpa {}.', 'A {} scarf was ready on the chair.', 'Di che colore era la sciarpa?', 'What colour was the scarf?'],
  ['ride', V('in treno/by train,in bicicletta/by bike,in tram/by tram,in traghetto/by ferry,a piedi/on foot,in autobus/by bus'), 'Quella mattina si mise in viaggio {}.', 'That morning the journey was {}.', 'Come si mise in viaggio?', 'How was the journey made?'],
  ['place', V('al mercato/at the market,al museo/at the museum,al porto/at the harbour,in biblioteca/at the library,allo zoo/at the zoo,al castello/at the castle'), 'L’appuntamento era {}.', 'The meeting point was {}.', 'Dov’era l’appuntamento?', 'Where was the meeting point?'],
  ['friend', V('la zia/an aunt,il nonno/a grandfather,una vicina/a neighbour,un cugino/a cousin,una collega/a colleague,il maestro/a teacher'), 'Ad aspettare c’era {}, con un gran sorriso.', 'Waiting there with a big smile was {}.', 'Chi c’era ad aspettare?', 'Who was waiting?'],
  ['count', V('tre/three,quattro/four,cinque/five,sette/seven,otto/eight,nove/nine'), 'Insieme comprarono {} candele.', 'Together they bought {} candles.', 'Quante candele comprarono?', 'How many candles did they buy?'],
  ['food', V('una focaccia/a focaccia,un gelato/an ice cream,una zuppa/a soup,una torta di mele/an apple pie,un panino/a sandwich,delle castagne/some chestnuts'), 'A pranzo divisero {}.', 'For lunch they shared {}.', 'Che cosa divisero a pranzo?', 'What did they share for lunch?'],
  ['found', V('una chiave/a key,una moneta/a coin,un guanto/a glove,una lettera/a letter,un bottone/a button,una piuma/a feather'), 'Per terra, vicino a una panchina, trovarono {}.', 'On the ground, near a bench, they found {}.', 'Che cosa trovarono per terra?', 'What did they find on the ground?'],
  ['animal', V('un gatto/a cat,un cane/a dog,un’oca/a goose,un riccio/a hedgehog,una gazza/a magpie,una capra/a goat'), 'Sulla via del ritorno li seguì {}.', 'On the way back they were followed by {}.', 'Chi li seguì al ritorno?', 'What followed them on the way back?'],
  ['song', V('una canzone/a song,una poesia/a poem,una barzelletta/a joke,un indovinello/a riddle,una leggenda/a legend,una ricetta/a recipe'), 'Prima di salutarsi si scambiarono {}.', 'Before saying goodbye they swapped {}.', 'Che cosa si scambiarono prima di salutarsi?', 'What did they swap before saying goodbye?'],
];
const NAMES = ['Marta', 'Pietro', 'Lucia', 'Tommaso', 'Irene', 'Nicola', 'Sofia', 'Andrea'], LEVEL = [[3, 2, 3], [4, 3, 3], [6, 4, 4], [8, 5, 4], [11, 6, 5]]; // frasi, domande, scelte
export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const [n, q, o] = LEVEL[lv(difficulty)], D = dice(seed, 'racconto'), name = D.pick(NAMES), facts = [0, ...D.shuffle(range(FACTS.length - 1, i => i + 1)).slice(0, n - 1)].sort((a, b) => a - b).map(f => [f, D.int(0, FACTS[f][1].length - 1)]);
  return { name, facts, rounds: D.shuffle(facts).slice(0, q).map(([f, v]) => { const options = D.shuffle([v, ...D.shuffle(range(FACTS[f][1].length).filter(x => x !== v)).slice(0, o - 1)]); return { fact: f, options, answer: options.indexOf(v) }; }) };
}
export const isSolved = (P, picks) => P.rounds.every((r, i) => r.options[picks[i]] === P.facts.find(f => f[0] === r.fact)[1]);
export const story = P => P.facts.map(([f, v]) => { const F = FACTS[f]; return L(F[2], F[3]).replace('{n}', P.name).replace('{}', L(...F[1][v])); });
export const game = {
  id: 'racconto', title: 'Racconto', subtitle: 'Leggi e ricorda', description: 'Leggi una breve storia e poi rispondi alle domande senza rileggerla.', icon: '¶', accent: '#8865ad', category: 'memoria',
  create(container, ctx) {
    css('racconto', `.racp .ra-text{margin:14px 6px;font:var(--title-w) 23px/1.45 var(--f-title);color:var(--ink);text-wrap:pretty}.racp .ra-closed{margin:26px auto;text-align:center;color:var(--ink-soft);font:20px/1.3 var(--f-note)}`);
    const P = generatePuzzle(ctx.seed, ctx.difficulty); let first = true;
    return choiceGame(container, ctx, { cls: 'racp', category: 'memoria', flow: true, get study() { const v = first; first = false; return v; }, rounds: P.rounds, optCls: 'long', note: L('Leggi con calma, poi tocca «sono pronto»: la storia si chiude e arrivano le domande.', 'Read calmly, then tap “I’m ready”: the story closes and the questions begin.'),
      draw: (board, r, phase) => board.replaceChildren(phase === 'study' ? h('p', 'ra-text', story(P).join(' ')) : h('p', 'ra-closed', L('La storia è chiusa.', 'The story is closed.'))),
      ask: r => L(FACTS[r.fact][4], FACTS[r.fact][5]), items: r => r.options.map(v => ({ text: L(...FACTS[r.fact][1][v]) })), answer: r => r.answer, cols: r => r.options.length > 4 ? 1 : r.options.length === 3 ? 1 : 2, bad: () => L('Non era così. Riprova!', 'That’s not how it was. Try again!'), end: L('Che memoria!', 'What a memory!') });
  },
};
