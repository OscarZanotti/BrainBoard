import { paper, wordButton, css as addCss, h, ink, raw, el, Pen, material, canDraw } from '../ui/kit.js';
import { smooth } from '../ui/pencil.js';

/* Bilancia — four unique weights, three facts, one answer. A compact deduction puzzle. */
const TOKENS=[
 {name:'Cerchio',symbol:'●',color:'#39798b',bg:'#e0f0f3'},
 {name:'Rombo',symbol:'◆',color:'#a35b36',bg:'#f6e5d7'},
 {name:'Stella',symbol:'★',color:'#a47b28',bg:'#fbefcc'},
 {name:'Quadrato',symbol:'■',color:'#705b9c',bg:'#eee8f9'},
 {name:'Luna',symbol:'☾',color:'#407d68',bg:'#def1e7'},
 {name:'Triangolo',symbol:'▲',color:'#b8758d',bg:'#f3dfe7'}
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
 if(difficulty!=="normal"){
   const random=rng(seed),size=difficulty==="beginner"?2:difficulty==="easy"?3:difficulty==="expert"?6:5;
   const order=shuffled(Array.from({length:size},(_,i)=>i),random);
   const solution=[];order.forEach((shape,i)=>solution[shape]=i+1);
   if(size===2)return {solution,clues:[{type:"lt",a:order[0],b:order[1]}]};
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
  if (kind === 5) return [[cx,cy-r],[cx+r,cy+r*.82],[cx-r,cy+r*.82]];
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

// Rank the shapes from heaviest to lightest across linked scales.
// Every neighbouring pair must lean up to the right; before verification
// the beams stay neutral so the UI never leaks which scales are correct.
export function scaleMatches(puzzle, order){
  return order.slice(0,-1).filter((a,i)=>a!==null&&order[i+1]!==null&&puzzle.solution[a]>puzzle.solution[order[i+1]]).length;
}
export function solvedScales(puzzle,order){
  return order.length===puzzle.solution.length&&new Set(order).size===order.length&&order.every(i=>Number.isInteger(i)&&i>=0&&i<order.length)&&scaleMatches(puzzle,order)===order.length-1;
}
function create(container, ctx) {
  addCss('bilancia', STYLE+`
  .bip{max-width:760px;height:auto}
  .bip .pp-board{display:block;flex:0 0 auto;aspect-ratio:auto;max-height:none;min-height:0;container-type:normal}
  .bip .scale-layout{width:100%;display:flex;flex-direction:column;gap:6px;margin:0 auto}
  .bip .scale-clues{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,30%),1fr));gap:4px 8px;color:var(--ink-soft)}
  .bip .scale-clue{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;text-align:center;min-width:0;font-size:16px}
  .bip .scale-clue-picture{width:100%;max-width:150px;aspect-ratio:150/82;overflow:visible}
  .bip .scale-clue-label{line-height:1.02}
  .bip .scale-section-title{margin:2px 0;font:20px/1 var(--f-note);color:var(--ink);text-align:center}

  .bip .scale-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,30%),1fr));gap:6px;justify-items:center}
  .bip .scale-card{position:relative;width:100%;max-width:230px;aspect-ratio:140/116;border:1px dashed #e6ebd240;border-radius:4px}
  .bip .scale-card>svg{position:absolute;width:100%;height:100%;inset:0;pointer-events:none}
  .bip .scale-card .scale-place{position:absolute;z-index:1;left:26.43%;top:43.1%;transform:translate(-50%,-50%);width:clamp(44px,6vmin,60px);height:clamp(44px,6vmin,60px);display:grid;place-items:center;font-size:clamp(24px,4.7vmin,39px);border:1px dashed var(--a);border-radius:5px;background:#1a332e;color:var(--ai);transition:top .28s}
  .bip .scale-card .scale-place:last-of-type{left:73.57%}
  .bip .scale-card.solved .scale-place:first-of-type{top:71.55%}
  .bip .scale-card.solved .scale-place:last-of-type{top:14.66%}
  .bip .scale-bank{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
  .bip .scale-token{width:clamp(44px,6vmin,60px);height:clamp(44px,6vmin,60px);display:grid;place-items:center;font-size:clamp(25px,4vmin,38px);border:1px dashed var(--ink-soft);border-radius:5px;touch-action:manipulation;color:var(--ai)}
  .bip .scale-glyph{display:block;width:85%;height:85%;pointer-events:none}
  .bip .scale-token[aria-pressed=true],.bip .scale-place[aria-pressed=true]{outline:2px solid #f3cc81;outline-offset:-3px}
  .bip .scale-token.used{opacity:.5}
  .bip .scale-dock{display:flex;flex-direction:column;gap:4px;position:sticky;bottom:0;z-index:3;padding:5px 0 2px;background:#1e3833}
  .bip .scale-tools .word.big{min-height:46px;padding:4px 22px}
  .bip .scale-tools{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
  `);
  const puzzle=createPuzzle(ctx.seed,ctx.difficulty),size=puzzle.solution.length;
  const order=Array(size).fill(null),buttons=[],cards=[];
  let chosen=null,done=false,moves=0,errors=0;
  const p=paper(container,{cls:'bip bil-root',category:'logica',aspect:1.55,note:'Dagli indizi deduci i pesi. Metti le forme dalla più pesante alla più leggera: scegli una forma, poi un piatto.'});
  const layout=h('div','scale-layout'),clues=h('ul','scale-clues',null,{'aria-label':'Indizi della bilancia'});
  layout.append(h('h2','scale-section-title','Indizi'));
  puzzle.clues.forEach((c,k)=>{
    const item=h('li','scale-clue');
    if(canDraw()){
      const svg=el('svg',{class:'scale-clue-picture',viewBox:`0 0 ${PW} ${PH}`,'aria-hidden':'true'},item);
      const pen=new Pen(material().pen,'bil'+k+c.type);
      if(c.type==='lt')drawScale(svg,pen,0,0,k+1,[c.a],[c.b],1,false);
      else if(c.type==='next')drawScale(svg,pen,0,0,k+1,[c.a,'w'],[c.b],0,false);
      else if(c.type==='double')drawScale(svg,pen,0,0,k+1,[c.a,c.a],[c.b],0,false);
      else drawScale(svg,pen,0,0,k+1,[c.a,c.b],[c.c],0,false);
    }
    item.append(h('span','scale-clue-label',hint(c)));
    clues.append(item);
  });
  layout.append(clues,h('h2','scale-section-title','Le tue bilance'));
  const scaleCards=h('div','scale-cards');layout.append(scaleCards);p.board.append(layout);
  function slot(pos){
    const b=h('button','scale-place','?',{type:'button','aria-label':`Posizione ${pos+1}`});
    b.addEventListener('click',()=>{if(done)return;if(chosen!==null){place(chosen,pos);}else if(order[pos]!==null){chosen=order[pos];render();}});
    buttons.push({b,pos});return b;
  }
  for(let i=0;i<size-1;i++){
    const card=h('div','scale-card'),svg=el('svg',{viewBox:'0 0 140 116','aria-hidden':'true'},card);
    card.append(slot(i),slot(i+1));scaleCards.append(card);cards.push({card,svg});
  }
  function paintToken(b,i){
    b.textContent=i===null?'?':TOKENS[i].symbol;
    if(i===null||!canDraw())return;
    b.replaceChildren();
    const glyph=el('svg',{class:'scale-glyph',viewBox:'0 0 40 40','aria-hidden':'true'},b);
    drawShape(glyph,new Pen(material().pen,'bilancia-icon-'+i),i,20,20,15,{color:'var(--ai)',fill:'var(--a)'});
  }
  const bank=h('div','scale-bank',null,{role:'group','aria-label':'Forme da collocare'});
  const tokens=TOKENS.slice(0,size).map((token,i)=>{
    const b=h('button','scale-token',token.symbol,{type:'button','aria-label':token.name,'aria-pressed':'false'});
    paintToken(b,i);b.addEventListener('click',()=>{if(!done){chosen=chosen===i?null:i;render();}});bank.append(b);return b;
  });
  const tools=h('div','scale-tools'),check=wordButton('Verifica','bil-check',{cls:'big'}),reset=wordButton('Svuota','bil-reset',{cls:'small'});
  tools.append(check,reset);p.tools.append(bank,tools);p.tools.classList.add('scale-dock');
  function drawBeam(svg,success,i){
    if(!canDraw())return;svg.replaceChildren();
    const pen=new Pen(material().pen,'scale'+i),y=70,d=success?33:0;
    ink(svg,pen.line(37,y+d,103,y-d,{passes:2,w:1.9}),{color:success?'var(--ai)':'var(--ink)'});
    for(const [x,ey] of [[37,y+d],[103,y-d]]) {
      ink(svg,[...pen.line(x,ey,x,ey-7,{passes:1}),...pen.curve([[x-18,ey-9],[x-8,ey-7],[x+8,ey-7],[x+18,ey-9]],{passes:1,j:.3})],{color:'var(--ink)'});
    }
    ink(svg,pen.curve([[52,112],[70,74],[88,112],[52,112]],{closed:true,passes:1,w:1.2}),{color:'var(--ink-soft)'});
    ink(svg,pen.circle(70,y,3,3,{passes:1}),{color:'var(--ink)'});
  }
  function render(msg='',bad=false){
    buttons.forEach(({b,pos})=>{const i=order[pos];paintToken(b,i);b.disabled=done;b.setAttribute('aria-label',`Posizione ${pos+1}: ${i===null?'vuota':TOKENS[i].name}`);b.setAttribute('aria-pressed',String(i!==null&&chosen===i));});
    tokens.forEach((b,i)=>{b.setAttribute('aria-pressed',String(chosen===i));b.classList.toggle('used',order.includes(i));b.disabled=done;});
    cards.forEach(({card,svg},i)=>{card.classList.toggle('solved',done);drawBeam(svg,done,i);});
    check.disabled=done||order.includes(null)||(ctx.remainingChecks?.()??1)===0;reset.disabled=done||order.every(i=>i===null);
    p.say(msg||`${order.filter(i=>i!==null).length} di ${size} forme posizionate`,bad);
  }
  function place(shape,pos){const old=order.indexOf(shape);if(old!==pos){if(old>=0)order[old]=order[pos];order[pos]=shape;moves++;}chosen=null;render();}
  check.addEventListener('click',()=>{
    if(done||order.includes(null)||ctx.verify?.()===false)return;
    moves++;
    if(solvedScales(puzzle,order)){done=true;render('Tutte le bilance inclinate di 45°!');ctx.complete({moves,errors,holdMs:1400});return;}
    errors++;ctx.feedback?.('wrong');const n=scaleMatches(puzzle,order);
    const left=ctx.remainingChecks?.()??0;
    render(`${n} di ${size-1} bilance corrette. ${left?left+' verifiche rimaste.':'Verifiche esaurite: esci e riprova.'}`,true);
  });
  reset.addEventListener('click',()=>{if(!done){order.fill(null);chosen=null;moves++;render();}});
  ctx.setHint?.(()=>{const desired=Array.from({length:size},(_,i)=>i).sort((a,b)=>puzzle.solution[b]-puzzle.solution[a]);const i=order.findIndex((v,i)=>v!==desired[i]);if(i<0){p.say('L’ordine è corretto: premi Verifica.');return true;}place(desired[i],i);p.say(`Indizio: ${TOKENS[desired[i]].name} nella posizione ${i+1}.`);return true;});
  render();return ()=>p.destroy();
}
export const game={id:'bilancia',title:'Bilancia',subtitle:'Deduzione in equilibrio',description:'Disponi le icone sui piatti e inclina tutte le bilance di 45°.',icon:'⚖',accent:'#aa773f',category:'logica',create};
