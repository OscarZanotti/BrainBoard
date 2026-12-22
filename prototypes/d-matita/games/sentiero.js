import { createPuzzle, isSolved } from '../logic/sentiero.js';
import { h, gridBoard, pointerCells, wordButton, el, ink, raw, Pen } from './kit.js';

const adjacent = (a, b, N) => Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs(a % N - b % N) === 1;

export function mount(ctx) {
  const { m, els } = ctx;
  const P = createPuzzle(ctx.seed, ctx.difficulty), N = P.size, steps = P.checkpoints.length;
  let path = [P.start], moves = 0, errors = 0, done = false, wrong = null, dragged = false;
  els.note.textContent = `Parti dal pallino, passa dai segnali ${Array.from({ length: steps }, (_, i) => i + 1).join(', ')} in ordine e arriva alla bandierina. Trascina il dito o tocca una casella alla volta.`;
  const sq = h('div', 'sq sentiero'); els.board.append(sq);
  const g = gridBoard(sq, N, m, 'sentiero' + N, { label: 'Griglia del Sentiero' });
  const trail = el('g', { class: 'trail' }), live = el('g'), under = el('g'); g.svg.insertBefore(under, g.lines); g.svg.insertBefore(trail, g.over); g.svg.append(live);
  // disegni fissi: ostacoli a tratteggio incrociato, segnali cerchiati, partenza, traguardo
  P.blocked.forEach(i => g.mark(i, (mg, p) => {
    const R = g.rect(i), q = 5, poly = [[R.x + q, R.y + q], [R.x + R.s - q, R.y + q], [R.x + R.s - q, R.y + R.s - q], [R.x + q, R.y + R.s - q]];
    raw(mg, p.hatch(poly, { angle: 45, gap: 4, zigzag: true }), { w: 1, opacity: 0.8 });
    raw(mg, p.hatch(poly, { angle: -45, gap: 6 }), { w: 0.8, opacity: 0.55 });
  }));
  const fixed = el('g'); g.svg.insertBefore(fixed, g.marks);
  const fp = new Pen(m.pen, 'sentiero-fissi');
  P.checkpoints.forEach(i => { const [x, y] = g.center(i); ink(fixed, fp.circle(x, y, g.c * 0.33, g.c * 0.31, { passes: 1 }), { opacity: 0.85 }); });
  { const [x, y] = g.center(P.finish), s = g.c * 0.26;
    ink(fixed, fp.line(x - s * .6, y + s * 1.2, x - s * .6, y - s * 1.2, { passes: 1, w: 1.2 }));
    ink(fixed, fp.curve([[x - s * .6, y - s * 1.2], [x + s * .3, y - s * 1.05], [x + s * 1.1, y - s * .75], [x + s * .2, y - s * .45], [x - s * .6, y - s * .3]], { passes: 1, per: 4 }));
    raw(fixed, fp.hatch([[x - s * .6, y - s * 1.15], [x + s * 1, y - s * .75], [x - s * .6, y - s * .35]], { gap: 2.4, zigzag: true, inset: .3 }), { color: ctx.areaInk, w: 0.9 }); }
  { const [x, y] = g.center(P.start); raw(fixed, fp.scribble(x, y, g.c * 0.11, g.c * 0.11, { loops: 4 }), { w: 1.6, color: ctx.areaInk }); ink(fixed, fp.circle(x, y, g.c * .2, g.c * .2, { passes: 1 }), { color: ctx.areaInk }); }

  const tools = h('div', 'sentiero-tools');
  const chain = h('div', 'chain', null, { 'aria-label': 'Sequenza degli obiettivi' });
  const row = h('div', 'row-words');
  const undoB = wordButton('indietro', m, 'sun'), resetB = wordButton('ricomincia', m, 'sre');
  row.append(undoB, resetB); tools.append(chain, row); els.tools.append(tools);
  requestAnimationFrame(() => { undoB.ring(); resetB.ring(); });

  const next = () => P.checkpoints.findIndex(i => !path.includes(i));
  const segPen = i => new Pen(m.pen, 'seg' + path[i - 1] + '-' + path[i]);
  let drawnSegs = 0;
  function drawTrail() {
    if (path.length - 1 < drawnSegs) { [...trail.children].forEach(s => { if (+s.dataset.seg > path.length - 1) s.remove(); }); drawnSegs = path.length - 1; }
    for (let i = drawnSegs + 1; i < path.length; i++) {
      const [x1, y1] = g.center(path[i - 1]), [x2, y2] = g.center(path[i]);
      const p = segPen(i), sg = el('g', { 'data-seg': i }, trail);
      ink(sg, p.line(x1, y1, x2, y2, { w: 2.2, j: 1.4 }), { color: ctx.areaInk, trace: { dur: 0.18, stagger: 0.05 } });
    }
    drawnSegs = path.length - 1;
    under.replaceChildren(); // evidenziatore/acquerello: un'unica passata sotto tutto il percorso, niente macchie alle giunture
    if (m.fill !== 'hatch' && path.length > 1) raw(under, 'M' + path.map(i => g.center(i).map(v => v.toFixed(1)).join(' ')).join('L'), { color: ctx.area, w: g.c * (m.fill === 'marker' ? 0.42 : 0.3), opacity: m.fill === 'marker' ? 0.55 : 0.35, cap: m.fill === 'marker' ? 'butt' : 'round', blend: m.fill === 'marker' ? 'multiply' : undefined });
  }
  function draw(msg, bad = false) {
    drawTrail();
    const cur = path.at(-1), nx = next();
    live.replaceChildren();
    const [cx, cy] = g.center(cur), lp = new Pen(m.pen, 'testa' + cur);
    ink(live, lp.circle(cx, cy, g.c * 0.2, g.c * 0.2, { passes: 1, w: 1.5 }), { color: ctx.areaInk });
    g.cells.forEach((b, i) => {
      const blk = P.blocked.includes(i), wp = P.checkpoints.indexOf(i), vis = path.includes(i);
      const reach = !done && adjacent(i, cur, N) && !blk && !vis && (wp < 0 || wp === nx) && (i !== P.finish || nx < 0);
      b.disabled = blk || done;
      b.textContent = wp >= 0 ? String(wp + 1) : '';
      b.className = 'cell' + (wp >= 0 ? ' wp' : '') + (wp >= 0 && vis ? ' got' : '') + (i === cur ? ' cur' : '');
      if (reach) { const [x, y] = g.center(i); raw(live, `M${x} ${y}h.1`, { w: 3.2, opacity: 0.45 }); }
      let label = blk ? 'ostacolo' : i === cur ? 'posizione attuale' : wp >= 0 ? `segnale ${wp + 1}${vis ? ', raccolto' : ''}` : i === P.finish ? 'traguardo' : i === P.start ? 'partenza' : vis ? 'percorso' : reach ? 'raggiungibile' : '';
      b.setAttribute('aria-label', `Riga ${Math.floor(i / N) + 1}, colonna ${i % N + 1}${label ? ', ' + label : ''}`);
    });
    if (wrong != null) { const [x, y] = g.center(wrong); ink(live, lp.cross(x, y, g.c * 0.18), { color: 'var(--red)', scale: 1.4 }); }
    chain.replaceChildren();
    for (let j = 0; j <= steps; j++) {
      if (j) chain.append(h('span', 'arrow', '→'));
      const got = j < steps ? path.includes(P.checkpoints[j]) : done;
      const isNext = j === nx || (j === steps && nx < 0 && !done);
      chain.append(h('span', 'node' + (got ? ' got' : '') + (isNext ? ' next' : ''), j === steps ? '⚑' : String(j + 1)));
    }
    undoB.disabled = resetB.disabled = done || path.length === 1;
    ctx.status(msg || (done ? 'Percorso completato!' : nx >= 0 ? `Prossimo segnale: ${nx + 1}` : 'Tutti i segnali presi: vai alla bandierina!'), bad);
  }
  function reject(i, msg) { moves++; errors++; wrong = i; draw(msg, true); }
  function undo() { if (done || path.length === 1) return; path.pop(); moves++; wrong = null; draw(); }
  function moveTo(i, fromDrag = false) {
    if (done || P.blocked.includes(i)) return false;
    const cur = path.at(-1); wrong = null;
    if (i === cur) return false;
    if (i === path.at(-2)) { undo(); return true; }
    if (!adjacent(i, cur, N)) { if (!fromDrag) reject(i, 'Tocca una casella vicina alla tua posizione.'); return false; }
    if (path.includes(i)) { reject(i, 'Non puoi ripassare sul sentiero: usa «indietro».'); return false; }
    const nx = next(), wp = P.checkpoints.indexOf(i);
    if (wp >= 0 && wp !== nx) { reject(i, `Prima il segnale ${nx + 1}.`); return false; }
    if (i === P.finish && nx >= 0) { reject(i, 'Raccogli tutti i segnali prima del traguardo.'); return false; }
    path.push(i); moves++;
    if (isSolved(P, path)) { done = true; draw(); ctx.complete({ moves, errors }); return true; }
    draw(); return true;
  }
  // trascinamento: nelle mosse veloci attraversa le caselle intermedie in linea retta
  pointerCells(sq, g, {
    down: i => { dragged = false; if (i !== path.at(-1)) moveTo(i); },
    move: (i) => {
      dragged = true;
      const cur = path.at(-1), r0 = Math.floor(cur / N), c0 = cur % N, r1 = Math.floor(i / N), c1 = i % N;
      if (r0 === r1 || c0 === c1) {
        const st = r0 === r1 ? Math.sign(c1 - c0) : Math.sign(r1 - r0) * N;
        for (let k = cur + st; ; k += st) { if (!moveTo(k, true)) break; if (k === i) break; }
      }
    },
  });
  undoB.addEventListener('click', undo);
  resetB.addEventListener('click', () => { if (done || path.length === 1) return; moves++; path = [P.start]; wrong = null; draw('Si ricomincia dal pallino.'); });
  draw();
  return {
    puzzle: P,
    solve() { path = [P.start]; drawTrail(); for (const i of P.solution.slice(1)) moveTo(i); },
    demo() { this.walkHalf(); },
    walkHalf() { path = [P.start]; for (const i of P.solution.slice(1, Math.ceil(P.solution.length / 2))) moveTo(i); },
    destroy() {},
  };
}
