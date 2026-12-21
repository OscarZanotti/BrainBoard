/* BrainBoard — prototipo "Costellazione". Vanilla JS + Three.js r160 (globale THREE). */
(() => {
'use strict';

/* ================= DATI ================= */
const CATS = [
  { id: 'logica',  name: 'Logica',        star: 'Ratio',     roman: 'I'   },
  { id: 'visuale', name: 'Logica visiva', star: 'Visus',     roman: 'II'  },
  { id: 'numeri',  name: 'Numeri',        star: 'Numerus',   roman: 'III' },
  { id: 'memoria', name: 'Memoria',       star: 'Mnemosyne', roman: 'IV'  },
  { id: 'parole',  name: 'Parole',        star: 'Verbum',    roman: 'V'   },
];
const CAT_IDX = Object.fromEntries(CATS.map((c, i) => [c.id, i]));
const RAW = [
  ['torri','Torri','Posiziona le torri','Una torre su ogni riga e colonna.','logica'],
  ['orbita','Orbita','Sistemazione cosmica','Conta i pianeti nelle righe e nelle colonne.','logica'],
  ['circuito','Circuito','Collega la corrente','Ruota i pezzi e completa una catena di collegamenti.','logica'],
  ['bilancia','Bilancia','Deduzione in equilibrio','Deduci il peso di ogni forma dagli indizi.','logica'],
  ['sentiero','Sentiero','Trova la strada, un passo alla volta','Attraversa il reticolo raccogliendo i segnali in ordine, senza tornare sulle caselle già visitate.','visuale'],
  ['nonogram','Nonogram','Logica visiva','Colora le caselle seguendo gli indizi e scopri la figura nascosta.','visuale'],
  ['mosaico','Mosaico','Ricostruisci la stampa','Scambia le tessere per ricreare il modello di forme e colori.','visuale'],
  ['sudoku','Sudoku','Numeri e deduzione','Completa la griglia con tutti i numeri.','numeri'],
  ['somma','Somma','Tessere numeriche','Scegli le tessere giuste e raggiungi il totale indicato.','numeri'],
  ['serie','Serie','Ritmo e deduzione','Scopri la regola e completa le sequenze di numeri.','numeri'],
  ['frazioni','Frazioni','Quantità a colpo d’occhio','Riconosci le quantità equivalenti confrontando barre colorate.','numeri'],
  ['eco','Eco','Ricorda la sequenza','Memorizza sequenze di caselle e ripeti l’ordine.','memoria'],
  ['duo','Duo','Coppie per associazione','Ricorda le carte e abbina ciascuna figura alla sua parola.','memoria'],
  ['lampo','Lampo','Occhio al dettaglio','Scova l’unico simbolo diverso, griglia dopo griglia.','memoria'],
  ['anagrammi','Anagrammi','Ricomponi le lettere','Riordina le lettere e scopri le parole grazie ai loro indizi.','parole'],
  ['lessico','Lessico','Scova l’intruso','Scegli la parola che non appartiene alla categoria.','parole'],
  ['alfabeto','Alfabeto','Dalla A alla Z','Metti in ordine alfabetico le parole, una alla volta.','parole'],
];
const GAMES = RAW.map(([id, title, subtitle, description, cat], i) => ({ id, title, subtitle, description, cat: CAT_IDX[cat], idx: i, no: String(i + 1).padStart(2, '0') }));
const GAME = Object.fromEntries(GAMES.map(g => [g.id, g]));

// dati di esempio
const DONE = { sudoku: '6′42″', eco: '1′18″', torri: '2′05″', anagrammi: '3′31″', sentiero: '4′12″' };
const favs = new Set(['nonogram', 'lampo']);
const STREAK = 4, NICK = 'Ospite';
const TODAY = new Date(2026, 11, 21);

/* ================= PALETTE (unica fonte di colore per UI e scena) ================= */
const PALETTES = {
  sage:     { name: 'Salvia',  note: 'carta salvia, vermiglione', paper: '#ecefe6', paper2: '#e1e6d9', ink: '#1b2a22', accent: '#c23b14', onAccent: '#fff7f0' },
  rose:     { name: 'Petalo',  note: 'carta cipria, cremisi',     paper: '#f5ebe7', paper2: '#ecdcd6', ink: '#2a1a1f', accent: '#b4203f', onAccent: '#fff5f6' },
  lavender: { name: 'Lavanda', note: 'carta lilla, oltremare',    paper: '#eeecf4', paper2: '#e2dfee', ink: '#1d1a33', accent: '#3b3fc4', onAccent: '#f6f5ff' },
  ocean:    { name: 'Marea',   note: 'carta nebbia, corallo',     paper: '#e7eef0', paper2: '#d9e4e7', ink: '#0f2531', accent: '#bd3f1c', onAccent: '#fff6f1' },
  sand:     { name: 'Sabbia',  note: 'carta avorio, cobalto',     paper: '#f3ecdf', paper2: '#e9dfcc', ink: '#2a2118', accent: '#2448b0', onAccent: '#f5f7ff' },
};
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/* ================= AMBIENTE ================= */
const $ = s => document.querySelector(s);
const body = document.body;
const mqRM = matchMedia('(prefers-reduced-motion: reduce)');
let RM = mqRM.matches;
let kbd = false;
addEventListener('keydown', () => { kbd = true; }, true);
addEventListener('pointerdown', () => { kbd = false; }, true);
mqRM.addEventListener?.('change', e => { RM = e.matches; wake(); });

/* ================= GEOMETRIA DEL CERVELLO ================= */
// rand deterministico
let seed = 20261221;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const NEUTRAL = 5;
const nodes = []; // {p:[x,y,z], r:region, n:[nx,ny,nz]}
(function buildBrain() {
  const Y0 = 0.1;
  const GA = Math.PI * (3 - Math.sqrt(5));
  for (const s of [-1, 1]) {
    const N = 760;
    for (let i = 0; i < N; i++) {
      const y = 1 - (i + 0.5) / N * 2, rr = Math.sqrt(1 - y * y), th = i * GA;
      let d = [Math.cos(th) * rr, y, Math.sin(th) * rr];
      d = d.map(v => v + (rnd() - 0.5) * 0.05);
      const L = Math.hypot(...d); d = d.map(v => v / L);
      const lat = d[0] * s; // >0 lato esterno
      if (lat < -0.8) continue; // parete mediale: lascia aperta la scissura
      const rx = lat < 0 ? 0.2 : 0.56;
      const ry = d[1] < 0 ? 0.36 : 0.64;
      const rz = d[2] > 0 ? 0.86 : 0.92;
      let p = [d[0] * rx, d[1] * ry, d[2] * rz];
      // volta più alta davanti, più bassa dietro
      p[1] *= 1 + 0.08 * d[2];
      // lobo temporale: scende in basso e in avanti
      const tb = Math.exp(-((lat - 0.65) ** 2 + (d[1] + 0.62) ** 2 + (d[2] - 0.25) ** 2) / 0.16);
      p[0] += s * 0.05 * tb; p[1] -= 0.16 * tb; p[2] += 0.04 * tb;
      // circonvoluzioni
      const g = 1 + 0.03 * Math.sin(d[0] * 11 + d[2] * 7) * Math.sin(d[1] * 13 - d[2] * 5) + 0.018 * Math.sin(d[2] * 23 + d[1] * 9);
      p = p.map(v => v * g);
      p[0] += s * 0.22; p[1] += Y0;
      nodes.push({ p, r: -1, lat, d, part: 'c' });
    }
  }
  // cervelletto
  const NC = 300;
  for (let i = 0; i < NC; i++) {
    const y = 1 - (i + 0.5) / NC * 2, rr = Math.sqrt(1 - y * y), th = i * GA;
    const d = [Math.cos(th) * rr, y, Math.sin(th) * rr];
    if (d[1] > 0.3 || d[2] > 0.55) continue;
    const g = 1 + 0.04 * Math.sin(d[1] * 30);
    const p = [d[0] * 0.46 * g, d[1] * 0.21 * g - 0.36 + Y0, d[2] * 0.27 * g - 0.56];
    nodes.push({ p, r: 3, d, part: 'b' });
  }
  // tronco
  for (let i = 0; i < 26; i++) {
    const t = i / 25, a = i * 2.4;
    nodes.push({ p: [Math.cos(a) * 0.075, -0.3 - t * 0.42 + Y0, -0.2 + Math.sin(a) * 0.075 - t * 0.1], r: NEUTRAL, d: [Math.cos(a), 0, Math.sin(a)], part: 's' });
  }
  // regioni
  const C = [[0, 0.36, 0.6], [0, 0.12, -0.92], [0, 0.6, -0.28]];
  for (const n of nodes) {
    if (n.part !== 'c') continue;
    const p = n.p;
    let best = 9, bi = 0;
    C.forEach((c, i) => { const dd = (p[0] * 0.55 - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (dd < best) { best = dd; bi = i; } });
    // temporale (bilaterale)
    const dt = (Math.abs(p[0]) - 0.66) ** 2 * 0.8 + (p[1] - (-0.18)) ** 2 * 1.3 + (p[2] - 0.12) ** 2;
    if (dt < best) bi = 4;
    n.r = bi;
  }
  for (const n of nodes) {
    const c = [n.p[0], n.p[1] - 0.05, n.p[2]];
    const L = Math.hypot(...c) || 1; n.n = c.map(v => v / L);
    n.size = 0.007 + Math.pow(rnd(), 3.2) * 0.018;
  }
})();

// archi: vicini più prossimi nella stessa regione (le giunture tra regioni restano vuote, come confini)
const edges = [];
(function buildEdges() {
  const key = new Set();
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i], cand = [];
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const b = nodes[j];
      const d = (a.p[0] - b.p[0]) ** 2 + (a.p[1] - b.p[1]) ** 2 + (a.p[2] - b.p[2]) ** 2;
      if (d < 0.017) cand.push([d, j]);
    }
    cand.sort((x, y) => x[0] - y[0]);
    let k = 0;
    for (const [, j] of cand) {
      if (k >= 3) break;
      if (nodes[j].r !== a.r) continue;
      const kk = i < j ? i + '_' + j : j + '_' + i;
      if (key.has(kk)) { k++; continue; }
      key.add(kk); edges.push([i, j]); k++;
    }
  }
})();

