import { paper, gridBoard, pointerCells, wordButton, css, h, el, ink, Pen, canDraw, material } from '../ui/kit.js';
import { areaFill } from '../ui/materials.js';
/* Somma — select a precise number of tiles whose sum matches the target.
   Each seeded round has at least one valid solution; alternative sums are accepted. */
function rng(seed) {
  let n = (Number(seed) >>> 0) ^ 0x7d1f42a9;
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
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const random = rng(seed);
  const easy=['beginner','easy'].includes(difficulty),hard=['hard','expert'].includes(difficulty);
  const rounds = Array.from({length:difficulty==='beginner'?2:easy?3:difficulty==='expert'?8:hard?6:4}, (_, round) => {
    const pool = hard ? Array.from({length:24}, (_,i)=>i+2) : [1,2,3,4,5,6,7,8,9];
    const values = shuffle(pool, random).slice(0, easy ? 6 : hard ? 12 : 8);
    const count = easy ? 2 : hard ? (difficulty==='expert'?4:round < 2 ? 3 : 4) : round < 2 ? 2 : 3;
    const solution = shuffle(values.map((_, i) => i), random).slice(0, count).sort((a, b) => a - b);
    const target = solution.reduce((sum, i) => sum + values[i], 0);
    return {values, count, solution, target};
  });
  return {rounds};
}

export function isRoundSolved(round, selected) {
  if (!Array.isArray(selected) || selected.length !== round.count || new Set(selected).size !== selected.length) return false;
  return selected.every(i => Number.isInteger(i) && i >= 0 && i < round.values.length)
    && selected.reduce((sum, i) => sum + round.values[i], 0) === round.target;
}
export function isSolved(puzzle, selections) {
  return Array.isArray(selections) && selections.length === puzzle.rounds.length
    && puzzle.rounds.every((round, i) => isRoundSolved(round, selections[i]));
}


// Interfaccia a matita del quaderno. La logica sopra (generatore, validatori) è invariata.
const STYLE = `
.smp .smp-head{flex:none;display:flex;justify-content:space-between;align-items:flex-end;gap:10px;padding:0 4px}
.smp .smp-turn{display:flex;flex-direction:column;gap:6px;font:calc(17px*var(--note-k))/1 var(--f-note);color:var(--ink-soft);padding-bottom:4px}
.smp .smp-ticks{display:flex;gap:7px;min-height:16px;align-items:center}
.smp .smp-ticks i{display:block;width:4px;height:16px;border-radius:2px;background:var(--faint);transform:rotate(6deg)}
.smp .smp-ticks i.done{background:var(--ai)}
.smp .smp-ticks i.now{background:var(--ink)}
.smp .smp-goal{display:flex;align-items:baseline;gap:8px;font:calc(17px*var(--note-k))/1 var(--f-note);color:var(--ink-soft)}
.smp .smp-goal b{position:relative;display:inline-block;min-width:1.4em;text-align:center;font:var(--num-w) calc(44px*var(--num-k))/1 var(--f-num);color:var(--ai);padding:0 4px 8px}
.smp .smp-goal svg{position:absolute;left:0;right:0;bottom:0;width:100%;height:12px;overflow:visible;pointer-events:none}
.smp .smp-tile{font-size:calc(min(100cqw/var(--cols),100cqh/var(--rows))*.4*var(--num-k));color:var(--ink)}
.smp .smp-tile[aria-pressed=true]{color:var(--ink);font-weight:700;paint-order:stroke fill;-webkit-text-stroke:.16em var(--paper)}
.smp .smp-tile:disabled{cursor:default}
.smp .smp-tools{display:flex;flex-direction:column;align-items:center;gap:4px}
.smp .smp-eq{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:0 .32em;min-height:1.3em;margin:0;font:var(--num-w) calc(26px*var(--num-k))/1.25 var(--f-num);color:var(--ink)}
.smp .smp-eq .op{color:var(--ink-soft);font-weight:400}
.smp .smp-eq .v{color:var(--ai)}
.smp .smp-eq .blank{display:inline-block;width:1.3em;height:.9em;border-bottom:2px dashed var(--faint)}
.smp .smp-eq .tot.ok{color:var(--ai);text-decoration:underline 2px;text-underline-offset:5px}
.smp .smp-eq.bad .tot,.smp .smp-eq.bad .eqs{color:var(--red)}
.smp .smp-check{padding:8px 30px}
`;

