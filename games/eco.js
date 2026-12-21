import { paper, gridBoard, pointerCells, wordButton, css, h, ink, raw, Pen, canDraw, material } from '../ui/kit.js';
/*
 * Eco — three small spatial sequences. Memorise ordered positions, hide the
 * sequence and reproduce it. No countdown: the player controls the reveal.
 */
const SIZE = 3;
function rng(seed) {
  let n = (Number(seed) >>> 0) || 0xa53ce018;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function generatePuzzle(seed = 1, difficulty = 'normal') {
  const random = rng(seed);
  const size=['hard','expert'].includes(difficulty)?4:SIZE;
  const lengths=difficulty==='beginner'?[2,2]:difficulty==='easy'?[2,3]:difficulty==='hard'?[5,7,9,10]:difficulty==='expert'?[7,9,11,13]:[3,4,5];
  return lengths.map(length => {
    const positions = Array.from({length: size * size}, (_, i) => i);
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    return positions.slice(0, length);
  });
}

export function isCorrectNext(sequence, prefix, cell) {
  return prefix.length < sequence.length &&
    prefix.every((entry, i) => entry === sequence[i]) &&
    sequence[prefix.length] === cell;
}
export function isSolved(sequence, answer) {
  return answer.length === sequence.length && answer.every((cell, i) => cell === sequence[i]);
}


// Interfaccia a matita del quaderno. La logica sopra (generatore, validatori) è invariata.
const STYLE = `
.ecp .ecp-head{flex:none;display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:0 4px;font:calc(17px*var(--note-k))/1.1 var(--f-note);color:var(--ink-soft)}
.ecp .ecp-phase{font:var(--title-w) calc(20px*var(--title-k))/1 var(--f-title);color:var(--ink);padding:0 4px;background:linear-gradient(transparent 58%,color-mix(in srgb,var(--a) 42%,transparent) 58%,color-mix(in srgb,var(--a) 42%,transparent) 92%,transparent 92%)}
.ecp .ecp-cell{font-size:calc(min(100cqw,100cqh)/var(--cols)*.42*var(--num-k));color:var(--ink)}
.ecp .ecp-cell.found{color:var(--ai)}
.ecp .ecp-cell:disabled{cursor:default}
.ecp .ecp-tools{display:flex;flex-direction:column;align-items:center;gap:6px}
.ecp .ecp-track{display:flex;gap:7px;min-height:18px;align-items:center}
.ecp .ecp-tick{width:4px;height:18px;border-radius:2px;background:var(--faint);transform:rotate(6deg)}
.ecp .ecp-tick:nth-child(5n){transform:rotate(-58deg) translate(-2px,-9px);width:3px;height:30px;margin-left:-14px}
.ecp .ecp-tick.ok{background:var(--ai)}
.ecp .ecp-tick.next{background:var(--ink)}
.ecp .ecp-ctl{font-size:calc(20px*var(--title-k));padding:8px 28px}
.ecp .eco-covered{background:repeating-linear-gradient(45deg,#dce5d113 0 2px,transparent 2px 9px);border:2px dashed var(--a);border-radius:8px;opacity:.7}
.ecp .ecp-ctl[hidden]{display:none}
`;

function placeBefore(ref, node) { if (ref.before) ref.before(node); else ref.parentNode?.insertBefore?.(node, ref); }

function create(container, ctx) {
  css('eco', STYLE);
  const rounds = generatePuzzle(ctx.seed, ctx.difficulty);
  const size = ['hard','expert'].includes(ctx.difficulty) ? 4 : SIZE;
  let round=0,prefix=[],reveal=false,waiting=true,replaying=false,revealTimer=null;
  let moves = 0, errors = 0, wrong = null, done = false;
  const p = paper(container, { cls: 'ecp', category: 'memoria', note: `Gira la carta: hai 4 secondi per memorizzare l’ordine, poi ripetilo. ${rounds.length} sequenze, sempre un po’ più lunghe.` });
  const head = h('div', 'ecp-head'), roundT = h('span', 'ecp-round'), phase = h('span', 'ecp-phase');
  head.append(roundT, phase); placeBefore(p.board, head);
  const sq = h('div', 'ecp-board'); p.board.append(sq);
  const g = gridBoard(sq, size, 'eco' + size, { noLines: true, cellClass: 'ecp-cell', label: 'Griglia di memoria' });
  if (canDraw()) { // caselle disegnate una per una, leggermente storte
    const bp = new Pen(material().pen, 'eco-caselle' + size);
    for (let i = 0; i < size * size; i++) {
      const R = g.rect(i), q = R.s * 0.1;
      ink(g.lines, bp.rect(R.x + q, R.y + q, R.s - 2 * q, R.s - 2 * q, { passes: 1, w: 1.05 }), { opacity: 0.85 });
    }
  }
  const track = h('div', 'ecp-track', null, { 'aria-hidden': 'true' });
  const ctl = wordButton('', 'eco-ctl', { cls: 'ecp-ctl' });
  const tools = h('div', 'ecp-tools'); tools.append(track, ctl); p.tools.append(tools);

  function select(i) {
    if (waiting || reveal || done || prefix.includes(i)) return;
    moves++;
    if (!isCorrectNext(rounds[round], prefix, i)) {
      errors++; ctx.feedback?.('wrong'); wrong = i;
      draw('Non è la prossima casella. Riprova!', true);
      return;
    }
    wrong = null; prefix.push(i);
    if (isSolved(rounds[round], prefix)) {
      if (round === rounds.length - 1) {
        done = true;
        draw('Hai ricordato tutte le sequenze.');
        ctx.complete({ moves, errors });
        return;
      }
      ctx.feedback?.('correct');
      round++; prefix=[]; reveal=false; waiting=true; replaying=false;
      draw('Bene! Tocca per girare la prossima carta.');
      return;
    }
    ctx.feedback?.('correct');
    draw(`Esatto! Ora il ${prefix.length + 1}° numero.`);
  }
  const off = pointerCells(sq, g, { down: select });
  function revealForFour(){
    if(done||reveal)return false;
    waiting=false;reveal=true;wrong=null;draw('Memorizza: 4 secondi!');
    clearTimeout(revealTimer);
    revealTimer=setTimeout(()=>{reveal=false;draw(`Tocca la casella del ${prefix.length+1}° numero.`);},4000);
    return true;
  }
  ctx.setHint?.(()=>waiting?false:revealForFour());
  ctl.addEventListener('click',()=>{if(done||reveal)return;if(waiting)revealForFour();else ctx.useHint?.(revealForFour);});

  function draw(msg, bad = false) {
    const seq = rounds[round], m = material();
    roundT.textContent = `sequenza ${round + 1}/${rounds.length} · ${seq.length} caselle`;
    phase.textContent=done?'fatto':waiting?'carta coperta':reveal?'4 secondi':'ripeti';
    sq.classList.toggle('eco-covered',waiting);
    g.cells.forEach((b, i) => {
      const cue = seq.indexOf(i), found = prefix.indexOf(i), showCue = reveal && cue >= 0, showFound = !reveal && found >= 0, isWrong = !reveal && i === wrong;
      b.textContent = showCue ? String(cue + 1) : showFound ? String(found + 1) : '';
      b.className = 'cell ecp-cell' + (showCue ? ' cue' : '') + (showFound ? ' found' : '') + (isWrong ? ' bad' : '');
      b.disabled = waiting || reveal || done || showFound;
      b.setAttribute('aria-label', `Riga ${Math.floor(i / size) + 1}, colonna ${i % size + 1}${showCue ? ', numero ' + (cue + 1) : showFound ? ', trovata, numero ' + (found + 1) : isWrong ? ', scelta sbagliata' : ', vuota'}`);
      g.mark(i, (mg, pen) => {
        const [x, y] = g.center(i), r = g.c * 0.3;
        if (showCue) raw(mg, pen.scribble(x, y, r, r, { loops: 8 }), { color: 'var(--a)', w: m.fill === 'marker' ? 7 : m.fill === 'wash' ? 3.2 : 1.6, opacity: m.fill === 'hatch' ? 0.55 : 0.45, blend: m.fill === 'marker' ? 'multiply' : undefined, trace: { delay: cue * 0.12, dur: 0.3 } });
        if (showFound) ink(mg, pen.check(x + r * 0.55, y + r * 0.45, r * 0.5), { color: 'var(--ai)' });
        if (isWrong) ink(mg, pen.cross(x, y, r * 0.65), { color: 'var(--red)', scale: 1.3, trace: { dur: 0.25 } });
      });
    });
    track.replaceChildren();
    seq.forEach((_, i) => track.append(h('span', 'ecp-tick' + (i < prefix.length ? ' ok' : !reveal && i === prefix.length ? ' next' : ''))));
    p.say(msg || (waiting?'Tocca «gira la carta» quando sei pronto.':reveal?'Memorizza i numeri.':'Tocca le caselle nell’ordine.'), bad);
    ctl.hidden=done;ctl.disabled=done||reveal||(!waiting&&(ctx.remainingHints?.()??1)===0);
    const t = ctl.querySelector ? ctl.querySelector('.word-t') : null;
    const label=waiting?'gira la carta':reveal?'memorizza…':'rivedi (indizio)';
    if (t) t.textContent = label; else ctl.textContent = label;
    ctl.setAttribute('aria-label',label);
    ctl.ring?.(!done);
  }
  draw();
  return () => { clearTimeout(revealTimer);off();p.destroy(); };
}

export const game = {
  id:'eco', title:'Eco', subtitle:'Ricorda la sequenza', description:'Memorizza sequenze di caselle e ripeti l’ordine.', icon:'◉', accent:'#8865ad', category:'memoria', create
};
