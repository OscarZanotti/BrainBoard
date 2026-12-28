// v0.9 — dizionario inglese: «italiano|English», una frase per riga, più le regole per le frasi con numeri o parti variabili.
// Scaricato solo quando l'interfaccia è in inglese. I giochi di parole non sono tradotti: in inglese restano nascosti.
const TEXT = `
Vai alla pagina|Skip to the page
Sezioni principali|Main sections
Filtra per categoria|Filter by category
Gessi e cancellino|Chalks and eraser
Lavagna per disegno libero|Free drawing board
Disegno libero|Free drawing
Cancella tutto|Clear all
Cancella il tuo disegno|Erase your drawing
Fine|Done
Bianco|White
bianco|white
visiva|visual
Visiva|Visual
Cancellino|Eraser
Cancellino per il disegno libero|Eraser for free drawing
Lavagna|Board
lavagna|board
Calendario|Calendar
calendario|calendar
Preferiti|Favourites
Amici|Friends
Classifica|Ranking
Profilo|Profile
Statistiche|Statistics
statistiche|statistics
Impostazioni|Settings
impostazioni|settings
lingua|language
Tutte le categorie|All categories
Percorso|Breadcrumb
Logica|Logic
logica|logic
Logica visiva|Visual logic
Numeri|Numbers
numeri|numbers
Memoria|Memory
memoria|memory
Parole|Words
parole|words
Ragiona e deduci|Reason and deduce
Osserva e collega|Observe and connect
Conta e confronta|Count and compare
Ricorda e concentrati|Remember and focus
Gioca con il linguaggio|Play with language
lobo frontale|frontal lobe
lobo occipitale|occipital lobe
lobo parietale|parietal lobe
lobo temporale|temporal lobe
Lavagna principale|Main board
Bentornato|Welcome back
Ospite|Guest
Progressi quotidiani|Daily progress
La sfida di oggi|Today's challenge
Sfida di oggi|Today's challenge
sfida di oggi|today's challenge
Sfide di oggi|Today's challenges
Sfide del giorno|Challenges of the day
sfide del giorno|daily challenges
sfide risolte|solved
Inizia|Start
Continua|Continue
Vedi il totale|See the total
cinque giochi, uguali per tutti|five games, the same for everyone
Sfida completata!|Challenge complete!
Condividi|Share
Prossima sfida|Next challenge
Altre sfide di oggi|More challenges for today
Il totale somma i punti dei cinque giochi. Le sfide degli altri giochi restano disponibili, fuori dal totale.|The total adds up the points of the five games. The other games' challenges are still there, outside the total.
Risultato copiato: incollalo dove vuoi|Result copied: paste it anywhere
Condivisione non riuscita|Sharing didn't work
Una sfida nuova al giorno, uguale per tutti, a un livello a sorpresa da 1 a 5; allenamento libero a ogni livello.|A new challenge every day, the same for everyone, at a surprise level from 1 to 5; practise freely at any level.
nessun errore|no mistakes
rivedi|review
Gioca la sfida|Play the challenge
Allenamento|Practice
allenamento|practice
allenati|practise
ancora|again
alla pagina|to the game page
Nessun record ancora|No record yet
Torna al gioco|Back to the game
Torna indietro: esci dalla partita|Go back: leave the game
‹ indietro|‹ back
Tempo trascorso|Time elapsed
Punteggio|Score
punteggio|score
Hai esaurito le 5 verifiche.|You have used all 5 checks.
Impossibile avviare il gioco. Riprova.|The game could not start. Try again.
Il gioco non si è caricato|The game didn't load
Controlla la connessione e riprova.|Check your connection and try again.
riprova|try again
Carico il gioco…|Loading the game…
senza aiuti|no help
★ Senza aiuti|★ No help
Record!|New record!
Fatto!|Done!
tempo|time
mosse|moves
errore|mistake
errori|mistakes
correttezza|accuracy
indizi|hints
verifiche|checks
vedi la classifica personale|see your personal ranking
Principiante|Beginner
Facile|Easy
Normale|Normal
Difficile|Hard
Esperto|Expert
Giorno|Day
Settimana|Week
Mese|Month
Anno|Year
Oggi|Today
oggi|today
Vista calendario|Calendar view
giorno giocato|day played
Mesi dell’anno|Months of the year
Giorni della settimana|Days of the week
Nessun preferito in questa categoria|No favourites in this category
i giochi col cuore|the games with a heart
Ancora nessun cuore|No hearts yet
Tocca tutte le categorie per vedere gli altri.|Tap all categories to see the others.
Tocca il cuore nella pagina di un gioco per ritrovarlo qui.|Tap the heart on a game's page to find it here.
scegli un gioco|choose a game
Aggiunto ai preferiti|Added to favourites
Tolto dai preferiti|Removed from favourites
Nessuna partita ancora|No games yet
Completa un enigma per scrivere qui il tuo primo risultato.|Solve a puzzle to write your first result here.
gioca|play
le tue partite, su questo dispositivo|your games, on this device
gioco|game
Gioco|Game
Modalità|Mode
giornaliere|daily
periodo|period
tutte le partite|all games
livello|level
Ordinamento|Sort by
punti|points
velocità|speed
Classifiche globali: non ancora disponibili.|Global rankings: not available yet.
gioca e confrontati|play and compare
Confronto di oggi|Today's comparison
I tuoi risultati nelle sfide giornaliere, pronti per il confronto.|Your results in the daily challenges, ready to compare.
Tu|You
Nessun risultato degli amici|No results from friends
Tu: nessun risultato|You: no result
Nessun amico ancora|No friends yet
Qui troverai i risultati dei tuoi amici per ogni gioco.|You will find your friends' results for each game here.
Amici e confronto tra account non sono ancora disponibili: per ora i risultati restano tuoi.|Friends and comparisons between accounts are not available yet: for now your results stay with you.
il mio profilo|my profile
Questo nome utente è già preso: prova con un altro.|This username is taken: try another one.
Questo nome utente non è disponibile: prova con un altro.|This username is not available: try another one.
Da 3 a 20 caratteri: lettere minuscole, numeri, punto e trattino basso (non all'inizio o alla fine).|3 to 20 characters: lowercase letters, numbers, dot and underscore (not at the start or end).
La registrazione è scaduta: accedi di nuovo con Google.|Your sign-up has expired: sign in with Google again.
Per creare un account devi avere almeno 16 anni.|You must be at least 16 to create an account.
Per creare un account devi accettare i termini.|You must accept the terms to create an account.
Il nome scritto non corrisponde.|The name you typed doesn't match.
Sei offline: riprova quando torna la connessione.|You are offline: try again when the connection is back.
Qualcosa non ha funzionato: riprova tra poco.|Something went wrong: try again shortly.
sincronizzo…|syncing…
offline: invio appena torna la rete|offline: will send when the network is back
sincronizzazione non riuscita, riprovo più tardi|sync failed, will try again later
pronto a sincronizzare|ready to sync
informativa privacy|privacy notice
termini d'uso|terms of use
Accesso non riuscito. Puoi riprovare quando vuoi.|Sign-in failed. You can try again whenever you like.
facoltativo|optional
Accedi per salvare i progressi anche online e ritrovarli su un altro telefono. Senza account la lavagna funziona lo stesso, solo su questo dispositivo.|Sign in to save your progress online too and find it on another phone. Without an account the board still works, on this device only.
completa la registrazione|finish signing up
Accedi con Google|Sign in with Google
Da Google riceviamo solo un codice anonimo: niente email, nome o foto.|Google only gives us an anonymous code: no email, name or photo.
Termini aggiornati|Updated terms
Abbiamo aggiornato i termini d'uso e l'informativa privacy. Leggili e accettali per continuare a usare l'account; il gioco funziona comunque.|We have updated the terms of use and the privacy notice. Read and accept them to keep using your account; the game works anyway.
accetto i nuovi termini|I accept the new terms
salvato online|saved online
nome utente|username
salva|save
Il tuo Paese (facoltativo)|Your country (optional)
Preferisco non dirlo|I'd rather not say
Serve solo per le statistiche per Paese, mostrate in forma aggregata e solo con almeno 5 giocatori. Puoi toglierlo quando vuoi.|Only used for statistics by country, shown in aggregate and only with at least 5 players. You can remove it whenever you like.
Partite giocate senza account|Games played without an account
sì, aggiungile|yes, add them
no, tienile solo qui|no, keep them only here
esporta i miei dati|export my data
esci|sign out
elimina account|delete account
Elimina per sempre l'account, i risultati e le impostazioni salvati online. Le partite su questo telefono restano.|Permanently deletes the account, results and settings saved online. The games on this phone stay.
Non si può annullare.|This can't be undone.
per confermare scrivi|to confirm, type
elimina per sempre|delete forever
annulla|cancel
Dati su questo dispositivo|Data on this device
Risultati, impostazioni e nome della lavagna stanno in questo browser.|Results, settings and the board's name are kept in this browser.
cancella i dati da questo dispositivo|delete the data from this device
Cancellare tutto da qui?|Delete everything from here?
Da questo dispositivo spariscono risultati, statistiche, preferiti, impostazioni, nome della lavagna e coda di sincronizzazione.|Results, statistics, favourites, settings, the board's name and the sync queue will disappear from this device.
Prima esci dall'account:|You are signed out first:
l'account e i dati salvati online restano|the account and the data saved online stay
e li ritrovi accedendo di nuovo.|and you will find them when you sign in again.
Se hai un account, i dati salvati online restano.|If you have an account, the data saved online stays.
cancella tutto|delete everything
Dati cancellati da questo dispositivo|Data deleted from this device
altri Paesi|other countries
Oggi nel mondo|Today around the world
tempo mediano della sfida|median challenge time
(il tuo Paese)|(your country)
Nuovo account|New account
due conferme e un nome, poi si gioca|two confirmations and a name, then you play
Hai già un account:|You already have an account:
al profilo|to the profile
L'account non è disponibile qui. Puoi giocare comunque: i progressi restano su questo dispositivo.|Accounts are not available here. You can play anyway: your progress stays on this device.
Ho almeno 16 anni|I am at least 16
sotto i 16 anni si gioca lo stesso, senza account|under 16 you can still play, without an account
Accetto i termini d'uso|I accept the terms of use
e ho letto l'informativa sulla privacy|and I have read the privacy notice
da leggere:|to read:
scegli un nome utente|choose a username
es. mario_88|e.g. mario_88
3–20 caratteri: lettere minuscole, numeri, «.» e «_». Sarà visibile solo a te, per ora.|3–20 characters: lowercase letters, numbers, “.” and “_”. Only you will see it, for now.
crea l'account|create the account
Salviamo solo nome utente, risultati (con punteggio) e impostazioni della lavagna, in Europa. Puoi scaricarli o cancellarli quando vuoi dal profilo.|We only save your username, results (with scores) and board settings, in Europe. You can download or delete them from your profile whenever you like.
e impostazioni della lavagna|and board settings
questa lavagna è di|this board belongs to
il tuo nome|your name
Nome salvato|Name saved
Nessuna partita ancora: le tue statistiche si scriveranno qui, una partita alla volta.|No games yet: your statistics will be written here, one game at a time.
Sul telefono|On your phone
Su iPhone, in Safari: Condividi → «Aggiungi alla schermata Home». Su Android usa il menu del browser. Dopo il primo caricamento puoi giocare anche offline.|On iPhone, in Safari: Share → “Add to Home Screen”. On Android use the browser menu. After the first load you can play offline too.
personalizza la lavagna|make the board yours
Lingua|Language
I giochi di parole per ora esistono solo in italiano.|The word games are only available in Italian for now.
Suoni|Sounds
Suoni di gioco|Game sounds
gesso, colpi e cancellature|chalk, taps and erasing
volume effetti|effects volume
Musica|Music
una melodia originale e leggera|a light, original melody
volume musica|music volume
Movimento|Motion
Animazioni|Animations
la lavagna gira e il gesso scrive|the board turns and the chalk writes
Il sistema chiede di ridurre il movimento: le animazioni restano spente.|Your system asks for reduced motion: animations stay off.
Vibrazione|Vibration
un piccolo tocco a ogni risposta, se il telefono lo permette|a little tap with each answer, if your phone allows it
Le preferenze restano su questo dispositivo.|Preferences stay on this device.
Paese tolto|Country removed
un attimo…|one moment…
Account creato|Account created
È già il tuo nome utente.|This is already your username.
Nome utente salvato|Username saved
Account eliminato. Le partite su questo telefono restano.|Account deleted. The games on this phone stay.
Apro Google…|Opening Google…
Grazie: termini accettati|Thank you: terms accepted
Restano solo su questo dispositivo|They stay on this device only
Sei uscito. Le partite restano su questo telefono.|You are signed out. The games stay on this phone.
Uscita non riuscita: riprova.|Sign-out failed: try again.
Periodo|Period
Difficoltà|Difficulty
Da sempre|All time
Ultimi 7 giorni|Last 7 days
Ultimi 30 giorni|Last 30 days
Tutte|All
Giornaliera|Daily
Statistiche personali|Personal statistics
record|best
Non ancora giocato|Not played yet
Partite recenti|Recent games
Nessuna partita nel periodo selezionato.|No games in the selected period.
rendimento medio|average score
miglioramento|improvement
in miglioramento|improving
in calo|slipping
stabile|steady
servono più partite|more games needed
Progresso migliore|Best progress
Da riprendere|Needs work
Area più forte|Strongest area
Costo maggiore|Biggest cost
Momento migliore|Best time of day
mattina|morning
pomeriggio|afternoon
sera|evening
notte|night
Andamento|Trend
Punti medi al giorno (puntini) e media degli ultimi 7 giorni giocati (linea). Tocca per i dettagli.|Average points per day (dots) and average of the last 7 days played (line). Tap for details.
Ogni puntino è una partita; la linea è la media delle ultime 5. Tocca per i dettagli.|Each dot is a game; the line is the average of the last 5. Tap for details.
Miglioramenti per gioco|Improvement by game
Ultime partite contro le prime, a parità di livello. Tocca un gioco per il dettaglio.|Latest games against the first ones, at the same level. Tap a game for details.
Punti guadagnati o persi per gioco|Points gained or lost by game
Le tue aree|Your areas
Punti medi, da 0 al centro a 1100 sul bordo.|Average points, from 0 at the centre to 1100 at the edge.
Dentro ogni area|Inside each area
Un radar per area, un raggio per gioco. Scorri di lato per vederli tutti.|One radar per area, one spoke per game. Swipe sideways to see them all.
Un raggio per gioco: punti medi, da 0 al centro a 1100 sul bordo.|One spoke per game: average points, from 0 at the centre to 1100 at the edge.
nessun dato|no data
Punti medi per area|Average points by area
Dove perdi i punti|Where you lose points
Nessun punto perso: partite perfette.|No points lost: perfect games.
Punti persi in media a partita: la barra è la metà più recente, la tacca la metà precedente.|Points lost per game on average: the bar is the more recent half, the tick is the earlier half.
Punti persi in media a partita.|Points lost per game on average.
Punti persi per causa|Points lost by cause
Quando rendi di più|When you play best
Punti medi per momento della giornata.|Average points by time of day.
Punti medi per momento della giornata|Average points by time of day
Costanza|Consistency
Gioca una partita per accendere i grafici|Play a game to light up the charts
I grafici partono dalla prossima partita|The charts start with your next game
Se avevi già giocato, controlla i filtri qui sopra o apri BrainBoard da dove hai giocato: ogni browser e ogni icona sulla schermata Home ha i suoi dati.|If you have already played, check the filters above or open BrainBoard where you played: every browser and every Home Screen icon keeps its own data.
Qui vedrai i punti di ogni partita e la loro tendenza.|Here you will see the points of each game and their trend.
Servono almeno 4 partite dello stesso gioco, a coppie dello stesso livello.|You need at least 4 plays of the same game, in pairs at the same level.
Tutti i giochi|All games
Ultime 12 partite, punti medi e miglioramento.|Last 12 games, average points and improvement.
I punti tengono già conto di gioco e livello. Contano solo le partite con il punteggio attuale. «Stabile» vuol dire che la differenza è dentro la tua variabilità normale. Tutto resta su questo dispositivo.|Points already take the game and level into account. Only games with the current scoring count. “Steady” means the difference is within your normal variation. Everything stays on this device.
Le partite in questo periodo usano un punteggio precedente e non sono confrontabili.|The games in this period use an earlier scoring system and can't be compared.
Velocità per livello|Speed by level
Tempo medio: cerchio vuoto le prime partite, pieno le ultime.|Average time: hollow circle for the first games, solid for the latest.
Cerchio vuoto: prime partite. Pieno: ultime.|Hollow circle: first games. Solid: latest.
Tempo medio per livello, prima e adesso|Average time by level, before and now
Punti per livello|Points by level
Media, da 0 a 1100.|Average, from 0 to 1100.
Punti medi per livello|Average points by level
Ultime partite|Latest games
data|date
liv.|lev.
Torri|Towers
Posiziona le torri|Place the towers
Una torre su ogni riga e colonna.|One tower in every row and column.
Orbita|Orbit
Sistemazione cosmica|Cosmic order
Conta i pianeti nelle righe e nelle colonne.|Count the planets in the rows and columns.
Circuito|Circuit
Collega la corrente|Connect the current
Ruota i pezzi e completa una catena di collegamenti.|Turn the pieces and complete a chain of connections.
Bilancia|Scales
Deduzione in equilibrio|Balanced deduction
Disponi le icone sui piatti e inclina tutte le bilance di 45°.|Put the icons on the pans and tilt every scale by 45°.
Corone|Crowns
Una per colore|One per colour
Metti una corona in ogni riga, colonna e zona colorata, senza che due corone si tocchino.|Put a crown in every row, column and coloured area, with no two crowns touching.
Eclissi|Eclipse
Sole o luna?|Sun or moon?
Riempi la griglia di soli e lune: stesso numero in ogni riga e colonna, mai tre uguali di fila.|Fill the grid with suns and moons: the same number in every row and column, never three alike in a row.
Sentiero|Trail
Trova la strada, un passo alla volta|Find the way, one step at a time
Attraversa il reticolo raccogliendo i segnali in ordine, senza tornare sulle caselle già visitate.|Cross the grid collecting the markers in order, without going back over visited squares.
Colora le caselle seguendo gli indizi e scopri la figura nascosta.|Colour the squares following the clues and reveal the hidden picture.
Mosaico|Mosaic
Ricostruisci la stampa|Rebuild the print
Scambia le tessere per ricreare il modello di forme e colori.|Swap the tiles to recreate the pattern of shapes and colours.
Riquadri|Boxes
Dividi la lavagna|Divide the board
Copri la lavagna di rettangoli: ognuno contiene un solo numero, che dice quante caselle occupa.|Cover the board with rectangles: each contains a single number, which says how many squares it covers.
Numeri e deduzione|Numbers and deduction
Completa la griglia con tutti i numeri.|Complete the grid with all the numbers.
Somma|Sum
Tessere numeriche|Number tiles
Scegli le tessere giuste e raggiungi il totale indicato.|Choose the right tiles and reach the given total.
Serie|Series
Ritmo e deduzione|Rhythm and deduction
Scopri la regola e completa le sequenze di numeri.|Find the rule and complete the number sequences.
Frazioni|Fractions
Quantità a colpo d’occhio|Quantities at a glance
Riconosci le quantità equivalenti confrontando barre colorate.|Spot equal quantities by comparing coloured bars.
Eco|Echo
Ricorda la sequenza|Remember the sequence
Memorizza sequenze di caselle e ripeti l’ordine.|Memorise sequences of squares and repeat the order.
Coppie per associazione|Matching pairs
Ricorda le carte e abbina ciascuna figura alla sua parola.|Remember the cards and match each picture to its word.
Lampo|Flash
Occhio al dettaglio|An eye for detail
Scova l’unico simbolo diverso, griglia dopo griglia.|Spot the one symbol that is different, grid after grid.
Togli tutte le torri|Remove all the towers
svuota|clear
Svuota|Clear
Verifica|Check
verifica|check
ripristina|reset
indietro|back
ricomincia|restart
gomma|eraser
Note|Notes
pietre|stones
torre|tower
segnata vuota|marked empty
libera|free
conflitto|conflict
in conflitto|in conflict
Ottimo, tutte le torri sono al sicuro!|Great, all the towers are safe!
Due torri sono sulla stessa linea.|Two towers are on the same line.
Ogni casella è un pianeta o una cometa. I numeri a margine dicono quanti pianeti ha la riga o la colonna.|Every square is a planet or a comet. The numbers at the edge say how many planets the row or column has.
Seleziona il simbolo da piazzare|Select the symbol to place
pianeta|planet
cometa|comet
vuota|empty
vuoto|empty
fissa|fixed
Svuota le caselle non fisse|Clear the squares that aren't fixed
I numeri contano i pianeti|The numbers count the planets
Hai riportato ordine nel cosmo!|You brought order back to the cosmos!
Un numero a margine non può più tornare.|One of the edge numbers can no longer work out.
Tocca i pezzi per ruotarli. Collega A con B usando tutti i pezzi, senza fili scollegati. Si completa automaticamente.|Tap the pieces to turn them. Connect A to B using every piece, with no loose wires. It completes by itself.
Ripristina la posizione iniziale dei pezzi|Put the pieces back in their starting position
Verifica il circuito|Check the circuit
alto|up
basso|down
destra|right
sinistra|left
bloccata|blocked
collegato|connected
Circuito completo!|Circuit complete!
B riceve corrente|B has power
Circuito ripristinato.|Circuit reset.
Cerchio|Circle
Rombo|Diamond
Stella|Star
Quadrato|Square
Luna|Moon
Triangolo|Triangle
cerchio|circle
rombo|diamond
quadrato|square
triangolo|triangle
Dagli indizi deduci i pesi. Metti le forme dalla più pesante alla più leggera: scegli una forma, poi un piatto.|Work out the weights from the clues. Arrange the shapes from heaviest to lightest: choose a shape, then a pan.
Indizi della bilancia|Scale clues
Indizi|Clues
Le tue bilance|Your scales
Forme da collocare|Shapes to place
Tutte le bilance inclinate di 45°!|Every scale tilted by 45°!
Verifiche esaurite: esci e riprova.|No checks left: leave and try again.
L’ordine è corretto: premi Verifica.|The order is right: press Check.
Una corona per riga, per colonna e per colore. Mai due corone vicine, nemmeno in diagonale. Un tocco ×, due tocchi corona; trascina per più ×.|One crown per row, per column and per colour. Never two crowns side by side, not even diagonally. One tap for ×, two taps for a crown; drag for more ×.
corona|crown
Tutte le corone al loro posto!|Every crown in its place!
Due corone si danno fastidio.|Two crowns are in each other's way.
sole|sun
luna|moon
contro le regole|against the rules
Eclissi completata!|Eclipse complete!
Qui c’è qualcosa contro le regole.|Something here is against the rules.
Questa casella è fissa.|This square is fixed.
Griglia del Sentiero|Trail grid
Sequenza degli obiettivi|Order of the goals
Indietro di un passo|Back one step
Ricomincia il percorso|Restart the trail
partenza|start
traguardo|finish
ostacolo|obstacle
visitata|visited
posizione attuale|current position
raccolto|collected
Percorso completato!|Trail complete!
Tocca una casella vicina alla tua posizione.|Tap a square next to your position.
Non puoi ripassare sul sentiero: usa «indietro».|You can't cross the trail again: use “back”.
Prima attraversa tutte le caselle libere.|First cross all the free squares.
Raccogli tutti i segnali prima del traguardo.|Collect all the markers before the finish.
Si ricomincia dal pallino.|Starting again from the dot.
I numeri sono gruppi di caselle piene, separati da almeno una vuota. Trascina per colorare; doppio tocco o tasto destro per segnare vuoto.|The numbers are groups of filled squares, separated by at least one empty square. Drag to colour; double tap or right-click to mark as empty.
Griglia Nonogram|Nonogram grid
colora|colour
segna vuoto|mark empty
non assegnata|not set
colorata|coloured
Figura completata!|Picture complete!
Corallo|Coral
Salvia|Sage
Indaco|Indigo
Sole|Sun
piena|solid
a righe|striped
a puntini|dotted
a quadretti|checked
Memorizza il modello, poi ricomponilo scambiando le tessere. Puoi rivederlo usando un indizio.|Memorise the pattern, then rebuild it by swapping tiles. You can see it again by using a hint.
il modello|the pattern
Inizia a ricomporre|Start rebuilding
Mosaico da ricomporre|Mosaic to rebuild
Ripristina il mosaico iniziale|Reset the mosaic to the start
al posto giusto|in the right place
Memorizza forme e trame|Memorise shapes and textures
ricomposto!|rebuilt!
Mosaico ricostruito!|Mosaic rebuilt!
Ora tocca la tessera con cui scambiarla.|Now tap the tile to swap it with.
Tocca una tessera per iniziare.|Tap a tile to start.
Scambio effettuato.|Tiles swapped.
Selezione annullata.|Selection cleared.
Mosaico ripristinato.|Mosaic reset.
Trascina (o tocca due angoli) per disegnare rettangoli. Ognuno contiene un solo numero: le caselle che occupa. Un tocco lo toglie.|Drag (or tap two corners) to draw rectangles. Each contains a single number: the squares it covers. One tap removes it.
primo angolo|first corner
Lavagna divisa alla perfezione!|Board perfectly divided!
Ora tocca l’angolo opposto.|Now tap the opposite corner.
Qui dentro manca un numero.|There is no number in here.
Qui dentro c’è più di un numero.|There is more than one number in here.
Cancella numero|Erase number
indizio fisso|fixed clue
Questa casella è un indizio fisso.|This square is a fixed clue.
Sudoku completato!|Sudoku complete!
Scegli il numero giusto di tessere per raggiungere il totale. Tocca di nuovo per togliere.|Choose the right number of tiles to reach the total. Tap again to remove.
Verifica la somma|Check the sum
scelta|selected
obiettivo|target
Tutti i totali raggiunti!|All the totals reached!
Esatto! Nuovo obiettivo.|Correct! New target.
Il passo è sempre lo stesso: i numeri crescono.|The step is always the same: the numbers go up.
I numeri diminuiscono sempre della stessa quantità.|The numbers always go down by the same amount.
Si alternano due passi diversi.|Two different steps alternate.
Ogni numero si ottiene moltiplicando per lo stesso fattore.|Each number is multiplied by the same factor.
Ogni termine dipende dai precedenti.|Each term depends on the ones before it.
Si ripetono due operazioni.|Two operations repeat.
Considera separatamente le posizioni pari e dispari.|Look at the odd and even positions separately.
La differenza tra termini consecutivi non è costante.|The difference between consecutive terms is not constant.
Il passo aumenta di uno ogni volta.|The step grows by one each time.
Osserva come cambiano le differenze o i rapporti.|Watch how the differences or ratios change.
Osserva il ritmo dei numeri e scegli quello che manca al posto del punto interrogativo.|Follow the rhythm of the numbers and choose the one missing at the question mark.
Sequenza da completare|Sequence to complete
Scegli la risposta|Choose the answer
Non segue la regola. Riprova!|It doesn't follow the rule. Try again!
Tutte le serie completate!|All the series complete!
Corretto! Ecco la prossima serie.|Correct! Here is the next series.
Trova la frazione equivalente all’obiettivo, anche se numeratore e denominatore sono diversi.|Find the fraction equal to the target, even if the numerator and denominator are different.
Trova la figura con la stessa quantità colorata dell’obiettivo, anche se è divisa in un numero diverso di parti.|Find the shape with the same coloured amount as the target, even if it is divided into a different number of parts.
Frazioni da confrontare|Fractions to compare
Figure da confrontare|Shapes to compare
Questa frazione rappresenta una quantità diversa.|This fraction is a different quantity.
Questa figura rappresenta una quantità diversa.|This shape is a different quantity.
Perfetto! Tutte le quantità trovate.|Perfect! All the quantities found.
Esatto! Cerca la prossima quantità.|Correct! Look for the next quantity.
Griglia di memoria|Memory grid
Non è la prossima casella. Riprova!|That's not the next square. Try again!
Hai ricordato tutte le sequenze.|You remembered all the sequences.
Bene! Tocca per girare la prossima carta.|Well done! Tap to turn the next card.
Memorizza: 4 secondi!|Memorise: 4 seconds!
fatto|done
carta coperta|card face down
4 secondi|4 seconds
ripeti|repeat
trovata|found
scelta sbagliata|wrong choice
Tocca «gira la carta» quando sei pronto.|Tap “turn the card” when you are ready.
Memorizza i numeri.|Memorise the numbers.
Tocca le caselle nell’ordine.|Tap the squares in order.
gira la carta|turn the card
rivedi (indizio)|see again (hint)
Gira due carte alla volta: abbina ogni figura al suo nome e ricorda le carte già viste.|Turn two cards at a time: match each picture to its name and remember the cards you have seen.
SOLE|SUN
LUNA|MOON
CUORE|HEART
STELLA|STAR
NUVOLA|CLOUD
FULMINE|BOLT
FIORE|FLOWER
FRECCIA|ARROW
FOGLIA|LEAF
CASA|HOUSE
cuore|heart
stella|star
nuvola|cloud
fulmine|bolt
fiore|flower
freccia|arrow
foglia|leaf
casa|house
Ora cerca la carta che le corrisponde.|Now look for the card that matches it.
Tutte le coppie sono state ritrovate!|All the pairs have been found!
Coppia trovata! Continua così.|Pair found! Keep going.
Non corrispondono: ricordale bene.|They don't match: remember them well.
Prova un’altra coppia.|Try another pair.
coppia trovata|pair found
non corrisponde|doesn't match
coperta|face down
Tocca una carta per iniziare!|Tap a card to start!
cerchio pieno a sinistra|circle filled on the left
cerchio pieno a destra|circle filled on the right
freccia verso alto a destra|arrow pointing up right
freccia verso basso a destra|arrow pointing down right
rombo pieno|filled diamond
rombo vuoto|empty diamond
cerchio con più|circle with a plus
cerchio con meno|circle with a minus
triangolo verso l’alto|triangle pointing up
triangolo verso il basso|triangle pointing down
parallelogramma pieno|filled parallelogram
parallelogramma vuoto|empty parallelogram
cerchio con disco centrale|circle with a central disc
doppio cerchio|double circle
quadrato con centro pieno|square with a filled centre
quadrato vuoto|empty square
freccia verso il basso a sinistra|arrow pointing down left
freccia verso il basso a destra|arrow pointing down right
triangolo vuoto a sinistra|empty triangle pointing left
triangolo vuoto a destra|empty triangle pointing right
cerchio con croce diagonale|circle with a diagonal cross
arco aperto a destra|arc open to the right
arco aperto a sinistra|arc open to the left
cerchio pieno sotto|circle filled at the bottom
cerchio pieno sopra|circle filled at the top
tratto verticale verso il basso|vertical stroke pointing down
tratto verticale verso l’alto|vertical stroke pointing up
angolo aperto in alto a destra|corner open at the top right
angolo aperto in alto a sinistra|corner open at the top left
triangolo in alto a sinistra|triangle at the top left
triangolo in alto a destra|triangle at the top right
Tocca l’unico simbolo diverso.|Tap the one symbol that is different.
Questo simbolo si ripete. Osserva gli altri!|This symbol repeats. Look at the others!
Tutti gli intrusi scovati!|All the odd ones out found!
Trovato! Arriva una nuova griglia.|Found it! Here comes a new grid.
Per giocare con BrainBoard attiva JavaScript nelle impostazioni del browser.|To play BrainBoard, turn on JavaScript in your browser settings.
Rivedi il risultato della sfida di oggi|See the result of today's challenge again
Pianeta|Planet
Cometa|Comet
Gomma|Eraser
raggiungibile|reachable
prossimo|next
percorso|trail
indizio|hint
memorizza…|memorise…
intruso trovato|odd one out found
si ripete|repeats
Codice|Code
Apri la cassaforte|Open the safe
Deduci la combinazione segreta dai tentativi già fatti.|Work out the secret combination from the attempts already made.
Mine|Mines
Un campo da ripulire|A field to clear
Scopri tutte le caselle sicure: i numeri dicono quante mine ci sono intorno.|Uncover every safe square: the numbers tell how many mines are around.
Travaso|Pouring
Un colore per provetta|One colour per tube
Versa i colori da una provetta all’altra finché ognuna ne contiene uno solo.|Pour the colours from tube to tube until each one holds just one.
Indagine|Investigation
Chi abita dove?|Who lives where?
Incrocia gli indizi e scopri chi vive in ogni casa e che cosa ama.|Combine the clues and find out who lives in each house and what they love.
Incastro|Fit
Ogni pezzo al suo posto|Every piece in its place
Riempi la sagoma usando tutti i pezzi, senza sovrapporli.|Fill the shape using all the pieces, without overlapping them.
Specchi|Mirrors
Guida il raggio|Guide the beam
Metti gli specchi giusti e fai passare il raggio da tutte le lampade.|Place the right mirrors and send the beam through every lamp.
Ponti|Bridges
Un solo arcipelago|A single archipelago
Collega le isole: il numero dice quanti ponti partono da ognuna.|Connect the islands: the number tells how many bridges leave each one.
Parcheggio|Car park
Fammi uscire!|Let me out!
Sposta i mezzi e apri la strada a quello che deve uscire.|Move the vehicles and clear the way for the one that has to leave.
Simmetria|Symmetry
L’altra metà|The other half
Completa la metà mancante del disegno come se fosse riflessa in uno specchio.|Complete the missing half of the drawing as if it were reflected in a mirror.
Rotazioni|Rotations
Gira la testa, non il foglio|Turn your head, not the page
Trova la stessa figura girata, senza farti ingannare da quelle riflesse.|Find the same figure turned around, without being fooled by mirror images.
Bersaglio|Bullseye
Quattro operazioni|Four operations
Combina tutti i numeri con le operazioni e arriva al totale esatto.|Combine all the numbers with the operations and hit the exact total.
Piramide|Pyramid
Mattone su mattone|Brick by brick
Completa la piramide: ogni mattone è la somma dei due su cui poggia.|Complete the pyramid: each brick is the sum of the two it rests on.
Cifrario|Cipher
Numeri travestiti|Numbers in disguise
Ogni lettera nasconde una cifra diversa: fai tornare l’addizione.|Each letter hides a different digit: make the sum work.
Linea|Line
A occhio e croce|By eye
Stima dove cade il numero e segna il punto sulla retta.|Estimate where the number falls and mark the spot on the line.
Orologi|Clocks
Conti con le lancette|Sums with the hands
Leggi l’ora e calcola quanto manca, quanto è passato e che ora sarà.|Read the time and work out how long is left, how long has passed and what time it will be.
Fusione|Fusion
Due uguali fanno uno|Two alike make one
Fai scivolare le tessere e unisci i numeri uguali finché ne resta uno solo.|Slide the tiles and join equal numbers until only one is left.
Mappa|Map
Dov’era?|Where was it?
Guarda dove sono gli oggetti, poi rimettili al loro posto a memoria.|Look where the objects are, then put them back from memory.
Cosa manca|What’s missing
Uno è sparito|One has vanished
Osserva gli oggetti: quando si mescolano ne manca uno. Quale?|Look at the objects: when they get mixed up one is missing. Which?
Due indietro|Two back
Uguale a prima?|Same as before?
Le carte passano una alla volta: è la stessa di due carte fa?|The cards pass one at a time: is it the same as two cards ago?
Bicchieri|Cups
Occhio alla pallina|Eyes on the ball
Segui il bicchiere che nasconde la pallina mentre si mescolano.|Follow the cup hiding the ball while they are shuffled.
Scatola|Box
Chi entra e chi esce|Who’s in and who’s out
Tieni il conto degli oggetti che entrano ed escono: che cosa resta dentro?|Keep track of the objects going in and out: what is left inside?
Racconto|Story
Leggi e ricorda|Read and remember
Leggi una breve storia e poi rispondi alle domande senza rileggerla.|Read a short story, then answer the questions without looking back.
Ritratto|Portrait
Un robot a memoria|A robot from memory
Osserva il robot, poi ricostruiscilo a memoria pezzo per pezzo.|Look at the robot, then rebuild it from memory piece by piece.
`;
export const TABLE = new Map(TEXT.trim().split('\n').map(line => { const i = line.indexOf('|'); return [line.slice(0, i), line.slice(i + 1)]; }));

