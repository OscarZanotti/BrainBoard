import { paper, boxButton, later, css, h, el, ink, Pen, canDraw, material } from '../ui/kit.js';
import { areaFill } from '../ui/materials.js';
/* Frazioni — match the visual quantity, regardless of how many equal parts are used. */
function rng(seed) {
  let n = (Number(seed) >>> 0) ^ 0xf1a20c7d;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let t = n;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(items, random) {
  const values = [...items];
  for(let i=values.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [values[i], values[j]]=[values[j],values[i]];
  }
  return values;
}

export function equivalent(a, b) {return a.n*b.d === b.n*a.d;}

export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const random = rng(seed);
  if (['hard','expert'].includes(difficulty)) {
    // Abstract equivalents: close numerical distractors and no visual bars.
    const candidates=[{n:2,d:3},{n:3,d:4},{n:3,d:7},{n:5,d:7},{n:5,d:8},{n:7,d:9},{n:4,d:9},{n:5,d:11},{n:7,d:12},{n:11,d:12}];
    const rounds=shuffle(candidates,random).slice(0,difficulty==='expert'?10:7).map(f=>{
      const scale=3+Math.floor(random()*2);
      const target={n:f.n*scale,d:f.d*scale},correct={...f};
      const near=[];
      for(let d=Math.max(2,f.d-3);d<=f.d+5;d++)for(let n=1;n<d;n++){
        const option={n,d},delta=Math.abs(n/d-f.n/f.d);
        if(delta>0.01&&delta<0.20&&!near.some(x=>equivalent(x,option)))near.push(option);
      }
      near.sort((a,b)=>Math.abs(a.n/a.d-f.n/f.d)-Math.abs(b.n/b.d-f.n/f.d));
      const choices=shuffle([correct,...shuffle(near.slice(0,8),random).slice(0,3)],random);
      return {target,choices,solution:choices.findIndex(x=>equivalent(x,target))};
    });
    return {rounds};
  }
  const base = [
    {n:1,d:2},{n:1,d:3},{n:2,d:3},{n:1,d:4},{n:3,d:4},
    {n:1,d:5},{n:2,d:5},{n:3,d:5},{n:4,d:5}
  ];
  const rounds = shuffle(base, random).slice(0, difficulty==='beginner'?2:difficulty==='easy'?3:5).map((fraction, index) => {
    const targetScale = !['easy','beginner'].includes(difficulty) && index > 1 && random() < .5 ? 2 : 1;
    const correctScale = targetScale === 2 ? 1 : 2;
    const target = {n:fraction.n*targetScale,d:fraction.d*targetScale};
    const correct = {n:fraction.n*correctScale,d:fraction.d*correctScale};
    // Denominators are at most 10, all displayed with equal-width bars.
    const pool = [{n:Math.max(1,correct.n-1),d:correct.d},{n:Math.min(correct.d-1,correct.n+1),d:correct.d}];
    for(let d=Math.max(2,correct.d-2);d<=Math.min(10,correct.d+2);d++) {
      for(let n=1;n<d;n++) {
        const f={n,d};
        if(Math.abs(f.n/f.d-target.n/target.d)>=0.09 && Math.abs(f.n/f.d-target.n/target.d)<=0.45) pool.push(f);
      }
    }
    const distractors=[];
    for(const f of shuffle(pool, random)) {
      if(equivalent(f,correct)||distractors.some(known=>equivalent(known,f))) continue;
      distractors.push(f);if(distractors.length===(['easy','beginner'].includes(difficulty)?1:2))break;
    }
    const choices=shuffle([correct,...distractors],random);
    return {target,choices,solution:choices.findIndex(f=>equivalent(f,target))};
  });
  return {rounds};
}

export function isRoundSolved(round, choiceIndex) {
  const choice=round.choices[choiceIndex];
  return Number.isInteger(choiceIndex) && !!choice && equivalent(round.target, choice);
}
export function isSolved(puzzle, choices) {
  return Array.isArray(choices) && choices.length === puzzle.rounds.length
    && puzzle.rounds.every((round,i)=>isRoundSolved(round,choices[i]));
}


