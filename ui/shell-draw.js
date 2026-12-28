// Disegno a matita della shell del quaderno.
// La shell scrive il markup come stringhe (testabile nel DOM sostitutivo) e marca con data-ink="<tipo>"
// gli elementi da decorare. decorate() li disegna dopo il layout, solo nel browser vero: il disegno
// non è mai necessario alla logica né all'accessibilità (tutti i comandi sono veri <button> con testo).
// Ogni disegnatore è idempotente: ridisegnare (resize, cambio materiale) sostituisce il tratto precedente.
import { el, ink, raw, Pen } from './pencil.js';
import { areaFill } from './materials.js';
import { drawBrain, paintArea, geometry } from './shell-brain.js';
import { icon } from './shell-icons.js';

// misure lette tutte insieme prima di disegnare: alternare letture e scritture obbliga il browser a rifare il layout ogni volta
const sizes = new Map();
const box = node => { const known = sizes.get(node); if (known) return known; return measure(node); };
const measure = node => { const r = node.getBoundingClientRect(); return { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) }; };
/** svg sovrapposto a un elemento HTML (sostituisce quello disegnato prima) */
function overlay(node, cls = '') {
  node.querySelector(':scope > svg.ink-auto')?.remove();
  const { w, h } = box(node);
  const s = el('svg', { class: 'ink-auto ' + cls, viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', preserveAspectRatio: 'none', focusable: 'false' });
  node.prepend(s);
  return { s, w, h };
}
/** svg già presente nel markup: lo svuota e, se serve, adatta il viewBox alla misura reale */
function own(svg, measure = true) {
  svg.replaceChildren();
  if (!measure) return { s: svg, w: 0, h: 0 };
  const { w, h } = box(svg);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  return { s: svg, w, h };
}
const areaColor = id => id ? `var(--a-${id})` : 'var(--a)';
const areaInk = id => id ? `var(--ai-${id})` : 'var(--ai)';

let brainNodes = null;
let brainFills = null, brainShares = {};
/** colora ogni area per la quota di sfide di oggi completate; si anima solo l'area che è cambiata */
function paintBrain(stage, M, T) {
  Object.entries(brainFills || {}).forEach(([id, fg], k) => {
    const label = stage.querySelector(`.area-label[data-area="${id}"]`), total = Number(label?.dataset.total) || 0, share = total ? Number(label.dataset.done) / total : 0;
    if (brainShares[id] === share) return;
    brainShares[id] = share; paintArea(fg, id, share, M, T(.75 + k * .1, .55));
  });
}
const DRAW = {
  // parola cerchiata (o riquadrata) usata come pulsante
  ring(b, M, T) {
    const { s, w, h } = overlay(b, 'word-ring');
    const pen = new Pen(M.pen, 'w' + (b.dataset.seed || b.textContent));
    const pressed = b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true';
    if (pressed) areaFill(s, [[6, 7], [w - 6, 6], [w - 7, h - 7], [7, h - 6]], b.dataset.area ? areaColor(b.dataset.area) : 'var(--a-numeri)', M, 'wf' + b.textContent, { scale: .8 });
    if (b.dataset.box !== undefined) ink(s, pen.rect(5, 6, w - 10, h - 12, { passes: 1 }), { color: b.dataset.color || 'var(--ink)', opacity: pressed ? 1 : .8 });
    else ink(s, pen.circle(w / 2, h / 2, w / 2 - 4, h / 2 - 5, { passes: 1, j: .6 }), { color: b.dataset.color || 'var(--ink)', trace: T(.1, .35) });
  },
  // riquadro a mano intorno a un blocco (nota "oggi", dettaglio del giorno, cartellino del nome)
  box(n, M, T) {
    const { s, w, h } = overlay(n, 'bx');
    ink(s, new Pen(M.pen, 'box' + (n.dataset.seed || n.className)).rect(2, 2, w - 4, h - 4, { w: .9 }), { opacity: .7, trace: T(.05, .45) });
  },
  rule(svg, M) {
    svg.replaceChildren(); svg.setAttribute('viewBox', '0 0 300 12'); svg.setAttribute('preserveAspectRatio', 'none');
    ink(svg, new Pen(M.pen, 'rule' + (svg.dataset.seed || '')).line(2, 6, 298, 6, { passes: 1, w: .8 }), { opacity: .45 });
  },
  // campitura dell'area dietro al titolo
  title(t, M, T) {
    const { s } = overlay(t, 'tfill'), { w: w0, h: h0 } = box(t), w = w0 + 16, h = h0 + 8;
    s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    areaFill(s, [[4, h * .45], [w * .5, h * .38], [w - 2, h * .5], [w - 6, h - 4], [w * .4, h - 2], [6, h - 6]], areaColor(t.dataset.area), M, 'tt' + t.textContent, { scale: 1, trace: T(0, .5) });
  },
  swatch(svg, M) {
    svg.replaceChildren(); const a = svg.dataset.area;
    areaFill(svg, [[3, 5], [27, 3], [26, 26], [4, 27]], areaColor(a), M, 'sw' + a, { scale: .6 });
    ink(svg, new Pen(M.pen, 'swr' + a).rect(3, 4, 23, 22, { passes: 1, w: .7 }), { opacity: .6 });
  },
  tocicon(svg, M) {
    svg.replaceChildren(); const v = svg.dataset.icon, p = new Pen(M.pen, 'ix' + v);
    if (v === 'calendar') { ink(svg, p.rect(4, 6, 22, 20, { passes: 1 })); ink(svg, p.line(4, 12, 26, 12, { passes: 1 })); ink(svg, p.cross(15, 19, 3.5)); }
    if (v === 'favorites') ink(svg, p.heart(15, 15, 10), { color: 'var(--red)' });
    if (v === 'profile') { ink(svg, p.circle(15, 11, 5, 5, { passes: 1 })); ink(svg, p.curve([[5, 27], [8, 19], [15, 17], [22, 19], [25, 27]], { passes: 1, per: 4 })); }
    if (v === 'ranking') { ink(svg, p.line(4, 26, 26, 26, { passes: 1 })); ink(svg, p.rect(6, 14, 6, 12, { passes: 1 })); ink(svg, p.rect(12, 7, 6, 19, { passes: 1 })); ink(svg, p.rect(18, 18, 6, 8, { passes: 1 })); }
    if (v === 'settings') { ink(svg, p.circle(15, 15, 6, 6, { passes: 1 })); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ink(svg, p.line(15 + Math.cos(a) * 8, 15 + Math.sin(a) * 8, 15 + Math.cos(a) * 12, 15 + Math.sin(a) * 12, { passes: 1 })); } }
  },
  // la cartellina del gioco: linguetta sfalsata e corpo con una velatura del colore dell'area
  chalkcard(b, M) {
    const {s,w,h} = overlay(b, 'fart');
    const p = new Pen(M.pen, 'chalk-card-' + b.dataset.game);
    const c = areaColor(b.dataset.area);
    ink(s, p.rect(3, 3, w-6, h-6, {passes:1,w:.85}), {color:c,opacity:.66});
    ink(s, p.line(14, 33, w-15, 32, {passes:1,w:.48}), {color:c,opacity:.38});
    raw(s, p.hatch([[5,8],[9,8],[10,h-8],[5,h-8]], {gap:3,zigzag:true}), {color:c,w:2,opacity:.75});
  },
  folder(b, M) {
    const ftab = b.querySelector('.ftab'), i = Number(b.dataset.i) || 0, a = b.dataset.area;
    const { w: W, h: H } = box(b), tw = Math.min(150, ftab.offsetWidth + 34), tx0 = 6 + (i % 3) * ((W - tw - 12) / 2);
    ftab.style.left = (tx0 + 17) + 'px';
    const { s } = overlay(b, 'fart');
    const p = new Pen(M.pen, 'folder' + b.dataset.game), T0 = 28;
    const shape = [[2, T0], [tx0, T0], [tx0 + 8, 3], [tx0 + tw - 8, 3], [tx0 + tw, T0], [W - 2, T0], [W - 2, H - 2], [2, H - 2]];
    el('path', { d: 'M' + shape.map(q => q.join(' ')).join('L') + 'Z', fill: `color-mix(in srgb, var(--a-${a}) ${M.fill === 'marker' ? 22 : 13}%, var(--paper))` }, s);
    areaFill(s, [[tx0 + 9, 5], [tx0 + tw - 9, 5], [tx0 + tw - 3, T0 - 1], [tx0 + 3, T0 - 1]], `var(--a-${a})`, M, 'ft' + b.dataset.game, { scale: .8 });
    for (let k = 0; k < shape.length - 1; k++) ink(s, p.line(...shape[k], ...shape[k + 1], { passes: 1, w: .95 }));
    ink(s, p.line(...shape.at(-1), ...shape[0], { passes: 1, w: .95 }));
    ink(s, p.line(8, H - 6, W - 6, H - 6, { passes: 1, w: .5 }), { opacity: .3 });
  },
  icon(svg, M) { svg.replaceChildren(); icon(svg, svg.dataset.game, M, areaColor(svg.dataset.area)); },
  fmark(svg, M) {
    svg.replaceChildren(); const p = new Pen(M.pen, 'mk' + svg.dataset.game), c = areaInk(svg.dataset.area);
    if (svg.dataset.kind === 'done') { ink(svg, p.circle(23, 23, 18, 17), { color: c }); ink(svg, p.check(13, 14, 19), { color: c }); }
    else if (svg.dataset.kind === 'fav') ink(svg, p.heart(23, 24, 11), { color: 'var(--red)' });
  },
  heart(n, M, T) {
    const svg = n.tagName.toLowerCase() === 'svg' ? n : n.querySelector('svg') || el('svg', {}, n);
    svg.replaceChildren(); svg.setAttribute('viewBox', '0 0 40 40'); svg.setAttribute('aria-hidden', 'true');
    const on = n.getAttribute('aria-pressed') === 'true' || n.dataset.on === '1', p = new Pen(M.pen, 'heart' + (n.dataset.favorite || n.dataset.seed || ''));
    if (on) raw(svg, p.hatch([[20, 33], [5, 18], [7, 9], [14, 7], [20, 13], [26, 7], [33, 9], [35, 18]], { gap: 2.4, zigzag: true, inset: .5 }), { color: 'var(--red)', w: 1.2, trace: T(0, .3) });
    ink(svg, p.heart(20, 21, 15), { color: on ? 'var(--red)' : 'var(--ink)' });
  },
  check(svg, M, T) {
    svg.replaceChildren(); svg.setAttribute('viewBox', '0 0 34 34');
    const p = new Pen(M.pen, 'ck' + (svg.dataset.seed || '')), c = areaInk(svg.dataset.area);
    ink(svg, p.circle(17, 17, 14, 13, { passes: 1 }), { color: c, trace: T(0, .3) }); ink(svg, p.check(9, 10, 15), { color: c, trace: T(.25, .2) });
  },
  // tabella delle statistiche: riga sotto e separatori di colonna
  table(n, M) {
    const { s, w, h } = overlay(n, 'tbl'), cols = Number(n.dataset.cols) || 4, p = new Pen(M.pen, 'tbl' + cols);
    ink(s, p.line(0, h - 1, w, h - 1, { passes: 1, w: .8 }), { opacity: .6 });
    for (let k = 1; k < cols; k++) ink(s, p.line(w * k / cols, 6, w * k / cols, h - 4, { passes: 1, w: .7 }), { opacity: .45 });
  },
  // grafico a matita: tempi delle sfide degli ultimi 14 giorni (null = non giocata)
  chart(svg, M, T) {
    svg.replaceChildren(); svg.setAttribute('viewBox', '0 0 320 120');
    let vals = []; try { vals = JSON.parse(svg.dataset.values || '[]'); } catch {}
    const a = svg.dataset.area, cp = new Pen(M.pen, 'chart' + svg.dataset.seed), max = Math.max(60, ...vals.map(x => x || 0));
    ink(svg, cp.line(18, 96, 314, 96, { w: .9 })); ink(svg, cp.line(18, 96, 18, 8, { passes: 1, w: .8 }), { opacity: .6 });
    vals.forEach((t, i) => {
      const bx = 26 + i * 20.5, bw = 12;
      if (!t) { ink(svg, cp.line(bx + 3, 93, bx + bw - 3, 93, { passes: 1, w: .8 }), { opacity: .4 }); return; }
      const bh = 8 + (t / max) * 76, poly = [[bx, 96], [bx, 96 - bh], [bx + bw, 96 - bh], [bx + bw, 96]];
      raw(svg, cp.hatch(poly, { gap: M.fill === 'marker' ? 5 : 2.6, zigzag: true, angle: -50, inset: .3 }), { color: areaColor(a), w: M.fill === 'marker' ? 6 : 1, opacity: M.fill === 'marker' ? .6 : .8, cap: M.fill === 'marker' ? 'butt' : 'round', blend: M.fill === 'marker' ? 'multiply' : undefined, trace: T(i * .03, .3) });
      ink(svg, cp.rect(bx, 96 - bh, bw, bh, { passes: 1, w: .7 }), { opacity: .8 });
    });
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    [['14 giorni fa', 26, 'start'], ['oggi', 312, 'end']].forEach(([t, x, an]) => { el('text', { x, y: 114, 'font-size': 15, 'text-anchor': an }, svg).textContent = t; });
    el('text', { x: 24, y: 12, 'font-size': 14 }, svg).textContent = `max ${fmt(max)}`;
  },
  // calendario: righe e colonne a mano, crocette sui giorni giocati, oggi cerchiato, giorno scelto evidenziato
  chalkgrid(grid, M) {
    const {s,w,h}=overlay(grid,'cal-chalk-lines'), rows=Number(grid.dataset.rows)||1;
    const pen=new Pen(M.pen,'chalk-calendar-'+grid.dataset.seed);
    for(let i=0;i<=7;i++){const x=Math.max(1,Math.min(w-1,i*w/7));ink(s,pen.line(x,1,x,h-1,{passes:1,w:.75,j:.55}),{opacity:.42});}
    for(let i=0;i<=rows;i++){const y=Math.max(1,Math.min(h-1,i*h/rows));ink(s,pen.line(1,y,w-1,y,{passes:1,w:.75,j:.55}),{opacity:.42});}
  },
  calgrid(cal, M) {
    const grid = cal.querySelector('.cal-grid'), first = grid.querySelector('.day, .day-blank');
    const { s, w, h } = overlay(cal, 'cg'), p = new Pen(M.pen, 'cal' + cal.dataset.month);
    const top = first ? first.offsetTop : 30, rows = Number(cal.dataset.rows) || 5, ch = (h - top) / rows;
    for (let k = 0; k <= rows; k++) ink(s, p.line(0, top + k * ch, w, top + k * ch, { passes: 1, w: .7 }), { opacity: .45 });
    for (let k = 0; k <= 7; k++) ink(s, p.line(w * k / 7, top, w * k / 7, h, { passes: 1, w: .7 }), { opacity: .45 });
    grid.querySelectorAll('.day').forEach(b => {
      const { s: d, w: bw, h: bh } = overlay(b), dp = new Pen(M.pen, 'd' + b.dataset.date);
      if (b.dataset.selected === '1' && b.dataset.today !== '1') areaFill(d, [[3, 3], [bw - 3, 3], [bw - 3, bh - 3], [3, bh - 3]], 'var(--a-numeri)', M, 'sel' + b.dataset.date, { scale: .7 });
      if (b.dataset.played === '1') ink(d, dp.cross(bw * .56, bh * .6, Math.min(bw, bh) * .2), { color: 'var(--ink)', scale: 1.15, opacity: .8 });
      if (b.dataset.today === '1') ink(d, dp.circle(bw / 2, bh / 2, bw / 2 - 3, bh / 2 - 3, { passes: 1 }), { color: 'var(--red)' });
    });
  },
  /* ---- copertina ---- */
  frame(svg, M) {
    const { s, w, h } = own(svg), pen = new Pen(M.pen, 'copertina' + M.id);
    ink(s, pen.rect(3, 3, w - 6, h - 6, { w: 1.2 }), { opacity: .55 });
    ink(s, pen.rect(9, 9, w - 18, h - 18, { passes: 1, w: .7 }), { opacity: .35 });
  },
  label(n, M, T) {
    const { s, w, h } = overlay(n);
    ink(s, new Pen(M.pen, 'etichetta' + M.id).rect(2, 2, w - 4, h - 4, { w: 1.1 }), { trace: T(.2, .4) });
  },
  struck(n, M, T) {
    const { s, w, h } = overlay(n), sp = new Pen(M.pen, 'cancella');
    raw(s, sp.hatch([[0, h * .38], [w, h * .3], [w, h * .7], [0, h * .74]], { angle: -4, gap: 2.6, zigzag: true, inset: -1 }), { w: 1.1, opacity: .8, trace: T(1.1, .3) });
  },
  brain(stage, M, T) {
    const svg = stage.querySelector('svg.brain'), animate = !!T(0, 1);
    // le linee del cervello sono sempre uguali: si disegnano una volta e si riusano; cambia solo il colore delle aree
    if (brainNodes) { svg.replaceChildren(...brainNodes); paintBrain(stage, M, T); svg.querySelectorAll('.picked').forEach(n => n.classList.remove('picked')); return; }
    svg.replaceChildren();
    const pen = new Pen(M.pen, 'copertina' + M.id);
    const bg = el('g', { transform: 'translate(10 76) scale(.95)' }, svg);
    const br = drawBrain(bg, M, { trace: animate });
    Object.values(br.fills).forEach(f => f.classList.add('on'));
    brainFills = br.fills; brainShares = {}; paintBrain(stage, M, T);
    const LBL = { logica: [62, 24, 104, 110], numeri: [196, 18, 232, 92], visuale: [338, 30, 344, 140], parole: [58, 414, 76, 206], memoria: [200, 418, 196, 236] };
    const arrows = el('g', {}, svg);
    Object.entries(LBL).forEach(([id, [lx, ly, tx, ty]], k) => {
      if (!stage.querySelector(`.area-label[data-area="${id}"]`)) return; // categoria non disponibile in questa lingua
      const t = [10 + tx * .95, 76 + ty * .95], sy = ly < 100 ? ly + (id === 'visuale' ? 40 : 24) : ly - 24;
      ink(arrows, pen.arrow(lx + (t[0] > lx ? 8 : -8) * (id === 'visuale' ? 0 : 1), sy, t[0], t[1], { head: 6, bend: k % 2 ? .18 : -.18 }), { opacity: .8, trace: T(1 + k * .06, .3) });
    });
    brainNodes = [...svg.childNodes];
  },
  boxes(svg, M, T) {
    svg.replaceChildren(); const n = Number(svg.dataset.n) || 0, total = Number(svg.dataset.total) || 17, pen = new Pen(M.pen, 'caselle');
    for (let i = 0; i < total; i++) {
      const few = total <= 6, cols = few ? total : Math.ceil(total / 2), step = few ? 31 : 158 / cols, q = few ? 20 : Math.min(11, step - 5), x = 1 + (i % cols) * step, y = few ? 5 : i < cols ? 1 : 17;
      ink(svg, pen.rect(x, y, q, q, { passes: 1, w: .7 }), { opacity: .6 });
      if (i < n) ink(svg, pen.cross(x + q / 2, y + q / 2, q / 2), { color: 'var(--ink)', trace: T(1.15 + i * .05, .12) });
    }
  },
  tally(svg, M, T) {
    svg.replaceChildren(); const n = Math.min(20, Number(svg.dataset.n) || 0), pen = new Pen(M.pen, 'serie');
    if (!n) { ink(svg, pen.line(4, 12, 30, 11, { passes: 1, w: .9 }), { opacity: .5 }); return; }
    for (let i = 0; i < n; i++) {
      const grp = Math.floor(i / 5), j = i % 5, x0 = 4 + grp * 40;
      if (j < 4) ink(svg, pen.line(x0 + j * 7, 2, x0 + j * 7 + 1, 20, { passes: 1, w: 1.1 }), { trace: T(1.2 + i * .06, .12) });
      else ink(svg, pen.line(x0 - 3, 17, x0 + 25, 4, { passes: 1, w: 1.1 }));
    }
  },
  arrow(svg, M) { svg.replaceChildren(); ink(svg, new Pen(M.pen, 'freccia').arrow(2, 14, 30, 8, { head: 6, bend: -.2 })); },
  /* ---- partita e vittoria ---- */
  clock(svg, M) {
    svg.replaceChildren(); const c = new Pen(M.pen, 'clock');
    ink(svg, c.circle(10, 11, 7.5, 7.5, { passes: 1, w: .8 })); ink(svg, c.line(10, 11, 10, 6.5, { passes: 1, w: .8 })); ink(svg, c.line(10, 11, 13, 12.5, { passes: 1, w: .8 }));
  },
  win(svg, M, T) {
    svg.replaceChildren(); const p = new Pen(M.pen, 'vittoria' + (svg.dataset.seed || ''));
    ink(svg, p.circle(110, 78, 96, 52, { passes: 2, w: 1.6 }), { trace: T(0, .5) });
    ink(svg, p.star(196, 26, 15), { color: 'var(--ai)', trace: T(.4, .35) });
    ink(svg, p.line(178, 8, 172, 0, { passes: 1 }), { trace: T(.7, .1) }); ink(svg, p.line(206, 4, 210, -4, { passes: 1 }), { trace: T(.75, .1) });
  },
  /* ---- impostazioni ---- */
  toggle(b, M, T) {
    const mark = b.querySelector('.tg-box'); if (!mark) return;
    const { s } = overlay(mark), p = new Pen(M.pen, 'tg' + b.dataset.setting);
    ink(s, p.rect(3, 3, 26, 26, { passes: 1, w: .9 }));
    if (b.getAttribute('aria-checked') === 'true') ink(s, p.check(7, 6, 20), { color: 'var(--ai)', scale: 1.3, trace: T(0, .25) });
  },
  mat(b, M, T, MATS) {
    const m = MATS[b.dataset.material], sw = b.querySelector('.swatch svg');
    if (!m || !sw) return;
    sw.replaceChildren(); const p = new Pen(m.pen, 'sw' + m.id);
    areaFill(sw, [[18, 58], [70, 50], [84, 84], [26, 92]], m.area.numeri, m, 'swf' + m.id, { scale: .8 });
    ink(sw, p.curve([[12, 30], [30, 18], [52, 30], [72, 20], [90, 28]], { per: 5 }), { color: m.ink });
    ink(sw, p.circle(50, 70, 26, 18), { color: m.ink });
    b.querySelector(':scope > svg.ink-auto')?.remove();
    if (b.getAttribute('aria-checked') === 'true') {
      const { s, w } = overlay(b, 'ring'), y = b.querySelector('.swatch').offsetHeight;
      ink(s, new Pen(M.pen, 'scelto').check(w - 30, y - 26, 24), { color: 'var(--red)', scale: 1.6, trace: T(0, .3) });
    }
  },
  /* ---- linguette ---- */
  tab(b, M) {
    const { s, w, h } = overlay(b), p = new Pen(M.pen, 'tab' + b.dataset.tab);
    ink(s, [...p.line(0, 2, w - 9, 1, { passes: 1, w: .8 }), ...p.curve([[w - 10, 1], [w - 2, 6], [w - 1, h / 2], [w - 2, h - 6], [w - 10, h - 1]], { passes: 1, w: .8, per: 5 }), ...p.line(w - 9, h - 1, 0, h - 2, { passes: 1, w: .8 })], { opacity: .6 });
    const mini = b.querySelector('svg.mini');
    if (mini) {
      mini.replaceChildren(); const g0 = geometry(), q = new Pen(M.pen, 'mini');
      ink(mini, q.curve(g0.O0.filter((_, k) => k % 12 === 0).map(([x, y]) => [x / 10.5 + 1.5, y / 10.5 + 2]), { closed: true, passes: 1, w: .8, per: 3 }));
      ink(mini, q.curve(g0.sylv.filter((_, k) => k % 4 === 0).map(([x, y]) => [x / 10.5 + 1.5, y / 10.5 + 2]), { passes: 1, w: .6 }));
    }
  },
};

const MEASURED = new Set(['ring', 'box', 'title', 'chalkcard', 'folder', 'table', 'chalkgrid', 'label', 'struck', 'tab', 'frame']);

/**
 * Disegna tutti gli elementi [data-ink] dentro root.
 * animate: tracciatura dei tratti (solo al primo disegno di una pagina, mai ai ridisegni).
 */
export function decorate(root, M, { animate = false, materials = {} } = {}) {
  const T = animate ? (delay, dur) => ({ delay, dur }) : () => undefined;
  sizes.clear();
  const nodes = root.matches?.('[data-ink]') ? [root, ...root.querySelectorAll('[data-ink]')] : [...root.querySelectorAll('[data-ink]')];
  for (const n of nodes) if (MEASURED.has(n.dataset.ink)) sizes.set(n, measure(n));
  for (const n of nodes) {
    const fn = DRAW[n.dataset.ink];
    if (!fn || !n.isConnected) continue;
    try { fn(n, M, T, materials); } catch (e) { console.warn('Disegno non riuscito:', n.dataset.ink, e); }
  }
  sizes.clear();
}
