import { paper, css, h, el, ink, raw, Pen, hashStr, material, canDraw } from '../ui/kit.js';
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
  const extra=[{id:'foglia',icon:'◇',word:'FOGLIA',name:'foglia',tint:'#418778',bg:'#ddf5ec'},{id:'casa',icon:'⌂',word:'CASA',name:'casa',tint:'#a47b28',bg:'#fbefcc'}];
  const selected = shuffle(difficulty==='expert'?[...PAIRS,...extra]:PAIRS,random).slice(0,difficulty==='beginner'?3:difficulty==='easy'?4:difficulty==='hard'?8:difficulty==='expert'?10:6);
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

// Interfaccia a matita del quaderno. La logica sopra (mazzo, generatore, validatori) è invariata.
// Ogni carta è un <button class="cell duo-tile"> con il proprio disegno SVG (viewBox 100×100):
// il dorso è un cartoncino tratteggiato, il fronte una figura disegnata a mano o una parola scritta.
const STYLE = `
.duop .duo-board{--bw:min(100cqw,100cqh*var(--cols)/var(--rows));--cw:calc(var(--bw)/var(--cols));width:var(--bw);aspect-ratio:var(--cols)/var(--rows);display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-template-rows:repeat(var(--rows),minmax(0,1fr));gap:calc(var(--cw)*.06)}
.duop .duo-tile{position:relative;min-width:0;min-height:0;display:grid;place-items:center;padding:0;transform:rotate(var(--rot,0deg));color:var(--ink);touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.duop .duo-tile svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.duop .duo-tile svg path{vector-effect:non-scaling-stroke}
.duop .duo-word{position:relative;font:var(--title-w) calc(var(--cw)*min(.2,1.08/var(--len,5))*min(var(--title-k),1.15))/1 var(--f-title);letter-spacing:.01em;color:var(--ink);padding-bottom:6%}
.duop .duo-tile.duo-matched .duo-word{color:var(--ai)}
.duop .duo-tile:disabled{opacity:1;cursor:default}
.duop .duo-tile:not(:disabled):active{transform:rotate(var(--rot,0deg)) scale(.95)}
.duop .duo-tile:focus-visible{outline:2px dashed var(--ink);outline-offset:-3px}
.duop .duo-tile.duo-turn{animation:duo-flip .2s ease-out}
@keyframes duo-flip{from{transform:rotate(var(--rot,0deg)) scaleX(.15)}to{transform:rotate(var(--rot,0deg)) scaleX(1)}}
@media (prefers-reduced-motion:reduce){.duop .duo-tile.duo-turn{animation:none}}
[data-motion=reduced] .duop .duo-tile.duo-turn{animation:none}
.duop .duo-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0 4px;font:calc(17px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.duop .duo-progress{display:flex;gap:6px;align-items:center}
.duop .duo-progress i{width:4px;height:17px;border-radius:2px;background:var(--faint);transform:rotate(7deg)}
.duop .duo-progress i.found{background:var(--ai)}
`;