// stelle (giochi) — campionamento del punto più lontano dentro la regione, sul lato "esposto"
const regionInfo = CATS.map(() => ({ nodes: [], dir: [0, 0, 1], anchors: [], stars: [] }));
nodes.forEach((n, i) => { if (n.r < 5) regionInfo[n.r].nodes.push(i); });
regionInfo.forEach((R, ri) => {
  let c = [0, 0, 0];
  let cnt = 0;
  for (const i of R.nodes) { const p = nodes[i].p; if (p[0] > 0.02) continue; c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; cnt++; }
  R.centroid = c.map(v => v / cnt);
  const cc = [R.centroid[0], R.centroid[1] - 0.05, R.centroid[2]], L = Math.hypot(...cc); R.dir = cc.map(v => v / L);
  const score = i => { const n = nodes[i]; return n.n[0] * R.dir[0] + n.n[1] * R.dir[1] + n.n[2] * R.dir[2]; };
  // ancore etichetta (Parole: due lati)
  const sides = [-1, 1];
  for (const sd of sides) {
    const dir = [sd * Math.abs(R.dir[0]), R.dir[1], R.dir[2]];
    let best = -9, bi = R.nodes[0];
    for (const i of R.nodes) { const n = nodes[i]; if (Math.sign(n.p[0] || 1) !== sd) continue; const s = n.n[0] * dir[0] + n.n[1] * dir[1] + n.n[2] * dir[2]; if (s > best) { best = s; bi = i; } }
    R.anchors.push(bi);
  }
  // stelle
  const games = GAMES.filter(g => g.cat === ri);
  const pool = R.nodes.filter(i => nodes[i].p[0] < -0.02);
  const core = pool.reduce((b, i) => score(i) > score(b) ? i : b, pool[0]);
  const cp = nodes[core].p, RAD = ri === 3 ? 0.36 : 0.42;
  const cands = pool.filter(i => { const p = nodes[i].p; return (p[0] - cp[0]) ** 2 + (p[1] - cp[1]) ** 2 + (p[2] - cp[2]) ** 2 < RAD * RAD; });
  const picked = [];
  let first = cands.reduce((b, i) => { const p = nodes[i].p, q = nodes[b].p; return p[1] + p[2] * 0.3 > q[1] + q[2] * 0.3 ? i : b; }, cands[0]);
  // la prima stella leggermente fuori centro, così la figura è ariosa
  picked.push(first);
  while (picked.length < games.length) {
    let bi = -1, bd = -1;
    for (const i of cands) {
      let md = 9;
      for (const j of picked) { const a = nodes[i].p, b = nodes[j].p; md = Math.min(md, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2); }
      md *= 0.6 + 0.4 * score(i);
      if (md > bd) { bd = md; bi = i; }
    }
    picked.push(bi);
  }
  // catena per la figura: vicino più prossimo
  const order = [picked[0]], rest = picked.slice(1);
  while (rest.length) {
    const last = nodes[order[order.length - 1]].p;
    let bk = 0, bd = 9;
    rest.forEach((j, k) => { const b = nodes[j].p; const d = (last[0] - b[0]) ** 2 + (last[1] - b[1]) ** 2 + (last[2] - b[2]) ** 2; if (d < bd) { bd = d; bk = k; } });
    order.push(rest.splice(bk, 1)[0]);
  }
  games.forEach((g, k) => {
    const n = nodes[order[k]];
    g.pos = n.p.map((v, a) => v + n.n[a] * 0.025);
    g.normal = n.n;
    R.stars.push(g);
  });
  const m = [0, 0, 0]; R.stars.forEach(g => g.pos.forEach((v, a) => m[a] += v / R.stars.length));
  R.starMean = m;
  const sd = [0, 0, 0]; R.stars.forEach(g => g.normal.forEach((v, a) => sd[a] += v));
  const sl = Math.hypot(...sd); R.starDir = sd.map(v => v / sl);
  R.starRad = Math.max(...R.stars.map(g => Math.hypot(g.pos[0] - m[0], g.pos[1] - m[1], g.pos[2] - m[2])));
  R.figure = [];
  for (let k = 0; k < R.stars.length - 1; k++) R.figure.push([R.stars[k], R.stars[k + 1]]);
  if (R.stars.length === 4) R.figure.push([R.stars[3], R.stars[1]]);
});

/* ================= THREE ================= */
const canvas = $('#scene');
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: DPR < 2, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(DPR);
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const FOV = 30;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
const brain = new THREE.Group();
brain.rotation.order = 'XYZ';
scene.add(brain);

const U = {
  uTime: { value: 0 }, uPix: { value: DPR }, uScale: { value: 400 },
  uFocus: { value: -1 }, uFocusMix: { value: 0 }, uReveal: { value: 0 }, uBreath: { value: 1 },
  uPulse: { value: 1 }, uDebug: { value: 0 }, uDraw: { value: 1 }, uSel: { value: -1 }, uRes: { value: new THREE.Vector2(1, 1) },
  uInk: { value: new THREE.Color() }, uAccent: { value: new THREE.Color() }, uPaper: { value: new THREE.Color() },
};

const COMMON = /* glsl */`
uniform float uDebug;
uniform float uTime, uPix, uScale, uFocus, uFocusMix, uReveal, uBreath, uPulse, uDraw, uSel;
uniform vec2 uRes;
uniform vec3 uInk, uAccent, uPaper;
float isFocus(float r){ return 1.0 - step(0.5, abs(r - uFocus)); }
float focusAlpha(float r, float lo){ return mix(1.0, mix(lo, 1.0, isFocus(r)), uFocusMix); }
`;
const VCOMMON = COMMON + `float facing(vec3 n){ vec3 vn = normalize(normalMatrix * n); return smoothstep(-0.35, 0.45, vn.z); }
`;