// Interfaccia a matita del quaderno. La logica sopra (generatore, validatori) è invariata.
// Facile e normale alternano torte e barre (sempre lo stesso disegno dentro un turno, per un confronto onesto);
// il difficile resta astratto: frazioni scritte a mano, senza figure.
const STYLE = `
.frp .frp-head{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0 4px;font:calc(17px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.frp .frp-ticks{display:flex;gap:7px;min-height:16px;align-items:center}
.frp .frp-ticks i{display:block;width:4px;height:16px;border-radius:2px;background:var(--faint);transform:rotate(6deg)}
.frp .frp-ticks i.done{background:var(--ai)}
.frp .frp-ticks i.now{background:var(--ink)}
.frp .frp-target{position:relative;width:min(100cqw,100cqh*var(--fa));aspect-ratio:var(--fa);display:flex;align-items:center;justify-content:center;gap:5%}
.frp .frp-target .frp-pie{height:94%;aspect-ratio:1}
.frp .frp-target .frp-bar{width:72%;aspect-ratio:5}
.frp .frp-target.bar{justify-content:space-between}
.frp .frp-target .frp-frac{font-size:min(30cqh,15cqw)}
.frp .frp-target.bar .frp-frac{font-size:min(36cqh,11cqw)}
.frp .frp-target.bar .frp-tag{top:-2%}
.frp .frp-target.abstract .frp-frac{font-size:min(36cqh,18cqw)}
.frp .frp-target .frp-eq{font:var(--num-w) min(30cqh,15cqw)/1 var(--f-num);color:var(--ink-soft)}
.frp .frp-tag{position:absolute;left:2%;top:2%;font:calc(16px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.frp svg{display:block;overflow:visible}
.frp .frp-frac{display:inline-grid;justify-items:center;font:var(--num-w) calc(26px*var(--num-k))/1 var(--f-num);color:var(--ink);line-height:1}
.frp .frp-frac .n,.frp .frp-frac .d{padding:0 .12em}
.frp .frp-frac .fl{width:100%;min-width:1.3em;height:.32em}
.frp .frp-target .frp-frac{color:var(--ai)}
.frp .frp-choices{display:grid;gap:8px;max-width:440px;margin:0 auto;width:100%}
.frp .frp-choices.pie{grid-template-columns:repeat(var(--n),minmax(0,1fr))}
.frp .frp-choices.abstract{grid-template-columns:repeat(2,minmax(0,1fr))}
.frp .frp-choice{position:relative;min-height:56px;display:flex;align-items:center;justify-content:center;gap:10px;padding:8px 10px;color:var(--ink)}
.frp .frp-choices.pie .frp-choice{flex-direction:column;gap:4px;padding:8px 6px}
.frp .frp-choices.pie .frp-pie{width:min(100%,92px);aspect-ratio:1}
.frp .frp-choices.bar .frp-choice{justify-content:space-between;padding:6px 0}
.frp .frp-choices.bar .frp-bar{width:72%;aspect-ratio:5}
.frp .frp-choices.bar .frp-frac{flex:1}
.frp .frp-choices.abstract .frp-choice{min-height:84px}
.frp .frp-choices.abstract .frp-frac{font-size:calc(32px*var(--num-k))}
.frp .frp-choice:active:not(:disabled){transform:scale(.97)}
.frp .frp-choice.right:disabled{opacity:1;color:var(--ai)}
.frp .frp-choice.wrong:disabled{opacity:.7}
.frp .frp-choice.wrong .frp-frac{color:var(--ink-soft)}
.frp .frp-x{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
`;

/** segno di spunta a matita sulla risposta giusta (solo a fine partita: altrimenti si passa subito al turno dopo) */
function tickOk(button) {
  button.classList.add('right');
  if (!canDraw()) return;
  const w = button.offsetWidth || 60, hh = button.offsetHeight || 56;
  const s = el('svg', { class: 'frp-x', viewBox: `0 0 ${w} ${hh}`, 'aria-hidden': 'true' });
  button.append(s);
  ink(s, new Pen(material().pen, 'ok' + w).check(w - 24, hh - 24, 16), { color: 'var(--ai)', trace: { dur: 0.3 } });
}

function placeBefore(ref, node) { if (ref.before) ref.before(node); else ref.parentNode?.insertBefore?.(node, ref); }

