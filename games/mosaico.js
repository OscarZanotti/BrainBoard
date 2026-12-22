import { paper, gridBoard, pointerCells, wordButton, css, h, el, ink, raw, Pen, canDraw, material } from '../ui/kit.js';
/* Mosaico — reconstruct a nine-tile abstract print through short, satisfying swaps. */
const SIZE=3,TOTAL=9;
const PALETTE=[
 {name:'Corallo',letter:'C',bg:'#f6ddcd',ink:'#b5573c'},
 {name:'Salvia',letter:'S',bg:'#e0edd9',ink:'#47794a'},
 {name:'Indaco',letter:'I',bg:'#e6e5f9',ink:'#6559a2'},
 {name:'Sole',letter:'O',bg:'#f7edcc',ink:'#876317'},
];
const SHAPES=[{name:'cerchio',css:'circle'},{name:'rombo',css:'diamond'},{name:'triangolo',css:'triangle'},{name:'quadrato',css:'square'}];
const COMPOSITIONS=[
 [0,4,8,7,2,3,5,6,1],
 [2,3,7,6,1,5,4,8,0],
 [0,5,7,4,6,2,8,1,3],
 [3,0,6,7,4,1,2,8,5],
 [6,4,2,0,8,3,5,1,7],
];
function rng(seed){let s=(Number(seed)>>>0)||0xd701b012;return()=>{s=(s+0x6d2b79f5)>>>0;let x=Math.imul(s^(s>>>15),1|s);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296;};}
function shuffled(values,random){const a=values.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function swapTiles(values,a,b){const next=values.slice();[next[a],next[b]]=[next[b],next[a]];return next;}
export function countMatches(puzzle,tiles){return tiles.filter((id,i)=>id===puzzle.target[i]).length;}
export function isSolved(puzzle,tiles){return Array.isArray(tiles)&&tiles.length===puzzle.target.length&&countMatches(puzzle,tiles)===puzzle.target.length;}
export function createPuzzle(seed,difficulty="normal"){
 if(["hard","expert"].includes(difficulty)){
   const random=rng(seed),size=4,total=16;
   const target=shuffled(Array.from({length:total},(_,i)=>i),random);
   const order=shuffled(Array.from({length:total},(_,i)=>i),random).slice(0,difficulty==="expert"?16:12);
   const initial=target.slice();
   // One 16-cycle: all pieces dislocated and at least 15 swaps necessary.
   order.forEach((i,j)=>initial[i]=target[order[(j+1)%order.length]]);
   return {target,initial,size};
 }
 const random=rng(seed),composition=COMPOSITIONS[Math.floor(random()*COMPOSITIONS.length)], paletteMap=shuffled([0,1,2],random), shapeMap=shuffled([0,1,2],random);
 const rotation=Math.floor(random()*4), flip=random()<.5;
 const target=Array(TOTAL);
 composition.forEach((v,i)=>{let r=Math.floor(i/SIZE),c=i%SIZE;if(flip)c=SIZE-1-c;for(let t=0;t<rotation;t++)[r,c]=[c,SIZE-1-r];target[r*SIZE+c]=paletteMap[Math.floor(v/3)]*3+shapeMap[v%3];});
 const shuffledIndices=shuffled(Array.from({length:TOTAL},(_,i)=>i),random);
 // Four disjoint swaps alter eight tiles, solvable in exactly four optimal moves.
 let initial=target.slice();
 for(let k=0;k<(difficulty==="beginner"?2:difficulty==="easy"?4:8);k+=2)initial=swapTiles(initial,shuffledIndices[k],shuffledIndices[k+1]);
 return {target,initial,size:SIZE};
}

// Interfaccia a matita del quaderno. La logica sopra (composizioni, generatore, scambi, verifica) è invariata.
// Le tessere si distinguono per FORMA (cerchio, rombo, triangolo, quadrato) e per TRAMA
// (piena, a righe, a puntini, a quadretti): nessuna informazione affidata al solo colore.
const TRAME = ['piena', 'a righe', 'a puntini', 'a quadretti'];
const tileLabel = (id, size) => `${SHAPES[id % size].name} ${TRAME[Math.floor(id / size)]}`;

const STYLE = `
.mosp .mos-wrap{--W:min(100cqw,calc(100cqh / 1.44));width:var(--W);display:flex;flex-direction:column;gap:calc(var(--W) * .045)}
.mosp .mos-top{display:flex;align-items:center;gap:calc(var(--W) * .05);height:calc(var(--W) * .38)}
.mosp .mos-model{position:relative;flex:none;width:calc(var(--W) * .38);height:100%}
.mosp .mos-model svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.mosp .mos-cap{display:flex;flex-direction:column;gap:4px;min-width:0}
.mosp .mos-cap b{font:var(--title-w) calc(22px*var(--title-k))/1 var(--f-title);color:var(--ink)}
.mosp .mos-cap span{font:calc(17px*var(--note-k))/1.15 var(--f-note);color:var(--ink-soft)}
.mosp .mos-cap .mos-count{color:var(--ai)}
.mosp .mos-board{width:var(--W)}
.mosp .mos-board .cells{inset:0}
.mosp .mos-button{border-radius:6px}
.mosp .mos-button:focus-visible{outline:2px dashed var(--ink);outline-offset:-5px}
.mosp .mos-button:disabled{cursor:default}
.mosp .mos-wrap{--W:min(100cqw,100cqh);justify-content:center}
.mosp .mos-top{display:none}
.mosp.mos-peek .mos-top{display:flex;flex-direction:column;height:auto;width:100%;gap:8px}
.mosp.mos-peek .mos-model{width:min(90cqw,58cqh);height:auto;aspect-ratio:1}
.mosp.mos-peek .mos-cap{align-items:center;text-align:center}
.mosp .mos-board[hidden]{display:none}
.mosp .mos-model[hidden]{display:none}
.mosp .mos-close{padding:6px 16px}

`;

const inside = (x, y, poly) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
function shapePoly(kind, cx, cy, s) {
  if (kind === 0) return Array.from({ length: 28 }, (_, i) => [cx + Math.cos(i / 28 * Math.PI * 2) * s * .31, cy + Math.sin(i / 28 * Math.PI * 2) * s * .31]);
  if (kind === 1) return [[cx, cy - s * .36], [cx + s * .34, cy], [cx, cy + s * .36], [cx - s * .34, cy]];
  if (kind === 2) return [[cx, cy - s * .32], [cx + s * .35, cy + s * .28], [cx - s * .35, cy + s * .28]];
  return [[cx - s * .28, cy - s * .28], [cx + s * .28, cy - s * .28], [cx + s * .28, cy + s * .28], [cx - s * .28, cy + s * .28]];
}
/** una tessera a matita: cornice, trama dentro la forma, contorno della forma. k = spessore dei tratti */
function drawTile(g, pen, m, id, size, R, k = 1, trace) {
  const kind = id % size, tex = Math.floor(id / size), cx = R.x + R.s / 2, cy = R.y + R.s / 2, s = R.s;
  const poly = shapePoly(kind, cx, cy, s), tr = trace ? { dur: 0.3 } : undefined, q = s * .07;
  ink(g, pen.rect(R.x + q, R.y + q, s - 2 * q, s - 2 * q, { passes: 1, w: 0.8 }), { opacity: 0.55, scale: k });
  if (tex === 0) {
    if (m.fill === 'hatch') raw(g, pen.hatch(poly, { angle: -38, gap: Math.max(1.8, s / 34), zigzag: true, inset: 0.2 }), { color: 'var(--ai)', w: 1.5 * k, opacity: 0.85, trace: tr });
    else {
      const j = () => pen.rand(-1, 1) * s * .012;
      const a = el('path', { d: 'M' + poly.map(([x, y]) => (x + j()).toFixed(1) + ' ' + (y + j()).toFixed(1)).join('L') + 'Z', fill: 'var(--a)', opacity: m.fill === 'marker' ? 0.72 : 0.6, class: trace ? 'fade' : undefined }, g);
      if (m.fill === 'marker') a.style.mixBlendMode = 'multiply';
    }
  } else if (tex === 1) raw(g, pen.hatch(poly, { angle: 45, gap: Math.max(3, s / 8.5), inset: 0.6 }), { color: 'var(--ai)', w: 1.1 * k, trace: tr });
  else if (tex === 2) {
    const st = s / 8.2; let d = '';
    for (let y = cy - s * .4 + st / 2; y < cy + s * .4; y += st) for (let x = cx - s * .4 + st / 2 + ((Math.round((y - cy) / st) & 1) ? st / 2 : 0); x < cx + s * .4; x += st)
      if (inside(x, y, poly)) { const sh = s * .06; if (inside(x - sh, y, poly) && inside(x + sh, y, poly) && inside(x, y - sh, poly) && inside(x, y + sh, poly)) d += `M${(x + pen.rand(-.6, .6)).toFixed(1)} ${(y + pen.rand(-.6, .6)).toFixed(1)}h.1`; }
    if (d) raw(g, d, { color: 'var(--ai)', w: Math.max(2.4, s / 22) * k, trace: undefined });
  } else {
    raw(g, pen.hatch(poly, { angle: 0, gap: Math.max(3.2, s / 7.5), inset: 0.6 }), { color: 'var(--ink-soft)', w: 0.85 * k, opacity: 0.9 });
    raw(g, pen.hatch(poly, { angle: 90, gap: Math.max(3.2, s / 7.5), inset: 0.6 }), { color: 'var(--ink-soft)', w: 0.85 * k, opacity: 0.9 });
  }
  if (kind === 0) ink(g, pen.circle(cx, cy, s * .31, s * .31, { passes: 2 }), { scale: k * 1.1, trace: tr });
  else poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; ink(g, pen.line(a[0], a[1], b[0], b[1], { passes: 1, w: 1.1 }), { scale: k, trace: tr && { dur: 0.15, delay: i * 0.08 } }); });
}

