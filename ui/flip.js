// v0.9 — la lavagna girevole: a ogni cambio di pagina la lavagna si ribalta sul suo perno orizzontale.
// Davanti c'è una copia della pagina che si lascia; la pagina nuova è già pronta sul retro. La logica non aspetta l'animazione.
let ghost = null, timer = 0, waiting = [];
const board = () => document.getElementById('book');
/** ferma subito il giro: la pagina nuova resta ferma e misurabile */
export function endFlip() {
  if (!ghost) return;
  clearTimeout(timer); ghost.remove(); ghost = null;
  board()?.classList.remove('flip-in'); document.documentElement.classList.remove('flipping');
  const run = waiting; waiting = []; for (const fn of run) fn();
}
/** esegue fn quando la lavagna è ferma: subito, oppure alla fine del giro (cronometro delle partite, giochi caricati in ritardo) */
export function whenFlat(fn) { if (ghost) waiting.push(fn); else fn(); }
/** da chiamare PRIMA di riscrivere la pagina: fotografa la lavagna com'è */
export function startFlip() {
  endFlip();
  const b = board(); if (!b) return;
  const scroll = b.querySelector('#app')?.scrollTop || 0;
  ghost = b.cloneNode(true);
  ghost.setAttribute('aria-hidden', 'true'); ghost.setAttribute('translate', 'no'); ghost.inert = true;
  for (const n of [ghost, ...ghost.querySelectorAll('[id]')]) n.removeAttribute('id');
  ghost.classList.add('flip-ghost');
  b.after(ghost);
  const page = ghost.querySelector('.page'); if (page) page.scrollTop = scroll;
}
/** da chiamare DOPO il disegno della pagina nuova. dir: 1 = avanti, −1 = indietro */
export function runFlip(dir = 1) {
  const b = board(); if (!ghost || !b) return;
  for (const n of [b, ghost]) n.style.setProperty('--flip', dir);
  document.documentElement.classList.add('flipping');
  ghost.classList.add('flip-out'); b.classList.add('flip-in');
  timer = setTimeout(endFlip, 760);
}
