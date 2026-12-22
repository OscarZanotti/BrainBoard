import { paper, boxButton, later, css, h, el, ink, Pen, canDraw, material } from '../ui/kit.js';
import { areaFill } from '../ui/materials.js';
/* Serie — find the missing element in a short, clearly stated pattern. */
function rng(seed) {
  let n = (Number(seed) >>> 0) ^ 0xac4c4311;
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
    [values[i], values[j]]=[values[j], values[i]];
  }
  return values;
}
const range = (n, fn) => Array.from({length:n}, (_, i) => fn(i));

export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const random = rng(seed);
  const integer = (low, high) => low + Math.floor(random() * (high - low + 1));
  const easy=['beginner','easy'].includes(difficulty), hard=['hard','expert'].includes(difficulty);
  const types = difficulty==='beginner'?['increase','decrease']:difficulty==='expert'?['stairs','alternate','double','fibonacci','multiplyadd','interleave','triangular','multiplyadd','interleave']:easy ? ['increase','decrease','increase'] : hard
    ? ['stairs','alternate','double','fibonacci','multiplyadd','interleave','triangular']
    : ['increase', 'decrease', 'alternate', 'double', 'stairs'];
  const rounds = types.map((type, ordinal) => {
    let full, hint;
    if (type === 'increase') {
      const start = integer(1, 9), step = integer(2, 7);
      full = range(5, i => start + i * step);
      hint = 'Il passo è sempre lo stesso: i numeri crescono.';
    } else if (type === 'decrease') {
      const end = integer(2, 9), step = integer(2, 6);
      full = range(5, i => end + (4-i) * step);
      hint = 'I numeri diminuiscono sempre della stessa quantità.';
    } else if (type === 'alternate') {
      const start = integer(1, 5), stepA = integer(2, 5), stepB = stepA + integer(1, 3);
      full = [start];
      while (full.length < 6) full.push(full.at(-1) + (full.length % 2 ? stepA : stepB));
      hint = 'Si alternano due passi diversi.';
    } else if (type === 'double') {
      const start = integer(1, 5), factor = hard ? integer(2,3) : 2;
      full = range(5, i => start * factor ** i);
      hint = 'Ogni numero si ottiene moltiplicando per lo stesso fattore.';
    } else if (type === 'fibonacci') {
      full=[integer(1,5),integer(6,10)];
      while(full.length<6)full.push(full.at(-1)+full.at(-2));
      hint='Ogni termine dipende dai precedenti.';
    } else if(type==='multiplyadd') {
      const offset=integer(1,4),factor=2;
      full=[integer(1,4)];
      while(full.length<6) full.push(full.at(-1)*factor+offset);
      hint='Si ripetono due operazioni.';
    } else if(type==='interleave') {
      const a=integer(1,5),b=integer(30,40),stepA=integer(2,4),stepB=integer(2,5);
      full=range(6,i=>i%2 ? b-Math.floor(i/2)*stepB : a+Math.floor(i/2)*stepA);
      hint='Considera separatamente le posizioni pari e dispari.';
    } else if(type==='triangular') {
      const start=integer(1,9),step=integer(2,4);
      full=range(6,i=>start+step*i*(i+1)/2);
      hint='La differenza tra termini consecutivi non è costante.';
    } else {
      const start = integer(1, 9), step = integer(1, 4);
      full = range(6, i => start + i*step + (i*(i-1))/2);
      hint = 'Il passo aumenta di uno ogni volta.';
    }
    // Hide an interior number only after the simple opening rounds.
    const missingIndex = easy ? full.length-1 : hard ? integer(2,full.length-1) : ordinal < 2 ? full.length - 1 : integer(2, full.length - 1);
    const answer = full[missingIndex];
    const sequence = full.map((value, i) => i === missingIndex ? null : value);
    const offsets = shuffle([-5,-4,-3,-2,-1,1,2,3,4,5], random);
    const distractors = offsets.map(o => answer+o).filter(n => n > 0 && !full.includes(n)).slice(0,easy?2:hard?4:3);
    return {sequence, missingIndex, answer, hint:hard&&['stairs','alternate','double'].includes(type)?'Osserva come cambiano le differenze o i rapporti.':hint, type, choices:shuffle([answer,...distractors],random)};
  });
  return {rounds};
}

export function isRoundSolved(round, choice) {
  return typeof choice === 'number' && round.choices.includes(choice) && choice === round.answer;
}
export function isSolved(puzzle, choices) {
  return Array.isArray(choices) && choices.length === puzzle.rounds.length
    && puzzle.rounds.every((round, i) => isRoundSolved(round, choices[i]));
}