/** frazione scritta a mano: numeratore, lineetta a matita, denominatore */
function fracLabel(f, seed) {
  const box = h('span', 'frp-frac', null, { 'aria-hidden': 'true' });
  const line = el('svg', { class: 'fl', viewBox: '0 0 40 8', preserveAspectRatio: 'none' });
  box.append(h('span', 'n', String(f.n)), line, h('span', 'd', String(f.d)));
  if (canDraw()) ink(line, new Pen(material().pen, seed).line(2, 4, 38, 4.4, { passes: 1, w: 1.1 }), { color: 'currentColor' }).forEach(p => p.setAttribute('vector-effect', 'non-scaling-stroke'));
  return box;
}
/** torta divisa in d spicchi uguali, n campiti dall'alto in senso orario */
function pie(f, seed, trace) {
  const s = el('svg', { class: 'frp-pie', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
  if (!canDraw()) return s;
  const m = material(), pen = new Pen(m.pen, seed), c = 50, r = 44, a = k => -Math.PI / 2 + k * 2 * Math.PI / f.d;
  const pts = [[c, c]];
  for (let k = 0, steps = Math.max(8, f.n * 10); k <= steps; k++) { const t = a(f.n * k / steps); pts.push([c + Math.cos(t) * (r - 1.5), c + Math.sin(t) * (r - 1.5)]); }
  areaFill(s, pts, 'var(--a)', m, seed + 'f', { scale: 0.7, trace: trace ? { dur: 0.4 } : undefined });
  for (let k = 0; k < f.d; k++) ink(s, pen.line(c, c, c + Math.cos(a(k)) * (r - 4), c + Math.sin(a(k)) * (r - 4), { passes: 1, w: 0.75, j: 0.5 }), { opacity: 0.8 });
  ink(s, pen.circle(c, c, r, r, { w: 1.15 }), { trace: trace ? { dur: 0.45 } : undefined });
  return s;
}
/** barra divisa in d parti uguali, le prime n campite */
function bar(f, seed, trace) {
  const s = el('svg', { class: 'frp-bar', viewBox: '0 0 200 40', 'aria-hidden': 'true' });
  if (!canDraw()) return s;
  const m = material(), pen = new Pen(m.pen, seed), x0 = 3, x1 = 197, y0 = 5, y1 = 35, w = (x1 - x0) / f.d, xf = x0 + w * f.n;
  // contorno fitto: l'acquerello segue i bordi invece di arrotondare il rettangolo
  const top = [], bot = [], steps = Math.max(2, Math.round((xf - x0) / 8));
  for (let k = 0; k <= steps; k++) { const x = x0 + 1.5 + (xf - 2.5 - x0) * k / steps; top.push([x, y0 + 1.5]); bot.unshift([x, y1 - 1.5]); }
  areaFill(s, [...top, [xf - 1, (y0 + y1) / 2], ...bot, [x0 + 1.5, (y0 + y1) / 2]], 'var(--a)', m, seed + 'f', { scale: 0.75, trace: trace ? { dur: 0.4 } : undefined });
  for (let k = 1; k < f.d; k++) ink(s, pen.line(x0 + k * w, y0, x0 + k * w, y1, { passes: 1, w: 0.75, j: 0.4 }), { opacity: 0.8 });
  ink(s, pen.rect(x0, y0, x1 - x0, y1 - y0, { w: 1.1, passes: 1 }), { trace: trace ? { dur: 0.45 } : undefined });
  return s;
}

function create(container, ctx) {
  css('frazioni', STYLE);
  const puzzle = generatePuzzle(ctx.seed, ctx.difficulty);
  const hard = ['hard','expert'].includes(ctx.difficulty);
  let index = 0, moves = 0, errors = 0, finished = false;
  const undo = [];
  const p = paper(container, { cls: 'frp', category: 'numeri', aspect: 2, note: hard ? 'Trova la frazione equivalente all’obiettivo, anche se numeratore e denominatore sono diversi.' : 'Trova la figura con la stessa quantità colorata dell’obiettivo, anche se è divisa in un numero diverso di parti.' });
  const head = h('div', 'frp-head'), counter = h('span', 'frp-round'), ticks = h('span', 'frp-ticks', null, { 'aria-hidden': 'true' });
  const tickEls = puzzle.rounds.map(() => { const t = h('i'); ticks.append(t); return t; });
  head.append(counter, ticks); placeBefore(p.board, head);
  const target = h('div', 'frp-target', null, { role: 'img' });
  p.board.append(target);
  const choices = h('div', 'frp-choices', null, { role: 'group', 'aria-label': hard ? 'Frazioni da confrontare' : 'Figure da confrontare' });
  p.tools.append(choices);

  const kindOf = i => hard ? 'abstract' : i % 2 ? 'bar' : 'pie';
  function crossOut(button) {
    if (!canDraw()) return;
    const w = button.offsetWidth || 80, hh = button.offsetHeight || 60;
    const s = el('svg', { class: 'frp-x', viewBox: `0 0 ${w} ${hh}`, 'aria-hidden': 'true' });
    button.append(s);
    const pen = new Pen(material().pen, 'frx' + index + button.dataset.index), k = Math.min(w, hh) * 0.3;
    ink(s, [...pen.line(w / 2 - k * 1.1, hh / 2 - k, w / 2 + k * 1.1, hh / 2 + k, { passes: 1, w: 1.4 }), ...pen.line(w / 2 + k * 1.1, hh / 2 - k, w / 2 - k * 1.1, hh / 2 + k, { passes: 1, w: 1.4 })], { color: 'var(--red)', trace: { dur: 0.25 } });
  }
  function choose(button, i) {
    if (finished || button.disabled) return;
    moves++;
    if (!isRoundSolved(puzzle.rounds[index], i)) {
      errors++; ctx.feedback?.('wrong');
      button.disabled = true; button.classList.add('wrong');
      button.setAttribute('aria-label', button.getAttribute?.('aria-label') + ': quantità diversa');
      crossOut(button);
      p.say('Questa frazione rappresenta una quantità diversa.', true);
      return;
    }
    if (++index === puzzle.rounds.length) {
      finished = true;
      choices.querySelectorAll('.frp-choice').forEach(b => { b.disabled = true; });
      tickEls.forEach(t => t.className = 'done');
      tickOk(button);
      p.say('Perfetto! Tutte le quantità trovate.');
      ctx.complete({ moves, errors });
      return;
    }
    ctx.feedback?.('correct');
    render();
    p.say('Esatto! Cerca la prossima quantità.');
    choices.querySelectorAll('.frp-choice')[0]?.focus?.({ preventScroll: true });
  }
  ctx.setHint?.(()=>{if(finished)return false;const r=puzzle.rounds[index],f=r.choices[r.solution];p.say(`Cerca la frazione equivalente ${f.n}/${f.d}.`);return true;});
  function render() {
    const round = puzzle.rounds[index], kind = kindOf(index), t = round.target;
    counter.textContent = `quantità ${index + 1} di ${puzzle.rounds.length}`;
    tickEls.forEach((e, i) => e.className = i < index ? 'done' : i === index ? 'now' : '');
    const aspect = kind === 'bar' ? 3.4 : 2;
    p.setAspect(aspect); target.style.setProperty('--fa', String(aspect));
    target.className = 'frp-target ' + kind;
    target.replaceChildren(h('span', 'frp-tag', 'obiettivo'));
    if (kind === 'pie') target.append(pie(t, 'frt' + ctx.seed + '-' + index, true));
    if (kind === 'bar') target.append(bar(t, 'frt' + ctx.seed + '-' + index, true));
    target.append(fracLabel(t, 'frl' + index));
    if (kind === 'abstract') target.append(h('span', 'frp-eq', '= ?'));
    target.setAttribute('aria-label', hard ? `Obiettivo: frazione ${t.n} su ${t.d}` : `Obiettivo: ${t.n} parti colorate su ${t.d}`);
    choices.className = 'frp-choices ' + kind;
    choices.style.setProperty('--n', String(round.choices.length));
    choices.replaceChildren();
    const btns = round.choices.map((f, i) => {
      const b = h('button', 'frp-choice', null, { type: 'button', 'aria-label': hard ? `Frazione ${f.n} su ${f.d}` : `${f.n} parti colorate su ${f.d}` });
      b.dataset.index = String(i);
      if (kind === 'pie') b.append(pie(f, 'frc' + index + '-' + i));
      if (kind === 'bar') b.append(bar(f, 'frc' + index + '-' + i));
      b.append(fracLabel(f, 'frcl' + index + '-' + i));
      b.addEventListener('click', () => choose(b, i));
      choices.append(b);
      return b;
    });
    if (kind !== 'bar') undo.push(later(() => btns.forEach((b, i) => boxButton(b, 'frk' + index + '-' + i))));
  }
  render();
  return () => { undo.forEach(f => f()); p.destroy(); };
}

export const game = {
  id:'frazioni',title:'Frazioni',subtitle:'Quantità a colpo d’occhio',
  description:'Riconosci le quantità equivalenti confrontando barre colorate.',
  icon:'½',accent:'#a6a6d9',category:'numeri',create
};
