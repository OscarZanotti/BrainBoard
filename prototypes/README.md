# Prototipi della nuova home e identità — dicembre 2026

**Stato: proposte, non implementate nell'app.** Nessuno di questi file è servito da Cloudflare: `.assetsignore` è una allowlist e `prototypes/` non vi compare. Il repository è però pubblico, e se GitHub Pages è attivo le cartelle sono raggiungibili anche sotto `/BrainBoard/prototypes/`.

Obiettivo: sostituire la home attuale, giudicata anonima, con un'identità riconoscibile. Il proprietario ha chiesto un cervello diviso in aree (le 5 categorie), toccabile, fluido e bello. I giochi interni restano invariati, salvo nel prototipo D.

| Cartella | Direzione | Tecnica | Peso app |
| --- | --- | --- | --- |
| `a-organico/` | Cervello anatomico 3D fatto di punti di luce su fondo notturno; lobi = aree; i giochi diventano neuroni collegati. Font Cormorant + Jost. | Three.js r160 | ~870 KB |
| `b-costellazione/` | "Atlante della mente": cervello 3D di nodi e sinapsi d'inchiostro su carta, 5 costellazioni con nome latino. Font Bodoni Moda + IBM Plex Mono. | Three.js r160 | ~880 KB |
| `c-materico/` | Cinque lobi d'argilla soft-touch su piedistallo; toccandoli i giochi scendono appesi come perle. Font Unbounded + Figtree. | Three.js r160 | ~810 KB |
| `d-matita/` | Quaderno/agenda disegnato a mano: copertina con cervello a matita, linguette colorate per sezioni, pagine-gioco con statistiche, calendario. **Sudoku, Sentiero, Nonogram ed Eco giocabili** con UI disegnata e trascinamento col dito. 3 materiali: quadretti, avorio, puntini. | SVG + JS, nessuna libreria | ~540 KB |

Tutti: vanilla JS, nessuna build, font e librerie inclusi (funzionano offline), helper `window.bb` per i test, palette/materiali da un unico oggetto di token.

## Come aprirli

```bash
cd prototypes/d-matita   # o un'altra cartella
python3 -m http.server 8080
```

Aprire `http://localhost:8080/`. Non usare `file://`.

## Verificato e non verificato

- **Verificato:** screenshot automatici a 390×844 e 360×640 (Chromium headless, WebGL software) e navigazione con tocchi simulati. Nessun errore di console. In `d-matita` è stata vinta una partita per ognuno dei 4 giochi, a tutti i livelli, con input reali simulati.
- **Non verificato:** fps e gesti multi-touch su telefoni reali, Safari iOS e safe area su dispositivo, lettori di schermo.
- **Dati:** profilo, progresso, statistiche e storico sono di esempio.
- **Logica dei giochi:** `d-matita/logic/` contiene copie non modificate di `games/{sudoku,sentiero,nonogram,eco}.js`, usate solo per le funzioni pure (generatori e validatori). Un'integrazione reale dovrebbe importarle dai moduli originali, non duplicarle.

## Limiti noti per prototipo

- **A:** la costruzione della geometria richiede circa 0,4 s su desktop, forse 1–1,5 s su telefono. L'area Memoria è inquadrata un po' dal basso.
- **B:** le etichette possono avvicinarsi al titolo su schermi molto bassi. Nella scheda gioco la figura è in parte coperta.
- **C:** i lobi uniti sembrano più "tanti cervelli" che uno solo. Il costo del materiale fisico sui telefoni non è misurato.
- **D:** durante la partita c'è troppo spazio sopra la griglia. Nel Nonogram difficile a 360 px le celle sono di circa 35 px. Gli altri 13 giochi non sono ancora disegnati.

`BRIEF.md` è il brief consegnato agli agenti che hanno realizzato i prototipi (contiene percorsi dell'ambiente di lavoro, irrilevanti fuori da esso).

## Prossimo passo

Scegliere una direzione (o una combinazione). Poi integrarla in un branch dedicato, aggiornando `app.js`, gli stili, `sw.js` (lista `CORE` e versione cache), `.assetsignore` e i test di release, senza cambiare ID, seed o chiavi di `localStorage`.