function create(container, ctx) {
  css('mosaico', STYLE);
  const puzzle = createPuzzle(ctx.seed, ctx.difficulty), SIZE = puzzle.size, TOTAL = SIZE * SIZE, m = material(), draw = canDraw();
  let tiles = puzzle.initial.slice(), selected = -1, pressed = -1, wasSel = false, hover = -1, done = false, moves = 0, errors = 0;
  const p = paper(container, { cls: 'mosp', category: 'visuale', aspect: 1,
    note: 'Memorizza il modello, poi ricomponilo scambiando le tessere. Puoi rivederlo usando un indizio.' });
  const wrap = h('div', 'mos-wrap'), top = h('div', 'mos-top');
  const model = h('div', 'mos-model', null, { role: 'img', 'aria-label': 'Modello: ' + puzzle.target.map((id, i) => `riga ${Math.floor(i / SIZE) + 1} colonna ${i % SIZE + 1} ${tileLabel(id, SIZE)}`).join('; ') });
  const cap = h('div', 'mos-cap'), capT = h('b', '', 'il modello'), count = h('span', 'mos-count'), movesEl = h('span', 'mos-moves');
  cap.append(capT, count, movesEl); top.append(model, cap);
  const sq = h('div', 'mos-board');
  wrap.append(top, sq); p.board.append(wrap);
  let modelVisible=true, peekTimer=null;
  const hideModel=()=>{clearTimeout(peekTimer);modelVisible=false;p.root.classList.remove('mos-peek');model.setAttribute('aria-hidden','true');model.hidden=true;sq.hidden=false;};
  const showModel=(free=false)=>{if(done||(!free&&modelVisible))return false;modelVisible=true;p.root.classList.add('mos-peek');model.removeAttribute('aria-hidden');model.hidden=false;sq.hidden=true;clearTimeout(peekTimer);peekTimer=setTimeout(hideModel,free?6500:4000);return true;};
  const closeModel=wordButton('Inizia a ricomporre','mos-close',{cls:'mos-close'});
  cap.append(closeModel);closeModel.addEventListener('click',hideModel);
  ctx.setHint?.(()=>showModel());
  showModel(true);
  const g = gridBoard(sq, SIZE, 'mosaico' + SIZE, { cellClass: 'mos-tile mos-button', label: 'Mosaico da ricomporre', noLines: true });
  let dragG;
  if (draw) {
    dragG = el('g', {}, g.svg);
    // modello: un foglietto fissato con due pezzi di nastro
    const ms = el('svg', { viewBox: '-14 -14 328 328', 'aria-hidden': 'true' }, model), mp = new Pen(m.pen, 'mos-modello' + ctx.seed);
    const c = 288 / SIZE;
    puzzle.target.forEach((id, i) => drawTile(ms, new Pen(m.pen, 'mt' + i), m, id, SIZE, { x: 6 + (i % SIZE) * c, y: 6 + Math.floor(i / SIZE) * c, s: c }, 2.1));
    ink(ms, mp.rect(0, 0, 300, 300, { w: 1 }), { scale: 2, opacity: 0.8 });
    const tape = (x, y, a) => { const t = el('rect', { x: -34, y: -11, width: 68, height: 22, fill: 'var(--a)', opacity: 0.28, transform: `translate(${x} ${y}) rotate(${a})` }, ms); return t; };
    tape(8, 4, -32); tape(292, 296, -28);
  }
  const tools = h('div', 'row-words'), reset = wordButton('ripristina', 'mos-reset', { cls: 'mos-reset' });
  reset.setAttribute('aria-label', 'Ripristina il mosaico iniziale');
  tools.append(reset); p.tools.append(tools);

  const fresh = new Set();
  function render(message = '', error = false) {
    g.cells.forEach((b, i) => {
      const ok = done;
      b.className = `cell mos-tile mos-button${ok ? ' mos-matched' : ''}${selected === i ? ' mos-selected' : ''}`;
      b.disabled = done;
      b.setAttribute('aria-label', `Riga ${Math.floor(i / SIZE) + 1}, colonna ${i % SIZE + 1}: ${tileLabel(tiles[i], SIZE)}${ok ? ', al posto giusto' : ''}`);
      b.setAttribute('aria-pressed', String(selected === i));
      g.mark(i, (mg, pen) => {
        const R = g.rect(i);
        drawTile(mg, pen, m, tiles[i], SIZE, R, 1, fresh.has(i));
        if (ok) ink(mg, pen.check(R.x + R.s * .72, R.y + R.s * .1, R.s * .16), { color: 'var(--ai)', scale: 1.2 });
        if (selected === i && !done) ink(mg, pen.circle(R.x + R.s / 2, R.y + R.s / 2, R.s * .53, R.s * .5, { passes: 2 }), { color: 'var(--ai)', scale: 1.6, trace: { dur: 0.25 } });
      });
    });
    fresh.clear();
    const n = countMatches(puzzle, tiles);
    count.textContent = done?`${TOTAL} tessere ricomposte`:'Memorizza forme e trame';
    movesEl.textContent = moves === 1 ? '1 scambio' : `${moves} scambi`;
    if (done) capT.textContent = 'ricomposto!';
    p.say(message || (done ? 'Mosaico ricostruito!' : selected >= 0 ? 'Ora tocca la tessera con cui scambiarla.' : 'Tocca una tessera per iniziare.'), error);
    reset.disabled = done || isSolved({ target: puzzle.initial }, tiles);
  }
  function drawDrag() {
    if (!draw) return;
    dragG.replaceChildren();
    if (pressed < 0 || hover < 0 || hover === pressed) return;
    const [x1, y1] = g.center(pressed), [x2, y2] = g.center(hover), R = g.rect(hover), pen = new Pen(m.pen, 'drag' + pressed + '-' + hover);
    ink(dragG, pen.rect(R.x + 3, R.y + 3, R.s - 6, R.s - 6, { passes: 1 }), { color: 'var(--ai)', scale: 1.6 });
    ink(dragG, pen.arrow(x1, y1, x2 - (x2 - x1) * .18, y2 - (y2 - y1) * .18, { bend: 0.18, head: 9 }), { color: 'var(--ai)', scale: 1.5 });
  }
  function swap(a, b) {
    const previous = countMatches(puzzle, tiles);
    tiles = swapTiles(tiles, a, b); selected = -1; pressed = -1; hover = -1; moves++; fresh.add(a); fresh.add(b); drawDrag();
    const now = countMatches(puzzle, tiles), error = now <= previous;
    if (error) errors++;
    if (isSolved(puzzle, tiles)) { done = true; render(); ctx.complete({ moves, errors }); return; }
    render('Scambio effettuato.');
  }
  // tocco-tocco per scambiare; oppure trascina una tessera sull'altra
  const off = pointerCells(sq, g, {
    down(i) {
      if (done) return;
      if (selected >= 0 && selected !== i) { swap(selected, i); return; }
      wasSel = selected === i; selected = i; pressed = i; hover = -1; render();
    },
    move(i) { if (pressed >= 0) { hover = i; drawDrag(); } },
    up(j, e) {
      if (pressed < 0) return;
      let to = j;
      if (e && e.type === 'pointercancel') to = -1;
      else if (e && typeof e.clientX === 'number' && draw && e.type && e.type.startsWith('pointer')) to = g.cellAt(e);
      const from = pressed; pressed = -1; hover = -1; drawDrag();
      if (to >= 0 && to !== from) swap(from, to);
      else if (wasSel && to === from) { selected = -1; render('Selezione annullata.'); }
    },
  });
  function onKey(e) {
    if (done || e.altKey || e.metaKey || e.ctrlKey) return;
    const k = g.cells.indexOf(e.target); if (k < 0) return;
    const d = { ArrowUp: -SIZE, ArrowDown: SIZE, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) { e.preventDefault(); g.cells[(k + d + TOTAL) % TOTAL].focus?.(); }
    else if (e.key === 'Escape' && selected >= 0) { selected = -1; render('Selezione annullata.'); }
  }
  p.root.addEventListener('keydown', onKey);
  reset.addEventListener('click', () => {
    if (done) return;
    const changed = tiles.filter((t, i) => t !== puzzle.initial[i]).length;
    if (!changed) return;
    tiles = puzzle.initial.slice(); selected = -1; moves += Math.ceil(changed / 2);
    for (let i = 0; i < TOTAL; i++) fresh.add(i);
    render('Mosaico ripristinato.');
  });
  render();
  return () => { clearTimeout(peekTimer);off(); p.root.removeEventListener?.('keydown', onKey); p.destroy(); };
}
export const game={id:'mosaico',title:'Mosaico',subtitle:'Ricostruisci la stampa',description:'Scambia le tessere per ricreare il modello di forme e colori.',icon:'◆',accent:'#8866a3',category:'visuale',create};
