import { paper, gridBoard, pointerCells, wordButton, css, h, el, ink, raw, Pen, canDraw, material } from '../ui/kit.js';
// Sentiero — a small original waypoint maze. No external dependencies.
const N = 5;
const routes = [
  [0, 1, 6, 7, 12, 11, 16, 17, 18, 23, 24],
  [0, 5, 10, 11, 6, 7, 8, 13, 18, 19, 24],
  [0, 1, 2, 7, 12, 17, 16, 21, 22, 23, 24],
  [0, 5, 6, 11, 12, 13, 8, 9, 14, 19, 24],
  [0, 1, 6, 11, 10, 15, 20, 21, 16, 17, 22, 23, 24],
];

const adjacent = (a, b, N=5) =>
  Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs(a % N - b % N) === 1;

function seededRandom(seed) {
  let s = (Number(seed) >>> 0) || 0xa21525d1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPuzzle(seed,difficulty="normal") {
  const N=difficulty==="beginner"?4:difficulty==="expert"?7:difficulty==="hard"?6:5;
  const bank=difficulty==="beginner"?[[0,1,5,6,7,11,10,14,15]]:difficulty==="expert"?[[0,1,2,3,4,5,6,13,12,11,10,9,16,17,18,19,20,27,26,25,24,23,22,29,30,31,32,33,34,41,40,39,38,37,44,45,46,47,48]]:difficulty==="hard"?[
    [0,1,2,8,7,6,12,13,14,15,9,10,16,22,21,20,19,25,24,30,31,32,33,27,28,34,35],
    [0,6,12,18,19,13,7,8,14,20,26,25,24,30,31,32,33,27,21,15,9,3,4,10,16,22,28,34,35]
  ]:routes;
  const random = seededRandom(seed);
  const route = bank[Math.floor(random() * bank.length)].slice();
  const turn = Math.floor(random() * 4);
  const mirror = random() < 0.5;
  const transform = (i) => {
    let r = Math.floor(i / N), c = i % N;
    if (mirror) c = N - 1 - c;
    for (let k = 0; k < turn; k++) [r, c] = [c, N - 1 - r];
    return r * N + c;
  };
  const solution = route.map(transform);
  if (random() < 0.5) solution.reverse();
  const checkpoints = (difficulty==="expert"?[.2,.43,.65,.83]:difficulty==="hard"?[.15,.30,.48,.65,.82]:difficulty==="beginner"?[.25,.5,.75]:difficulty==="easy"?[.2,.4,.6,.8]:[0.23, 0.49, 0.74]).map(p => solution[Math.round(p * (solution.length - 1))]);
  const available = Array.from({length: N * N}, (_, i) => i).filter(i => !solution.includes(i));
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }
  return {size: N, start: solution[0], finish: solution.at(-1), checkpoints, blocked: available, solution};
}

// Pure route validation; useful for deterministic QA and future server validation.
export function isSolved(puzzle, path) {
  const N=puzzle.size;
  return path.length === N*N-puzzle.blocked.length && path[0] === puzzle.start && path.at(-1) === puzzle.finish &&
    path.every((i, j) => Number.isInteger(i) && i >= 0 && i < N*N && !puzzle.blocked.includes(i) && (!j || adjacent(path[j-1], i,N))) &&
    new Set(path).size === path.length &&
    puzzle.checkpoints.every((i, j) => path.includes(i) && (!j || path.indexOf(puzzle.checkpoints[j-1]) < path.indexOf(i)));
}


// Interfaccia a matita del quaderno. La logica sopra (percorsi, generatore, validazione) è invariata.

const STYLE = `
.spp .sp-cell{font-size:calc(min(100cqw,100cqh)/var(--cols)*.4*var(--num-k));color:var(--ink)}
.spp .sp-cell.got{color:var(--ai);opacity:.55}
.spp .sp-cell:disabled{cursor:default}
.spp .sp-tools{display:flex;flex-direction:column;align-items:center;gap:2px}
.spp .sp-chain{display:flex;justify-content:center;align-items:center;gap:2px;min-height:26px;font:var(--num-w) calc(19px*var(--num-k))/1 var(--f-num);color:var(--ink-soft)}
.spp .sp-chain .sp-arrow{font:calc(15px*var(--note-k))/1 var(--f-note);opacity:.6;padding:0 1px}
.spp .sp-node{min-width:22px;padding:2px 3px;text-align:center}
.spp .sp-node.sp-done{color:var(--ai);text-decoration:line-through 2px;text-decoration-color:color-mix(in srgb,var(--ai) 70%,transparent)}
.spp .sp-node.sp-next{color:var(--ink);box-shadow:inset 0 -4px 0 color-mix(in srgb,var(--a) 55%,transparent)}
.spp .sp-flag{display:inline-block;width:.9em;height:1em;vertical-align:-.1em}
`;

