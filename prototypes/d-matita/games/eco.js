import { generatePuzzle, isCorrectNext, isSolved } from '../logic/eco.js';
import { h, gridBoard, pointerCells, wordButton, el, ink, raw, Pen } from './kit.js';

export function mount(ctx) {
  const { m, els } = ctx;
  const rounds = generatePuzzle(ctx.seed, ctx.difficulty), size = ctx.difficulty === 'hard' ? 4 : 3;
  let round = 0, prefix = [], reveal = true, replaying = false, moves = 0, errors = 0, wrong = null, done = false;
  els.note.textContent = `Memorizza l’ordine delle caselle, poi nascondile e ripetilo. ${rounds.length} sequenze, sempre un po’ più lunghe.`;
  const head = h('div', 'eco-head'), roundT = h('span', 'eco-round'), phase = h('span', 'eco-phase');
  head.append(roundT, phase); els.board.before(head);
  const sq = h('div', 'sq eco'); els.board.append(sq);
  const g = gridBoard(sq, size, m, 'eco' + size, { noLines: true, label: 'Griglia di memoria' });
  const bp = new Pen(m.pen, 'eco-caselle');
  for (let i = 0; i < size * size; i++) { const R = g.rect(i), q = R.s * 0.1; ink(g.lines, bp.rect(R.x + q, R.y + q, R.s - 2 * q, R.s - 2 * q, { passes: 1, w: 1.05 }), { opacity: 0.85 }); }
  const track = h('div', 'eco-track', null, { 'aria-hidden': 'true' });
  const ctl = wordButton('', m, 'eco-ctl', { cls: 'eco-ctl' });
  const tools = h('div', 'eco-tools'); tools.append(track, ctl); els.tools.append(tools);

  function select(i) {
    if (reveal || done || prefix.includes(i)) return;
    moves++;
    if (!isCorrectNext(rounds[round], prefix, i)) { errors++; wrong = i; draw('Non è la prossima casella. Riprova!', true); return; }
    wrong = null; prefix.push(i);
    if (isSolved(rounds[round], prefix)) {
      if (round === rounds.length - 1) { done = true; draw('Hai ricordato tutte le sequenze.'); ctx.complete({ moves, errors }); return; }
      round++; prefix = []; reveal = true; replaying = false; draw('Bene! Ecco la prossima sequenza.'); return;
    }
    draw(`Esatto! Ora il ${prefix.length + 1}° numero.`);
  }
  pointerCells(sq, g, { down: select });
  ctl.addEventListener('click', () => {
    if (done) return; wrong = null;
    if (reveal) { reveal = false; draw(`Tocca la casella del ${prefix.length + 1}° numero.`); return; }
    moves++; errors++; replaying = true; reveal = true; draw('Riguarda con calma.');
  });
  function draw(msg, bad = false) {
    const seq = rounds[round];
    roundT.textContent = `sequenza ${round + 1}/${rounds.length} · ${seq.length} caselle`;
    phase.textContent = done ? 'fatto' : reveal ? 'memorizza' : 'ripeti';
    g.cells.forEach((b, i) => {
      const cue = seq.indexOf(i), found = prefix.indexOf(i), showCue = reveal && cue >= 0, showFound = !reveal && found >= 0;
      b.textContent = showCue ? cue + 1 : showFound ? found + 1 : '';
      b.className = 'cell' + (showCue ? ' cue' : '') + (showFound ? ' found' : '');
      b.disabled = reveal || done || showFound;
      b.setAttribute('aria-label', `Riga ${Math.floor(i / size) + 1}, colonna ${i % size + 1}${showCue ? ', numero ' + (cue + 1) : showFound ? ', trovata, numero ' + (found + 1) : !reveal && i === wrong ? ', scelta sbagliata' : ', vuota'}`);
      g.mark(i, (mg, p) => {
        const [x, y] = g.center(i), r = g.c * 0.3;
        if (showCue) raw(mg, p.scribble(x, y, r, r, { loops: 8 }), { color: ctx.area, w: m.fill === 'marker' ? 7 : m.fill === 'wash' ? 3.2 : 1.6, opacity: m.fill === 'hatch' ? 0.5 : 0.45, blend: m.fill === 'marker' ? 'multiply' : undefined, trace: { delay: cue * 0.12, dur: 0.3 } });
        if (showFound) ink(mg, p.check(x + r * 0.55, y + r * 0.45, r * 0.5), { color: ctx.areaInk });
        if (!reveal && i === wrong) ink(mg, p.cross(x, y, r * 0.65), { color: 'var(--red)', scale: 1.3 });
      });
    });
    track.replaceChildren();
    seq.forEach((_, i) => track.append(h('span', 'tick' + (i < prefix.length ? ' ok' : !reveal && i === prefix.length ? ' next' : ''))));
    ctx.status(msg || (reveal ? 'Osserva con calma dove sono i numeri.' : 'Tocca le caselle nell’ordine.'), bad);
    ctl.hidden = done;
    ctl.querySelector('.word-t').textContent = reveal ? (replaying ? 'nascondi di nuovo' : 'pronto, nascondi') : 'rivedi (+1 errore)';
    ctl.setAttribute('aria-label', reveal ? 'Nascondi la sequenza e ripetila' : 'Rivedi la sequenza: costa un errore');
    requestAnimationFrame(() => ctl.ring());
  }
  draw();
  return {
    puzzle: rounds,
    solve() { while (!done) { if (reveal) ctl.click(); for (const i of rounds[round].slice(prefix.length)) select(i); } },
    demo() { ctl.click(); select(rounds[0][0]); },
    destroy() { head.remove(); },
  };
}
