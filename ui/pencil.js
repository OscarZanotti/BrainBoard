// Generatore di tratti "a mano": polilinee con jitter SEMINATO (stabile tra i render),
// doppio passaggio, sbordature agli angoli, tratteggi a zig-zag, cerchi che non si chiudono.
export const NS = 'http://www.w3.org/2000/svg';

export function hashStr(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function rng(seed) {
  let s = (typeof seed === 'string' ? hashStr(seed) : seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function el(tag, attrs = {}, parent) {
  // Nel DOM sostitutivo dei test esiste solo createElement: il disegno resta inerte ma non rompe nulla.
  const e = document.createElementNS ? document.createElementNS(NS, tag) : document.createElement(tag);
  for (const k in attrs) if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const f = n => Math.round(n * 10) / 10;

// Catmull-Rom → Bézier cubiche
export function smooth(pts, closed = false) {
  if (pts.length < 2) return '';
  const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
export function sampleSmooth(pts, closed = false, per = 8) {
  const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  const out = [], last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
export function inPoly(x, y, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
export function bbox(poly) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

/** Penna: lo stile viene dal materiale (jitter, passaggi, sbordature). */
export class Pen {
  constructor(style, seed) { this.s = style; this.r = rng(seed); }
  rand(a = 0, b = 1) { return a + (b - a) * this.r(); }
  // punti di un tratto dritto da a a b, con tremolio a bassa frequenza e piccola "pancia"
  strokePts(x1, y1, x2, y2, j = this.s.jitter, ext = true) {
    const s = this.s, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const o0 = ext ? this.rand(-s.under, s.over * 0.6) : 0, o1 = ext ? this.rand(-s.under, s.over) : 0;
    const ax = x1 - ux * o0, ay = y1 - uy * o0, bx = x2 + ux * o1, by = y2 + uy * o1;
    const LL = L + o0 + o1, n = Math.max(2, Math.round(LL / (s.seg || 14)));
    const bow = this.rand(-1, 1) * Math.min(LL * s.bow, s.bowMax);
    const p1 = this.rand(0, 6.3), p2 = this.rand(0, 6.3), f1 = this.rand(0.8, 1.8), f2 = this.rand(2.2, 4.5);
    const amp = j * Math.min(1, LL / 50 + 0.25), hook = this.rand(-1, 1) * (s.hook || 0);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      let off = bow * 4 * t * (1 - t) + amp * (0.65 * Math.sin(p1 + t * f1 * Math.PI) + 0.35 * Math.sin(p2 + t * f2 * Math.PI)) * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1));
      if (t > 0.88) off += hook * (t - 0.88) / 0.12;
      pts.push([ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off]);
    }
    return pts;
  }
  /** linea: restituisce una lista di passate {d,w,o} */
  line(x1, y1, x2, y2, o = {}) {
    const s = this.s, w = (o.w || 1) * s.width, passes = o.passes ?? s.passes, out = [];
    out.push({ d: smooth(this.strokePts(x1, y1, x2, y2, (o.j ?? 1) * s.jitter)), w, o: 1 });
    for (let p = 1; p < passes; p++) {
      const a = this.rand(0, 0.18), b = this.rand(0.8, 1.02);
      const sx = x1 + (x2 - x1) * a, sy = y1 + (y2 - y1) * a, ex = x1 + (x2 - x1) * b, ey = y1 + (y2 - y1) * b;
      out.push({ d: smooth(this.strokePts(sx + this.rand(-.7, .7), sy + this.rand(-.7, .7), ex, ey, (o.j ?? 1) * s.jitter * 1.2, false)), w: w * this.rand(0.55, 0.8), o: s.second });
    }
    return out;
  }
  /** curva morbida attraverso punti di controllo (aperta o chiusa) */
  curve(pts, o = {}) {
    const s = this.s, closed = !!o.closed, w = (o.w || 1) * s.width, passes = o.passes ?? s.passes;
    const dense = sampleSmooth(pts, closed, o.per || 6), out = [];
    for (let p = 0; p < passes; p++) {
      const ph = this.rand(0, 6.3), fr = this.rand(2, 5), j = (o.j ?? 1) * s.jitter * (p ? 1.3 : 1);
      let arr = dense.map((q, i) => {
        const t = i / dense.length, a = j * Math.sin(ph + t * fr * Math.PI * 2);
        const nb = dense[(i + 1) % dense.length], pv = dense[(i - 1 + dense.length) % dense.length];
        const tx = nb[0] - pv[0], ty = nb[1] - pv[1], L = Math.hypot(tx, ty) || 1;
        return [q[0] - ty / L * a + (p ? this.rand(-.3, .3) : 0), q[1] + tx / L * a];
      });
      if (closed) { // non si chiude mai esattamente: sovrapposizione o piccolo vuoto
        const k = Math.round(arr.length * this.rand(0.02, 0.07));
        arr = arr.concat(arr.slice(0, k).map(([x, y]) => [x + this.rand(-1.5, 1.5), y + this.rand(-1.5, 1.5)]));
      }
      if (p) { const a = Math.floor(arr.length * this.rand(0, .2)), b = Math.ceil(arr.length * this.rand(.75, 1)); arr = arr.slice(a, b); }
      out.push({ d: smoothPolyline(arr), w: p ? w * 0.65 : w, o: p ? s.second : 1 });
    }
    return out;
  }
  /** rettangolo: quattro tratti separati che sbordano agli angoli */
  rect(x, y, w, h, o = {}) {
    return [...this.line(x, y, x + w, y, o), ...this.line(x + w, y, x + w, y + h, o), ...this.line(x + w, y + h, x, y + h, o), ...this.line(x, y + h, x, y, o)];
  }
  /** cerchio a mano: parte in un punto, si sovrappone, leggera spirale */
  circle(cx, cy, rx, ry = rx, o = {}) {
    const s = this.s, w = (o.w || 1) * s.width, out = [], passes = o.passes ?? Math.min(2, s.passes);
    for (let p = 0; p < passes; p++) {
      const a0 = this.rand(-2.6, -1.6), span = Math.PI * 2 + this.rand(0.25, 0.6), drift = this.rand(-0.08, 0.08);
      const n = Math.max(14, Math.round((rx + ry) / 2.4)), tilt = this.rand(-0.12, 0.12), ph = this.rand(0, 6);
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, a = a0 + span * t, k = 1 + drift * t + (o.j ?? 1) * s.jitter * 0.012 * Math.sin(ph + t * 9);
        const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
        pts.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]);
      }
      out.push({ d: smooth(pts), w: p ? w * 0.6 : w, o: p ? s.second : 1 });
    }
    return out;
  }
  /** tratteggio di un poligono: linee parallele, a zig-zag se richiesto (un solo tratto continuo) */
  hatch(poly, o = {}) {
    const ang = (o.angle ?? -35) * Math.PI / 180, gap = o.gap || 4, c = Math.cos(ang), sn = Math.sin(ang);
    const rot = poly.map(([x, y]) => [x * c + y * sn, -x * sn + y * c]);
    const b = bbox(rot), segs = [];
    for (let y = b.y + gap * this.rand(0.3, 0.8); y < b.y + b.h; y += gap * this.rand(0.85, 1.15)) {
      const xs = [];
      for (let i = 0, j = rot.length - 1; i < rot.length; j = i++) {
        const [x1, y1] = rot[j], [x2, y2] = rot[i];
        if ((y1 > y) !== (y2 > y)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const inset = o.inset ?? 1.2;
        let a = xs[k] + this.rand(-0.6, 1.6) * inset, z = xs[k + 1] - this.rand(-0.6, 1.6) * inset;
        if (z - a > 1) segs.push([[a, y], [z, y + this.rand(-.6, .6)]]);
      }
    }
    const back = ([x, y]) => [x * c - y * sn, x * sn + y * c];
    const j = this.s.jitter * 0.35;
    if (o.zigzag) {
      const pts = [];
      segs.forEach((sg, i) => { const [p, q] = i % 2 ? [sg[1], sg[0]] : sg; pts.push(back([p[0], p[1] + this.rand(-j, j)]), back([q[0], q[1] + this.rand(-j, j)])); });
      return pts.length ? polyline(pts) : '';
    }
    return segs.map(([p, q]) => polyline([back(p), back([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + this.rand(-j, j)]), back(q)])).join('');
  }
  /** scarabocchio a riccioli dentro un'ellisse (per Eco) */
  scribble(cx, cy, rx, ry, o = {}) {
    const n = o.loops || 7, pts = [], tilt = this.rand(-0.5, -0.2);
    for (let i = 0; i <= n * 2; i++) {
      const t = i / (n * 2), y = -1 + 2 * t + this.rand(-0.05, 0.05), side = i % 2 ? 1 : -1;
      const half = Math.sqrt(Math.max(0, 1 - y * y)) * this.rand(0.75, 1);
      const x = side * half, X = x * rx, Y = y * ry;
      pts.push([cx + X * Math.cos(tilt) - Y * Math.sin(tilt), cy + X * Math.sin(tilt) + Y * Math.cos(tilt)]);
    }
    return smooth(pts);
  }
  check(x, y, s) {
    return [...this.line(x, y + s * 0.5, x + s * 0.35, y + s, { passes: 1, w: 1.4 }), ...this.line(x + s * 0.35, y + s, x + s, y, { passes: 1, w: 1.4 })];
  }
  cross(cx, cy, s, o = {}) {
    return [...this.line(cx - s, cy - s, cx + s, cy + s, { passes: 1, ...o }), ...this.line(cx + s, cy - s, cx - s, cy + s, { passes: 1, ...o })];
  }
  arrow(x1, y1, x2, y2, o = {}) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, bend = o.bend ?? 0.2, dx = x2 - x1, dy = y2 - y1;
    const c = [mx - dy * bend, my + dx * bend];
    const body = this.curve([[x1, y1], c, [x2, y2]], { passes: 1, per: 6, j: 0.5, ...o });
    const ang = Math.atan2(y2 - c[1], x2 - c[0]), h = o.head || 7;
    return [...body, ...this.line(x2, y2, x2 - h * Math.cos(ang - 0.45), y2 - h * Math.sin(ang - 0.45), { passes: 1 }), ...this.line(x2 - h * Math.cos(ang + 0.5), y2 - h * Math.sin(ang + 0.5), x2, y2, { passes: 1 })];
  }
  star(cx, cy, r) {
    const pts = [];
    for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 4 / 5 + this.rand(-.05, .05); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return [{ d: polyline(pts.map(([x, y]) => [x + this.rand(-1, 1), y + this.rand(-1, 1)])), w: this.s.width * 1.2, o: 1 }];
  }
  heart(cx, cy, s) {
    const p = [[cx, cy + s * .9], [cx - s * .9, cy], [cx - s * .75, cy - s * .65], [cx - s * .2, cy - s * .6], [cx, cy - s * .15], [cx + s * .2, cy - s * .62], [cx + s * .8, cy - s * .6], [cx + s * .9, cy], [cx + .05 * s, cy + s * .92]];
    return this.curve(p, { passes: 1, per: 5, j: .3 });
  }
}
export function polyline(pts) { return 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L'); }
function smoothPolyline(pts) { // già denso: basta una polilinea con pochi punti in meno
  const step = Math.max(1, Math.floor(pts.length / 90));
  return polyline(pts.filter((_, i) => i % step === 0 || i === pts.length - 1));
}

/** disegna passate dentro un gruppo SVG. trace = {delay, dur} per l'animazione di tracciatura */
export function ink(g, passes, o = {}) {
  const made = [];
  passes.forEach((p, i) => {
    const a = el('path', { d: p.d, fill: 'none', stroke: o.color || 'var(--ink)', 'stroke-width': f(p.w * (o.scale || 1)), 'stroke-linecap': o.cap || 'round', 'stroke-linejoin': 'round', opacity: f((o.opacity ?? 1) * p.o * 100) / 100, class: o.cls }, g);
    if (o.trace) {
      a.setAttribute('pathLength', '1');
      a.classList.add('trace');
      a.style.setProperty('--d', `${(o.trace.delay || 0) + i * (o.trace.stagger ?? 0.04)}s`);
      a.style.setProperty('--t', `${o.trace.dur || 0.5}s`);
    }
    made.push(a);
  });
  return made;
}
/** un tratto 'd' grezzo (tratteggi, scarabocchi) */
export function raw(g, d, o = {}) {
  const a = el('path', { d, fill: 'none', stroke: o.color || 'var(--ink)', 'stroke-width': o.w || 1, 'stroke-linecap': o.cap || 'round', 'stroke-linejoin': 'round', opacity: o.opacity ?? 1, class: o.cls }, g);
  if (o.trace) { a.setAttribute('pathLength', '1'); a.classList.add('trace'); a.style.setProperty('--d', `${o.trace.delay || 0}s`); a.style.setProperty('--t', `${o.trace.dur || 0.5}s`); }
  if (o.blend) a.style.mixBlendMode = o.blend;
  return a;
}
