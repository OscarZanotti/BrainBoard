// Catalogo dei giochi: testi per le pagine e caricamento su richiesta dei moduli.
// La shell parte senza scaricare i giochi; ognuno arriva quando si apre la sua pagina (o dalla cache, offline).
// I percorsi di import() restano letterali: tests/release-v7.mjs li usa per controllare la cache offline.
const LOADERS = {
  torri: () => import('./torri.js'),
  orbita: () => import('./orbita.js'),
  circuito: () => import('./circuito.js'),
  bilancia: () => import('./bilancia.js'),
  corone: () => import('./corone.js'),
  eclissi: () => import('./eclissi.js'),
  sentiero: () => import('./sentiero.js'),
  nonogram: () => import('./nonogram.js'),
  mosaico: () => import('./mosaico.js'),
  riquadri: () => import('./riquadri.js'),
  sudoku: () => import('./sudoku.js'),
  somma: () => import('./somma.js'),
  serie: () => import('./serie.js'),
  frazioni: () => import('./frazioni.js'),
  eco: () => import('./eco.js'),
  duo: () => import('./duo.js'),
  lampo: () => import('./lampo.js'),
  anagrammi: () => import('./anagrammi.js'),
  lessico: () => import('./lessico.js'),
  alfabeto: () => import('./alfabeto.js'),
  scala: () => import('./scala.js'),
  filo: () => import('./filo.js'),
};
const G = (id, title, subtitle, description) => Object.freeze({ id, title, subtitle, description });
export const CATALOG = Object.freeze({
  logica: [
    G('torri', 'Torri', 'Posiziona le torri', 'Una torre su ogni riga e colonna.'),
    G('orbita', 'Orbita', 'Sistemazione cosmica', 'Conta i pianeti nelle righe e nelle colonne.'),
    G('circuito', 'Circuito', 'Collega la corrente', 'Ruota i pezzi e completa una catena di collegamenti.'),
    G('bilancia', 'Bilancia', 'Deduzione in equilibrio', 'Disponi le icone sui piatti e inclina tutte le bilance di 45°.'),
    G('corone', 'Corone', 'Una per colore', 'Metti una corona in ogni riga, colonna e zona colorata, senza che due corone si tocchino.'),
    G('eclissi', 'Eclissi', 'Sole o luna?', 'Riempi la griglia di soli e lune: stesso numero in ogni riga e colonna, mai tre uguali di fila.'),
  ],
  visuale: [
    G('sentiero', 'Sentiero', 'Trova la strada, un passo alla volta', 'Attraversa il reticolo raccogliendo i segnali in ordine, senza tornare sulle caselle già visitate.'),
    G('nonogram', 'Nonogram', 'Logica visiva', 'Colora le caselle seguendo gli indizi e scopri la figura nascosta.'),
    G('mosaico', 'Mosaico', 'Ricostruisci la stampa', 'Scambia le tessere per ricreare il modello di forme e colori.'),
    G('riquadri', 'Riquadri', 'Dividi la lavagna', 'Copri la lavagna di rettangoli: ognuno contiene un solo numero, che dice quante caselle occupa.'),
  ],
  numeri: [
    G('sudoku', 'Sudoku', 'Numeri e deduzione', 'Completa la griglia con tutti i numeri.'),
    G('somma', 'Somma', 'Tessere numeriche', 'Scegli le tessere giuste e raggiungi il totale indicato.'),
    G('serie', 'Serie', 'Ritmo e deduzione', 'Scopri la regola e completa le sequenze di numeri.'),
    G('frazioni', 'Frazioni', 'Quantità a colpo d’occhio', 'Riconosci le quantità equivalenti confrontando barre colorate.'),
  ],
  memoria: [
    G('eco', 'Eco', 'Ricorda la sequenza', 'Memorizza sequenze di caselle e ripeti l’ordine.'),
    G('duo', 'Duo', 'Coppie per associazione', 'Ricorda le carte e abbina ciascuna figura alla sua parola.'),
    G('lampo', 'Lampo', 'Occhio al dettaglio', 'Scova l’unico simbolo diverso, griglia dopo griglia.'),
  ],
  parole: [
    G('anagrammi', 'Anagrammi', 'Ricomponi le lettere', 'Riordina le lettere e scopri le parole grazie ai loro indizi.'),
    G('lessico', 'Lessico', 'Scova l’intruso', 'Scegli la parola che non appartiene alla categoria.'),
    G('alfabeto', 'Alfabeto', 'Dalla A alla Z', 'Trascina le parole nelle righe, dalla A alla Z.'),
    G('scala', 'Scala', 'Una lettera alla volta', 'Sali di parola in parola cambiando una sola lettera, guidato dagli indizi.'),
    G('filo', 'Filo comune', 'Che cosa le unisce?', 'Le parole si scoprono una alla volta: trova prima che puoi che cosa hanno in comune.'),
  ],
});
const ready = new Map(), pending = new Map();
/** modulo del gioco se è già in memoria, altrimenti null */
export const loadedGame = id => ready.get(id) || null;
/** carica (una volta sola) il modulo di un gioco; dopo un errore di rete si può riprovare */
export function loadGame(id) {
  if (ready.has(id)) return Promise.resolve(ready.get(id));
  if (!Object.hasOwn(LOADERS, id)) return Promise.reject(new Error('Gioco sconosciuto: ' + id));
  if (!pending.has(id)) pending.set(id, LOADERS[id]().then(m => { ready.set(id, m.game); return m.game; }).finally(() => pending.delete(id)));
  return pending.get(id);
}
