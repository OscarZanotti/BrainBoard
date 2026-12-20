/*
 * Duo — associative memory. Match a familiar shape to its name, not identical
 * cards. Every layout contains exactly one word and one illustration per pair.
 */
export const PAIRS = Object.freeze([
  {id:'sole', icon:'☀', word:'SOLE', name:'sole', tint:'#ba761d', bg:'#fff0c7'},
  {id:'luna', icon:'☾', word:'LUNA', name:'luna', tint:'#6156a0', bg:'#eee6ff'},
  {id:'cuore', icon:'♥', word:'CUORE', name:'cuore', tint:'#b44c69', bg:'#ffe5ee'},
  {id:'stella', icon:'★', word:'STELLA', name:'stella', tint:'#ba761d', bg:'#fff0c7'},
  {id:'nuvola', icon:'☁', word:'NUVOLA', name:'nuvola', tint:'#42748f', bg:'#e5f2fb'},
  {id:'fulmine', icon:'ϟ', word:'FULMINE', name:'fulmine', tint:'#9c6516', bg:'#ffebc1'},
  {id:'fiore', icon:'✿', word:'FIORE', name:'fiore', tint:'#b76884', bg:'#fce7f1'},
  {id:'freccia', icon:'➜', word:'FRECCIA', name:'freccia', tint:'#418778', bg:'#ddf5ec'}
]);
function seeded(seed) {
  let n = (Number(seed) >>> 0) || 0xa14bd763;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let x = Math.imul(n ^ n >>> 15, 1 | n);
    x ^= x + Math.imul(x ^ x >>> 7, 61 | x);
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}
function shuffle(values, random) {
  const result = values.slice();
  for(let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i+1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function generatePuzzle(seed = 1, difficulty = 'normal') {
  const random = seeded(seed);
  const selected = shuffle(PAIRS,random).slice(0,difficulty==='easy'?4:difficulty==='hard'?8:6);
  return shuffle(selected.flatMap(p => [
    {...p, type:'symbol'},
    {...p, type:'word'}
  ]),random);
}
export function isPair(cards, a, b) {
  return Number.isInteger(a) && Number.isInteger(b) && a !== b &&
    !!cards[a] && !!cards[b] && cards[a].id === cards[b].id && cards[a].type !== cards[b].type;
}
export function isSolved(cards, matches) {
  if (matches.length * 2 !== cards.length) return false;
  if (!matches.every(pair => Array.isArray(pair) && pair.length === 2 && isPair(cards,...pair))) return false;
  return new Set(matches.flat()).size === cards.length;
}

const styles = `
.duo-root{display:grid;justify-items:center;gap:12px;width:100%;margin:auto;max-width:426px;--duo:#387d75}
.duo-root .game-note{margin:0;max-width:365px}
.duo-head{display:flex;justify-content:space-between;align-items:center;width:100%;font-size:.84rem;font-weight:700;color:#47726c}
.duo-progress{display:flex;gap:4px;align-items:center}
.duo-progress i{width:11px;height:7px;border-radius:7px;background:#cfded8}
.duo-progress .found{background:#388779}
.duo-root .duo-board{width:100%;max-width:340px;display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:7px;padding:8px;margin:0;border-radius:18px;background:#e1ece7}
.duo-root .duo-tile{min-width:0;width:100%;min-height:54px;aspect-ratio:1.16;display:grid;place-items:center;border:2px solid #429486;border-radius:12px;background:#3c897e;color:#edfff8;padding:2px;font:inherit;font-weight:760;text-align:center;line-height:1.1;cursor:pointer;overflow:hidden;touch-action:manipulation;transition:transform .15s,background .15s,border .15s}
.duo-root .duo-tile:not(:disabled):active{transform:scale(.94)}
.duo-root .duo-tile:focus-visible{outline:3px solid #225d55;outline-offset:2px}
.duo-root .duo-tile.face-down{background:repeating-linear-gradient(45deg,#39887b,#39887b 7px,#459185 7px,#459185 14px);border-color:#397e72}
.duo-cardback{width:30px;height:30px;display:grid;place-items:center;border:1.5px solid #ffffff99;border-radius:8px;transform:rotate(15deg);background:#39887b;font-size:19px;color:#e5fff2}
.duo-root .duo-face{background:var(--duo-bg,#fff);border-color:var(--duo-tint,#225d55);color:var(--duo-tint,#225d55)}
.duo-root .duo-face.is-word{font-size:clamp(9px,2.7vw,15px);letter-spacing:.015em;overflow-wrap:anywhere}
.duo-root .duo-face.is-symbol{font-size:clamp(24px,8vw,43px);font-family:Arial,sans-serif}
.duo-root .duo-matched{border-color:#74aa80;opacity:1;box-shadow:inset 0 0 0 2px #72ad7b77}
.duo-root .duo-matched::after{content:'✓';position:absolute;right:3px;top:3px;font-size:12px;font-weight:800;color:#347545}
.duo-root .duo-incorrect{border-color:#c3775b;box-shadow:inset 0 0 0 2px #c3775b70}
.duo-status{margin:0;min-height:2.9em;font-size:.87rem;text-align:center;color:#47726c;font-weight:650;line-height:1.45}
.duo-status.is-error{color:#a3482f}
@media(max-width:335px){.duo-root .duo-board{gap:4px;padding:5px}.duo-root .duo-tile{border-radius:8px}}
@media(prefers-reduced-motion:reduce){.duo-root .duo-tile{transition:none}}
`;

function create(container, ctx) {
  const cards = generatePuzzle(ctx.seed,ctx.difficulty);
  const columns=ctx.difficulty==='normal'||!ctx.difficulty?3:4;
  let turned = [], matches = [], found = new Set(), moves = 0, errors = 0;
  let timer = null, locked = false, done = false, incorrect = false;
  const abort = new AbortController();
  const root = document.createElement('section');
  root.className = 'duo-root';
  root.innerHTML = `<style>${styles}</style><p class="game-note">Gira due carte alla volta. Abbina ogni <strong>figura</strong> al suo <strong>nome</strong> e ricorda le carte già viste.</p>
    <div class="duo-head"><span class="duo-count"></span><span class="duo-progress" aria-hidden="true"></span></div>
    <div class="game-grid duo-board" role="group" aria-label="Carte di memoria: ${Math.ceil(cards.length/columns)} righe, ${columns} colonne"></div>
    <p class="duo-status" role="status" aria-live="polite"></p>`;
  container.appendChild(root);
  const board = root.querySelector('.duo-board'), status = root.querySelector('.duo-status');
  board.style.setProperty('--cols',String(columns));
  const count = root.querySelector('.duo-count'), progress = root.querySelector('.duo-progress');
  const buttons = cards.map((_,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => flip(i), {signal:abort.signal});
    board.appendChild(button);
    return button;
  });
  function flip(i) {
    if (done || locked || found.has(i) || turned.includes(i)) return;
    moves++;
    turned.push(i);
    if(turned.length < 2) {
      draw('Ora cerca la carta che le corrisponde.');
      return;
    }
    if(isPair(cards, ...turned)) {
      matches.push(turned);
      turned.forEach(j => found.add(j));
      turned = [];
      if (isSolved(cards,matches)) {
        done = true;
        draw('Tutte le coppie sono state ritrovate!');
        ctx.complete({moves,errors});
        return;
      }
      ctx.feedback?.('correct');
      draw('Coppia trovata! Continua così.');
      return;
    }
    errors++;ctx.feedback?.('wrong');
    incorrect = true;
    locked = true;
    draw('Non corrispondono. Prova a ricordare queste due.', true);
    // Pause just long enough to remember both cards; timers are always cleared on unmount.
    timer = setTimeout(() => {
      turned = [];
      incorrect = false;
      locked = false;
      timer = null;
      draw('Prova un’altra coppia.');
    },ctx.difficulty==='hard'?750:ctx.difficulty==='easy'?1500:1100);
  }
  function draw(message, invalid=false) {
    count.textContent = `${matches.length}/${cards.length/2} coppie · ${errors} errori`;
    progress.replaceChildren();
    for (let i = 0; i < cards.length/2; i++) {
      const dot = document.createElement('i');
      if(i < matches.length) dot.className = 'found';
      progress.appendChild(dot);
    }
    cards.forEach((card,i) => {
      const matched = found.has(i);
      const open = matched || turned.includes(i);
      const symbol = card.type === 'symbol';
      const button = buttons[i];
      button.className = ['game-cell','duo-tile',open ? 'duo-face' : 'face-down',open ? (symbol?'is-symbol':'is-word'):'',matched?'duo-matched':'',incorrect && turned.includes(i)?'duo-incorrect':''].filter(Boolean).join(' ');
      button.disabled = done || matched || locked || turned.includes(i);
      button.style.setProperty('--duo-tint',card.tint);
      button.style.setProperty('--duo-bg',card.bg);
      button.setAttribute('aria-label',`Carta ${i+1}${open ? ': ' + (symbol?'Figura di ':'Parola ') + card.name + (matched?', coppia trovata':'') : ', coperta'}`);
      if (open) button.textContent = symbol ? card.icon : card.word;
      else button.innerHTML = '<span class="duo-cardback" aria-hidden="true">✦</span>';
    });
    status.textContent = message || 'Tocca una carta per iniziare!';
    status.classList.toggle('is-error',invalid);
  }
  draw();
  return () => {
    abort.abort();
    if(timer !== null) clearTimeout(timer);
    root.remove();
  };
}

export const game = {
  id:'duo', title:'Duo', subtitle:'Coppie per associazione', description:'Ricorda le carte e abbina ciascuna figura alla sua parola.', icon:'♧', accent:'#39877b', category:'memoria', create
};