const n = (count, one, many = one + 's') => `${count} ${Number(count) === 1 ? one : many}`;
/** traduce una lista «a, b, c» pezzo per pezzo */
const list = (text, t) => text.split(', ').map(x => t(x)).join(', ');
const COUNTED = {
  giorno: ['day'], giorni: ['day'], partita: ['game'], partite: ['game'], errore: ['mistake'], errori: ['mistake'], mossa: ['move'], mosse: ['move'],
  risultato: ['result'], risultati: ['result'], gioco: ['game'], giochi: ['game'], scambio: ['swap'], scambi: ['swap'], punti: ['point'],
  allenamento: ['practice game'], allenamenti: ['practice game'], caselle: ['square'], giocatore: ['player'], giocatori: ['player'],
};
// Ordine: dalla più specifica alla più generica. m = gruppi della regex, t = traduzione di una parte.
export const RULES = [
  // «Riga 2, colonna 3: …» in tutte le griglie
  [/^Riga (\d+), colonna (\d+): prova il (\d+)\.$/, m => `Row ${m[1]}, column ${m[2]}: try ${m[3]}.`],
  [/^Riga (\d+), colonna (\d+): (sole|luna)\.$/, (m, t) => `Row ${m[1]}, column ${m[2]}: ${t(m[3])}.`],
  [/^Riga (\d+), colonna (\d+), zona (\d+): (.+)$/, (m, t) => `Row ${m[1]}, column ${m[2]}, area ${m[3]}: ${list(m[4], t)}`],
  [/^Riga (\d+), colonna (\d+): (.+)$/, (m, t) => `Row ${m[1]}, column ${m[2]}: ${list(m[3], t)}`],
  [/^Riga (\d+), colonna (\d+), (.+)$/, (m, t) => `Row ${m[1]}, column ${m[2]}, ${list(m[3], t)}`],
  [/^Riga (\d+), colonna (\d+)$/, m => `Row ${m[1]}, column ${m[2]}`],
  [/^(Riga|Colonna) (\d+): (\d+) pianeti$/, m => `${m[1] === 'Riga' ? 'Row' : 'Column'} ${m[2]}: ${n(m[3], 'planet')}`],
  [/^Indizi (riga|colonna) (\d+): (.+)$/, m => `Clues for ${m[1] === 'riga' ? 'row' : 'column'} ${m[2]}: ${m[3]}`],
  [/^Indizio: riga (\d+), colonna (\d+)\.$/, m => `Hint: row ${m[1]}, column ${m[2]}.`],
  [/^Indizio: (.+) nella posizione (\d+)\.$/, (m, t) => `Hint: ${t(m[1])} in position ${m[2]}.`],
  [/^Indizio · −(\d+)$/, m => `Hint · −${m[1]}`],
  [/^Usa un indizio: costa (\d+) punti$/, m => `Use a hint: it costs ${m[1]} points`],
  [/^Verifiche · (.+)$/, m => `Checks · ${m[1]}`],
  // parti di etichette
  [/^(uguale|diversa) da riga (\d+) colonna (\d+)$/, m => `${m[1] === 'uguale' ? 'same as' : 'different from'} row ${m[2]} column ${m[3]}`],
  [/^(partenza A|arrivo B) verso (.+)$/, (m, t) => `${m[1] === 'partenza A' ? 'start A' : 'end B'} towards ${t(m[2])}`],
  [/^((?:alto|basso|destra|sinistra)(?: e (?:alto|basso|destra|sinistra))+)$/, (m, t) => m[1].split(' e ').map(x => t(x)).join(' and ')],
  [/^(segnale \d+|traguardo), (fatto|prossimo)$/, (m, t) => `${t(m[1])}, ${t(m[2])}`],
  [/^segnale (\d+)$/, m => `marker ${m[1]}`], [/^numero (\d+)$/, m => `number ${m[1]}`], [/^note (\d+)$/, m => `notes ${m[1]}`],
  [/^in un rettangolo (\d+) per (\d+)( sbagliato)?$/, m => `in a ${m[3] ? 'wrong ' : ''}${m[1]} by ${m[2]} rectangle`],
  // torri, corone, eclissi, riquadri
  [/^Metti (\d+) torri: una sola per riga e per colonna\. .+$/, m => `Place ${m[1]} towers: only one per row and column. Double tap or right-click: mark as empty. You can't build on the stones.`],
  [/^Scacchiera (\d+) per (\d+)$/, m => `${m[1]} by ${m[2]} board`],
  [/^Griglia Sudoku (\d+) per (\d+)$/, m => `${m[1]} by ${m[2]} Sudoku grid`],
  [/^Griglia (\d+) per (\d+)( con indizi)?$/, m => `${m[1]} by ${m[2]} grid${m[3] ? ' with clues' : ''}`],
  [/^Circuito (\d+) per (\d+)$/, m => `${m[1]} by ${m[2]} circuit`],
  [/^Una torre va nella riga (\d+), colonna (\d+)\.$/, m => `A tower goes in row ${m[1]}, column ${m[2]}.`],
  [/^Indizio: riga (\d+), colonna (\d+)$/, m => `Hint: row ${m[1]}, column ${m[2]}`],
  [/^La corona in riga (\d+) non va lì: l'ho tolta\.$/, m => `The crown in row ${m[1]} doesn't go there: I removed it.`],
  [/^Una corona va in riga (\d+), colonna (\d+)\.$/, m => `A crown goes in row ${m[1]}, column ${m[2]}.`],
  [/^(\d+) di (\d+) (torri|corone)$/, m => `${m[1]} of ${m[2]} ${m[3] === 'torri' ? 'towers' : 'crowns'}`],
  [/^In ogni riga e colonna (\d+) soli e \d+ lune, .+$/, m => `In every row and column ${m[1]} suns and ${m[1]} moons, never three alike in a row. The sign = means the same, × different. Tap to change: sun, moon, empty.`],
  [/^(\d+) caselle da (riempire|coprire|completare)$/, m => `${n(m[1], 'square')} to ${{ riempire: 'fill', coprire: 'cover', completare: 'complete' }[m[2]]}`],
  [/^(\d+) da completare$/, m => `${m[1]} to complete`],
  [/^(\d+) × (\d+) = (\d+) caselle$/, m => `${m[1]} × ${m[2]} = ${n(m[3], 'square')}`],
  [/^Occupa (\d+) caselle, ma il numero dice (\d+)\.$/, m => `It covers ${n(m[1], 'square')}, but the number says ${m[2]}.`],
  [/^Ecco un rettangolo (.+)\.$/, m => `Here is a ${m[1]} rectangle.`],
  // circuito, bilancia
  [/^(\d+) di (\d+) pezzi collegati$/, m => `${m[1]} of ${m[2]} pieces connected`],
  [/^Orientamento corretto nella riga (\d+), colonna (\d+)\.$/, m => `Correct position in row ${m[1]}, column ${m[2]}.`],
  [/^(\S+) pesa meno di (\S+)\.$/, (m, t) => `${t(m[1])} weighs less than ${t(m[2])}.`],
  [/^(\S+) pesa 1 unità più di (\S+)\.$/, (m, t) => `${t(m[1])} weighs 1 unit more than ${t(m[2])}.`],
  [/^(\S+) pesa il doppio di (\S+)\.$/, (m, t) => `${t(m[1])} weighs twice as much as ${t(m[2])}.`],
  [/^(\S+) e (\S+) insieme pesano quanto (\S+)\.$/, (m, t) => `${t(m[1])} and ${t(m[2])} together weigh as much as ${t(m[3])}.`],
  [/^Posizione (\d+), numero mancante$/, m => `Position ${m[1]}, missing number`],
  [/^Posizione (\d+): (.+)$/, (m, t) => `Position ${m[1]}: ${t(m[2])}`], [/^Posizione (\d+)$/, m => `Position ${m[1]}`],
  [/^(\d+) di (\d+) forme posizionate$/, m => `${m[1]} of ${m[2]} shapes placed`],
  [/^(\d+) di (\d+) bilance corrette\. (?:(\d+) verifiche rimaste\.|(Verifiche esaurite.+))$/, (m, t) => `${m[1]} of ${m[2]} scales correct. ${m[3] ? n(m[3], 'check') + ' left.' : t(m[4])}`],
  // sentiero, nonogram, mosaico, sudoku
  [/^Parti dal pallino, passa dai segnali (.+) in ordine, .+$/, m => `Start from the dot, pass the markers ${m[1]} in order, cross every free square and reach the flag. Drag your finger or tap one square at a time.`],
  [/^Prossimo segnale: (\d+)$/, m => `Next marker: ${m[1]}`], [/^Prima il segnale (\d+)\.$/, m => `Marker ${m[1]} first.`],
  [/^Caselle visitate: (.+)$/, m => `Squares visited: ${m[1]}`], [/^raggiungi la bandierina per ultima$/, () => 'reach the flag last'],
  [/^Torna indietro fino alla casella (\d+) del percorso\.$/, m => `Go back to square ${m[1]} of the trail.`],
  [/^Prossima casella: riga (\d+), colonna (\d+)\.$/, m => `Next square: row ${m[1]}, column ${m[2]}.`],
  [/^(\d+) di (\d+) caselle colorate$/, m => `${m[1]} of ${m[2]} squares coloured`],
  [/^Modello: (.+)$/, (m, t) => 'Pattern: ' + m[1].split('; ').map(x => t(x)).join('; ')],
  [/^riga (\d+) colonna (\d+) (.+)$/, (m, t) => `row ${m[1]} column ${m[2]} ${t(m[3])}`],
  [/^(cerchio|rombo|triangolo|quadrato) (piena|a righe|a puntini|a quadretti)$/, (m, t) => `${t(m[2])} ${t(m[1])}`],
  [/^(\d+) tessere ricomposte$/, m => `${n(m[1], 'tile')} rebuilt`],
  [/^Ogni riga, colonna e riquadro (.+) contiene i numeri da 1 a (\d+), una volta sola\.$/, m => `Every row, column and ${m[1]} box contains the numbers from 1 to ${m[2]}, once each.`],
  [/^Inserisci (\d+)$/, m => `Enter ${m[1]}`],
  [/^Il (\d+) si ripete: .+$/, m => `The ${m[1]} is repeated: check the row, column and box.`],
  // somma, serie, frazioni
  [/^(\d+) tessere su (\d+), obiettivo (\d+)$/, m => `${m[1]} of ${n(m[2], 'tile')}, target ${m[3]}`],
  [/^Tessera (\d+)(, scelta)?$/, m => `Tile ${m[1]}${m[2] ? ', selected' : ''}`],
  [/^(turno|serie|quantità) (\d+) di (\d+)$/, m => `${{ turno: 'round', serie: 'series', 'quantità': 'quantity' }[m[1]]} ${m[2]} of ${m[3]}`],
  [/^Hai già scelto (\d+) tessere: .+$/, m => `You have already chosen ${n(m[1], 'tile')}: remove one before choosing another.`],
  [/^(\d+) di (\d+) tessere compatibili con una soluzione\. (\d+) verifiche rimaste\.$/, m => `${m[1]} of ${m[2]} tiles fit a solution. ${n(m[3], 'check')} left.`],
  [/^Una soluzione usa la tessera (\d+)\.$/, m => `One solution uses tile ${m[1]}.`],
  [/^Risposta (\S+): sbagliata$/, m => `Answer ${m[1]}: wrong`], [/^Risposta (\S+)$/, m => `Answer ${m[1]}`],
  [/^La regola: (.+) Il valore mancante è (\S+)\.$/, (m, t) => `The rule: ${t(m[1])} The missing value is ${m[2]}.`],
  [/^(.+): quantità diversa$/, (m, t) => `${t(m[1])}: different quantity`],
  [/^Cerca la frazione equivalente (.+)\.$/, m => `Look for the equal fraction ${m[1]}.`],
  [/^Obiettivo: (.+)$/, (m, t) => { const x = t(m[1]); return 'Target: ' + x[0].toLowerCase() + x.slice(1); }],
  [/^[Ff]razione (\d+) su (\d+)$/, m => `Fraction ${m[1]} over ${m[2]}`],
  [/^(\d+) parti colorate su (\d+)$/, m => `${m[1]} of ${m[2]} parts coloured`],
  [/^: (.+)$/, (m, t) => `: ${t(m[1])}`],
  // eco, duo, lampo
  [/^Gira la carta: hai 4 secondi .+ (\d+) sequenze, .+$/, m => `Turn the card: you have 4 seconds to memorise the order, then repeat it. ${n(m[1], 'sequence')}, each a little longer.`],
  [/^Esatto! Ora il (\d+)° numero\.$/, m => `Correct! Now number ${m[1]}.`], [/^Tocca la casella del (\d+)° numero\.$/, m => `Tap the square of number ${m[1]}.`],
  [/^sequenza (.+)$/, m => `sequence ${m[1]}`], [/^griglia (.+)$/, m => `grid ${m[1]}`],
  [/^Carte di memoria: (\d+) righe, (\d+) colonne$/, m => `Memory cards: ${n(m[1], 'row')}, ${n(m[2], 'column')}`],
  [/^Le carte (\d+) e (\d+) formano una coppia .+$/, m => `Cards ${m[1]} and ${m[2]} make a pair (in reading order).`],
  [/^(\S+) coppie$/, m => `${m[1]} pairs`],
  [/^Carta (\d+): (Figura di|Parola) (.+)$/, (m, t) => `Card ${m[1]}: ${m[2] === 'Parola' ? 'word' : 'picture of'} ${list(m[3], t)}`],
  [/^Carta (\d+), coperta$/, m => `Card ${m[1]}, face down`],
  [/^Tocca l’unico simbolo diverso dagli altri\. (\d+) griglie, .+$/, m => `Tap the one symbol that is different from the others. ${n(m[1], 'grid')}, one after the other.`],
  [/^Guarda riga (\d+), colonna (\d+)\.$/, m => `Look at row ${m[1]}, column ${m[2]}.`],
  [/^Griglia (\d+) di (\d+), (\d+) per (\d+): trova il simbolo diverso$/, m => `Grid ${m[1]} of ${m[2]}, ${m[3]} by ${m[4]}: find the symbol that is different`],
  // shell
  [/^(Ciao|Welcome back), (.+)!$/, m => `${m[1] === 'Ciao' ? 'Hello' : m[1]}, ${m[2] === 'Ospite' ? 'Guest' : m[2]}!`],
  [/^Serie di (.+)$/, (m, t) => `${t(m[1])} streak`],
  [/^Apri il calendario: (.+)$/, m => `Open the calendar: ${m[1]}`],
  [/^Oggi (\d+) sfide su (\d+)\.$/, m => `${m[1]} of ${m[2]} challenges done today.`],
  [/^(.+): (\d+) di (\d+) sfide fatte oggi\. Apri la cartellina$/, (m, t) => `${t(m[1])}: ${m[2]} of ${m[3]} challenges done today. Open the folder`],
  [/^(★ )?(\d+\/\d+) oggi$/, m => `${m[1] || ''}${m[2]} today`],
  [/^(\d+) di (\d+) fatt[ie] oggi$/, m => `${m[1]} of ${m[2]} done today`],
  [/^(\d+) di (\d+) fatte$/, m => `${m[1]} of ${m[2]} done`],
  [/^(.+): sfida fatta, (\d+) punti$/, (m, t) => `${t(m[1])}: challenge done, ${m[2]} points`],
  [/^(.+): sfida di oggi da fare, livello (\d)$/, (m, t) => `${t(m[1])}: today's challenge to play, level ${m[2]}`],
  [/^(.+?): (.+?)[.?]? ?\. Sfida di oggi (?:fatta in (\S+)|da fare, livello (\d))(, preferito)?$/, (m, t) => `${t(m[1])}: ${TABLE.get(m[2]) || TABLE.get(m[2] + '?') || m[2]}. Today's challenge ${m[3] ? 'done in ' + m[3] : 'to play, level ' + m[4]}${m[5] ? ', favourite' : ''}`],
  [/^sfida fatta$/, () => 'challenge done'], [/^(?:fatta (oggi )?in) (.+)$/, m => `done ${m[1] ? 'today ' : ''}in ${m[2]}`],
  [/^livello (\d) su 5, uguale per tutti oggi$/, m => `level ${m[1]} of 5, the same for everyone today`],
  [/^livello (\d)$/, m => `level ${m[1]}`], [/^liv\. (\d)$/, m => `lev. ${m[1]}`], [/^allenamento livello (\d)$/, m => `practice level ${m[1]}`],
  [/^sfida (?:del|di) (.+)$/, m => `challenge of ${m[1]}`], [/^Sfida del (.+)$/, m => `Challenge of ${m[1]}`],
  [/^(\d) (Principiante|Facile|Normale|Difficile|Esperto)$/, (m, t) => `${m[1]} ${t(m[2])}`],
  [/^(Togli dai|Aggiungi ai) preferiti: (.+)$/, (m, t) => `${m[1] === 'Togli dai' ? 'Remove from' : 'Add to'} favourites: ${t(m[2])}`],
  [/^record (\d+) pt$/, m => `best ${m[1]} pt`],
  [/^Partita completata: (.+)$/, (m, t) => `Game complete: ${t(m[1])}`],
  [/^(tempo|indizi|errori|verifiche) −(\d+)$/, (m, t) => `${t(m[1])} −${m[2]}`], [/^senza aiuti \+(\d+)$/, m => `no help +${m[1]}`],
  [/^minimo garantito (\d+)$/, m => `guaranteed minimum ${m[1]}`],
  [/^Precisione (.+)$/, m => `Precision ${m[1]}`], [/^velocità (\d+)$/, m => `speed ${m[1]}`], [/^penalità (.+) \(punteggio precedente\)$/, m => `penalties ${m[1]} (previous scoring)`],
  [/^Nuovo record! Precedente: (\d+) pt$/, m => `New record! Previous: ${m[1]} pt`], [/^Il tuo record: (\d+) pt$/, m => `Your best: ${m[1]} pt`],
  [/^(\d+) (giorn[oi]) di serie generale$/, m => `${n(m[1], 'day')} overall streak`], [/^serie generale di (\d+) giorn[oi]$/, m => `overall streak of ${n(m[1], 'day')}`],
  [/^serie di (\d+) giorn[oi]$/, m => `${n(m[1], 'day')} streak`],
  [/^serie generale: (\d+) giorn[oi] di fila con sfide giornaliere$/, m => `overall streak: ${n(m[1], 'day')} in a row with daily challenges`],
  [/^(\d+) giorn[oi] giocat[oi]$/, m => `${n(m[1], 'day')} played`], [/^(\d+) sfid[ae] completat[ae]$/, m => `${n(m[1], 'challenge')} completed`],
  [/^(\d+) gioc(?:o|hi) col cuore$/, m => `${n(m[1], 'game')} with a heart`],
  [/^(Giorno|Settimana|Mese|Anno) (precedente|successiv[oa])$/, (m, t) => `${m[2] === 'precedente' ? 'Previous' : 'Next'} ${t(m[1]).toLowerCase()}`],
  [/^Giorni di (.+)$/, m => `Days of ${m[1]}`],
  [/^(\S+ \d+ [A-Z]\w+)(, giocato)?: (\d+) di (\d+) sfide$/, m => `${m[1]}${m[2] ? ', played' : ''}: ${m[3]} of ${m[4]} challenges`],
  [/^([A-Z]\w+ \d{4}), (\d+) giorn[oi] giocat[oi]$/, m => `${m[1]}, ${n(m[2], 'day')} played`],
  [/^(\d+) sfide risolte su (\d+)$/, m => `${m[1]} of ${m[2]} challenges solved`],
  [/^apri i giochi di (.+)$/, (m, t) => `open the ${t(m[1])} games`],
  [/^(\d+)°$/, m => `${m[1]}.`],
  [/^(.+) ›$/, (m, t) => `${t(m[1])} ›`],
  [/^Tu: (.+)$/, m => `You: ${m[1]}`],
  [/^(\d+\/\d+) giochi provati$/, m => `${m[1]} games tried`],
  [/^Correttezza media (.+)$/, (m, t) => `Average accuracy ${t(m[1])}`],
  [/^(\S+) error[ei] medi[oi]?$/, m => `${m[1]} average mistakes`],
  [/^(.+): (\d+) partit[ae]$/, m => `${m[1]}: ${n(m[2], 'game')}`],
  [/^Disegno libero · (.+)$/, (m, t) => `Free drawing · ${t(m[1])}`],
  [/^(?:Disegna con il gessetto) (.+)$/, (m, t) => `Draw with the ${t(m[1])} chalk`], [/^Gessetto (.+)$/, (m, t) => `${t(m[1])} chalk`],
  [/^(?:I progressi restano in questo browser(?: e, con l'account, anche online)?\.) (BrainBoard .+)$/, m => `Your progress stays in this browser${m[0].includes('account') ? ' and, with the account, online too' : ''}. ${m[1]}`],
  // statistiche
  [/^Partite trovate: (\d+), con il punteggio precedente.+$/, m => `Games found: ${m[1]}, with the earlier scoring, which can't be compared. They stay in the history and calendar.`],
  [/^([^:]+): ((?:[^,:]+ (?:\d+|—)(?:, |$)){3,})$/, (m, t) => `${t(m[1])}: ${m[2].split(', ').map(x => { const i = x.lastIndexOf(' '); return t(x.slice(0, i)) + x.slice(i); }).join(', ')}`],
  [/^(\d+) gioc(?:o stabile|hi stabili)$/, m => `${n(m[1], 'steady game')}`],
  [/^([+−]?\d+) sul periodo prima$/, m => `${m[1]} on the period before`],
  [/^([+−]?\d+) pt a parità di livello$/, m => `${m[1]} pt at the same level`], [/^(\d+) pt persi a partita$/, m => `${m[1]} pt lost per game`], [/^(\d+) pt in media$/, m => `${m[1]} pt on average`],
  [/^(\d+) gioc(?:o aspetta|hi aspettano) altre partite .+$/, m => `${n(m[1], 'game')} ${m[1] === '1' ? 'needs' : 'need'} more plays at the same level for a reliable comparison.`],
  [/^Ultime 12 settimane: (\d+) giorn.+$/, m => `Last 12 weeks: ${n(m[1], 'day')} played. The lighter the square, the more you played.`],
  [/^Partite al giorno nelle ultime 12 settimane: (\d+) giorni giocati$/, m => `Games per day over the last 12 weeks: ${n(m[1], 'day')} played`],
  [/^Punti medi al giorno: da (\S+) a (\S+)$/, m => `Average points per day: from ${m[1]} to ${m[2]}`],
  [/^Punti partita per partita: da (\S+) a (\S+), record (\S+)$/, m => `Points game by game: from ${m[1]} to ${m[2]}, best ${m[3]}`],
  [/^Sei più veloce di (\d+) secondi in media, a parità di livello\.$/, m => `You are ${m[1]} seconds faster on average, at the same level.`],
  [/^prima (\d+)$/, m => `before ${m[1]}`],
  // account
  [/^sincronizzato (oggi|.+) alle (\S+)$/, (m, t) => `synced ${t(m[1])} at ${m[2]}`],
  [/^(\d+) partit[ae] in attesa$/, m => `${n(m[1], 'game')} waiting`],
  [/^Su questo dispositivo ci sono (\d+) partit[ae] giocate prima di accedere\. .+$/, m => `There ${m[1] === '1' ? 'is' : 'are'} ${n(m[1], 'game')} on this device played before you signed in. Do you want to add them to your account? If this is a shared phone and they aren't yours, choose “no”.`],
  [/^(\d+) partit[ae] aggiunt[ae] all'account$/, m => `${n(m[1], 'game')} added to the account`],
  [/^Paese salvato: (.+)$/, m => `Country saved: ${m[1]}`],
  [/^solo Paesi con almeno (\d+) giocatori; nessun nome$/, m => `only countries with at least ${m[1]} players; no names`],
  // «3 mosse», «1 errore»…
  [/^(\d+) ([a-zà-ù]+)$/, m => COUNTED[m[2]] ? n(m[1], ...COUNTED[m[2]]) : m[0]],
];