// --- nodi ---
{
  const n = nodes.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const aR = new Float32Array(n), aS = new Float32Array(n), aP = new Float32Array(n), aD = new Float32Array(n);
  nodes.forEach((o, i) => {
    pos.set(o.p, i * 3); nor.set(o.n, i * 3);
    aR[i] = o.r; aS[i] = o.size; aP[i] = rnd() * 6.283;
    aD[i] = THREE.MathUtils.clamp((o.p[2] + 1.1) / 2.4, 0, 1) * 0.55 + rnd() * 0.12;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aRegion', new THREE.BufferAttribute(aR, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(aS, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(aP, 1));
  geo.setAttribute('aDelay', new THREE.BufferAttribute(aD, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: VCOMMON + `
      attribute float aRegion, aSize, aPhase, aDelay;
      varying float vA; varying float vF; varying float vR;
      void main(){
        vR = aRegion;
        float br = 1.0 + uBreath * 0.012 * sin(uTime * 1.1 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position * br, 1.0);
        gl_Position = projectionMatrix * mv;
        float rev = smoothstep(aDelay, aDelay + 0.3, uReveal);
        float f = isFocus(aRegion) * uFocusMix;
        vF = f;
        vA = rev * focusAlpha(aRegion, 0.1) * mix(0.14, 0.85, facing(normal));
        gl_PointSize = clamp(aSize * (1.0 + 0.2 * f) * uScale * uPix / -mv.z, 1.5, 9.0 * uPix) * mix(0.2, 1.0, rev);
      }`,
    fragmentShader: COMMON + `
      varying float vA; varying float vF; varying float vR;
      void main(){
        vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0;
        float a = 1.0 - smoothstep(0.72, 1.0, r);
        if (a < 0.01) discard;
        vec3 dc = vR < 0.5 ? vec3(1,0,0) : vR < 1.5 ? vec3(0,.6,0) : vR < 2.5 ? vec3(0,0,1) : vR < 3.5 ? vec3(1,.6,0) : vR < 4.5 ? vec3(.7,0,.9) : vec3(.5);
        gl_FragColor = vec4(mix(uInk, dc, uDebug), mix(a * vA * 0.9, a, uDebug));
      }`,
  });
  const pts = new THREE.Points(geo, mat); pts.renderOrder = 2; pts.frustumCulled = false;
  brain.add(pts);
}

// --- archi (sinapsi) con impulsi che viaggiano ---
{
  const m = edges.length, pos = new Float32Array(m * 6), nor = new Float32Array(m * 6);
  const aT = new Float32Array(m * 2), aR = new Float32Array(m * 2), aP = new Float32Array(m * 2), aD = new Float32Array(m * 2);
  edges.forEach(([i, j], k) => {
    pos.set(nodes[i].p, k * 6); pos.set(nodes[j].p, k * 6 + 3);
    nor.set(nodes[i].n, k * 6); nor.set(nodes[j].n, k * 6 + 3);
    aT[k * 2] = 0; aT[k * 2 + 1] = 1;
    aR[k * 2] = aR[k * 2 + 1] = nodes[i].r;
    const ph = rnd(); aP[k * 2] = aP[k * 2 + 1] = ph;
    const dl = THREE.MathUtils.clamp((nodes[i].p[2] + 1.1) / 2.4, 0, 1) * 0.55 + 0.25;
    aD[k * 2] = aD[k * 2 + 1] = dl;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  geo.setAttribute('aRegion', new THREE.BufferAttribute(aR, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(aP, 1));
  geo.setAttribute('aDelay', new THREE.BufferAttribute(aD, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: VCOMMON + `
      attribute float aT, aRegion, aPhase, aDelay;
      varying float vT; varying float vA; varying float vPh; varying float vF;
      void main(){
        float br = 1.0 + uBreath * 0.012 * sin(uTime * 1.1 + aPhase * 6.283);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position * br, 1.0);
        vT = aT; vPh = aPhase;
        vF = isFocus(aRegion) * uFocusMix;
        vA = smoothstep(aDelay, aDelay + 0.25, uReveal) * focusAlpha(aRegion, 0.12) * mix(0.2, 1.0, facing(normal));
      }`,
    fragmentShader: COMMON + `
      varying float vT; varying float vA; varying float vPh; varying float vF;
      void main(){
        float on = step(0.86 - vF * 0.2, fract(vPh * 7.31));
        float s = fract(uTime * (0.22 + vPh * 0.18) + vPh) * 1.8 - 0.4;
        float p = on * uPulse * exp(-pow((vT - s) * 5.0, 2.0));
        float base = mix(0.2, 0.34, vF);
        gl_FragColor = vec4(mix(uInk, uAccent, min(1.0, p * 1.4)), vA * (base + p * 0.75));
      }`,
  });
  const lines = new THREE.LineSegments(geo, mat); lines.renderOrder = 1; lines.frustumCulled = false;
  brain.add(lines);
}

// --- figure delle costellazioni: linee spesse in spazio schermo ---
{
  const segs = [];
  regionInfo.forEach((R, ri) => R.figure.forEach(([a, b]) => segs.push([a.pos, b.pos, ri])));
  const n = segs.length;
  const pos = new Float32Array(n * 12), oth = new Float32Array(n * 12), nor = new Float32Array(n * 12);
  const side = new Float32Array(n * 4), aT = new Float32Array(n * 4), aR = new Float32Array(n * 4), idx = [];
  segs.forEach(([a, b, r], k) => {
    const v = [[a, b, 1, 0], [a, b, -1, 0], [b, a, -1, 1], [b, a, 1, 1]];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.05, (a[2] + b[2]) / 2];
    v.forEach(([p, o, sd, t], q) => {
      const i = k * 4 + q;
      pos.set(p, i * 3); oth.set(o, i * 3); nor.set(mid, i * 3);
      side[i] = sd; aT[i] = t; aR[i] = r;
    });
    const o = k * 4; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aOther', new THREE.BufferAttribute(oth, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  geo.setAttribute('aRegion', new THREE.BufferAttribute(aR, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: VCOMMON + `
      attribute vec3 aOther; attribute float aSide, aT, aRegion;
      varying float vT; varying float vF; varying float vA;
      void main(){
        vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec4 b = projectionMatrix * modelViewMatrix * vec4(aOther, 1.0);
        vec2 sa = a.xy / a.w * uRes, sb = b.xy / b.w * uRes;
        vec2 d = normalize(sb - sa); vec2 nn = vec2(-d.y, d.x);
        float f = isFocus(aRegion);
        float w = mix(1.5, mix(0.8, 2.0, f), uFocusMix) * uPix;
        a.xy += nn * aSide * w / uRes * a.w;
        gl_Position = a;
        vT = aT; vF = f * uFocusMix;
        vA = smoothstep(0.75, 1.0, uReveal) * focusAlpha(aRegion, 0.12) * mix(0.3, 1.0, facing(normal));
      }`,
    fragmentShader: COMMON + `
      varying float vT; varying float vF; varying float vA;
      void main(){
        if (vF > 0.5 && vT > uDraw) discard;
        vec3 c = mix(uInk, uAccent, vF);
        gl_FragColor = vec4(c, vA * mix(0.7, 0.95, vF));
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 3; mesh.frustumCulled = false;
  brain.add(mesh);
}

// --- stelle (giochi) ---
let starMat;
{
  const n = GAMES.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const aR = new Float32Array(n), aDone = new Float32Array(n), aFav = new Float32Array(n), aI = new Float32Array(n);
  GAMES.forEach((g, i) => { pos.set(g.pos, i * 3); nor.set(g.normal, i * 3); aR[i] = g.cat; aDone[i] = DONE[g.id] ? 1 : 0; aI[i] = i; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aRegion', new THREE.BufferAttribute(aR, 1));
  geo.setAttribute('aDone', new THREE.BufferAttribute(aDone, 1));
  geo.setAttribute('aFav', new THREE.BufferAttribute(aFav, 1));
  geo.setAttribute('aIdx', new THREE.BufferAttribute(aI, 1));
  starMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: VCOMMON + `
      attribute float aRegion, aDone, aFav, aIdx;
      varying float vA; varying float vDone; varying float vSel; varying float vF; varying float vPx;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float f = isFocus(aRegion) * uFocusMix;
        float sel = 1.0 - step(0.5, abs(aIdx - uSel));
        vSel = sel; vDone = aDone; vF = f;
        vA = smoothstep(0.7, 1.0, uReveal) * focusAlpha(aRegion, 0.14) * mix(0.3, 1.0, facing(normal));
        float s = 0.05 * mix(1.0, mix(0.6, 1.05, isFocus(aRegion)), uFocusMix) * (1.0 + sel * 0.25);
        gl_PointSize = s * uScale * uPix / -mv.z * 2.2;
        vPx = gl_PointSize;
      }`,
    fragmentShader: COMMON + `
      varying float vA; varying float vDone; varying float vSel; varying float vF; varying float vPx;
      float ring(float r, float c, float w, float aa){ return 1.0 - smoothstep(w - aa, w + aa, abs(r - c)); }
      void main(){
        vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0 * 2.2; // 1.0 = raggio stella
        float aa = 2.2 * 2.0 / vPx * 1.2;
        vec4 o = vec4(0.0);
        // velatura acquerello
        float wash = (1.0 - smoothstep(0.2, 2.1, r)) * mix(0.10, 0.26, vDone) * (0.5 + 0.5 * vF + vSel);
        o = vec4(mix(uInk, uAccent, max(vDone, vSel)), wash);
        // raggi (solo completate)
        float ray = vDone * (1.0 - smoothstep(0.0, aa * 0.9, min(abs(q.x), abs(q.y)) * 4.4)) * (1.0 - smoothstep(0.9, 2.15, r)) * step(1.0, r);
        o = mix(o, vec4(uAccent, 1.0), ray * 0.85);
        // corpo
        float disk = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
        vec3 fill = mix(uPaper, uAccent, vDone);
        o = mix(o, vec4(fill, 1.0), disk);
        float rimC = vDone > 0.5 ? 1.0 : 0.88;
        o = mix(o, vec4(vDone > 0.5 ? uAccent : uInk, 1.0), ring(r, rimC, vDone > 0.5 ? 0.0 : 0.11, aa));
        // centro: punto d'inchiostro per le stelle da accendere
        o = mix(o, vec4(uInk, 1.0), (1.0 - vDone) * (1.0 - smoothstep(0.24 - aa, 0.24 + aa, r)));
        // anello di selezione
        o = mix(o, vec4(uAccent, 1.0), vSel * ring(r, 1.55, 0.05, aa));
        o.a *= vA;
        if (o.a < 0.01) discard;
        gl_FragColor = o;
      }`,
  });
  const pts = new THREE.Points(geo, starMat); pts.renderOrder = 4; pts.frustumCulled = false;
  brain.add(pts);
}

// --- reticolo: un'eclittica tratteggiata con tacche, come su una sfera armillare ---
{
  const v = [], R = 1.32;
  for (let i = 0; i < 180; i++) {
    if (i % 2) continue;
    const a0 = i / 180 * Math.PI * 2, a1 = (i + 1.2) / 180 * Math.PI * 2;
    v.push(Math.cos(a0) * R, -0.02, Math.sin(a0) * R * 0.86, Math.cos(a1) * R, -0.02, Math.sin(a1) * R * 0.86);
  }
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * Math.PI * 2, l = i % 9 === 0 ? 0.09 : 0.04;
    v.push(Math.cos(a) * R, -0.02, Math.sin(a) * R * 0.86, Math.cos(a) * (R + l), -0.02, Math.sin(a) * (R + l) * 0.86);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: VCOMMON + `varying float vZ; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vZ = mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: COMMON + `varying float vZ; void main(){ gl_FragColor = vec4(uInk, 0.22 * smoothstep(0.6, 1.0, uReveal) * (1.0 - uFocusMix * 0.85)); }`,
  });
  const ring = new THREE.LineSegments(geo, mat); ring.renderOrder = 0; ring.frustumCulled = false;
  brain.add(ring);
}

/* ================= CAMERA / STATO ================= */
const HOME_ROT = { x: 0.2, y: 1.42 };
const st = {
  mode: 'intro', area: -1, game: null,
  rot: { x: HOME_ROT.x, y: HOME_ROT.y }, tgt: { x: HOME_ROT.x, y: HOME_ROT.y }, vel: { x: 0, y: 0 },
  dist: 6, tDist: 6, look: [0, 0, 0], zoom: 1, dy: 0, tDy: 0, fm: 0, tFm: 0, reveal: 0, draw: 1, free: true,
};
let W = 1, H = 1, homeDist = 5, layout = { top: 150, bottom: 640 };

function measureLayout() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  U.uScale.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
  U.uRes.value.set(W * DPR, H * DPR);
  const m = $('#mast').getBoundingClientRect();
  const lg = (st.mode === 'area' ? $('#areanav') : $('#legend')).getBoundingClientRect();
  layout.top = m.bottom + 14; layout.bottom = lg.top - 6;
  const avail = Math.max(160, Math.min(W * 0.98, (layout.bottom - layout.top) * 1.04));
  const R = 1.0;
  homeDist = R * (H / 2) / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * avail / 2);
  setTargets();
  measureLabels();
}

function setTargets() {
  const mid = (layout.top + layout.bottom) / 2;
  if (st.mode === 'area') {
    const R = regionInfo[st.area], th = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const fit = Math.max(R.starRad / (0.56 * th * Math.min(camera.aspect, 0.9)), R.starRad / (0.3 * th));
    st.tDist = Math.min(homeDist * 0.8, fit) * (st.game ? 0.92 : 1) * st.zoom;
    if (st.game) {
      const sheetTop = H - (sheet.offsetHeight || H * 0.55);
      st.tDy = (layout.top + sheetTop) / 2 - H / 2;
    } else st.tDy = mid - H / 2;
  } else {
    st.tDist = homeDist * st.zoom;
    st.tDy = mid - H / 2;
  }
}

function orientFor(ri) {
  const R = regionInfo[ri];
  const c = R.starDir;
  let y = -Math.atan2(c[0], c[2]);
  const rho = Math.hypot(c[0], c[2]);
  let x = THREE.MathUtils.clamp(Math.atan2(c[1], rho) * 0.7, -0.45, 0.6);
  return { x, y };
}
const wrapTo = (cur, t) => cur + Math.atan2(Math.sin(t - cur), Math.cos(t - cur));

/* ================= RENDER LOOP ================= */
let running = false, last = 0, lastInput = performance.now(), activeUntil = 0, drawStart = 0;
const IDLE_MS = 22000;
const _lw = new THREE.Vector3();
const ORIGIN = [0, 0, 0];
const lookTarget = () => st.mode === 'area' ? (st.game ? st.game.pos : regionInfo[st.area].starMean) : ORIGIN;
function wake(ms = 0) {
  const now = performance.now();
  activeUntil = Math.max(activeUntil, now + Math.max(ms, 3500));
  if (!running && !document.hidden) { running = true; last = now; requestAnimationFrame(frame); }
}
function input() { lastInput = performance.now(); activeUntil = lastInput + IDLE_MS; wake(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(4000); });

function frame(now) {
  if (document.hidden) { running = false; return; }
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  const k = RM ? 40 : 5.2, a = 1 - Math.exp(-dt * k);

  if (drag.n === 0 && st.free) {
    st.rot.y += st.vel.y * dt; st.rot.x += st.vel.x * dt;
    const damp = Math.exp(-dt * 3.4); st.vel.x *= damp; st.vel.y *= damp;
    st.rot.x = THREE.MathUtils.clamp(st.rot.x, -1.1, 1.1);
    st.tgt.x = st.rot.x; st.tgt.y = st.rot.y;
  }
  // auto-rotazione lenta in home (mai con movimento ridotto)
  if (st.mode === 'home' && !RM && drag.n === 0) {
    const since = now - lastInput;
    const ramp = THREE.MathUtils.clamp((since - 2600) / 1800, 0, 1) * THREE.MathUtils.clamp((activeUntil - now) / 2500, 0, 1);
    const w = 0.075 * ramp * dt;
    st.tgt.y += w; if (st.free) st.rot.y += w;
  }
  if (!st.free || drag.n) { st.rot.x += (st.tgt.x - st.rot.x) * a; st.rot.y += (st.tgt.y - st.rot.y) * a; }
  st.dist += (st.tDist - st.dist) * a;
  st.dy += (st.tDy - st.dy) * a;
  st.fm += (st.tFm - st.fm) * (RM ? 1 : 1 - Math.exp(-dt * 4.2));
  if (st.mode === 'intro' || st.reveal < 1) st.reveal = Math.min(1, st.reveal + dt / (RM ? 0.15 : 1.15));
  st.draw = RM ? 1 : Math.min(1, (now - drawStart) / 900);

  brain.rotation.set(st.rot.x, st.rot.y, 0);
  // la camera guarda il punto d'interesse (centro, regione o stella scelta)
  const lt = lookTarget();
  for (let i = 0; i < 3; i++) st.look[i] += (lt[i] - st.look[i]) * a;
  brain.updateMatrixWorld();
  _lw.set(st.look[0], st.look[1], st.look[2]).applyMatrix4(brain.matrixWorld);
  camera.position.set(_lw.x, _lw.y, _lw.z + st.dist);
  camera.lookAt(_lw);
  camera.setViewOffset(W, H, 0, -st.dy, W, H);
  U.uTime.value = now / 1000;
  U.uBreath.value = RM ? 0 : 1; U.uPulse.value = RM ? 0 : 1;
  U.uFocusMix.value = st.fm; U.uReveal.value = st.reveal; U.uDraw.value = st.draw;
  brain.updateMatrixWorld();
  renderer.render(scene, camera);
  updateLabels(); snapLabels = false;

  const settled = Math.abs(st.tgt.x - st.rot.x) + Math.abs(st.tgt.y - st.rot.y) + Math.abs(st.tDist - st.dist) / 5 + Math.abs(st.tDy - st.dy) / 100 + Math.abs(st.tFm - st.fm) < 0.002
    && Math.abs(st.vel.x) + Math.abs(st.vel.y) < 0.002 && Math.abs(st.look[0]-lookTarget()[0]) < 0.002 && st.reveal >= 1 && st.draw >= 1;
  if (now > activeUntil && settled && drag.n === 0) { snapLabels = true; updateLabels(); snapLabels = false; running = false; return; }
  requestAnimationFrame(frame);
}

/* ================= PROIEZIONI ================= */
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3();
function project(p, nrm, out) {
  _v.set(p[0], p[1], p[2]).applyMatrix4(brain.matrixWorld);
  _c.copy(camera.position).sub(_v).normalize();
  _n.set(nrm[0], nrm[1], nrm[2]).applyQuaternion(brain.quaternion);
  out.f = _n.dot(_c);
  _v.project(camera);
  out.x = (_v.x + 1) / 2 * W; out.y = (1 - _v.y) / 2 * H;
  return out;
}

/* ================= ETICHETTE DOM ================= */
const labelsEl = $('#labels'), leaders = $('#leaders');
const SVGNS = 'http://www.w3.org/2000/svg';
const regionLabels = CATS.map((c, ri) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'lab'; b.dataset.region = ri;
  const done = GAMES.filter(g => g.cat === ri && DONE[g.id]).length, tot = GAMES.filter(g => g.cat === ri).length;
  b.innerHTML = `<span class="nm">${c.star}</span><span class="ct mono"><span>${c.name}</span><span class="pips">${GAMES.filter(g => g.cat === ri).map(g => `<i class="${DONE[g.id] ? 'on' : ''}"></i>`).join('')}</span></span>`;
  b.setAttribute('aria-label', `Costellazione ${c.star}, ${c.name}: ${done} di ${tot} giochi completati oggi`);
  b.addEventListener('click', () => { input(); focusArea(ri); });
  labelsEl.appendChild(b);
  const path = document.createElementNS(SVGNS, 'path'); leaders.appendChild(path);
  const dot = document.createElementNS(SVGNS, 'circle'); dot.setAttribute('r', '2.5'); leaders.appendChild(dot);
  return { el: b, path, dot, w: 100, h: 50, kind: 'r', ri };
});
const gameLabels = GAMES.map(g => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'lab g' + (DONE[g.id] ? ' done' : ''); b.hidden = true; b.tabIndex = -1;
  labelsEl.appendChild(b);
  const path = document.createElementNS(SVGNS, 'path'); leaders.appendChild(path);
  const L = { el: b, path, dot: null, w: 120, h: 70, kind: 'g', g };
  fillGameLabel(L);
  b.addEventListener('click', () => { input(); openGame(g.id); });
  return L;
});
function fillGameLabel(L) {
  const g = L.g, d = DONE[g.id];
  L.el.innerHTML = `<span class="no mono">Nº ${g.no}${favs.has(g.id) ? '<svg class="fv" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8.5-5.2-8.5-11.4A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 8.5 2.6C20.5 15.8 12 21 12 21z"/></svg>' : ''}</span><span class="nm">${g.title}</span><span class="sb">${g.subtitle}</span><span class="st mono">${d ? '● Completata · ' + d : '○ Sfida da giocare'}</span>`;
  L.el.setAttribute('aria-label', `${g.title}, ${g.subtitle}. ${d ? 'Sfida di oggi completata in ' + d.replace('′', ' minuti ').replace('″', ' secondi') : 'Sfida di oggi da giocare'}${favs.has(g.id) ? '. Preferito' : ''}`);
}
function measureLabels() {
  for (const L of [...regionLabels, ...gameLabels]) {
    if (L.el.hidden) continue;
    L.w = L.el.offsetWidth; L.h = L.el.offsetHeight;
  }
}

const _o = { x: 0, y: 0, f: 0 };
let snapLabels = true;
function screenBox(list) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const step = list ? 3 : 7, n = list ? list.length : nodes.length;
  for (let k = 0; k < n; k += step) {
    const nd = nodes[list ? list[k] : k];
    project(nd.p, nd.n, _o);
    if (_o.x < x0) x0 = _o.x; if (_o.x > x1) x1 = _o.x; if (_o.y < y0) y0 = _o.y; if (_o.y > y1) y1 = _o.y;
  }
  return { x0, y0, x1, y1 };
}
function updateLabels() {
  const items = [];
  const area = st.mode === 'area';
  const fade = st.mode === 'intro' ? 0 : 1;
  // centro di riferimento a schermo
  const cen = project(area ? regionInfo[st.area].centroid : [0, 0, 0], [0, 0, 1], { x: 0, y: 0, f: 0 });
  if (!area) {
    regionLabels.forEach((L, ri) => {
      const R = regionInfo[ri];
      let best = null;
      for (const ai of R.anchors) { const n = nodes[ai]; const o = project(n.p, n.n, { x: 0, y: 0, f: 0 }); if (!best || o.f > best.f) best = o; }
      items.push({ L, ax: best.x, ay: best.y, front: best.f > -0.3, done: false });
    });
  } else {
    regionInfo[st.area].stars.forEach(g => {
      const o = project(g.pos, g.normal, { x: 0, y: 0, f: 0 });
      items.push({ L: gameLabels[g.idx], ax: o.x, ay: o.y, front: o.f > -0.1, done: !!DONE[g.id] });
    });
  }
  // riquadro a schermo della figura (cervello intero o regione a fuoco)
  const bb = screenBox(area ? regionInfo[st.area].nodes : null);
  const top = layout.top, bot = layout.bottom, M = 12, GAP = 8;
  const cy = (bb.y0 + bb.y1) / 2;
  items.sort((p, q) => p.ay - q.ay);
  // due file: sopra e sotto la figura, come le didascalie di una tavola
  let up = items.filter(it => it.ay < cy), dn = items.filter(it => it.ay >= cy);
  const fits = row => row.reduce((s, it) => s + it.L.w + GAP, -GAP) <= W - 2 * M;
  while (!fits(up) && up.length > 1) { dn.unshift(up.pop()); }
  while (!fits(dn) && dn.length > 1) { up.push(dn.shift()); }
  const place = (row, isUp) => {
    row.sort((p, q) => p.ax - q.ax);
    for (const it of row) { it.x = it.ax - it.L.w / 2; it.up = isUp; }
    for (let iter = 0; iter < 10; iter++) {
      for (let i = 1; i < row.length; i++) {
        const A = row[i - 1], B = row[i], ov = A.x + A.L.w + GAP - B.x;
        if (ov > 0) { A.x -= ov / 2; B.x += ov / 2; }
      }
      if (row.length) {
        const f = row[0], l = row[row.length - 1];
        if (f.x < M) { const d = M - f.x; row.forEach(it => it.x += d); }
        if (l.x + l.L.w > W - M) { const d = l.x + l.L.w - (W - M); row.forEach(it => it.x -= d); }
      }
    }
    const lift = area ? 16 : 14;
    for (const it of row) {
      it.y = isUp ? Math.max(top, bb.y0 - lift - it.L.h) : Math.min(bot - it.L.h, bb.y1 + lift);
    }
  };
  place(up, true); place(dn, false);
  for (const it of items) {
    const L = it.L;
    // posizioni morbide: le etichette scivolano invece di saltare
    if (L.px == null || snapLabels) { L.px = it.x; L.py = it.y; }
    else { L.px += (it.x - L.px) * 0.22; L.py += (it.y - L.py) * 0.22; }
    it.x = L.px; it.y = L.py;
    L.el.style.transform = `translate3d(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px,0)`;
    L.el.classList.toggle('back', !it.front);
    L.el.classList.toggle('dn', !it.up);
    const ex = Math.max(it.x + 14, Math.min(it.x + L.w - 14, it.ax));
    const ey = it.up ? it.y + L.h - 2 : it.y + 4;
    L.path.setAttribute('d', `M${it.ax.toFixed(1)} ${it.ay.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`);
    L.path.setAttribute('class', it.front ? '' : 'back');
    L.path.style.opacity = fade;
    if (L.dot) { L.dot.setAttribute('cx', it.ax.toFixed(1)); L.dot.setAttribute('cy', it.ay.toFixed(1)); L.dot.style.opacity = it.front ? fade : 0.4 * fade; }
  }
  const shownR = !area, shownG = area;
  regionLabels.forEach(L => { if (!shownR) { L.path.style.opacity = 0; L.dot.style.opacity = 0; } });
  gameLabels.forEach(L => { if (!shownG || L.g.cat !== st.area) L.path.style.opacity = 0; });
}

/* ================= INTERAZIONE TOUCH ================= */
const drag = { n: 0, pts: new Map(), sx: 0, sy: 0, t0: 0, moved: 0, pinch: 0, lastT: 0 };
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  drag.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  drag.n = drag.pts.size;
  if (drag.n === 1) { drag.sx = e.clientX; drag.sy = e.clientY; drag.t0 = performance.now(); drag.moved = 0; st.vel.x = st.vel.y = 0; }
  if (drag.n === 2) { const [a, b] = [...drag.pts.values()]; drag.pinch = Math.hypot(a.x - b.x, a.y - b.y); drag.moved = 99; }
  drag.lastT = performance.now();
  input();
});
canvas.addEventListener('pointermove', e => {
  const p = drag.pts.get(e.pointerId); if (!p) return;
  const now = performance.now(), dtm = Math.max(8, now - drag.lastT) / 1000;
  if (drag.n === 1) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy));
    if (drag.moved > 6) {
      st.free = true;
      const ry = dx * 0.0072, rx = dy * 0.0055;
      st.rot.y += ry; st.rot.x = THREE.MathUtils.clamp(st.rot.x + rx, -1.1, 1.1);
      st.tgt.x = st.rot.x; st.tgt.y = st.rot.y;
      st.vel.y = st.vel.y * 0.6 + (ry / dtm) * 0.4; st.vel.x = st.vel.x * 0.6 + (rx / dtm) * 0.4;
    }
  }
  p.x = e.clientX; p.y = e.clientY;
  if (drag.n === 2) {
    const [a, b] = [...drag.pts.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (drag.pinch > 0) { st.zoom = THREE.MathUtils.clamp(st.zoom * drag.pinch / d, 0.68, 1.35); setTargets(); }
    drag.pinch = d;
  }
  drag.lastT = now;
  input();
});
const endPtr = e => {
  if (!drag.pts.has(e.pointerId)) return;
  drag.pts.delete(e.pointerId);
  const wasTap = drag.n === 1 && drag.moved <= 8 && performance.now() - drag.t0 < 450 && e.type === 'pointerup';
  drag.n = drag.pts.size;
  if (performance.now() - drag.lastT > 90) { st.vel.x = st.vel.y = 0; }
  if (wasTap) handleTap(e.clientX, e.clientY);
  input();
};
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', e => { e.preventDefault(); st.zoom = THREE.MathUtils.clamp(st.zoom * (1 + e.deltaY * 0.001), 0.68, 1.35); setTargets(); input(); }, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());

function handleTap(x, y) {
  const o = { x: 0, y: 0, f: 0 };
  if (st.mode === 'area') {
    let best = null, bd = 46 * 46;
    for (const g of regionInfo[st.area].stars) {
      project(g.pos, g.normal, o);
      const d = (o.x - x) ** 2 + (o.y - y) ** 2;
      if (d < bd && o.f > -0.2) { bd = d; best = g; }
    }
    if (best) return openGame(best.id);
    return home(); // tocco fuori dalle stelle: si torna all'atlante
  } else if (st.mode === 'home') {
    for (const g of GAMES) {
      project(g.pos, g.normal, o);
      if ((o.x - x) ** 2 + (o.y - y) ** 2 < 30 * 30 && o.f > 0) return focusArea(g.cat);
    }
  } else return;
  // nodo più vicino
  let bi = -1, bd = 34 * 34;
  nodes.forEach((n, i) => {
    if (n.r >= 5) return;
    project(n.p, n.n, o);
    if (o.f < 0.05) return;
    const d = (o.x - x) ** 2 + (o.y - y) ** 2;
    if (d < bd) { bd = d; bi = i; }
  });
  if (bi >= 0) {
    const r = nodes[bi].r;
    if (st.mode === 'home' || r !== st.area) return focusArea(r);
    return;
  }
  if (st.mode === 'area') home();
}

/* ================= STATI ================= */
const titleEl = $('#title'), kicker = $('#kicker');
function setTitle(a, b, k) {
  titleEl.classList.add('swap');
  setTimeout(() => {
    titleEl.innerHTML = `${a ? `<span class="t-a">${a}</span>` : ''}<em class="t-b">${b}</em>`;
    kicker.innerHTML = k;
    titleEl.classList.remove('swap');
    measureLayout();
  }, RM ? 0 : 180);
}
function homeTitle() {
  setTitle('Le cinque', 'costellazioni', 'Tocca una costellazione · trascina');
}

function focusArea(ri, silent) {
  if (typeof ri === 'string') ri = CAT_IDX[ri];
  if (ri == null || ri < 0 || ri > 4) return;
  const changed = st.area !== ri || st.mode !== 'area';
  st.mode = 'area'; st.area = ri; body.dataset.mode = 'area';
  U.uFocus.value = ri; st.tFm = 1; st.zoom = 1;
  const o = orientFor(ri);
  st.free = false; st.vel.x = st.vel.y = 0;
  st.tgt.x = o.x; st.tgt.y = wrapTo(st.rot.y, o.y);
  if (changed) drawStart = performance.now();
  const c = CATS[ri], games = regionInfo[ri].stars, done = games.filter(g => DONE[g.id]).length;
  $('#plate').textContent = `Costellazione ${c.roman}`;
  setTitle('', c.star, `${c.name} <span aria-hidden="true">·</span> <b>${done}</b> di ${games.length} stelle accese`);
  regionLabels.forEach(L => { L.el.hidden = true; });
  gameLabels.forEach(L => { const on = L.g.cat === ri; L.el.hidden = !on; L.el.tabIndex = on ? 0 : -1; });
  $('#back').tabIndex = 0;
  const prev = CATS[(ri + 4) % 5], next = CATS[(ri + 1) % 5];
  $('#prev-area span').textContent = prev.star; $('#prev-area').setAttribute('aria-label', `Costellazione precedente: ${prev.star}, ${prev.name}`);
  $('#next-area span').textContent = next.star; $('#next-area').setAttribute('aria-label', `Costellazione successiva: ${next.star}, ${next.name}`);
  snapLabels = true;
  measureLabels(); measureLayout();
  if (!silent && kbd) setTimeout(() => gameLabels.find(L => !L.el.hidden)?.el.focus({ preventScroll: true }), 50);
  wake(1500);
}
function home() {
  closeSheet(true); closePage(true);
  if (st.mode === 'home') return;
  st.mode = 'home'; st.area = -1; body.dataset.mode = 'home';
  st.tFm = 0; st.zoom = 1; st.free = false;
  st.tgt.x = HOME_ROT.x; st.tgt.y = wrapTo(st.rot.y, st.rot.y + 0.0);
  st.tgt.x = THREE.MathUtils.clamp(st.rot.x, -0.2, 0.45);
  $('#plate').textContent = 'Tav. I';
  homeTitle();
  regionLabels.forEach(L => { L.el.hidden = false; });
  gameLabels.forEach(L => { L.el.hidden = true; L.el.tabIndex = -1; });
  $('#back').tabIndex = -1;
  setTimeout(() => { st.free = true; st.tgt.x = st.rot.x; }, RM ? 50 : 1200);
  snapLabels = true;
  measureLabels(); measureLayout();
  input();
}

/* ================= SCHEDA GIOCO ================= */
const sheet = $('#sheet');
let level = 'Normale', lastFocus = null;
function openGame(id) {
  const g = GAME[id]; if (!g) return;
  closePage(true);
  if (st.mode !== 'area' || st.area !== g.cat) focusArea(g.cat, true);
  st.game = g; U.uSel.value = g.idx;
  lastFocus = document.activeElement;
  const c = CATS[g.cat], d = DONE[g.id];
  $('#g-num').textContent = `Nº ${g.no} · ${c.star} · ${c.name}`;
  $('#g-title').textContent = g.title;
  $('#g-sub').textContent = g.subtitle;
  $('#g-desc').textContent = g.description;
  $('#g-date').textContent = '21 dicembre';
  const stEl = $('#g-status'), play = $('#g-play');
  if (d) {
    stEl.className = 'done';
    stEl.innerHTML = `<svg class="seal" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M8 12.4l2.7 2.6L16 9.6" fill="none" stroke="var(--on-accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Completata in ${d}<small>Stessa sfida per tutti, domani una nuova</small>`;
    play.textContent = 'Rivedi'; play.classList.add('quiet');
  } else {
    stEl.className = '';
    stEl.innerHTML = `Ancora da accendere<small>Livello normale · una sola sfida al giorno</small>`;
    play.textContent = 'Gioca'; play.classList.remove('quiet');
  }
  syncFav();
  sheet.hidden = false;
  body.classList.add('sheet-open');
  setTargets();
  requestAnimationFrame(() => { setTargets(); wake(); });
  if (kbd) setTimeout(() => $('#g-close').focus({ preventScroll: true }), 60);
  input();
}
function closeSheet(silent) {
  if (!body.classList.contains('sheet-open')) return;
  body.classList.remove('sheet-open');
  st.game = null; U.uSel.value = -1;
  setTimeout(() => { if (!body.classList.contains('sheet-open')) sheet.hidden = true; }, RM ? 0 : 500);
  setTargets();
  if (!silent && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  input();
}
function syncFav() {
  const g = st.game; if (!g) return;
  const on = favs.has(g.id), b = $('#g-fav');
  b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti');
}
$('#g-fav').addEventListener('click', () => {
  const g = st.game; if (!g) return;
  favs.has(g.id) ? favs.delete(g.id) : favs.add(g.id);
  syncFav(); fillGameLabel(gameLabels[g.idx]); measureLabels(); wake();
  toast(favs.has(g.id) ? 'Aggiunto ai preferiti' : 'Tolto dai preferiti', g.title);
});
$('#g-close').addEventListener('click', () => closeSheet());
$('#scrim').addEventListener('click', () => { closeSheet(); });
document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
  level = b.dataset.lv;
  document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-checked', x === b));
}));
$('#g-play').addEventListener('click', () => toast('Qui parte il gioco', `${st.game.title} · sfida di oggi`));
$('#g-train').addEventListener('click', () => toast('Qui parte il gioco', `${st.game.title} · allenamento ${level.toLowerCase()}`));

let toastT;
function toast(msg, sub) {
  const t = $('#toast');
  t.innerHTML = `<span>${msg}</span>${sub ? `<small>${sub}</small>` : ''}`;
  t.classList.add('on'); clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2200);
}

/* ================= PAGINE STUB ================= */
const page = $('#page');
const PAGES = {
  calendario() {
    const days = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
    const counts = { 2: 3, 3: 5, 4: 2, 6: 1, 7: 4, 8: 6, 9: 3, 11: 2, 12: 7, 13: 4, 15: 3, 16: 2, 18: 4, 19: 6, 20: 3, 21: 5 };
    const first = (new Date(2026, 11, 1).getDay() + 6) % 7;
    let cells = days.map(d => `<span class="h">${d}</span>`).join('');
    for (let i = 0; i < first; i++) cells += `<span class="d out"></span>`;
    for (let d = 1; d <= 31; d++) {
      const c = counts[d] || 0, sz = c ? 3 + c * 1.3 : 0;
      cells += `<span class="d${d === 21 ? ' today' : ''}${d > 21 ? ' out' : ''}" data-d="${d}"><span>${d}</span>${c ? `<i style="width:${sz}px;height:${sz}px"></i>` : '<i style="width:0;height:0"></i>'}</span>`;
    }
    return {
      k: 'Dicembre 2026', t: 'Il <em>calendario</em>',
      b: `<p class="note">Ogni giorno è una stella: più è grande, più sfide hai acceso. La linea unisce la serie in corso.</p>
          <div class="rule-h mono">Dicembre</div><div class="cal" id="cal">${cells}<svg aria-hidden="true"><path id="cal-line"/></svg></div>
          <p class="note" style="margin-top:18px">Serie attuale: <b style="font-style:normal;color:var(--accent)">${STREAK} giorni</b>, dal 18 al 21. <span class="mono" style="font-style:normal;font-size:8.5px;color:var(--ink-3)">esempio</span></p>`,
      after() {
        const cal = $('#cal'), r = cal.getBoundingClientRect();
        const pts = [18, 19, 20, 21].map(d => { const e = cal.querySelector(`[data-d="${d}"] i`).getBoundingClientRect(); return [e.left + e.width / 2 - r.left, e.top + e.height / 2 - r.top]; });
        $('#cal-line').setAttribute('d', 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'));
      },
    };
  },
  preferiti() {
    const list = [...favs].map(id => GAME[id]);
    return {
      k: `${list.length} stelle segnate`, t: 'I <em>preferiti</em>',
      b: list.length ? `<ul class="list">${list.map(g => `<li><button type="button" data-open="${g.id}"><span class="ln">Nº${g.no}</span><span><span class="lt">${g.title}</span><span class="ls">${g.subtitle}</span></span><span class="lc">${CATS[g.cat].star}<br>${DONE[g.id] ? 'completata' : 'da giocare'}</span></button></li>`).join('')}</ul>`
        : `<p class="note">Nessun preferito: tocca il cuore nella scheda di un gioco.</p>`,
    };
  },
  profilo() {
    return {
      k: 'Profilo locale', t: '', b: `<p class="big-name">${NICK}</p>
      <p class="note" style="margin:10px 0 22px">Gioca senza registrazione: i progressi restano su questo dispositivo.</p>
      <div class="stats"><div><b>${STREAK}</b><span>Giorni di serie</span></div><div><b>5<small style="font-size:22px;font-style:italic">/17</small></b><span>Stelle oggi</span></div>
      <div><b>63</b><span>Sfide completate</span></div><div><b>11</b><span>Serie migliore</span></div></div>
      <p class="mono" style="margin-top:14px;font-size:8.5px;color:var(--ink-3)">* dati di esempio</p>`,
    };
  },
  impostazioni() {
    return {
      k: 'Opzioni', t: 'Le <em>impostazioni</em>',
      b: `<div class="rule-h mono">Palette della tavola</div>
      <div class="pals" role="radiogroup" aria-label="Palette">${Object.entries(PALETTES).map(([id, p]) => `
        <button type="button" class="pal" role="radio" aria-checked="${id === curPal}" data-pal="${id}">
          <span class="sw" style="background:${p.paper}"><svg viewBox="0 0 54 40" aria-hidden="true"><path d="M9 29L22 12L36 22L46 9" fill="none" stroke="${p.ink}" stroke-width="1"/><circle cx="9" cy="29" r="2.4" fill="${p.ink}"/><circle cx="22" cy="12" r="3.4" fill="${p.accent}"/><circle cx="36" cy="22" r="2.4" fill="${p.paper}" stroke="${p.ink}"/><circle cx="46" cy="9" r="1.8" fill="${p.ink}"/></svg></span>
          <span><span class="pn">${p.name}</span><span class="pk">${p.note}</span></span><span class="ck" aria-hidden="true"></span></button>`).join('')}</div>
      <div class="rule-h mono">Esperienza</div>
      <button type="button" class="toggle" role="switch" aria-checked="true">Suoni leggeri<span class="sw2"></span></button>
      <button type="button" class="toggle" role="switch" aria-checked="true">Vibrazione<span class="sw2"></span></button>
      <div class="toggle" style="cursor:default"><span>Movimento ridotto<small>${RM ? 'Attivo · segue il sistema' : 'Non attivo · segue il sistema'}</small></span></div>
      <p class="mono" style="margin-top:14px;font-size:8.5px;color:var(--ink-3)">Suoni e vibrazione: interruttori dimostrativi</p>`,
    };
  },
};
function openPage(id) {
  if (id === 'home') { home(); setTab('home'); return; }
  closeSheet(true);
  const P = PAGES[id](); if (!P) return;
  $('#pg-kicker').textContent = P.k;
  $('#pg-title').innerHTML = P.t;
  $('#pg-title').hidden = !P.t;
  $('#pg-body').innerHTML = P.b;
  page.hidden = false; page.scrollTop = 0;
  page.setAttribute('aria-label', id);
  requestAnimationFrame(() => { body.classList.add('page-open'); P.after && P.after(); });
  setTab(id);
  if (kbd) setTimeout(() => $('#pg-back').focus({ preventScroll: true }), 60);
}
function closePage(silent) {
  if (!body.classList.contains('page-open')) return;
  body.classList.remove('page-open');
  setTimeout(() => { if (!body.classList.contains('page-open')) page.hidden = true; }, RM ? 0 : 450);
  setTab('home');
  wake();
}
function setTab(id) { document.querySelectorAll('#tabs button').forEach(b => b.dataset.page === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); }
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.page === 'home') { closePage(true); closeSheet(true); if (st.mode === 'area') home(); setTab('home'); return; }
  openPage(b.dataset.page);
}));
$('#pg-back').addEventListener('click', () => closePage());
page.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { closePage(true); openGame(o.dataset.open); return; }
  const p = e.target.closest('[data-pal]'); if (p) { setPalette(p.dataset.pal); page.querySelectorAll('[data-pal]').forEach(x => x.setAttribute('aria-checked', x === p)); return; }
  const t = e.target.closest('.toggle[role="switch"]'); if (t) t.setAttribute('aria-checked', t.getAttribute('aria-checked') !== 'true');
});
$('#back').addEventListener('click', () => home());
$('#prev-area').addEventListener('click', () => focusArea((st.area + 4) % 5));
$('#next-area').addEventListener('click', () => focusArea((st.area + 1) % 5));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (body.classList.contains('sheet-open')) closeSheet();
  else if (body.classList.contains('page-open')) closePage();
  else if (st.mode === 'area') home();
});

/* ================= PALETTE ================= */
let curPal = 'sage';
function setPalette(id) {
  const p = PALETTES[id]; if (!p) return;
  curPal = id;
  const r = document.documentElement.style;
  r.setProperty('--paper', p.paper); r.setProperty('--paper-2', p.paper2); r.setProperty('--ink', p.ink);
  r.setProperty('--ink-2', hexA(p.ink, 0.68)); r.setProperty('--ink-3', hexA(p.ink, 0.45)); r.setProperty('--rule', hexA(p.ink, 0.2));
  r.setProperty('--accent', p.accent); r.setProperty('--accent-wash', hexA(p.accent, 0.12)); r.setProperty('--on-accent', p.onAccent);
  U.uInk.value.set(p.ink); U.uAccent.value.set(p.accent); U.uPaper.value.set(p.paper);
  document.querySelector('meta[name="theme-color"]').content = p.paper;
  try { localStorage.setItem('bb-proto-palette', id); } catch (e) {}
  wake();
}

/* ================= AVVIO ================= */
function buildLegend() {
  $('#date').textContent = '21 · XII · 2026';
  $('#ticks').innerHTML = CATS.map((c, ri) => `<span>${GAMES.filter(g => g.cat === ri).map(g => `<i class="${DONE[g.id] ? 'on' : ''}"></i>`).join('')}</span>`).join('');
  const wk = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
  // 21/12/2026 è lunedì: serie di 4 giorni = ven, sab, dom precedenti + oggi → mostra gli ultimi 7 giorni
  const lab = ['M', 'M', 'G', 'V', 'S', 'D', 'L'];
  $('#week').innerHTML = lab.map((l, i) => `<span><i class="${i === 6 ? 'today' : i >= 3 ? 'on' : ''}"></i>${l}</span>`).join('');
  $('#legend').setAttribute('aria-label', `Oggi: 5 stelle accese su 17. Serie di ${STREAK} giorni. Dati di esempio.`);
}

let saved = 'sage'; try { saved = localStorage.getItem('bb-proto-palette') || 'sage'; } catch (e) {}
setPalette(PALETTES[saved] ? saved : 'sage');
buildLegend();
homeTitle();
measureLayout();
st.dist = homeDist * 1.35; st.rot.y = HOME_ROT.y - 0.6;
st.tgt.y = HOME_ROT.y;
addEventListener('resize', () => { measureLayout(); wake(); });
document.fonts && document.fonts.ready.then(() => { measureLayout(); wake(); });

let introDone = false;
function endIntro() {
  if (introDone) return; introDone = true;
  st.reveal = Math.max(st.reveal, 0.999);
  st.mode = 'home'; body.dataset.mode = 'home';
  measureLayout(); input();
}
addEventListener('pointerdown', () => { if (!introDone) endIntro(); }, { capture: true });
setTimeout(endIntro, RM ? 200 : 1350);
input();


window.bb = {
  focusArea: id => { endIntro(); focusArea(id); },
  openGame: id => { endIntro(); openGame(id); },
  home: () => { endIntro(); home(); },
  setPalette,
  isRendering: () => running,
  openPage: id => { endIntro(); openPage(id); },
};
})();
