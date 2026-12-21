import { paper, wordButton, css as addCss, h, ink, raw, el, Pen, material, canDraw } from '../ui/kit.js';
import { smooth } from '../ui/pencil.js';

/* Bilancia — four unique weights, three facts, one answer. A compact deduction puzzle. */
const TOKENS=[
 {name:'Cerchio',symbol:'●',color:'#39798b',bg:'#e0f0f3'},
 {name:'Rombo',symbol:'◆',color:'#a35b36',bg:'#f6e5d7'},
 {name:'Stella',symbol:'★',color:'#a47b28',bg:'#fbefcc'},
 {name:'Quadrato',symbol:'■',color:'#705b9c',bg:'#eee8f9'},
 {name:'Luna',symbol:'☾',color:'#407d68',bg:'#def1e7'}
];
function rng(seed) {
 let s=(Number(seed)>>>0)||0xe67142;
 return ()=>{s=(s+0x6d2b79f5)>>>0; let x=Math.imul(s^(s>>>15),1|s);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296;};
}
function shuffled(values,random){const a=values.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function clueSatisfied(clue, values){
 const {type,a,b,c}=clue;
 if(!values[a]||!values[b]||(type==='sum'&&!values[c]))return false;
 if(type==='lt')return values[a]<values[b];
 if(type==='next')return values[a]+1===values[b];
 if(type==='double')return values[a]*2===values[b];
 if(type==='sum')return values[a]+values[b]===values[c];
 return false;
}
export function isSolved(puzzle,weights){
 const size=puzzle.solution.length;
 return Array.isArray(weights)&&weights.length===size&&weights.every(x=>Number.isInteger(x)&&x>=1&&x<=size)&&new Set(weights).size===size&&puzzle.clues.every(c=>clueSatisfied(c,weights));
}
export function countSolutions(puzzle){
 let count=0;
 const size=puzzle.solution.length;
 function enumerate(a){if(a.length===size){if(isSolved(puzzle,a))count++;return;}for(let n=1;n<=size;n++)if(!a.includes(n))enumerate([...a,n]);}
 enumerate([]);return count;
}
export function createPuzzle(seed,difficulty="normal"){
 if(difficulty==="easy"||difficulty==="hard"){
   const random=rng(seed),size=difficulty==="easy"?3:5;
   const order=shuffled(Array.from({length:size},(_,i)=>i),random);
   const solution=[];order.forEach((shape,i)=>solution[shape]=i+1);
   if(size===3)return {solution,clues:shuffled([{type:"lt",a:order[0],b:order[1]},{type:"lt",a:order[1],b:order[2]}],random)};
   // Construct a pool of true relations and remove redundant clues until irreducible.
   const pool=[];
   for(let a=0;a<size;a++)for(let b=0;b<size;b++)if(a!==b){
     for(const type of ["lt","next","double"])if(clueSatisfied({type,a,b},solution))pool.push({type,a,b});
   }
   // Add all unique true sums (commutative terms in canonical order).
   for(let a=0;a<size;a++)for(let b=a+1;b<size;b++)for(let c=0;c<size;c++)if(c!==a&&c!==b&&clueSatisfied({type:"sum",a,b,c},solution))pool.push({type:"sum",a,b,c});
   let clues=shuffled(pool,random);
   for(const clue of clues.slice()){
     const trial=clues.filter(c=>c!==clue);
     if(trial.length>=3&&countSolutions({solution,clues:trial})===1)clues=trial;
   }
   return {solution,clues};
 }
 const random=rng(seed), order=shuffled([0,1,2,3],random), [a,b,c,d]=order;
 const patterns=[
   [{type:'lt',a,b},{type:'next',a:b,b:c},{type:'lt',a:c,b:d}],
   [{type:'lt',a,b},{type:'sum',a,b,c},{type:'lt',a:c,b:d}],
   [{type:'double',a,b},{type:'lt',a:b,b:c},{type:'lt',a:c,b:d}],
   [{type:'lt',a,b},{type:'lt',a:b,b:c},{type:'sum',a,b:c,c:d}],
 ];
 const solution=[];order.forEach((shape,i)=>solution[shape]=i+1);
 let clues=shuffled(patterns[Math.floor(random()*patterns.length)],random);
 let puzzle={clues,solution};
 // Every puzzle is constructed to be unique; keep a structural assertion fallback.
 if(countSolutions(puzzle)!==1)puzzle={clues:shuffled([{type:'lt',a,b},{type:'lt',a:b,b:c},{type:'lt',a:c,b:d}],random),solution};
 return puzzle;
}

// Interfaccia a matita del quaderno. La logica sopra (generatore, indizi, validatore) è invariata.
// Ogni indizio è una piccola bilancia a piatti schizzata: inclinata per «pesa meno di», in equilibrio per
// somme, doppi e «+1» (con un pesetto da 1 sul piatto). Le forme sono disegnate a mano e campite.
const STYLE = `
.bip .bil-scales{display:block;width:min(100cqw,calc(100cqh*var(--ar)));aspect-ratio:var(--ar);overflow:visible}
.bip .bil-svgt{font-family:var(--f-num);font-weight:var(--num-w);fill:var(--ink)}
.bip .bil-table{display:grid;gap:2px;width:100%;max-width:440px;margin:0 auto}
.bip .bil-row{position:relative;display:flex;align-items:center;gap:6px;padding:0 2px 2px}
.bip .bil-rule{position:absolute;left:0;right:0;bottom:0;width:100%;height:4px;overflow:visible;pointer-events:none}
.bip .bil-glyph{flex:none;width:40px;height:40px;overflow:visible}
.bip .bil-choices{flex:1;display:grid;gap:2px}
.bip .bil-choice{position:relative;min-height:44px;min-width:0;display:grid;place-items:center;font:var(--num-w) calc(24px*var(--num-k))/1 var(--f-num);color:var(--ink-soft)}
.bip .bil-choice .bil-ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.bip .bil-choice span{position:relative}
.bip .bil-choice.bil-selected{color:var(--ai)}
.bip .bil-choice.bil-duplicate{color:var(--red)}
.bip .bil-choice:active:not(:disabled){transform:scale(.94)}
.bip .bil-choice:focus-visible{outline:2px dashed var(--ink);outline-offset:-4px}
.bip .bil-tools{margin-top:4px}
`;
let clipN = 0;
/** campitura secondo il materiale (tratteggio, acquerello, evidenziatore) senza dipendere da filtri esterni */
function fillPoly(g, poly, pen, o = {}) {
  const m = material(), color = o.color || 'var(--a)', sc = o.scale || 1;
  if (m.fill === 'hatch') {
    raw(g, pen.hatch(poly, { angle: o.angle ?? -38, gap: (o.gap || 3.2) * sc, zigzag: true, inset: 0.6 * sc }), { color, w: 1.05 * sc, opacity: o.opacity ?? 0.8 });
  } else if (m.fill === 'wash') {
    const d = (k, dx, dy) => { const b = poly.reduce((a, [x, y]) => [a[0] + x / poly.length, a[1] + y / poly.length], [0, 0]); return smooth(poly.map(([x, y]) => [b[0] + (x - b[0]) * k + dx, b[1] + (y - b[1]) * k + dy]), true); };
    el('path', { d: d(1.04, 0, 0), fill: color, opacity: (o.opacity ?? 1) * 0.34, stroke: 'none' }, g);
    el('path', { d: d(0.7, pen.rand(-1.5, 1.5) * sc, pen.rand(-1.5, 1.5) * sc), fill: color, opacity: (o.opacity ?? 1) * 0.18, stroke: 'none' }, g);
  } else {
    const id = 'biclip' + (++clipN), cp = el('clipPath', { id }, g);
    el('path', { d: 'M' + poly.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z' }, cp);
    const fg = el('g', { 'clip-path': `url(#${id})` }, g);
    pen.hatch(poly, { angle: o.angle ?? -12, gap: 7 * sc, inset: -3 * sc }).split('M').filter(Boolean).forEach(d =>
      raw(fg, 'M' + d, { color, w: 8 * sc, opacity: (o.opacity ?? 1) * 0.5, cap: 'butt', blend: 'multiply' }));
  }
}
const lineW = () => 1 / Math.sqrt(material().pen.width / 1.3);
function edges(pen, pts, o = {}) {
  const out = [];
  for (let k = 0; k < pts.length; k++) out.push(...pen.line(...pts[k], ...pts[(k + 1) % pts.length], { passes: 1, j: .3, ...o }));
  return out;
}
/** le cinque forme a mano: cerchio, rombo, stella, quadrato, luna */
function shapePoly(kind, cx, cy, r) {
  const ring = (n, f) => Array.from({ length: n }, (_, k) => f(k / n * Math.PI * 2 - Math.PI / 2, k));
  if (kind === 0) return ring(16, a => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  if (kind === 1) return [[cx, cy - r * 1.12], [cx + r * .82, cy], [cx, cy + r * 1.12], [cx - r * .82, cy]];
  if (kind === 2) return ring(10, (a, k) => { const rr = k % 2 ? r * .46 : r * 1.12; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr + r * .08]; });
  if (kind === 3) { const q = r * .84; return [[cx - q, cy - q], [cx + q, cy - q], [cx + q, cy + q], [cx - q, cy + q]]; }
  const pts = []; // luna: arco esterno e arco interno spostato
  for (let k = 0; k <= 12; k++) { const a = Math.PI * (.3 + 1.4 * k / 12); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  for (let k = 12; k >= 0; k--) { const a = Math.PI * (.42 + 1.16 * k / 12); pts.push([cx + r * .42 + Math.cos(a) * r * .82, cy - r * .06 + Math.sin(a) * r * .82]); }
  return pts;
}
function drawShape(g, pen, kind, cx, cy, r, o = {}) {
  const poly = shapePoly(kind, cx, cy, r), color = o.color || 'var(--ink)';
  fillPoly(g, poly, pen, { color: o.fill || 'var(--a)', scale: r / 12, gap: 2.8 });
  const outline = kind === 0 ? pen.circle(cx, cy, r, r, { passes: 1 }) : kind === 4 ? pen.curve(poly, { closed: true, passes: 1, per: 2, j: .25 }) : edges(pen, poly);
  ink(g, outline, { color, scale: (o.w || 1) * lineW() });
}
/** pesetto da «1» */
function drawWeight(g, pen, cx, base) {
  const P = [[cx - 8.5, base], [cx + 8.5, base], [cx + 6.5, base - 13.5], [cx - 6.5, base - 13.5]];
  fillPoly(g, P, pen, { color: 'var(--ink-soft)', opacity: .5, scale: .8 });
  ink(g, [...edges(pen, P), ...pen.circle(cx, base - 16, 2.7, 2.5, { passes: 1 })], { color: 'var(--ink)', scale: lineW() });
  const t = el('text', { x: cx, y: base - 2.8, 'text-anchor': 'middle', 'font-size': 12, class: 'bil-svgt' }, g); t.textContent = '1';
}
const PW = 150, PH = 82;
/** una bilancia a piatti (piatti sopra il giogo): left/right sono liste di forme (o 'w' per il pesetto) */
function drawScale(g, pen, ox, oy, num, left, right, tilt, solved) {
  const cx = ox + PW / 2, py = oy + PH - 30, L = 46, dy = tilt * 8, lw = lineW();
  const base = oy + PH - 6;
  // basamento, colonna, perno e ago
  ink(g, [...pen.line(cx - 20, base, cx + 20, base, { w: 1.2 }), ...pen.line(cx - 12, base, cx - 2.5, py + 6, { passes: 1 }), ...pen.line(cx + 12, base, cx + 2.5, py + 6, { passes: 1 })], { scale: lw });
  const ang = Math.atan2(2 * dy, 2 * L);
  ink(g, pen.line(cx, py, cx + Math.sin(ang) * 17, py - Math.cos(ang) * 17, { passes: 1, w: .9 }), { scale: lw, color: 'var(--ink-soft)' });
  ink(g, pen.line(cx - L - 2, py - dy, cx + L + 2, py + dy, { w: 1.3 }), { scale: lw });
  ink(g, pen.circle(cx, py, 3, 3, { passes: 1 }), { scale: lw });
  [[left, -1], [right, 1]].forEach(([items, side]) => {
    const ex = cx + side * L, ey = py + side * dy, plate = ey - 9;
    ink(g, [...pen.line(ex, ey, ex, plate, { passes: 1 }), ...pen.curve([[ex - 26, plate - 2.5], [ex - 12, plate + 1], [ex + 12, plate + 1], [ex + 26, plate - 2.5]], { passes: 1, j: .3 })], { scale: lw });
    const r = 10.3, wds = items.map(it => it === 'w' ? 17 : r * 2), tot = wds.reduce((a, b) => a + b, 0) + 3 * (items.length - 1);
    let x = ex - tot / 2;
    items.forEach((it, k) => {
      if (it === 'w') drawWeight(g, pen, x + 8.5, plate - .5);
      else drawShape(g, pen, it, x + r, plate - r - 1.2, r);
      x += wds[k] + 3;
    });
  });
  // numero dell'indizio, cerchiato
  const t = el('text', { x: ox + 14, y: base - 2, 'text-anchor': 'middle', 'font-size': 12, class: 'bil-svgt' }, g); t.textContent = String(num);
  ink(g, pen.circle(ox + 14, base - 6, 8, 7.5, { passes: 1 }), { color: 'var(--ink-soft)', scale: lw * .8 });
  if (solved) ink(g, pen.check(ox + 26, base - 17, 13), { color: 'var(--ai)', scale: lw * 1.2, trace: { dur: .3 } });
}
const tokenName = i => TOKENS[i].name;
function hint(clue) {
  const { type, a, b, c } = clue;
  if (type === 'lt') return `${tokenName(a)} pesa meno di ${tokenName(b)}.`;
  if (type === 'next') return `${tokenName(b)} pesa 1 unità più di ${tokenName(a)}.`;
  if (type === 'double') return `${tokenName(b)} pesa il doppio di ${tokenName(a)}.`;
  return `${tokenName(a)} e ${tokenName(b)} insieme pesano quanto ${tokenName(c)}.`;
}

function create(container, ctx) {
  addCss('bilancia', STYLE);
  const puzzle = createPuzzle(ctx.seed, ctx.difficulty), size = puzzle.solution.length, weights = Array(size).fill(0);
  const nClues = puzzle.clues.length, rowsN = Math.ceil(nClues / 2), VH = rowsN * PH, ar = PW * 2 / VH;
  const p = paper(container, { cls: 'bip bil-root', category: 'logica', aspect: ar, note: `Dai a ogni forma un peso da 1 a ${size}, senza ripeterlo. Le ${nClues} bilance sono gli indizi.` });
  const svg = el('svg', { class: 'bil-scales', viewBox: `0 0 ${PW * 2} ${VH}`, 'aria-hidden': 'true' });
  svg.style.setProperty('--ar', ar.toFixed(3));
  const list = h('ol', 'sr bil-clues', null, { 'aria-label': 'Indizi della bilancia' });
  puzzle.clues.forEach(c => list.append(h('li', 'bil-clue', hint(c))));
  p.board.append(svg, list);
  function drawBoard(solved) {
    if (!canDraw()) return;
    svg.replaceChildren();
    puzzle.clues.forEach((c, k) => {
      const row = Math.floor(k / 2), lastAlone = k === nClues - 1 && nClues % 2 === 1;
      const ox = lastAlone ? PW / 2 : (k % 2) * PW, oy = row * PH, pen = new Pen(material().pen, 'bil' + k + c.type);
      const gk = el('g', {}, svg);
      if (c.type === 'lt') drawScale(gk, pen, ox, oy, k + 1, [c.a], [c.b], 1, solved);
      else if (c.type === 'next') drawScale(gk, pen, ox, oy, k + 1, [c.a, 'w'], [c.b], 0, solved);
      else if (c.type === 'double') drawScale(gk, pen, ox, oy, k + 1, [c.a, c.a], [c.b], 0, solved);
      else drawScale(gk, pen, ox, oy, k + 1, [c.a, c.b], [c.c], 0, solved);
    });
  }
  drawBoard(false);

  const table = h('div', 'bil-table', null, { role: 'group', 'aria-label': 'Assegna i pesi' });
  let done = false, moves = 0, errors = 0;
  const rows = TOKENS.slice(0, size).map((token, i) => {
    const row = h('div', 'bil-row');
    const glyph = el('svg', { class: 'bil-glyph', viewBox: '0 0 40 40', 'aria-hidden': 'true' });
    const rule = el('svg', { class: 'bil-rule', viewBox: '0 0 300 4', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const choices = h('div', 'bil-choices', null, { role: 'group', 'aria-label': `Peso ${token.name}` });
    choices.style.setProperty('grid-template-columns', `repeat(${size},minmax(0,1fr))`);
    const buttons = Array.from({ length: size }, (_, j) => j + 1).map(n => {
      const b = h('button', 'bil-choice', null, { type: 'button', 'aria-label': `${token.name}, peso ${n}` });
      b.dataset.shape = i; b.dataset.weight = n;
      const ringSvg = el('svg', { class: 'bil-ring', viewBox: '0 0 60 44', 'aria-hidden': 'true' });
      b.append(ringSvg, h('span', '', String(n))); b.ringSvg = ringSvg;
      b.addEventListener('click', () => {
        if (done) return;
        weights[i] = weights[i] === n ? 0 : n; moves++;
        if (weights[i] && weights.filter(w => w === n).length > 1) ctx.feedback?.('wrong');
        render();
      });
      choices.append(b); return b;
    });
    row.append(glyph, choices, rule); table.append(row);
    if (canDraw()) {
      const pen = new Pen(material().pen, 'bilg' + i);
      drawShape(glyph, pen, i, 20, 20, 12.5, { w: 1.1 });
      ink(rule, pen.line(0, 2, 300, 2, { passes: 1, j: .4 }), { color: 'var(--ink-soft)', opacity: .35 }).forEach(e => e.setAttribute('vector-effect', 'non-scaling-stroke'));
    }
    return { row, buttons };
  });
  const tools = h('div', 'row-words bil-tools');
  const reset = wordButton('azzera', 'bireset', { cls: 'small bil-reset' });
  const check = wordButton('verifica', 'bicheck', { cls: 'big bil-check' });
  reset.setAttribute('aria-label', 'Azzera i pesi'); check.setAttribute('aria-label', 'Verifica i pesi');
  tools.append(reset, check);
  p.tools.append(table, tools);

  const duplicate = () => weights.filter(Boolean).length !== new Set(weights.filter(Boolean)).size;
  const ringState = [];
  function render(message = '', error = false) {
    const dup = duplicate(), filled = weights.filter(Boolean).length;
    rows.forEach(({ row, buttons }, i) => {
      row.classList.toggle('bil-complete', done);
      buttons.forEach((b, j) => {
        const selected = weights[i] === j + 1, isDup = selected && weights.filter(w => w === j + 1).length > 1;
        b.classList.toggle('bil-selected', selected); b.classList.toggle('bil-duplicate', isDup);
        b.setAttribute('aria-pressed', String(selected)); b.disabled = done;
        const st = isDup ? 'd' : selected ? 's' : '', k = i * size + j;
        if (ringState[k] === st || !canDraw()) return;
        ringState[k] = st; b.ringSvg.replaceChildren();
        if (!st) return;
        const pen = new Pen(material().pen, 'bring' + k + st);
        ink(b.ringSvg, pen.circle(30, 22, 17, 15.5, { passes: 1 }), { color: st === 'd' ? 'var(--red)' : 'var(--ai)', scale: 1.25 * lineW(), trace: { dur: .25 } });
        if (st === 'd') ink(b.ringSvg, pen.curve([[19, 39], [25, 36], [31, 40], [37, 36], [42, 39]], { passes: 1 }), { color: 'var(--red)', scale: lineW() });
      });
    });
    p.say(message || (done ? 'Bilancia in equilibrio!' : dup ? 'Hai dato lo stesso peso a più forme.' : filled === size ? 'Tutti i pesi assegnati: verifica.' : `${filled} di ${size} pesi · ${moves} ${moves === 1 ? 'mossa' : 'mosse'}`), error || (dup && !done));
    check.disabled = done || filled !== size; reset.disabled = done || filled === 0;
  }
  check.addEventListener('click', () => {
    if (done || weights.some(w => !w)) return; moves++;
    if (isSolved(puzzle, weights)) { done = true; render(); drawBoard(true); ctx.complete({ moves, errors }); }
    else { errors++; ctx.feedback?.('wrong'); const valid = puzzle.clues.filter(c => clueSatisfied(c, weights)).length; render(duplicate() ? 'Ogni peso va usato una sola volta.' : `${valid} di ${puzzle.clues.length} indizi rispettati. Rileggili e riprova.`, true); }
  });
  reset.addEventListener('click', () => { if (done) return; const filled = weights.filter(Boolean).length; if (!filled) return; moves += filled; weights.fill(0); render('Pesi azzerati.'); });
  render();
  return () => { p.destroy(); };
}

export const game={id:'bilancia',title:'Bilancia',subtitle:'Deduzione in equilibrio',description:'Deduci il peso di ogni forma dagli indizi.',icon:'⚖',accent:'#aa773f',category:'logica',create};
