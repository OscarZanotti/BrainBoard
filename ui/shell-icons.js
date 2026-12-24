// Vignette dei 22 giochi per le cartelline (dal prototipo approvato prototypes/d-matita/icons.js).
import { el, ink, raw, Pen } from './pencil.js';

function txt(g, x, y, s, size = 13, extra = {}) {
  const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', fill: 'var(--ink)', 'font-family': 'var(--f-num)', 'font-weight': 'var(--num-w)', ...extra }, g);
  t.textContent = s; return t;
}
export function icon(g, id, m, col) {
  const p = new Pen(m.pen, 'icona-' + id), I = (a, o) => ink(g, a, { color: 'var(--ink)', ...o }), C = (a, o) => ink(g, a, { color: col, ...o });
  const fillR = (poly, o = {}) => raw(g, p.hatch(poly, { gap: m.fill === 'marker' ? 6 : 2.6, zigzag: true, angle: o.angle ?? -35, inset: 0.4 }), { color: col, w: m.fill === 'marker' ? 7 : 1, opacity: m.fill === 'marker' ? 0.55 : 0.85, cap: m.fill === 'marker' ? 'butt' : 'round', blend: m.fill === 'marker' ? 'multiply' : undefined });
  const sqr = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
  switch (id) {
    case 'sudoku': I(p.rect(10, 10, 44, 44)); I(p.line(32, 8, 32, 56, { passes: 1 })); I(p.line(8, 32, 56, 32, { passes: 1 }));
      txt(g, 21, 27, '3', 15); txt(g, 43, 49, '1', 15); fillR(sqr(35, 13, 16)); txt(g, 43, 27, '4', 15, { fill: col }); break;
    case 'sentiero': I(p.rect(9, 9, 46, 46, { passes: 1, w: .8 }), { opacity: .5 }); C(p.curve([[14, 50], [16, 30], [30, 34], [34, 18], [50, 16]], { w: 2, per: 4 }));
      I(p.circle(14, 50, 3.5, 3.5, { passes: 1 })); I(p.line(50, 16, 50, 4, { passes: 1 })); I(p.curve([[50, 4], [58, 6], [50, 10]], { passes: 1, per: 3 })); break;
    case 'nonogram': I(p.rect(16, 16, 40, 40)); for (const [x, y] of [[16, 16], [29, 29], [42, 29], [29, 42]]) fillR(sqr(x + 1.5, y + 1.5, 10.5));
      I(p.line(29.3, 16, 29.3, 56, { passes: 1, w: .6 })); I(p.line(42.6, 16, 42.6, 56, { passes: 1, w: .6 })); I(p.line(16, 29.3, 56, 29.3, { passes: 1, w: .6 })); I(p.line(16, 42.6, 56, 42.6, { passes: 1, w: .6 }));
      txt(g, 9, 26, '1', 9); txt(g, 9, 39, '2', 9); txt(g, 22, 12, '1', 9); txt(g, 35, 12, '2', 9); break;
    case 'eco': for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) I(p.rect(8 + c * 17, 8 + r * 17, 13, 13, { passes: 1, w: .8 }), { opacity: .8 });
      raw(g, p.scribble(14.5, 14.5, 4.5, 4.5), { color: col, w: 1.6 }); raw(g, p.scribble(48.5, 31.5, 4.5, 4.5), { color: col, w: 1.6 }); C(p.arrow(19, 19, 44, 29, { head: 5, bend: .25 })); break;
    case 'torri': I(p.line(8, 56, 56, 56)); I(p.rect(22, 30, 20, 26, { passes: 1 })); I(p.line(19, 30, 45, 30, { passes: 1 }));
      I(p.line(20, 22, 20, 30, { passes: 1 })); I(p.line(28, 22, 28, 30, { passes: 1 })); I(p.line(36, 22, 36, 30, { passes: 1 })); I(p.line(44, 22, 44, 30, { passes: 1 })); I(p.line(20, 22, 44, 22, { passes: 1 })); fillR(sqr(28, 40, 9)); break;
    case 'orbita': C(p.circle(32, 32, 24, 14)); I(p.circle(32, 32, 8, 8)); fillR([[26, 26], [38, 26], [38, 38], [26, 38]]); I(p.circle(55, 30, 3, 3, { passes: 1 })); I(p.circle(12, 40, 2.5, 2.5, { passes: 1 })); break;
    case 'circuito': I(p.curve([[8, 44], [20, 44], [20, 22], [38, 22], [38, 44], [50, 44]], { per: 2 })); I(p.circle(52, 26, 7, 7)); C(p.line(49, 26, 55, 26, { passes: 1 })); I(p.line(8, 40, 8, 48, { passes: 1, w: 1.5 })); I(p.line(12, 41, 12, 47, { passes: 1 })); break;
    case 'bilancia': I(p.line(32, 12, 32, 54)); I(p.line(20, 54, 44, 54)); I(p.line(10, 22, 54, 18)); I(p.line(12, 22, 7, 38, { passes: 1 })); I(p.line(12, 22, 17, 38, { passes: 1 })); I(p.curve([[5, 38], [12, 44], [19, 38]], { passes: 1, per: 4 }));
      I(p.line(52, 18, 47, 34, { passes: 1 })); I(p.line(52, 18, 57, 34, { passes: 1 })); I(p.curve([[45, 34], [52, 40], [59, 34]], { passes: 1, per: 4 })); fillR([[9, 36], [15, 30], [16, 37]]); break;
    case 'mosaico': I(p.rect(10, 10, 44, 44)); I(p.line(32, 10, 32, 54, { passes: 1 })); I(p.line(10, 32, 54, 32, { passes: 1 })); fillR([[11, 31], [31, 11], [31, 31]]); fillR([[33, 33], [53, 33], [53, 53]]); I(p.circle(42, 21, 6, 6, { passes: 1 })); break;
    case 'somma': for (const [x, t] of [[8, '3'], [24, '5']]) { I(p.rect(x, 22, 14, 18, { passes: 1 })); txt(g, x + 7, 36, t, 12); } txt(g, 45, 38, '=', 14); I(p.circle(55, 31, 7, 8, { passes: 1 }), { color: col }); txt(g, 55, 36, '8', 12, { fill: col }); break;
    case 'serie': txt(g, 13, 30, '2', 13); txt(g, 27, 30, '4', 13); txt(g, 41, 30, '8', 13); txt(g, 54, 30, '?', 14, { fill: col }); C(p.curve([[13, 38], [20, 46], [27, 38]], { passes: 1, per: 3 })); C(p.curve([[27, 38], [34, 46], [41, 38]], { passes: 1, per: 3 })); C(p.curve([[41, 38], [48, 46], [54, 38]], { passes: 1, per: 3 })); break;
    case 'frazioni': I(p.rect(8, 14, 48, 12, { passes: 1 })); I(p.line(20, 14, 20, 26, { passes: 1 })); I(p.line(32, 14, 32, 26, { passes: 1 })); I(p.line(44, 14, 44, 26, { passes: 1 })); fillR([[9, 15], [31, 15], [31, 25], [9, 25]]);
      I(p.rect(8, 36, 48, 12, { passes: 1 })); I(p.line(32, 36, 32, 48, { passes: 1 })); fillR([[9, 37], [31, 37], [31, 47], [9, 47]]); break;
    case 'duo': I(p.rect(8, 14, 22, 32)); I(p.rect(34, 18, 22, 32)); I(p.circle(19, 30, 6, 6, { passes: 1 })); fillR([[13, 25], [25, 25], [25, 36], [13, 36]], { angle: 40 }); txt(g, 45, 38, 'sole', 9); break;
    case 'lampo': C(p.curve([[6, 32], [20, 18], [32, 16], [44, 18], [58, 32], [44, 46], [32, 48], [20, 46], [6, 32]], { per: 3 })); I(p.circle(32, 32, 9, 9)); fillR([[27, 27], [37, 27], [37, 37], [27, 37]]); break;
    case 'anagrammi': ['R', 'O', 'A'].forEach((t, i) => { I(p.rect(6 + i * 18, 20, 15, 18, { passes: 1 })); txt(g, 13.5 + i * 18, 34, t, 12); }); C(p.arrow(14, 46, 50, 46, { head: 5, bend: -.3 })); break;
    case 'lessico': txt(g, 32, 18, 'mela', 10); txt(g, 32, 32, 'pera', 10); txt(g, 32, 46, 'sasso', 10); C(p.circle(32, 42, 17, 8, { passes: 1 })); C(p.line(18, 44, 46, 41, { passes: 1 })); break;
    case 'alfabeto': txt(g, 16, 30, 'A', 16); txt(g, 50, 46, 'Z', 16); C(p.arrow(22, 30, 44, 42, { head: 5, bend: .3 })); txt(g, 22, 52, 'b c', 9); break;
    case 'corone': I(p.rect(8, 8, 48, 48, { passes: 1, w: .8 }), { opacity: .5 }); fillR([[15, 46], [12, 24], [24, 34], [32, 17], [40, 34], [52, 24], [49, 46]]);
      for (const [a, b, c, d] of [[15, 46, 12, 24], [12, 24, 24, 34], [24, 34, 32, 17], [32, 17, 40, 34], [40, 34, 52, 24], [52, 24, 49, 46], [49, 46, 15, 46]]) I(p.line(a, b, c, d, { passes: 1, j: .4 })); break;
    case 'eclissi': C(p.circle(23, 26, 11, 11, { passes: 1 })); fillR([[15, 19], [31, 19], [31, 33], [15, 33]]); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; C(p.line(23 + Math.cos(a) * 14, 26 + Math.sin(a) * 14, 23 + Math.cos(a) * 18, 26 + Math.sin(a) * 18, { passes: 1, w: .8 })); }
      I(p.curve([[47, 32], [37, 37], [36, 49], [47, 56], [43, 44], [47, 32]], { passes: 1, per: 4 })); break;
    case 'riquadri': I(p.rect(9, 9, 46, 46, { passes: 1 })); I(p.line(37, 9, 37, 38, { passes: 1 })); I(p.line(9, 38, 55, 38, { passes: 1 })); fillR([[11, 11], [35, 11], [35, 36], [11, 36]]); txt(g, 23, 29, '6', 15); txt(g, 46, 28, '3', 13); txt(g, 32, 52, '5', 12); break;
    case 'scala': I(p.line(19, 7, 14, 58, { passes: 1 })); I(p.line(45, 7, 50, 58, { passes: 1 })); [16, 29, 42, 54].forEach((y, i) => (i === 1 ? C : I)(p.line(17 - i, y, 47 + i, y, { passes: 1, w: i === 1 ? 1.6 : 1 }))); break;
    case 'filo': C(p.curve([[6, 20], [18, 34], [30, 18], [38, 40], [48, 26], [58, 44]], { per: 5 })); [[18, 34], [30, 18], [38, 40], [48, 26]].forEach(([x, y]) => { I(p.circle(x, y, 4, 4, { passes: 1 })); }); break;
  }
}