// Interfaccia a matita del quaderno. La logica sopra (generatore, validatori) è invariata.
const STYLE = `
.srp .srp-head{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0 4px;font:calc(17px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.srp .srp-ticks{display:flex;gap:7px;min-height:16px;align-items:center}
.srp .srp-ticks i{display:block;width:4px;height:16px;border-radius:2px;background:var(--faint);transform:rotate(6deg)}
.srp .srp-ticks i.done{background:var(--ai)}
.srp .srp-ticks i.now{background:var(--ink)}
.srp .srp-line{position:relative;width:min(100cqw,100cqh*var(--aspect));aspect-ratio:var(--aspect)}
.srp .srp-line svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.srp .srp-nums{position:absolute;left:0;right:0;top:32%;height:44%;display:grid;grid-template-columns:repeat(var(--len),minmax(0,1fr));align-items:center;justify-items:center}
.srp .srp-num{font:var(--num-w) calc(min(100cqw/var(--len)*.36,28cqh)*var(--num-k))/1 var(--f-num);color:var(--ink);white-space:nowrap;transform:rotate(var(--rot,0deg))}
.srp .srp-num.missing{color:var(--ai);font-size:calc(min(100cqw/var(--len)*.46,34cqh)*var(--num-k));font-weight:700;paint-order:stroke fill;-webkit-text-stroke:.16em var(--paper)}
.srp .srp-hint{margin:0 0 8px;text-align:center;font:calc(17px*var(--note-k))/1.2 var(--f-note);color:var(--ink-soft);text-wrap:balance}
.srp .srp-hint b{font-weight:inherit;color:var(--ai);text-decoration:underline 1.5px;text-underline-offset:3px}
.srp .keys{--k:var(--srk);gap:8px}
.srp .srp-choice{min-height:56px}
.srp .srp-choice.right:disabled{opacity:1;color:var(--ai)}
.srp .srp-choice.wrong:disabled{opacity:.75;color:var(--ink-soft)}
.srp .srp-x{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
`;

/** segno di spunta a matita sulla risposta giusta (solo a fine partita: altrimenti si passa subito al turno dopo) */
function tickOk(button) {
  button.classList.add('right');
  if (!canDraw()) return;
  const w = button.offsetWidth || 60, hh = button.offsetHeight || 56;
  const s = el('svg', { class: 'srp-x', viewBox: `0 0 ${w} ${hh}`, 'aria-hidden': 'true' });
  button.append(s);
  ink(s, new Pen(material().pen, 'ok' + w).check(w - 24, hh - 24, 16), { color: 'var(--ai)', trace: { dur: 0.3 } });
}

function placeBefore(ref, node) { if (ref.before) ref.before(node); else ref.parentNode?.insertBefore?.(node, ref); }
const ASPECT = 3, VW = 300, VH = VW / ASPECT;