function placeBefore(ref, node) { if (ref.before) ref.before(node); else ref.parentNode?.insertBefore?.(node, ref); }

function create(container, ctx) {
  css('somma', STYLE);
  const puzzle = generatePuzzle(ctx.seed, ctx.difficulty);
  const nTiles = puzzle.rounds[0].values.length, cols = nTiles === 6 ? 3 : 4, rows = nTiles / cols;
  let index = 0, selected = new Set(), moves = 0, errors = 0, finished = false, wrongShown = false;
  const p = paper(container, { cls: 'smp', category: 'numeri', aspect: cols / rows, note: 'Scegli il numero giusto di tessere per raggiungere il totale. Tocca di nuovo per togliere.' });

  // intestazione: turni a tacche e obiettivo scritto grande, sottolineato due volte
  const head = h('div', 'smp-head');
  const turn = h('div', 'smp-turn'), turnT = h('span', 'smp-turn-t'), ticks = h('span', 'smp-ticks', null, { 'aria-hidden': 'true' });
  const tickEls = puzzle.rounds.map(() => { const t = h('i'); ticks.append(t); return t; });
  turn.append(turnT, ticks);
  const goal = h('div', 'smp-goal'), goalN = h('b', 'smp-goal-n');
  goal.append(h('span', null, 'obiettivo'), goalN);
  head.append(turn, goal); placeBefore(p.board, head);

  const sq = h('div', 'smp-board'); p.board.append(sq);
  const g = gridBoard(sq, cols, 'somma' + nTiles, { cols, rows, noLines: true, cellClass: 'smp-tile', label: 'Tessere numeriche' });
  if (canDraw()) {
    const bp = new Pen(material().pen, 'somma-tessere' + nTiles);
    for (let i = 0; i < nTiles; i++) { const R = g.rect(i), q = R.s * 0.09; ink(g.lines, bp.rect(R.x + q, R.y + q, R.s - 2 * q, R.s - 2 * q, { passes: 1, w: 1.05 }), { opacity: 0.85 }); }
  }

  const eq = h('p', 'smp-eq', null, { 'aria-live': 'polite' });
  const check = wordButton('verifica', 'somma-check', { cls: 'smp-check' });
  check.setAttribute('aria-label', 'Verifica la somma');
  const tools = h('div', 'smp-tools'); tools.append(eq, check); p.tools.append(tools);

  function underline() {
    if (!canDraw()) return;
    goalN.querySelector('svg')?.remove();
    const s = el('svg', { viewBox: '0 0 100 12', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    goalN.append(s);
    const pen = new Pen(material().pen, 'somma-goal' + index);
    ink(s, pen.line(4, 4, 96, 3, { passes: 1, w: 1.3 }), { color: 'var(--ai)', trace: { dur: 0.3 } });
    ink(s, pen.line(10, 9, 92, 9.5, { passes: 1, w: 1.1 }), { color: 'var(--ai)', trace: { delay: 0.25, dur: 0.3 } });
  }

  function update() {
    const round = puzzle.rounds[index];
    const sel = [...selected], total = sel.reduce((a, i) => a + round.values[i], 0), full = sel.length === round.count;
    eq.replaceChildren();
    for (let k = 0; k < round.count; k++) {
      if (k) eq.append(h('span', 'op', '+'));
      eq.append(k < sel.length ? h('span', 'v', String(round.values[sel[k]])) : h('span', 'blank'));
    }
    const ok = finished;
    eq.append(h('span', 'op eqs', wrongShown ? '≠' : '='), h('span', 'tot' + (ok ? ' ok' : ''), String(finished?total:'?')));
    eq.classList.toggle('bad', wrongShown);
    eq.setAttribute('aria-label', `${sel.length} tessere su ${round.count}, obiettivo ${round.target}`);
    g.cells.forEach((b, i) => {
      const on = selected.has(i);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', `Tessera ${round.values[i]}${on ? ', scelta' : ''}`);
    });
    check.disabled = finished || !full || (ctx.remainingChecks?.()??1)===0;
    if (!check.disabled) check.ring?.(); // il cerchio va ridisegnato quando torna attivo
  }
  function paint(i) {
    g.mark(i, (mg, pen) => {
      if (!selected.has(i)) return;
      const R = g.rect(i), q = R.s * 0.17;
      areaFill(mg, [[R.x + q, R.y + q], [R.x + R.s - q, R.y + q], [R.x + R.s - q, R.y + R.s - q], [R.x + q, R.y + R.s - q]], 'var(--a)', material(), 'sm' + index + '-' + i, { trace: { dur: 0.3 } });
    });
  }
  function newRound() {
    const round = puzzle.rounds[index];
    selected.clear(); wrongShown = false;
    goalN.textContent = String(round.target); underline();
    turnT.textContent = `turno ${index + 1} di ${puzzle.rounds.length}`;
    tickEls.forEach((t, i) => t.className = i < index ? 'done' : i === index ? 'now' : '');
    g.cells.forEach((b, i) => { b.textContent = String(round.values[i]); paint(i); });
    update();
  }
  // tocco: aggiunge o toglie; trascinando il dito si continua nello stesso senso
  let dragAdd = true,blockStroke=false;
  function toggle(i, force) {
    if (finished||blockStroke) return false;
    const round = puzzle.rounds[index], on = selected.has(i);
    if (force !== undefined && force === on) return false;
    if (on) selected.delete(i);
    else if (selected.size < round.count) selected.add(i);
    else { p.say('Hai già scelto ' + round.count + ' tessere: togline una prima di sceglierne un’altra.'); return false; }
    moves++;wrongShown = false; p.say('');
    paint(i); update();
    if(isRoundSolved(round,[...selected])){blockStroke=true;advance();}
    return true;
  }
  const off = pointerCells(sq, g, {
    down: i => { blockStroke=false;dragAdd = !selected.has(i); toggle(i); },
    move: i => toggle(i, dragAdd),up:()=>{blockStroke=false;},
  });
  function closest(round){
    let best=0;
    function visit(start,chosen,total,overlap){
      if(chosen===round.count){if(total===round.target)best=Math.max(best,overlap);return;}
      if(total>=round.target)return;
      for(let j=start;j<round.values.length;j++)visit(j+1,chosen+1,total+round.values[j],overlap+(selected.has(j)?1:0));
    }
    visit(0,0,0,0);return best;
  }
  check.addEventListener('click',()=>{
    if(finished||check.disabled||ctx.verify?.()===false)return;
    moves++;errors++;ctx.feedback?.('wrong');wrongShown=true;update();
    const round=puzzle.rounds[index];p.say(`${closest(round)} di ${round.count} tessere compatibili con una soluzione. ${ctx.remainingChecks?.()??0} verifiche rimaste.`,true);
  });
  function advance(){
    if (++index === puzzle.rounds.length) {
      finished = true; index--;
      g.cells.forEach(b => { b.disabled = true; });
      update(); check.disabled = true;
      tickEls.forEach(t => t.className = 'done');
      p.say('Tutti i totali raggiunti!');
      ctx.complete({ moves, errors });
      return;
    }
    ctx.feedback?.('correct');
    newRound();
    p.say('Esatto! Nuovo obiettivo.');
  }
  ctx.setHint?.(()=>{if(finished)return false;const r=puzzle.rounds[index],i=r.solution.find(i=>!selected.has(i));if(i===undefined)return false;p.say(`Una soluzione usa la tessera ${r.values[i]}.`);return true;});
  newRound();
  return () => { off(); p.destroy(); };
}

export const game = {
  id: 'somma', title: 'Somma', subtitle: 'Tessere numeriche',
  description: 'Scegli le tessere giuste e raggiungi il totale indicato.',
  icon: '∑', accent: '#e8b65b', category: 'numeri', create
};
