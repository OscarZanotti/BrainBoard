# BrainBoard — brief per i prototipi della nuova home 3D

## Contesto
BrainBoard è una PWA gratuita di allenamento mentale quotidiano, mobile-first, in italiano.
17 giochi, 5 categorie (dati completi in `/home/claude/proto/games.jsonl`, un JSON per riga: id, title, subtitle, description, category, accent).

| Categoria (id) | Nome | Giochi |
| --- | --- | --- |
| logica | Logica | torri, orbita, circuito, bilancia |
| visuale | Logica visiva | sentiero, nonogram, mosaico |
| numeri | Numeri | sudoku, somma, serie, frazioni |
| memoria | Memoria | eco, duo, lampo |
| parole | Parole | anagrammi, lessico, alfabeto |

Ogni gioco ha una **sfida di oggi** (unica, livello normale) e un **allenamento** con livelli Facile / Normale / Difficile.

## Cosa vuole il proprietario (parole sue, riassunte)
L'interfaccia attuale gli sembra sciatta, anonima, "fatta da un'AI", con font banali. Vuole che all'apertura ci sia
**un cervello diviso in aree**: tocchi un'area e ti si apre, come una **rete neurale con i giochi da toccare**;
vedere tutto, in modo **fluido, 3D, bello**. I giochi interni restano come sono: si rifà la home e l'identità.
Ha scelto: **3D sempre** (niente fallback 2D), anche sui telefoni meno potenti — quindi la performance è un requisito.

## Perimetro del prototipo
Un prototipo navigabile, non un mockup statico:
1. **Apertura**: un breve momento d'ingresso (≤1,5 s, saltabile al tocco) che porta al cervello.
2. **Home cervello**: le 5 aree = 5 categorie, riconoscibili, con nome visibile. Progresso di oggi (es. 5/17) e serie di giorni (es. 4) integrati con eleganza, non come tile anonime.
3. **Focus area**: tocco un'area → la camera ci entra/avvicina, appaiono i giochi come nodi della rete, con titolo e sottotitolo. Giochi già completati oggi distinguibili.
4. **Scheda gioco**: tocco un nodo → pannello con titolo, descrizione, "Sfida di oggi" (o "Completata" con tempo) e "Allenamento" con Facile/Normale/Difficile, cuore preferito. "Gioca" mostra un toast tipo "Qui parte il gioco".
5. **Navigazione**: accesso a Calendario, Preferiti, Profilo, Impostazioni (possono essere schermate stub, ma ridisegnate nello stesso stile). Tornare indietro sempre ovvio (pulsante + tocco fuori).
6. **Impostazioni stub** con selettore palette funzionante per almeno 2 delle 5 palette (sage/Salvia, rose/Petalo, lavender/Lavanda, ocean/Marea, sand/Sabbia): tutti i colori di UI e scena 3D da un unico oggetto palette / custom properties, così le palette si possono cambiare.

Dati di esempio: completati oggi `sudoku, eco, torri, anagrammi, sentiero` (5/17), serie 4 giorni, nickname "Ospite", preferiti `nonogram, lampo`. Segnalali una volta come esempio in piccolo.

## Requisiti
- **Identità non anonima**: tipografia con carattere. Vietati Inter, Georgia, Times, system-ui come font di titolo, Bricolage Grotesque, gradienti viola generici, emoji come icone, look "template". Scegli un font da Google Fonts adatto alla tua direzione.
- **Touch**: trascina per ruotare con inerzia, pinch per zoom (limitato), tap con raycast e raggio di tocco generoso (≥ 44 px a schermo), niente zoom involontario della pagina (`touch-action` corretto sul canvas), doppio tap non deve zoomare la pagina.
- **Performance** (telefono medio, 60 fps): devicePixelRatio max 2, poche draw call (InstancedMesh, Points, BufferGeometry unite), niente librerie di post-processing; se vuoi glow/bloom fallo con sprite additivi o shader semplici. Ferma il rendering quando la pagina è nascosta o la scena è ferma da un po'. Niente geometrie enormi.
- **Movimento ridotto** (`prefers-reduced-motion`): il 3D resta, ma niente auto-rotazione e transizioni quasi istantanee.
- **Accessibilità**: testo nel DOM, non disegnato nel canvas; uno strato di veri `<button>` (anche visivamente nascosti) per aree e giochi, con nomi accessibili, usabili da tastiera. Contrasto leggibile.
- **Layout**: progettato per 390×844, deve funzionare anche a 360×640 e a 700+ px di larghezza. Safe area iOS (`env(safe-area-inset-*)`, `viewport-fit=cover`). Nessuno scroll orizzontale.
- Interfaccia in **italiano**.

## Tecnica
- Vanilla JS, nessuna build, nessun framework. Three.js r160 UMD: copia `/home/claude/proto/vendor/three.min.js` nella tua cartella e caricalo con `<script src="three.min.js">` (globale `THREE`). Nessun addon esterno: OrbitControls ecc. vanno scritti a mano (è semplice e controlli meglio il touch).
- Geometrie procedurali generate nel codice (niente modelli esterni).
- **Font**: la rete esterna è bloccata tranne npm. Usa `cd /tmp && npm pack @fontsource/<nome-font>` (o `@fontsource-variable/<nome>`), estrai, copia solo i `.woff2` latin che usi in `fonts/` e dichiara `@font-face` con path relativi.
- Nessun URL esterno a runtime: la cartella deve funzionare offline.
- Struttura: `index.html` (CSS e JS inline o in `app.js`/`style.css` accanto) + `three.min.js` + `fonts/`. Totale < 1,5 MB.
- Esporre helper per i test: `window.bb = { focusArea(id), openGame(id), home(), setPalette(id) }`.

## Verifica (obbligatoria, iterare)
`python3 /home/claude/proto/shot.py <tua-cartella> <out.png> [attesa_ms] ["js da eseguire"]`
fa uno screenshot a 390×844 @2x con WebGL e stampa gli errori di console. Guarda gli screenshot con il tool Read.
Fai almeno: home, `bb.focusArea('memoria')`, `bb.openGame('sudoku')`, una palette diversa. Correggi e ripeti finché è davvero bello (massimo ~5 giri). Le schermate vanno salvate nella tua cartella come `shot-home.png`, `shot-area.png`, `shot-game.png`, `shot-palette.png`.
Nota: il rendering è software (SwiftShader), quindi lento: non giudicare gli fps da lì, ma tieni il carico basso per costruzione.

## Divieti
- Non toccare `/home/claude/brainboard` (la repo). Non pubblicare artifact, non fare git push.
- Non copiare interfacce o arte di prodotti esistenti.

## Consegna (risposta finale, in italiano, breve)
Percorso della cartella, i 4 screenshot, 5 righe sulla direzione di design (font, palette, idea), limiti noti e cosa non hai potuto verificare.