function create(container, ctx) {
  css('serie', STYLE);
  const puzzle = generatePuzzle(ctx.seed, ctx.difficulty);
  let index = 0, moves = 0, errors = 0, finished = false;
  const undo = [];
  const p = paper(container, { cls: 'srp', category: 'numeri', aspect: ASPECT, note: 'Osserva il ritmo dei numeri e scegli quello che manca al posto del punto interrogativo.' });
  const head = h('div', 'srp-head'), counter = h('span', 'srp-round'), ticks = h('span', 'srp-ticks', null, { 'aria-hidden': 'true' });
  const tickEls = puzzle.rounds.map(() => { const t = h('i'); ticks.append(t); return t; });
  head.append(counter, ticks); placeBefore(p.board, head);

  const line = h('div', 'srp-line', null, { role: 'group', 'aria-label': 'Sequenza da completare' });
  line.style.setProperty('--aspect', String(ASPECT));
  const svg = el('svg', { viewBox: `0 0 ${VW} ${VH.toFixed(1)}`, 'aria-hidden': 'true' });
  const nums = h('div', 'srp-nums');
  line.append(svg, nums); p.board.append(line);

  const hint = h('p', 'srp-hint');
  const choices = h('div', 'keys srp-choices', null, { role: 'group', 'aria-label': 'Scegli la risposta' });
  p.tools.append(hint, choices);

  function drawLine(round) {
    if (!canDraw()) return;
    svg.replaceChildren();
    const m = material(), pen = new Pen(m.pen, 'serie' + ctx.seed + '-' + index), len = round.sequence.length, w = VW / len;
    const cx = i => (i + 0.5) * w, yNum = VH * 0.54, yBase = VH * 0.9;
    // la riga del quaderno con una tacca sotto ogni numero
    ink(svg, pen.line(4, yBase, VW - 4, yBase + pen.rand(-1, 1), { w: 1, passes: 1 }), { opacity: 0.55 });
    for (let i = 0; i < len; i++) ink(svg, pen.line(cx(i), yBase - 4, cx(i), yBase + 4, { w: 0.9, passes: 1 }), { opacity: 0.55 });
    // i salti da un numero al successivo
    for (let i = 0; i + 1 < len; i++) {
      const x1 = cx(i) + w * 0.12, x2 = cx(i + 1) - w * 0.12, y = VH * 0.24;
      ink(svg, pen.arrow(x1, y, x2, y, { bend: -0.32, head: 5, w: 0.85 }), { color: 'var(--ink-soft)', opacity: 0.7, trace: { delay: 0.1 + i * 0.08, dur: 0.3 } });
    }
    // la casella vuota: riquadro a mano con campitura leggera
    const i = round.missingIndex, bw = Math.min(w * 0.86, 46), bh = VH * 0.44, x = cx(i) - bw / 2, y = yNum - bh / 2;
    areaFill(svg, [[x + 3, y + 3], [x + bw - 3, y + 3], [x + bw - 3, y + bh - 3], [x + 3, y + bh - 3]], 'var(--a)', m, 'srfill' + index, { scale: 0.8 });
    ink(svg, pen.rect(x, y, bw, bh, { passes: 1, w: 1.1 }), { color: 'var(--ai)', trace: { dur: 0.4 } });
  }
  function crossOut(button) {
    if (!canDraw()) return;
    const w = button.offsetWidth || 60, hh = button.offsetHeight || 56;
    const s = el('svg', { class: 'srp-x', viewBox: `0 0 ${w} ${hh}`, 'aria-hidden': 'true' });
    button.append(s);
    const pen = new Pen(material().pen, 'srx' + button.dataset.answer);
    ink(s, pen.cross(w / 2, hh / 2, Math.min(w, hh) * 0.28, { w: 1.3 }), { color: 'var(--red)', trace: { dur: 0.25 } });
  }

  function choose(button, value) {
    if (finished || button.disabled) return;
    moves++;
    if (!isRoundSolved(puzzle.rounds[index], value)) {
      errors++; ctx.feedback?.('wrong');
      button.classList.add('wrong'); button.disabled = true;
      button.setAttribute('aria-label', `Risposta ${value}: sbagliata`);
      crossOut(button);
      p.say('Non segue la regola. Riprova!', true);
      return;
    }
    if (++index === puzzle.rounds.length) {
      finished = true;
      choices.querySelectorAll('.srp-choice').forEach(b => { b.disabled = true; });
      tickEls.forEach(t => t.className = 'done');
      tickOk(button);
      const n = nums.querySelectorAll('.missing')[0];
      if (n) { n.textContent = String(value); n.setAttribute('aria-label', String(value)); }
      p.say('Tutte le serie completate!');
      ctx.complete({ moves, errors });
      return;
    }
    ctx.feedback?.('correct');
    render();
    p.say('Corretto! Ecco la prossima serie.');
    choices.querySelectorAll('.srp-choice')[0]?.focus?.({ preventScroll: true });
  }

  ctx.setHint?.(()=>{if(finished)return false;const r=puzzle.rounds[index];p.say(`La regola: ${r.hint} Il valore mancante è ${r.answer}.`);return true;});
  function render() {
    const round = puzzle.rounds[index], len = round.sequence.length;
    counter.textContent = `serie ${index + 1} di ${puzzle.rounds.length}`;
    tickEls.forEach((t, i) => t.className = i < index ? 'done' : i === index ? 'now' : '');
    nums.style.setProperty('--len', String(len));
    nums.replaceChildren();
    round.sequence.forEach((value, i) => {
      const n = h('span', 'srp-num' + (value === null ? ' missing' : ''), value === null ? '?' : String(value));
      n.style.setProperty('--rot', (((i * 37 + index * 11) % 7) - 3) * 0.8 + 'deg');
      n.setAttribute('aria-label', value === null ? `Posizione ${i + 1}, numero mancante` : String(value));
      nums.append(n);
    });
    drawLine(round);
    hint.replaceChildren(h('b', null, 'indizio'), document.createTextNode ? document.createTextNode(': ' + round.hint) : ': ' + round.hint);
    choices.style.setProperty('--srk', String(round.choices.length));
    choices.replaceChildren();
    const btns = round.choices.map(value => {
      const b = h('button', 'key srp-choice', String(value), { type: 'button', 'aria-label': `Risposta ${value}` });
      b.dataset.answer = String(value);
      b.addEventListener('click', () => choose(b, value));
      choices.append(b);
      return b;
    });
    undo.push(later(() => btns.forEach((b, i) => boxButton(b, 'srk' + index + '-' + i))));
  }
  render();
  return () => { undo.forEach(f => f()); p.destroy(); };
}

export const game = {
  id:'serie', title:'Serie', subtitle:'Ritmo e deduzione',
  description:'Scopri la regola e completa le sequenze di numeri.',
  icon:'···', accent:'#72a9c5', category:'numeri', create
};