function svgBox(parent) {
  const s = el('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  if (parent.prepend) parent.prepend(s); else parent.append(s);
  return s;
}
const circlePts = (cx, cy, r, a0 = 0, a1 = Math.PI * 2, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const pathOf = pts => 'M' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z';
/** campitura secondo il materiale: tratteggio a pastello, acquerello, evidenziatore */
function tint(g, poly, pen, o = {}) {
  const m = material(), color = o.color || 'var(--a)';
  if (m.fill === 'hatch') raw(g, pen.hatch(poly, { angle: o.angle ?? -38, gap: o.gap ?? 3.2, zigzag: true, inset: 0.8 }), { color, w: 1.1, opacity: o.opacity ?? 0.8 });
  else if (m.fill === 'wash') {
    const rough = poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length]; return [0, 0.25, 0.5, 0.75].map(t => [a[0] + (b[0] - a[0]) * t + pen.rand(-1.6, 1.6), a[1] + (b[1] - a[1]) * t + pen.rand(-1.6, 1.6)]); });
    el('path', { d: pathOf(rough), fill: color, opacity: 0.32 * (o.k ?? 1) }, g);
    const b = poly.reduce((a, [x, y]) => [a[0] + x / poly.length, a[1] + y / poly.length], [0, 0]);
    el('path', { d: pathOf(poly.map(([x, y]) => [b[0] + (x - b[0]) * 0.6 + pen.rand(-1, 1), b[1] + (y - b[1]) * 0.6 + pen.rand(-1, 1)])), fill: color, opacity: 0.18 * (o.k ?? 1) }, g);
  } else pen.hatch(poly, { angle: o.angle ?? -8, gap: o.mgap ?? 8, inset: 2 }).split('M').filter(Boolean)
    .forEach(d => raw(g, 'M' + d, { color, w: o.mw ?? 7, opacity: 0.5 * (o.k ?? 1), cap: 'butt', blend: 'multiply' }));
}
function outline(g, pen, pts, o = {}) {
  const out = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; out.push(...pen.line(a[0], a[1], b[0], b[1], { passes: 1, w: 1, j: 0.6 })); }
  ink(g, out, { color: o.color || 'var(--ink)', scale: o.scale || 1.4 });
}
/** le otto figure del mazzo, disegnate a mano intorno a (50,50) */
function figure(id, g, pen) {
  const S = 1.5, line = (x1, y1, x2, y2, w = 1) => ink(g, pen.line(x1, y1, x2, y2, { passes: 1, w, j: 0.5 }), { scale: S });
  const shape = pts => { tint(g, pts, pen); outline(g, pen, pts); };
  const round = (pts, o = {}) => { tint(g, pts, pen, o); ink(g, pen.curve(pts, { closed: true, passes: 2, per: 4, j: 0.5 }), { scale: S }); };
  if (id === 'sole') {
    round(circlePts(50, 50, 15, 0, Math.PI * 2, 14).slice(0, -1));
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2, c = Math.cos(a), s = Math.sin(a); line(50 + c * 21, 50 + s * 21, 50 + c * 29, 50 + s * 29); }
  } else if (id === 'luna') {
    const out = circlePts(50, 50, 25, Math.PI / 3, Math.PI * 5 / 3, 14), inn = circlePts(62, 47, 20, Math.PI * 5 / 3 - 0.15, Math.PI / 3 + 0.2, 12);
    round([...out, ...inn.slice(1, -1)]);
  } else if (id === 'cuore') {
    const s = 26, cx = 50, cy = 52;
    const p = [[cx, cy + s * .9], [cx - s * .9, cy], [cx - s * .75, cy - s * .65], [cx - s * .2, cy - s * .6], [cx, cy - s * .15], [cx + s * .2, cy - s * .6], [cx + s * .75, cy - s * .65], [cx + s * .9, cy]];
    round(p);
  } else if (id === 'stella') {
    shape(Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 12 : 28; return [50 + Math.cos(a) * r, 53 + Math.sin(a) * r]; }));
  } else if (id === 'nuvola') {
    round([[28, 66], [20, 56], [27, 46], [33, 46], [36, 35], [47, 30], [55, 34], [62, 30], [73, 35], [74, 45], [82, 50], [80, 62], [70, 66]]);
  } else if (id === 'fulmine') {
    shape([[57, 18], [33, 55], [48, 55], [40, 83], [68, 43], [53, 43], [64, 18]]);
  } else if (id === 'fiore') {
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5, x = 50 + Math.cos(a) * 15, y = 47 + Math.sin(a) * 15; round(circlePts(x, y, 9.5, 0, Math.PI * 2, 9).slice(0, -1)); }
    round(circlePts(50, 47, 6.5, 0, Math.PI * 2, 7).slice(0, -1), { color: 'var(--ai)' });
    ink(g, pen.curve([[50, 62], [48, 72], [51, 84]], { passes: 1, j: 0.4 }), { scale: S });
  } else if(id==='foglia'){
    round([[27,73],[27,44],[44,25],[74,20],[72,49],[55,69]]);line(30,75,68,28);line(47,54,40,40);
  } else if(id==='casa'){
    shape([[28,48],[50,24],[72,48],[72,78],[28,78]]);line(45,78,45,59);line(45,59,57,59);line(57,59,57,78);
  } else if (id === 'freccia') {
    shape([[20, 44], [55, 44], [55, 31], [80, 50], [55, 69], [55, 56], [20, 56]]);
  }
}