const adj = (a, b, N) => Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs(a % N - b % N) === 1;

/** bandierina a mano (traguardo) */
function flag(g, pen, x, y, s, color) {
  ink(g, pen.line(x - s * .55, y + s * 1.15, x - s * .55, y - s * 1.15, { passes: 1, w: 1.2 }));
  const sail = [[x - s * .55, y - s * 1.12], [x + s * 1.05, y - s * .72], [x - s * .55, y - s * .3]];
  ink(g, pen.curve([[x - s * .55, y - s * 1.12], [x + s * .25, y - s * 1], [x + s * 1.05, y - s * .72], [x + s * .2, y - s * .45], [x - s * .55, y - s * .3]], { passes: 1, per: 4 }));
  raw(g, pen.hatch(sail, { gap: 2.4, zigzag: true, inset: .3 }), { color, w: 0.9 });
}

export const game = {
  id:'sentiero',
  title:'Sentiero',
  subtitle:'Trova la strada, un passo alla volta',
  description:'Attraversa il reticolo raccogliendo i segnali in ordine, senza tornare sulle caselle già visitate.',
  icon:'➜',
  accent:'#087e76',
  create(container, ctx) {
    css('sentiero', STYLE);
    const P = createPuzzle(ctx.seed, ctx.difficulty);
    const N = P.size, steps = P.checkpoints.length, m = material();
    let path = [P.start], moves = 0, errors = 0, done = false, wrong = null;
    const p = paper(container, { cls: 'spp', category: 'visuale',
      note: `Parti dal pallino, passa dai segnali ${Array.from({ length: steps }, (_, i) => i + 1).join(', ')} in ordine, attraversa tutte le caselle libere e arriva alla bandierina. Trascina il dito o tocca una casella alla volta.` });
    const sq = h('div', 'sp-board'); p.board.append(sq);
    const g = gridBoard(sq, N, 'sentiero' + N, { cellClass: 'sp-cell', label: 'Griglia del Sentiero' });
    const draw = canDraw();
    // strati: sotto (evidenziatore), fissi (segnali, partenza, traguardo), percorso, testa e suggerimenti
    let under, fixed, trail, live;
    if (draw) {
      under = el('g'); g.svg.insertBefore(under, g.lines);
      fixed = el('g'); g.svg.insertBefore(fixed, g.marks);
      trail = el('g'); g.svg.insertBefore(trail, g.over);
      live = el('g', {}, g.svg);
      const fp = new Pen(m.pen, 'sentiero-fissi');
      P.blocked.forEach(i => g.mark(i, (mg, pen) => {
        const R = g.rect(i), q = R.s * .14, poly = [[R.x + q, R.y + q], [R.x + R.s - q, R.y + q], [R.x + R.s - q, R.y + R.s - q], [R.x + q, R.y + R.s - q]];
        raw(mg, pen.hatch(poly, { angle: 45, gap: 4, zigzag: true }), { w: 1, opacity: 0.78 });
        raw(mg, pen.hatch(poly, { angle: -45, gap: 6 }), { w: 0.8, opacity: 0.5 });
      }));
      P.checkpoints.forEach(i => { const [x, y] = g.center(i); ink(fixed, fp.circle(x, y, g.c * 0.33, g.c * 0.31, { passes: 1 }), { opacity: 0.85 }); });
      { const [x, y] = g.center(P.finish); flag(fixed, fp, x, y, g.c * 0.26, 'var(--ai)'); }
      { const [x, y] = g.center(P.start); raw(fixed, fp.scribble(x, y, g.c * 0.11, g.c * 0.11, { loops: 4 }), { w: 1.6, color: 'var(--ai)' }); ink(fixed, fp.circle(x, y, g.c * .2, g.c * .2, { passes: 1 }), { color: 'var(--ai)' }); }
    }

    const tools = h('div', 'sp-tools');
    const chain = h('div', 'sp-chain', null, { 'aria-label': 'Sequenza degli obiettivi' });
    const row = h('div', 'row-words');
    const undoB = wordButton('indietro', 'sun', { cls: 'sp-undo' }), resetB = wordButton('ricomincia', 'sre', { cls: 'sp-restart' });
    undoB.setAttribute('aria-label', 'Indietro di un passo'); resetB.setAttribute('aria-label', 'Ricomincia il percorso');
    row.append(undoB, resetB); tools.append(chain, row); p.tools.append(tools);

    const next = () => P.checkpoints.findIndex(i => !path.includes(i));
    let drawnSegs = 0;
    function drawTrail() {
      if (!draw) return;
      if (path.length - 1 < drawnSegs) { [...trail.children].forEach(s => { if (+s.dataset.seg > path.length - 1) s.remove(); }); drawnSegs = path.length - 1; }
      for (let i = drawnSegs + 1; i < path.length; i++) {
        const [x1, y1] = g.center(path[i - 1]), [x2, y2] = g.center(path[i]);
        const sg = el('g', { 'data-seg': i }, trail);
        ink(sg, new Pen(m.pen, 'seg' + path[i - 1] + '-' + path[i]).line(x1, y1, x2, y2, { w: 2.2, j: 1.4 }), { color: 'var(--ai)', trace: { dur: 0.18, stagger: 0.05 } });
      }
      drawnSegs = path.length - 1;
      // evidenziatore/acquerello: un'unica passata sotto tutto il percorso, niente macchie alle giunture
      under.replaceChildren();
      if (m.fill !== 'hatch' && path.length > 1) raw(under, 'M' + path.map(i => g.center(i).map(v => v.toFixed(1)).join(' ')).join('L'),
        { color: 'var(--a)', w: g.c * (m.fill === 'marker' ? 0.42 : 0.3), opacity: m.fill === 'marker' ? 0.5 : 0.32, cap: m.fill === 'marker' ? 'butt' : 'round', blend: m.fill === 'marker' ? 'multiply' : undefined });
    }
    function render(msg, bad = false) {
      drawTrail();
      const cur = path.at(-1), nx = next();
      let lp;
      if (draw) {
        live.replaceChildren();
        const [cx, cy] = g.center(cur); lp = new Pen(m.pen, 'testa' + cur);
        if (!done) ink(live, lp.circle(cx, cy, g.c * 0.2, g.c * 0.2, { passes: 1, w: 1.5 }), { color: 'var(--ai)' });
        else ink(live, lp.circle(cx, cy, g.c * 0.42, g.c * 0.4, { passes: 2, w: 1.3 }), { color: 'var(--ai)', trace: { dur: 0.5 } });
      }
      g.cells.forEach((b, i) => {
        const blk = P.blocked.includes(i), wp = P.checkpoints.indexOf(i), vis = path.includes(i);
        const reach = !done && adj(i, cur, N) && !blk && !vis && (wp < 0 || wp === nx) && (i !== P.finish || (nx < 0 && path.length===N*N-P.blocked.length-1));
        b.disabled = blk || done;
        b.textContent = wp >= 0 ? String(wp + 1) : '';
        b.className = 'cell sp-cell' + (blk ? ' sp-blocked' : '') + (wp >= 0 ? ' sp-waypoint' : '') + (wp >= 0 && vis ? ' got' : '') +
          (vis ? ' sp-trail' : '') + (i === cur ? ' sp-current' : '') + (reach ? ' sp-reachable' : '') + (i === P.finish ? ' sp-finish' : '') + (i === wrong ? ' sp-wrong' : '');
        if (draw && reach) { const [x, y] = g.center(i); raw(live, `M${x} ${y}h.1`, { w: 3.4, opacity: 0.45 }); }
        const label = blk ? 'ostacolo' : i === cur ? 'posizione attuale' : wp >= 0 ? `segnale ${wp + 1}${vis ? ', raccolto' : ''}` : i === P.finish ? 'traguardo' : i === P.start ? 'partenza' : vis ? 'percorso' : reach ? 'raggiungibile' : '';
        b.setAttribute('aria-label', `Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}${label ? ', ' + label : ''}`);
      });
      if (draw && wrong != null) { const [x, y] = g.center(wrong); ink(live, lp.cross(x, y, g.c * 0.18), { color: 'var(--red)', scale: 1.4 }); }
      chain.replaceChildren();
      for (let j = 0; j <= steps; j++) {
        if (j) chain.append(h('span', 'sp-arrow', '→', { 'aria-hidden': 'true' }));
        const got = j < steps ? path.includes(P.checkpoints[j]) : done;
        const isNext = j === nx || (j === steps && nx < 0 && !done);
        const node = h('span', 'sp-node' + (got ? ' sp-done' : '') + (isNext ? ' sp-next' : ''), j === steps ? null : String(j + 1));
        node.setAttribute('aria-label', (j === steps ? 'traguardo' : 'segnale ' + (j + 1)) + (got ? ', fatto' : isNext ? ', prossimo' : ''));
        if (j === steps) {
          const s = el('svg', { class: 'sp-flag', viewBox: '0 0 18 20', 'aria-hidden': 'true' }, node);
          if (draw) flag(s, new Pen(m.pen, 'chainflag'), 7, 10, 7, got ? 'var(--ai)' : 'var(--ink-soft)');
        }
        chain.append(node);
      }
      undoB.disabled = resetB.disabled = done || path.length === 1;
      p.say(msg || (done ? 'Percorso completato!' : nx >= 0 ? `Prossimo segnale: ${nx + 1}` : `Caselle visitate: ${path.length}/${N*N-P.blocked.length} · raggiungi la bandierina per ultima`), bad);
    }
    function reject(i, msg) { moves++; errors++; ctx.feedback?.('wrong'); wrong = i; render(msg, true); }
    function undo() { if (done || path.length === 1) return; path.pop(); moves++; wrong = null; render(); }
    function moveTo(i, fromDrag = false) {
      if (done || P.blocked.includes(i)) return false;
      const cur = path.at(-1); wrong = null;
      if (i === cur) return false;
      if (i === path.at(-2)) { undo(); return true; }
      if (!adj(i, cur, N)) { if (!fromDrag) reject(i, 'Tocca una casella vicina alla tua posizione.'); return false; }
      if (path.includes(i)) { reject(i, 'Non puoi ripassare sul sentiero: usa «indietro».'); return false; }
      const nx = next(), wp = P.checkpoints.indexOf(i);
      if (wp >= 0 && wp !== nx) { reject(i, `Prima il segnale ${nx + 1}.`); return false; }
      if(i===P.finish&&path.length!==N*N-P.blocked.length-1){reject(i,'Prima attraversa tutte le caselle libere.');return false;}
      if (i === P.finish && nx >= 0) { reject(i, 'Raccogli tutti i segnali prima del traguardo.'); return false; }
      path.push(i); moves++;
      if (isSolved(P, path)) { done = true; render(); ctx.complete({ moves, errors }); return true; }
      if (wp >= 0) ctx.feedback?.('correct');
      render(); return true;
    }
    // tap su una casella; trascinando, nelle mosse veloci attraversa le caselle intermedie in linea retta
    const off = pointerCells(sq, g, {
      down: i => { if (i !== path.at(-1)) moveTo(i); },
      move: i => {
        const cur = path.at(-1), r0 = Math.floor(cur / N), c0 = cur % N, r1 = Math.floor(i / N), c1 = i % N;
        if (r0 !== r1 && c0 !== c1) return;
        const st = r0 === r1 ? Math.sign(c1 - c0) : Math.sign(r1 - r0) * N;
        for (let k = cur + st; ; k += st) { if (!moveTo(k, true) || k === i) break; }
      },
    });
    undoB.addEventListener('click', undo);
    resetB.addEventListener('click', () => { if (done || path.length === 1) return; moves++; path = [P.start]; wrong = null; render('Si ricomincia dal pallino.'); });
    function onKey(e) {
      if (done || e.altKey || e.metaKey || e.ctrlKey) return;
      const cur = path.at(-1), r = Math.floor(cur / N), c = cur % N;
      const to = { ArrowUp: r > 0 ? cur - N : -1, ArrowDown: r < N - 1 ? cur + N : -1, ArrowLeft: c > 0 ? cur - 1 : -1, ArrowRight: c < N - 1 ? cur + 1 : -1 }[e.key];
      if (to !== undefined) { e.preventDefault(); if (to >= 0) moveTo(to); g.cells[path.at(-1)].focus?.(); }
      else if (e.key === 'Backspace') { e.preventDefault(); undo(); }
    }
    p.root.addEventListener('keydown', onKey);
    ctx.setHint?.(()=>{let k=0;while(k<path.length&&P.solution[k]===path[k])k++;if(k<path.length){p.say(`Torna indietro fino alla casella ${Math.max(1,k)} del percorso.`);return true;}const i=P.solution[k];if(i===undefined)return false;p.say(`Prossima casella: riga ${Math.floor(i/N)+1}, colonna ${i%N+1}.`);return true;});
    render();
    return () => { off(); p.root.removeEventListener?.('keydown', onKey); p.destroy(); };
  }
};