function create(container, ctx) {
  css('duo', STYLE);
  const cards = generatePuzzle(ctx.seed,ctx.difficulty);
  const columns=ctx.difficulty==='normal'||!ctx.difficulty?3:4, rowsN=Math.ceil(cards.length/columns);
  let turned = [], matches = [], found = new Set(), moves = 0, errors = 0;
  let timer = null, locked = false, done = false, incorrect = false;
  const p = paper(container, { cls: 'duop', category: 'memoria', aspect: columns / rowsN,
    note: 'Gira due carte alla volta: abbina ogni figura al suo nome e ricorda le carte già viste.' });
  const board = h('div', 'duo-board', null, { role: 'group', 'aria-label': `Carte di memoria: ${rowsN} righe, ${columns} colonne` });
  board.style.setProperty('--cols', String(columns)); board.style.setProperty('--rows', String(rowsN));
  p.board.append(board);
  const head = h('div', 'duo-head'), count = h('span', 'duo-count'), progress = h('span', 'duo-progress', null, { 'aria-hidden': 'true' });
  head.append(count, progress); p.tools.append(head);
  const seen = cards.map(() => '');
  const buttons = cards.map((card, i) => {
    const button = h('button', 'cell duo-tile', null, { type: 'button' });
    button.style.setProperty('--rot', ((hashStr('duo' + ctx.seed + i) % 50) / 10 - 2.5).toFixed(1) + 'deg');
    button.addEventListener('click', () => flip(i));
    board.append(button);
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
    draw('Non corrispondono: ricordale bene.', true);
    // Pausa giusta per ricordare le due carte; il timer viene sempre annullato allo smontaggio.
    timer = setTimeout(() => {
      turned = [];
      incorrect = false;
      locked = false;
      timer = null;
      draw('Prova un’altra coppia.');
    },ctx.difficulty==='expert'?550:ctx.difficulty==='hard'?750:ctx.difficulty==='easy'?1500:ctx.difficulty==='beginner'?1800:1100);
  }
  /** disegna una carta solo quando cambia stato (coperta, girata, trovata, sbagliata) */
  ctx.setHint?.(()=>{if(done||locked)return false;const i=turned[0]??cards.findIndex((_,i)=>!found.has(i));if(i<0)return false;const j=cards.findIndex((_,j)=>j!==i&&!found.has(j)&&isPair(cards,i,j));if(j<0)return false; p.say(`Le carte ${i+1} e ${j+1} formano una coppia (in ordine di lettura).`);return true;});
  function paint(i, state) {
    const card = cards[i], button = buttons[i], open = state !== 'down';
    const wasDown = seen[i] === 'down' || seen[i] === '';
    seen[i] = state;
    button.replaceChildren();
    if (open && card.type === 'word') { const w = h('span', 'duo-word', card.word); w.style.setProperty('--len', String(card.word.length)); button.append(w); }
    if (open && wasDown && canDraw()) { button.classList.remove('duo-turn'); void button.offsetWidth; button.classList.add('duo-turn'); }
    if (!canDraw()) return;
    const s = svgBox(button), pen = new Pen(material().pen, 'duo-card' + i);
    const fr = el('g', {}, s), art = el('g', {}, s), marks = el('g', {}, s);
    ink(fr, pen.rect(7, 6, 86, 88, { passes: 1, w: 1, j: 0.7 }), { opacity: open ? 0.9 : 0.75, scale: 1.1 });
    if (!open) {
      tint(fr, [[16, 15], [84, 15], [84, 85], [16, 85]], pen, { gap: 6, mgap: 12, mw: 5, angle: -50, opacity: 0.42, k: 0.7 });
      const sp = Array.from({ length: 20 }, (_, k) => { const a = k * 0.62, r = 2 + k * 0.85; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; });
      ink(fr, pen.curve(sp, { passes: 1, j: 0.3 }), { color: 'var(--ai)', scale: 1.3, opacity: 0.85 });
      return;
    }
    const fp = new Pen(material().pen, 'duo-' + card.id);
    if (card.type === 'symbol') figure(card.id, art, fp);
    else ink(art, fp.curve([[26, 70], [40, 67], [55, 71], [74, 67]], { passes: 1, j: 0.5 }), { color: 'var(--a)', scale: 2.2, opacity: 0.85 });
    if (state === 'match') ink(marks, pen.check(74, 10, 15), { color: 'var(--ai)', scale: 1.3 });
    if (state === 'bad') ink(marks, pen.cross(83, 17, 6.5, { w: 1.2 }), { color: 'var(--red)', scale: 1.5 });
  }
  function draw(message, invalid=false) {
    count.textContent = `${matches.length}/${cards.length/2} coppie · ${errors} ${errors===1?'errore':'errori'}`;
    progress.replaceChildren();
    for (let i = 0; i < cards.length/2; i++) progress.append(h('i', i < matches.length ? 'found' : ''));
    cards.forEach((card,i) => {
      const matched = found.has(i);
      const open = matched || turned.includes(i);
      const symbol = card.type === 'symbol';
      const bad = incorrect && turned.includes(i);
      const button = buttons[i];
      const state = matched ? 'match' : bad ? 'bad' : open ? 'up' : 'down';
      if (seen[i] !== state) paint(i, state);
      button.classList.toggle('face-down', !open); button.classList.toggle('duo-face', open);
      button.classList.toggle('is-symbol', open && symbol); button.classList.toggle('is-word', open && !symbol);
      button.classList.toggle('duo-matched', matched); button.classList.toggle('duo-incorrect', bad);
      button.disabled = done || matched || locked || turned.includes(i);
      button.setAttribute('aria-label',`Carta ${i+1}${open ? ': ' + (symbol?'Figura di ':'Parola ') + card.name + (matched?', coppia trovata':bad?', non corrisponde':'') : ', coperta'}`);
    });
    p.say(message || 'Tocca una carta per iniziare!', invalid);
  }
  draw();
  return () => {
    done = true;
    if(timer !== null) clearTimeout(timer);
    p.destroy();
  };
}

export const game = {
  id:'duo', title:'Duo', subtitle:'Coppie per associazione', description:'Ricorda le carte e abbina ciascuna figura alla sua parola.', icon:'♧', accent:'#39877b', category:'memoria', create
};
