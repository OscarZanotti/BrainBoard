/* BrainBoard — prototipo home 3D "Organico, luminoso"
   Vanilla JS + Three.js r160 (globale THREE). Nessuna build. */
(() => { const main = () => { const T0 = performance.now();
'use strict';
const $ = (s) => document.querySelector(s);
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
let forceReduce = false;
let REDUCED = mqReduce.matches;

/* ================================================================ DATI */
const CATS = [
  { id: 'logica',  name: 'Logica',        lobe: 'Lobo frontale' },
  { id: 'visuale', name: 'Logica visiva', lobe: 'Lobo occipitale' },
  { id: 'numeri',  name: 'Numeri',        lobe: 'Lobo parietale' },
  { id: 'memoria', name: 'Memoria',       lobe: 'Lobo temporale · ippocampo' },
  { id: 'parole',  name: 'Parole',        lobe: 'Aree di Broca e Wernicke' },
];
const CAT_INDEX = Object.fromEntries(CATS.map((c, i) => [c.id, i]));
const GAMES = [
  ['torri', 'Torri', 'Posiziona le torri', 'Una torre su ogni riga e colonna.', 'logica'],
  ['orbita', 'Orbita', 'Sistemazione cosmica', 'Conta i pianeti nelle righe e nelle colonne.', 'logica'],
  ['circuito', 'Circuito', 'Collega la corrente', 'Ruota i pezzi e completa una catena di collegamenti.', 'logica'],
  ['bilancia', 'Bilancia', 'Deduzione in equilibrio', 'Deduci il peso di ogni forma dagli indizi.', 'logica'],
  ['sentiero', 'Sentiero', 'Trova la strada, un passo alla volta', 'Attraversa il reticolo raccogliendo i segnali in ordine, senza tornare sulle caselle già visitate.', 'visuale'],
  ['nonogram', 'Nonogram', 'Logica visiva', 'Colora le caselle seguendo gli indizi e scopri la figura nascosta.', 'visuale'],
  ['mosaico', 'Mosaico', 'Ricostruisci la stampa', 'Scambia le tessere per ricreare il modello di forme e colori.', 'visuale'],
  ['sudoku', 'Sudoku', 'Numeri e deduzione', 'Completa la griglia con tutti i numeri.', 'numeri'],
  ['somma', 'Somma', 'Tessere numeriche', 'Scegli le tessere giuste e raggiungi il totale indicato.', 'numeri'],
  ['serie', 'Serie', 'Ritmo e deduzione', 'Scopri la regola e completa le sequenze di numeri.', 'numeri'],
  ['frazioni', 'Frazioni', 'Quantità a colpo d’occhio', 'Riconosci le quantità equivalenti confrontando barre colorate.', 'numeri'],
  ['eco', 'Eco', 'Ricorda la sequenza', 'Memorizza sequenze di caselle e ripeti l’ordine.', 'memoria'],
  ['duo', 'Duo', 'Coppie per associazione', 'Ricorda le carte e abbina ciascuna figura alla sua parola.', 'memoria'],
  ['lampo', 'Lampo', 'Occhio al dettaglio', 'Scova l’unico simbolo diverso, griglia dopo griglia.', 'memoria'],
  ['anagrammi', 'Anagrammi', 'Ricomponi le lettere', 'Riordina le lettere e scopri le parole grazie ai loro indizi.', 'parole'],
  ['lessico', 'Lessico', 'Scova l’intruso', 'Scegli la parola che non appartiene alla categoria.', 'parole'],
  ['alfabeto', 'Alfabeto', 'Dalla A alla Z', 'Metti in ordine alfabetico le parole, una alla volta.', 'parole'],
].map(([id, title, subtitle, description, category], i) => ({ id, title, subtitle, description, category, cat: CAT_INDEX[category], i }));
const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g]));

// Dati di esempio (nessuna persistenza reale in questo prototipo)
const SAMPLE = {
  done: { sudoku: '4:12', eco: '1:38', torri: '2:05', anagrammi: '3:20', sentiero: '2:47' },
  streak: 4, nick: 'Ospite', favs: new Set(['nonogram', 'lampo']),
};

/* ============================================================ PALETTE
   Unica fonte di colore per UI (custom properties) e scena (uniform). */
const PALETTES = {
  sage: { title: 'Salvia', bg0: '#08110d', bg1: '#13231c', ink: '#eef3e8', muted: '#9fb2a4', line: 'rgba(222,238,214,.15)',
    glow: '#f1ead6', accent: '#bfe0b0', onAccent: '#0b140f', deep: '#0e1c16', base: '#efe8d2', signal: '#fff4e2',
    cats: { logica: '#a8dc9a', visuale: '#f2b2a4', numeri: '#ecdb98', memoria: '#c3b4f2', parole: '#86d6c6' } },
  rose: { title: 'Petalo', bg0: '#13090e', bg1: '#25121c', ink: '#f8ecef', muted: '#c2a2ac', line: 'rgba(250,220,228,.15)',
    glow: '#fde6e0', accent: '#f5b6c2', onAccent: '#1b0c13', deep: '#1f0e17', base: '#fde8e2', signal: '#fff1ea',
    cats: { logica: '#f6a6b6', visuale: '#f8c3a0', numeri: '#efe0b0', memoria: '#d2b2f0', parole: '#b2dcc4' } },
  lavender: { title: 'Lavanda', bg0: '#0c0a16', bg1: '#1b1731', ink: '#f1eefb', muted: '#ada6c6', line: 'rgba(228,220,250,.15)',
    glow: '#efe8fb', accent: '#cdbcf6', onAccent: '#120f1f', deep: '#16122a', base: '#f0eafa', signal: '#fbf5ff',
    cats: { logica: '#c6b0f8', visuale: '#f4b6cf', numeri: '#efdcab', memoria: '#a9c6f4', parole: '#a3e2cf' } },
  ocean: { title: 'Marea', bg0: '#061114', bg1: '#0d232a', ink: '#eaf4f2', muted: '#98b3b3', line: 'rgba(210,240,236,.15)',
    glow: '#e7f4ec', accent: '#a6dccf', onAccent: '#08151a', deep: '#0b1c22', base: '#eef4e6', signal: '#fffbee',
    cats: { logica: '#9fe2c4', visuale: '#f4b6a2', numeri: '#e8e2a2', memoria: '#b8bff2', parole: '#8fd0e2' } },
  sand: { title: 'Sabbia', bg0: '#110d09', bg1: '#231b14', ink: '#f6efe4', muted: '#bba996', line: 'rgba(245,228,205,.15)',
    glow: '#f6ead6', accent: '#e9c9a2', onAccent: '#17110b', deep: '#1d1610', base: '#f7ecda', signal: '#fff6e8',
    cats: { logica: '#c8d696', visuale: '#efae98', numeri: '#f0d8a2', memoria: '#d2b6e2', parole: '#a6d4c2' } },
};
let paletteId = 'sage';

/* ============================================================ NOISE */
const perm = new Uint8Array(512);
{
  const p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i;
  let s = 20261221; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const GR = [1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1];
function snoise(x, y, z) {
  const F3 = 1 / 3, G3 = 1 / 6;
  const s = (x + y + z) * F3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
  const t = (i + j + k) * G3, x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
  let i1, j1, k1, i2, j2, k2;
  if (x0 >= y0) {
    if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
    else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
  } else {
    if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
    else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
    else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
  }
  const ii = i & 255, jj = j & 255, kk = k & 255;
  const c = (gx, gy, gz, g) => { let tt = 0.6 - gx * gx - gy * gy - gz * gz; if (tt < 0) return 0; g = (g % 12) * 3; tt *= tt; return tt * tt * (GR[g] * gx + GR[g + 1] * gy + GR[g + 2] * gz); };
  return 32 * (
    c(x0, y0, z0, perm[ii + perm[jj + perm[kk]]]) +
    c(x0 - i1 + G3, y0 - j1 + G3, z0 - k1 + G3, perm[ii + i1 + perm[jj + j1 + perm[kk + k1]]]) +
    c(x0 - i2 + 2 * G3, y0 - j2 + 2 * G3, z0 - k2 + 2 * G3, perm[ii + i2 + perm[jj + j2 + perm[kk + k2]]]) +
    c(x0 - 1 + 3 * G3, y0 - 1 + 3 * G3, z0 - 1 + 3 * G3, perm[ii + 1 + perm[jj + 1 + perm[kk + 1]]]));
}
let rs = 7; const rand = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* ======================================================== GEOMETRIA */
function icosphere(level) {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [];
  const add = (x, y, z) => { const l = Math.hypot(x, y, z); v.push(x / l, y / l, z / l); return v.length / 3 - 1; };
  [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].forEach((p) => add(...p));
  let f = [0,11,5, 0,5,1, 0,1,7, 0,7,10, 0,10,11, 1,5,9, 5,11,4, 11,10,2, 10,7,6, 7,1,8, 3,9,4, 3,4,2, 3,2,6, 3,6,8, 3,8,9, 4,9,5, 2,4,11, 6,2,10, 8,6,7, 9,8,1];
  for (let l = 0; l < level; l++) {
    const cache = new Map(), nf = [];
    const mid = (a, b) => {
      const key = a < b ? a * 1e6 + b : b * 1e6 + a;
      let m = cache.get(key);
      if (m === undefined) { m = add((v[a*3]+v[b*3])/2, (v[a*3+1]+v[b*3+1])/2, (v[a*3+2]+v[b*3+2])/2); cache.set(key, m); }
      return m;
    };
    for (let i = 0; i < f.length; i += 3) {
      const a = f[i], b = f[i + 1], c = f[i + 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      nf.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    f = nf;
  }
  return { v: new Float32Array(v), f };
}

function computeNormals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b+1] - pos[a+1], uz = pos[b+2] - pos[a+2];
    const vx = pos[c] - pos[a], vy = pos[c+1] - pos[a+1], vz = pos[c+2] - pos[a+2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += nx; n[k+1] += ny; n[k+2] += nz; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i+1], n[i+2]) || 1; n[i] /= l; n[i+1] /= l; n[i+2] /= l; }
  return n;
}

// Distanza punto-segmento nel piano (z,y)
function segDist(z, y, z0, y0, z1, y1) {
  const dz = z1 - z0, dy = y1 - y0, t = clamp(((z - z0) * dz + (y - y0) * dy) / (dz * dz + dy * dy), 0, 1);
  return [Math.hypot(z - (z0 + t * dz), y - (y0 + t * dy)), t];
}

// Forma del telencefalo a partire da una direzione unitaria
function cerebrum(ux, uy, uz) {
  let x = ux * 0.80, y = uy * 0.68, z = uz;
  y *= 1 + 0.06 * z;
  x *= 1 - 0.16 * Math.max(0, -z - 0.25);
  const ax = Math.abs(x), sx = Math.sign(x);
  const T = sstep(0.5, 0.22, z) * sstep(-0.8, -0.35, z) * sstep(0.18, 0.5, ax);
  const floor = -0.12 + 0.07 * sstep(-0.3, -0.85, z) - 0.16 * T;
  if (y < floor) y = floor + (y - floor) * 0.30;
  // lobo temporale che scende ai lati
  const tb = Math.exp(-((y + 0.2) ** 2) / 0.03 - ((z - 0.0) ** 2) / 0.16) * sstep(0.25, 0.7, ax);
  x += sx * 0.05 * tb; y -= 0.05 * tb;
  // polo frontale leggermente appiattito sotto
  y += 0.04 * sstep(0.5, 0.95, z) * sstep(0.0, -0.2, y);
  // scissura longitudinale
  const fis = Math.exp(-(x * x) / 0.0018) * sstep(-0.1, 0.3, y);
  y -= 0.075 * fis; z *= 1 - 0.015 * fis;
  x += sx * 0.014 * sstep(-0.05, 0.3, y);
  // scissura di Silvio
  const [sd, st] = segDist(z, y, 0.42, -0.12, -0.32, 0.13);
  const syl = 0.085 * Math.exp(-(sd * sd) / 0.0016) * sstep(0.42, 0.68, ax) * (1 - 0.6 * st);
  const k = 1 - syl / Math.max(0.3, Math.hypot(x, y, z));
  x *= k; y *= k; z *= k;
  // solco centrale
  const cs = z - (-0.02 + 0.22 * (0.55 - y));
  const cen = 0.022 * Math.exp(-(cs * cs) / 0.0007) * sstep(-0.02, 0.2, y);
  const k2 = 1 - cen;
  return [x * k2, y * k2, z * k2];
}

// Circonvoluzioni: 0 = fondo del solco, 1 = cresta del giro
function gyri(x, y, z) {
  const w = 1.3, a = 0.34;
  const wx = snoise(x * w + 3.1, y * w, z * w) * a, wy = snoise(x * w, y * w + 7.3, z * w) * a, wz = snoise(x * w, y * w, z * w + 11.7) * a;
  const f = 4.6;
  const n = snoise((x + wx) * f, (y + wy) * f * 1.2, (z + wz) * f);
  return sstep(0.0, 0.30, Math.abs(n));
}

// Regioni anatomiche: solco centrale, scissura di Silvio, polo occipitale, fascia perisilviana sx
const sylY = (z) => -0.10 + 0.30 * clamp((0.42 - z) / 0.8, -0.2, 1.3);
function regionOf(x, y, z) {
  const j = snoise(x * 3.1, y * 3.1, z * 3.1) * 0.035;
  const cs = z - (-0.02 + 0.22 * (0.55 - y)) + j;
  const occ = -0.60 + 0.12 * y - z + j;
  const dy = y - sylY(z) + j;
  const lat = Math.abs(x);
  let r, m;
  if (occ > 0) { r = 1; m = occ; }
  else if (dy < 0 && z < 0.5 && lat > 0.15) { r = 3; m = Math.min(-dy, -occ); }
  else if (cs > 0) { r = 0; m = Math.min(cs, Math.abs(dy)); }
  else { r = 2; m = Math.min(-cs, -occ, Math.abs(dy)); }
  const band = 0.12 - Math.abs(dy - 0.015);
  if (x < -0.34 && z > -0.52 && z < 0.44 && band > 0) { r = 4; m = Math.min(band, z + 0.52, 0.44 - z); }
  return [r, Math.max(0, m)];
}

function buildBrain() {
  const parts = [];
  // 1. telencefalo
  {
    const s = icosphere(6), n = s.v.length / 3;
    const pos = new Float32Array(s.v.length), reg = new Float32Array(n), lum = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = cerebrum(s.v[i*3], s.v[i*3+1], s.v[i*3+2]);
      pos.set(p, i * 3);
      const [r, m] = regionOf(p[0], p[1], p[2]);
      reg[i] = r; lum[i] = sstep(0.0, 0.07, m);
    }
    const nrm = computeNormals(pos, s.f);
    var BASE_NRM = nrm;
    for (let i = 0; i < n; i++) {
      const x = pos[i*3], y = pos[i*3+1], z = pos[i*3+2];
      const g = gyri(x, y, z);
      const fisDepth = Math.exp(-(x * x) / 0.003);
      const d = 0.024 * (g - 0.75) * (1 - 0.6 * fisDepth);
      pos[i*3] += nrm[i*3] * d; pos[i*3+1] += nrm[i*3+1] * d; pos[i*3+2] += nrm[i*3+2] * d;
      lum[i] = g * (0.35 + 0.65 * lum[i]);
    }
    parts.push({ pos, idx: s.f, reg, lum, count: 20000, shade: BASE_NRM });
  }
  // 2. cervelletto (lamelle orizzontali)
  {
    const s = icosphere(4), n = s.v.length / 3;
    const pos = new Float32Array(s.v.length), reg = new Float32Array(n).fill(5), lum = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let x = s.v[i*3] * 0.50, y = s.v[i*3+1] * 0.23, z = s.v[i*3+2] * 0.30;
      if (y > 0.05) y = 0.05 + (y - 0.05) * 0.6;
      y -= 0.035 * Math.exp(-(x * x) / 0.006) * (z < 0 ? 1 : 0.3);
      const h = 0.5 + 0.5 * Math.sin((y * 1.0 - z * 0.35) * 92 + snoise(x * 4, y * 4, z * 4) * 2.2);
      const rr = 1 + 0.035 * (h - 0.5);
      pos[i*3] = x * rr; pos[i*3+1] = y * rr - 0.40; pos[i*3+2] = z * rr - 0.58;
      lum[i] = 0.25 + 0.75 * h;
    }
    parts.push({ pos, idx: s.f, reg, lum, count: 2200 });
  }
  // 3. tronco encefalico
  {
    const s = icosphere(3), n = s.v.length / 3;
    const pos = new Float32Array(s.v.length), reg = new Float32Array(n).fill(5), lum = new Float32Array(n).fill(0.6);
    for (let i = 0; i < n; i++) {
      const y = s.v[i*3+1] * 0.25;
      const w = 1 - 0.3 * sstep(0.05, -0.25, y);
      pos[i*3] = s.v[i*3] * 0.14 * w; pos[i*3+1] = y - 0.42; pos[i*3+2] = s.v[i*3+2] * 0.15 * w - 0.24 - y * 0.4;
    }
    parts.push({ pos, idx: s.f, reg, lum, count: 650 });
  }
  return parts;
}

/* ========================================================== SHADERS */
const COMMON = /* glsl */`
uniform vec3 uCol[6];
uniform vec3 uBase;
uniform float uFocus, uFocusAmt, uHover, uHoverAmt, uTime, uIntro, uMotion, uScale, uPR;
float isReg(float r, float t){ return 1.0 - step(0.5, abs(r - t)); }
vec3 regCol(float r){ return uCol[int(r + 0.5)]; }
float regLit(float r){
  float f = isReg(r, uFocus);
  float lit = mix(1.0, mix(0.13, 1.12, f), uFocusAmt);
  return lit + isReg(r, uHover) * uHoverAmt * 0.7;
}`;

const SURF_VS = COMMON + /* glsl */`
attribute vec3 aNormal; attribute vec3 aScatter;
attribute float aRegion, aLum, aRand;
varying vec3 vColor; varying float vAlpha;
void main(){
  float t = clamp(uIntro * 1.5 - aRand * 0.5, 0.0, 1.0); t = t * t * (3.0 - 2.0 * t);
  vec3 p = mix(aScatter, position, t);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec3 n = normalize(normalMatrix * aNormal);
  float facing = dot(n, normalize(-mv.xyz));
  float lit = regLit(aRegion);
  float wave = 0.5 + 0.5 * sin(uTime * 0.9 - position.z * 4.0 + position.y * 2.0);
  float tw = 0.7 + 0.3 * sin(uTime * (0.5 + aRand * 1.6) + aRand * 40.0);
  vec3 c = mix(uBase, regCol(aRegion), 0.66);
  vColor = c * lit * (0.9 + 0.35 * wave * uMotion);
  vAlpha = smoothstep(-0.1, 0.3, facing) * (0.08 + 0.92 * aLum * aLum) * tw * max(t, 0.0);
  gl_PointSize = min((0.008 + 0.009 * aRand) * (0.75 + 0.5 * aLum) * uScale / -mv.z, (1.6 + 2.2 * aRand) * uPR * max(1.0, uScale / 3150.0));
  gl_Position = projectionMatrix * mv;
}`;
const DOT_FS = /* glsl */`
varying vec3 vColor; varying float vAlpha;
void main(){
  vec2 q = gl_PointCoord - 0.5; float r2 = dot(q, q) * 4.0;
  if (r2 > 1.0) discard;
  float a = exp(-r2 * 3.2) * vAlpha;
  gl_FragColor = vec4(vColor, a);
}`;

const MEM_VS = COMMON + /* glsl */`
attribute float aRegion, aLum;
varying vec3 vN, vV, vCol; varying float vLum, vLit;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal); vV = -mv.xyz;
  vCol = mix(uBase, regCol(aRegion), 0.72) * (aRegion > 4.5 ? 0.6 : 1.0); vLum = aLum; vLit = regLit(aRegion);
  gl_Position = projectionMatrix * mv;
}`;
const MEM_FS = /* glsl */`
uniform vec3 uDeep; uniform float uIntro;
varying vec3 vN, vV, vCol; varying float vLum, vLit;
void main(){
  vec3 N = normalize(vN), V = normalize(vV);
  float fr = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  float rim = pow(fr, 2.6);
  vec3 L = normalize(vec3(-0.45, 0.75, 0.55));
  float wrap = clamp((dot(N, L) + 0.35) / 1.35, 0.0, 1.0);
  vec3 c = uDeep * (0.55 + 0.9 * wrap);
  c += vCol * (0.02 + 0.24 * vLum * vLum * wrap) * vLit;
  c *= 0.55 + 0.45 * smoothstep(0.05, 0.55, vLum);
  c += vCol * rim * 0.62 * min(vLit, 1.2);
  float a = (0.62 + 0.36 * rim) * smoothstep(0.25, 1.0, uIntro);
  gl_FragColor = vec4(c, a);
}`;

const LINE_VS = COMMON + /* glsl */`
attribute float aRegion, aT;
uniform float uKind;
varying vec3 vColor; varying float vAlpha;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float lit = regLit(aRegion);
  vColor = mix(uBase, regCol(aRegion), 0.7);
  if (uKind < 0.5) {               // fibre interne
    vAlpha = 0.16 * min(lit, 1.3) * smoothstep(0.4, 1.0, uIntro);
  } else {                          // collegamenti area -> giochi
    float f = isReg(aRegion, uFocus) * uFocusAmt;
    float flow = 0.55 + 0.45 * sin(aT * 9.0 - uTime * 2.2);
    vAlpha = f * (0.18 + 0.5 * aT) * flow;
  }
  gl_Position = projectionMatrix * mv;
}`;
const LINE_FS = /* glsl */`
varying vec3 vColor; varying float vAlpha;
void main(){ gl_FragColor = vec4(vColor, vAlpha); }`;

const NEUR_VS = COMMON + /* glsl */`
attribute float aRegion, aRand;
varying vec3 vColor; varying float vAlpha;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float lit = regLit(aRegion);
  float pulse = 0.55 + 0.45 * sin(uTime * (0.7 + aRand) + aRand * 30.0);
  vColor = mix(uBase, regCol(aRegion), 0.6) * min(lit, 1.4);
  vAlpha = (0.35 + 0.5 * pulse) * smoothstep(0.4, 1.0, uIntro);
  gl_PointSize = min((0.035 + 0.03 * aRand) * uScale / -mv.z, 7.0 * uPR);
  gl_Position = projectionMatrix * mv;
}`;

const SIG_VS = COMMON + /* glsl */`
uniform vec3 uSignal;
attribute float aRegion, aAlpha, aTrail;
varying vec3 vColor; varying float vAlpha;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float lit = regLit(aRegion);
  vColor = mix(uSignal, regCol(aRegion), 0.35 + 0.15 * aTrail);
  vAlpha = aAlpha * (1.0 - aTrail * 0.3) * min(lit, 1.2) * uIntro;
  gl_PointSize = min((0.05 - aTrail * 0.011) * uScale / -mv.z, (6.0 - aTrail * 1.4) * uPR);
  gl_Position = projectionMatrix * mv;
}`;

const NODE_VS = COMMON + /* glsl */`
attribute vec3 aHome; attribute float aRegion, aDone, aIdx;
uniform float uSel;
varying vec3 vColor; varying float vDone, vAlpha, vSel, vFocus;
void main(){
  float f = isReg(aRegion, uFocus) * uFocusAmt;
  vec3 p = mix(aHome, position, f);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float sel = 1.0 - step(0.5, abs(aIdx - uSel));
  float pulse = 0.5 + 0.5 * sin(uTime * 1.4 + aIdx * 1.7);
  vColor = regCol(aRegion); vDone = aDone; vSel = sel; vFocus = f;
  vAlpha = ((1.0 - uFocusAmt) * 0.9 + f) * smoothstep(0.6, 1.0, uIntro) * (0.85 + 0.15 * pulse);
  float sz = mix(0.06, 0.24, f) * (1.0 + sel * 0.3 + pulse * 0.05 * uMotion);
  gl_PointSize = sz * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const NODE_FS = /* glsl */`
varying vec3 vColor; varying float vDone, vAlpha, vSel, vFocus;
void main(){
  vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0;
  if (r > 1.0) discard;
  float halo = exp(-r * r * 7.0) * (0.45 + 0.25 * vDone);
  float core, ring2;
  if (vFocus < 0.5) {
    core = smoothstep(0.22, 0.08, r) * (0.55 + 0.45 * vDone);
    ring2 = 0.0;
  } else if (vDone > 0.5) {
    core = smoothstep(0.25, 0.19, r);
    ring2 = smoothstep(0.035, 0.0, abs(r - 0.40)) * 0.6 * vFocus;
  } else {
    core = smoothstep(0.045, 0.0, abs(r - 0.21)) * 0.95 + smoothstep(0.07, 0.03, r) * 0.7;
    ring2 = 0.0;
  }
  float sel = vSel * vFocus * smoothstep(0.03, 0.0, abs(r - 0.55)) * 0.9;
  vec3 c = mix(vColor, vec3(1.0, 0.98, 0.94), core * 0.55);
  gl_FragColor = vec4(c, (halo + core + ring2 + sel) * vAlpha);
}`;

/* ============================================================ SCENA */
const canvas = $('#gl');
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: DPR < 1.5, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(DPR);
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const FOV = 30, TANH = Math.tan((FOV / 2) * Math.PI / 180);
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
const brain = new THREE.Group();
scene.add(brain);

const U = {
  uTime: { value: 0 }, uPR: { value: DPR }, uIntro: { value: 0 }, uMotion: { value: 1 }, uScale: { value: 800 },
  uCol: { value: Array.from({ length: 6 }, () => new THREE.Color()) },
  uBase: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uSignal: { value: new THREE.Color() },
  uFocus: { value: -1 }, uFocusAmt: { value: 0 }, uHover: { value: -1 }, uHoverAmt: { value: 0 }, uSel: { value: -1 },
};
const mat = (vs, fs, extra = {}) => new THREE.ShaderMaterial({
  uniforms: Object.assign({}, U, extra.uniforms || {}), vertexShader: vs, fragmentShader: fs,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'uniforms')),
});

const parts = buildBrain();
let membrane, surface;
const C_POS = parts[0].pos, C_REG = parts[0].reg, C_N = parts[0].pos.length / 3;
let C_NRM;

// --- membrana (tutte le parti in un'unica geometria) ---
{
  let total = 0; parts.forEach((p) => (total += p.pos.length / 3));
  const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), reg = new Float32Array(total), lum = new Float32Array(total), idx = [];
  let off = 0;
  for (const p of parts) {
    const n = p.pos.length / 3;
    p.nrm = computeNormals(p.pos, p.idx);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) pos[(off + i) * 3 + k] = p.pos[i * 3 + k] - p.nrm[i * 3 + k] * 0.011;
    }
    nrm.set(p.shade || p.nrm, off * 3); reg.set(p.reg, off); lum.set(p.lum, off);
    for (let i = 0; i < p.idx.length; i++) idx.push(p.idx[i] + off);
    off += n;
  }
  C_NRM = parts[0].nrm;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('aRegion', new THREE.BufferAttribute(reg, 1));
  g.setAttribute('aLum', new THREE.BufferAttribute(lum, 1));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  g.computeBoundingSphere();
  membrane = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: U, vertexShader: MEM_VS, fragmentShader: MEM_FS, transparent: true, depthWrite: true,
  }));
  membrane.renderOrder = 3;
  brain.add(membrane);
}

// --- polvere di superficie: punti campionati sui triangoli ---
{
  let total = 0; parts.forEach((p) => (total += p.count));
  const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), sc = new Float32Array(total * 3);
  const reg = new Float32Array(total), lum = new Float32Array(total), rnd = new Float32Array(total);
  let o = 0;
  for (const p of parts) {
    const F = p.idx, P = p.pos, N = p.nrm, T = F.length / 3, cdf = new Float32Array(T);
    let acc = 0;
    for (let t = 0; t < T; t++) {
      const a = F[t*3]*3, b = F[t*3+1]*3, c = F[t*3+2]*3;
      const ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2];
      acc += Math.hypot(uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx); cdf[t] = acc;
    }
    for (let s = 0; s < p.count; s++, o++) {
      let lo, w, ids;
      for (let tries = 0; tries < 12; tries++) {
        const x = rand() * acc; lo = 0; let hi = T - 1;
        while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < x) lo = m + 1; else hi = m; }
        let r1 = rand(), r2 = rand(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
        w = [1 - r1 - r2, r1, r2]; ids = [F[lo*3], F[lo*3+1], F[lo*3+2]];
        const L = p.lum[ids[0]] * w[0] + p.lum[ids[1]] * w[1] + p.lum[ids[2]] * w[2];
        if (rand() < 0.06 + 0.94 * L * L * L) break;
      }
      let best = 0;
      for (let k = 0; k < 3; k++) {
        const vi = ids[k];
        for (let d = 0; d < 3; d++) { pos[o*3+d] += P[vi*3+d] * w[k]; nrm[o*3+d] += N[vi*3+d] * w[k]; }
        lum[o] += p.lum[vi] * w[k];
        if (w[k] > w[best]) best = k;
      }
      reg[o] = p.reg[ids[best]];
      for (let d = 0; d < 3; d++) pos[o*3+d] += nrm[o*3+d] * 0.004;
      rnd[o] = rand();
      // posizione di partenza dell'apertura: guscio sparso
      const th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1), R = 2.4 + rand() * 2.2;
      sc[o*3] = R * Math.sin(ph) * Math.cos(th); sc[o*3+1] = R * Math.cos(ph) * 0.8; sc[o*3+2] = R * Math.sin(ph) * Math.sin(th);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aNormal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('aScatter', new THREE.BufferAttribute(sc, 3));
  g.setAttribute('aRegion', new THREE.BufferAttribute(reg, 1));
  g.setAttribute('aLum', new THREE.BufferAttribute(lum, 1));
  g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 5);
  surface = new THREE.Points(g, mat(SURF_VS, DOT_FS, { depthTest: true }));
  surface.renderOrder = 4;
  brain.add(surface);
}

// --- rete interna: neuroni + fibre ---
const NEU = [];
{
  const M = 150;
  for (let i = 0; i < M; i++) {
    const vi = Math.floor(rand() * C_N);
    const k = 0.3 + 0.55 * Math.pow(rand(), 0.6);
    NEU.push({ p: new THREE.Vector3(C_POS[vi*3] * k, C_POS[vi*3+1] * k, C_POS[vi*3+2] * k), r: C_REG[vi], nb: [] });
  }
  const seg = [], sreg = [], st = [];
  for (let i = 0; i < M; i++) {
    const d = NEU.map((n, j) => [n.p.distanceTo(NEU[i].p), j]).sort((a, b) => a[0] - b[0]);
    for (let q = 1; q <= 3; q++) {
      const [dist, j] = d[q];
      if (dist > 0.55 || NEU[i].nb.includes(j)) continue;
      NEU[i].nb.push(j); NEU[j].nb.push(i);
      seg.push(...NEU[i].p.toArray(), ...NEU[j].p.toArray()); sreg.push(NEU[i].r, NEU[j].r); st.push(0, 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  g.setAttribute('aRegion', new THREE.Float32BufferAttribute(sreg, 1));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(st, 1));
  const fibers = new THREE.LineSegments(g, mat(LINE_VS, LINE_FS, { uniforms: { uKind: { value: 0 } } }));
  fibers.renderOrder = 1; brain.add(fibers);
  const ng = new THREE.BufferGeometry();
  ng.setAttribute('position', new THREE.Float32BufferAttribute(NEU.flatMap((n) => n.p.toArray()), 3));
  ng.setAttribute('aRegion', new THREE.Float32BufferAttribute(NEU.map((n) => n.r), 1));
  ng.setAttribute('aRand', new THREE.Float32BufferAttribute(NEU.map(() => rand()), 1));
  const neurons = new THREE.Points(ng, mat(NEUR_VS, DOT_FS));
  neurons.renderOrder = 2; brain.add(neurons);
}

// --- polvere ambientale (parallasse) ---
const dust = (() => {
  const n = 260, p = [], r = [], rg = [];
  for (let i = 0; i < n; i++) {
    const R = 2.2 + rand() * 7, th = rand() * 6.283, ph = Math.acos(2 * rand() - 1);
    p.push(R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph) * 0.7, R * Math.sin(ph) * Math.sin(th) - 2);
    r.push(rand()); rg.push(5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(r, 1));
  g.setAttribute('aRegion', new THREE.Float32BufferAttribute(rg, 1));
  const m = mat(NEUR_VS.replace('(0.035 + 0.03 * aRand)', '(0.02 + 0.03 * aRand)').replace('(0.35 + 0.5 * pulse)', '(0.10 + 0.22 * pulse)').replace('min(lit, 1.4)', '1.0'), DOT_FS);
  const pts = new THREE.Points(g, m); pts.renderOrder = 0; scene.add(pts);
  return pts;
})();

/* ====================================== CONTORNO (per le etichette) */
const HULL = (() => {
  const dirs = [];
  for (let i = 0; i < 16; i++) { const th = i / 16 * 6.283; dirs.push([Math.cos(th), Math.sin(th), 0], [Math.cos(th), 0, Math.sin(th)], [0, Math.cos(th), Math.sin(th)]); }
  const out = [];
  for (const p of parts.slice(0, 2)) {
    for (const d of dirs) {
      let best = -1e9, bi = 0;
      for (let i = 0; i < p.pos.length; i += 3) { const v = p.pos[i] * d[0] + p.pos[i+1] * d[1] + p.pos[i+2] * d[2]; if (v > best) { best = v; bi = i; } }
      out.push(new THREE.Vector3(p.pos[bi], p.pos[bi+1], p.pos[bi+2]));
    }
  }
  return out;
})();

/* ================================================ ANCORE DELLE AREE */
const HINTS = [[-0.48, 0.40, 0.42], [-0.34, 0.12, -0.86], [-0.42, 0.50, -0.30], [-0.74, -0.20, -0.10], [-0.78, 0.04, 0.06]];
const AREA = CATS.map((c, r) => {
  const h = new THREE.Vector3(...HINTS[r]);
  let bd = 1e9, bi = 0;
  for (let i = 0; i < C_N; i++) {
    if (C_REG[i] !== r) continue;
    const d = (C_POS[i*3] - h.x) ** 2 + (C_POS[i*3+1] - h.y) ** 2 + (C_POS[i*3+2] - h.z) ** 2;
    if (d < bd) { bd = d; bi = i; }
  }
  const anchor = new THREE.Vector3(C_POS[bi*3], C_POS[bi*3+1], C_POS[bi*3+2]);
  const nsum = new THREE.Vector3();
  for (let i = 0; i < C_N; i++) {
    if (C_REG[i] !== r) continue;
    const d = (C_POS[i*3] - anchor.x) ** 2 + (C_POS[i*3+1] - anchor.y) ** 2 + (C_POS[i*3+2] - anchor.z) ** 2;
    if (d < 0.06) { nsum.x += C_NRM[i*3]; nsum.y += C_NRM[i*3+1]; nsum.z += C_NRM[i*3+2]; }
  }
  const normal = nsum.normalize().add(anchor.clone().normalize()).normalize();
  // orientamento che porta l'area davanti alla camera
  const ad = anchor.clone().normalize();
  const yaw = Math.atan2(-ad.x, ad.z);
  const pitch = clamp(Math.atan2(ad.y, Math.hypot(ad.x, ad.z)), -0.22, 0.9);
  const games = GAMES.filter((g) => g.cat === r);
  return { ...c, r, anchor, normal, yaw, pitch, games };
});

const qFrom = (yaw, pitch, out = new THREE.Quaternion()) => {
  const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch);
  return out.copy(qx).multiply(qy);
};

function nearestSurface(v) {
  let bd = 1e9, bi = 0;
  for (let i = 0; i < C_N; i++) {
    const dx = C_POS[i*3] - v.x, dy = C_POS[i*3+1] - v.y, dz = C_POS[i*3+2] - v.z, d = dx*dx + dy*dy + dz*dz;
    if (d < bd) { bd = d; bi = i; }
  }
  return { p: new THREE.Vector3(C_POS[bi*3], C_POS[bi*3+1], C_POS[bi*3+2]), n: new THREE.Vector3(C_NRM[bi*3], C_NRM[bi*3+1], C_NRM[bi*3+2]) };
}

/* ================================================== NODI DEI GIOCHI */
const NODE_POS = new Float32Array(GAMES.length * 3), NODE_HOME = new Float32Array(GAMES.length * 3);
const NODE_V = GAMES.map(() => new THREE.Vector3());
const nodeGeo = new THREE.BufferGeometry();
nodeGeo.setAttribute('position', new THREE.BufferAttribute(NODE_POS, 3));
nodeGeo.setAttribute('aHome', new THREE.BufferAttribute(NODE_HOME, 3));
nodeGeo.setAttribute('aRegion', new THREE.Float32BufferAttribute(GAMES.map((g) => g.cat), 1));
nodeGeo.setAttribute('aDone', new THREE.Float32BufferAttribute(GAMES.map((g) => (SAMPLE.done[g.id] ? 1 : 0)), 1));
nodeGeo.setAttribute('aIdx', new THREE.Float32BufferAttribute(GAMES.map((g) => g.i), 1));
nodeGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 5);
const nodes = new THREE.Points(nodeGeo, mat(NODE_VS, NODE_FS, { depthTest: false }));
nodes.renderOrder = 6; brain.add(nodes);

let linkMesh = null;
const CURVES = CATS.map(() => []);
function layoutNodes(aspect) {
  const halfH = 1.0, halfW = halfH * aspect;
  const lines = [], lreg = [], lt = [];
  for (const a of AREA) {
    CURVES[a.r] = [];
    const qi = qFrom(a.yaw, a.pitch).invert();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(qi);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(qi);
    const toward = new THREE.Vector3(0, 0, 1).applyQuaternion(qi);
    const k = a.games.length;
    const dx = Math.min(0.15 * halfW, 0.16);
    let prev = null;
    a.games.forEach((g, j) => {
      const dy = (k === 1 ? 0 : 0.5 - (1.0 * j) / (k - 1)) - 0.08;
      const side = j % 2 ? 1 : -1;
      const wob = [0.0, 0.35, -0.25, 0.2][j] || 0;
      const v = a.anchor.clone()
        .addScaledVector(toward, 0.30 + 0.08 * Math.sin(j * 2.1))
        .addScaledVector(right, side * dx * (1 + wob * 0.4))
        .addScaledVector(up, dy);
      NODE_V[g.i].copy(v); v.toArray(NODE_POS, g.i * 3);
      const s = nearestSurface(v.clone().addScaledVector(toward, -0.45));
      const home = s.p.clone().addScaledVector(s.n, 0.035);
      home.toArray(NODE_HOME, g.i * 3);
      // curva superficie -> nodo, e nodo -> nodo
      const c1 = { p0: s.p.clone(), p1: s.p.clone().lerp(v, 0.5).addScaledVector(s.n, 0.12), p2: v.clone(), r: a.r };
      CURVES[a.r].push(c1);
      if (prev) {
        const mid = prev.clone().lerp(v, 0.5).addScaledVector(toward, 0.08).addScaledVector(right, -side * 0.05);
        CURVES[a.r].push({ p0: prev.clone(), p1: mid, p2: v.clone(), r: a.r, chain: true });
      }
      prev = v;
    });
    for (const c of CURVES[a.r]) {
      const S = 14;
      for (let s = 0; s < S; s++) {
        const p = bez(c, s / S), q = bez(c, (s + 1) / S);
        lines.push(p.x, p.y, p.z, q.x, q.y, q.z); lreg.push(a.r, a.r);
        lt.push(c.chain ? 0.75 : s / S, c.chain ? 0.75 : (s + 1) / S);
      }
    }
  }
  nodeGeo.attributes.position.needsUpdate = true; nodeGeo.attributes.aHome.needsUpdate = true;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  g.setAttribute('aRegion', new THREE.Float32BufferAttribute(lreg, 1));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(lt, 1));
  if (linkMesh) { linkMesh.geometry.dispose(); linkMesh.geometry = g; }
  else { linkMesh = new THREE.LineSegments(g, mat(LINE_VS, LINE_FS, { uniforms: { uKind: { value: 1 } }, depthTest: false })); linkMesh.renderOrder = 5; brain.add(linkMesh); }
}
const _b = new THREE.Vector3();
function bez(c, t) { const u = 1 - t; return _b.set(0, 0, 0).addScaledVector(c.p0, u * u).addScaledVector(c.p1, 2 * u * t).addScaledVector(c.p2, t * t).clone(); }

/* ========================================================= SEGNALI */
const SG = 34, SC = 26, TR = 3, NSIG = (SG + SC) * TR;
const sigPos = new Float32Array(NSIG * 3), sigReg = new Float32Array(NSIG), sigA = new Float32Array(NSIG), sigTr = new Float32Array(NSIG);
for (let i = 0; i < NSIG; i++) sigTr[i] = i % TR;
const sigGeo = new THREE.BufferGeometry();
sigGeo.setAttribute('position', new THREE.BufferAttribute(sigPos, 3));
sigGeo.setAttribute('aRegion', new THREE.BufferAttribute(sigReg, 1));
sigGeo.setAttribute('aAlpha', new THREE.BufferAttribute(sigA, 1));
sigGeo.setAttribute('aTrail', new THREE.BufferAttribute(sigTr, 1));
sigGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 5);
const signals = new THREE.Points(sigGeo, mat(SIG_VS, DOT_FS, { depthTest: false }));
signals.renderOrder = 7; brain.add(signals);
const graphSig = Array.from({ length: SG }, () => { const a = Math.floor(rand() * NEU.length); return { a, b: NEU[a].nb[0] ?? a, t: rand(), spd: 0.25 + rand() * 0.35 }; });
const curveSig = Array.from({ length: SC }, (_, i) => ({ c: i, t: rand(), spd: 0.35 + rand() * 0.3 }));
const _p = new THREE.Vector3();
function updateSignals(dt) {
  let o = 0;
  for (const s of graphSig) {
    s.t += dt * s.spd;
    if (s.t >= 1) { s.t = 0; s.a = s.b; const nb = NEU[s.a].nb; s.b = nb.length ? nb[Math.floor(rand() * nb.length)] : s.a; }
    const A = NEU[s.a].p, B = NEU[s.b].p;
    for (let k = 0; k < TR; k++) {
      const t = Math.max(0, s.t - k * 0.05);
      _p.copy(A).lerp(B, t).toArray(sigPos, o * 3);
      sigReg[o] = NEU[s.b].r; sigA[o] = 0.55 * Math.sin(Math.PI * s.t); o++;
    }
  }
  const fr = U.uFocus.value, list = fr >= 0 ? CURVES[fr] : null;
  for (const s of curveSig) {
    s.t += dt * s.spd;
    if (s.t >= 1) { s.t = 0; s.c = Math.floor(rand() * 1000); }
    const c = list && list.length ? list[s.c % list.length] : null;
    for (let k = 0; k < TR; k++) {
      if (c) {
        const t = Math.max(0, s.t - k * 0.045);
        bez(c, t).toArray(sigPos, o * 3); sigReg[o] = fr; sigA[o] = U.uFocusAmt.value * Math.min(1, Math.sin(Math.PI * s.t) * 1.6);
      } else sigA[o] = 0;
      o++;
    }
  }
  sigGeo.attributes.position.needsUpdate = true; sigGeo.attributes.aRegion.needsUpdate = true; sigGeo.attributes.aAlpha.needsUpdate = true;
}

/* ============================================= CAMERA E CONTROLLI */
const HOME = { yaw: Math.PI / 2 - 0.28, pitch: 0.2 };
const ctl = { yaw: HOME.yaw, pitch: HOME.pitch, vy: 0, vp: 0, dist: 10, yN: 0.12, zt: 0 };
const view = { mode: 'home', area: -1, homeDist: 10, focusDist: 3.4 };
let tween = null, W = innerWidth, H = innerHeight;

function fitDistances() {
  const aspect = W / H;
  const byW = 1.02 / ((H < 700 ? 0.8 : 0.93) * TANH * aspect);
  const byH = 0.78 / (0.50 * TANH);
  view.homeDist = Math.max(byW, byH);
  view.homeY = H < 700 ? 0.17 : 0.14;
  view.focusDist = 1.15 + 1.0 / TANH;
}
function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function goTo(target, dur) {
  dur = REDUCED ? 0.12 : dur;
  let dy = target.yaw - ctl.yaw;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  tween = { from: { ...ctl, focus: U.uFocusAmt.value }, to: { ...target, yaw: ctl.yaw + dy }, t: 0, dur };
  ctl.vy = ctl.vp = 0;
  wake();
}
function stepTween(dt) {
  if (!tween) return;
  tween.t = Math.min(1, tween.t + dt / tween.dur);
  const e = ease(tween.t), f = tween.from, t = tween.to;
  for (const k of ['yaw', 'pitch', 'dist', 'yN', 'zt']) ctl[k] = f[k] + (t[k] - f[k]) * e;
  U.uFocusAmt.value = f.focus + (t.focus - f.focus) * (t.focus > f.focus ? sstep(0.15, 1, tween.t) : sstep(0, 0.6, tween.t));
  if (tween.t >= 1) { tween = null; if (t.focus === 0) U.uFocus.value = -1; }
}

function applyCamera() {
  qFrom(ctl.yaw, ctl.pitch, brain.quaternion);
  const camY = -ctl.yN * TANH * (ctl.dist - ctl.zt);
  camera.position.set(0, camY, ctl.dist);
  camera.lookAt(0, camY, 0);
  brain.updateMatrixWorld(); camera.updateMatrixWorld();
}

const raycaster = new THREE.Raycaster();
function pickRegion(x, y) {
  raycaster.setFromCamera({ x: (x / W) * 2 - 1, y: -(y / H) * 2 + 1 }, camera);
  const hit = raycaster.intersectObject(membrane, false)[0];
  if (!hit) return -1;
  const r = membrane.geometry.attributes.aRegion.getX(hit.face.a);
  return r > 4.5 ? 5 : Math.round(r);
}
const _v = new THREE.Vector3();
function toScreen(local, out = {}) {
  _v.copy(local).applyMatrix4(brain.matrixWorld).project(camera);
  out.x = (_v.x * 0.5 + 0.5) * W; out.y = (-_v.y * 0.5 + 0.5) * H; out.z = _v.z;
  return out;
}
function pickNode(x, y) {
  if (view.mode !== 'area') return null;
  let best = null, bd = Math.max(32, W * 0.09);
  for (const g of AREA[view.area].games) {
    const s = toScreen(NODE_V[g.i]); const d = Math.hypot(s.x - x, s.y - y);
    if (d < bd) { bd = d; best = g; }
  }
  return best;
}

// --- input touch / mouse ---
const ptrs = new Map();
let tap = null, pinch = null, dragging = false, lastMove = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (document.body.classList.contains('is-intro')) { endIntro(); return; }
  canvas.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  wake(); document.body.classList.add('touched');
  if (ptrs.size === 1) {
    tap = { x: e.clientX, y: e.clientY, t: performance.now() };
    ctl.vy = ctl.vp = 0; dragging = false;
    if (view.mode === 'home') { const r = pickRegion(e.clientX, e.clientY); if (r >= 0 && r < 5) { U.uHover.value = r; hoverTarget = 1; } }
  } else if (ptrs.size === 2) {
    tap = null; hoverTarget = 0;
    const [a, b] = [...ptrs.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: ctl.dist };
  }
});
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  wake();
  if (ptrs.size === 1) {
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 9) { tap = null; hoverTarget = 0; }
    if (!tap) {
      if (!dragging) { dragging = true; tween = null; }
      const k = 3.2 / Math.max(W, 360);
      ctl.yaw += dx * k; ctl.pitch = clamp(ctl.pitch + dy * k * 0.8, -0.7, 1.05);
      const now = performance.now(), dtm = Math.max(8, now - lastMove) / 1000; lastMove = now;
      ctl.vy = ctl.vy * 0.6 + (dx * k / dtm) * 0.4; ctl.vp = ctl.vp * 0.6 + (dy * k * 0.8 / dtm) * 0.4;
    }
  } else if (ptrs.size === 2 && pinch) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const base = view.mode === 'area' ? view.focusDist : view.homeDist;
    tween = null;
    ctl.dist = clamp(pinch.dist * (pinch.d / d), base * 0.72, base * 1.35);
  }
});
const endPtr = (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 0) {
    hoverTarget = 0;
    if (performance.now() - lastMove > 90) { ctl.vy = 0; ctl.vp = 0; }
    if (tap && performance.now() - tap.t < 450 && e.type === 'pointerup') handleTap(tap.x, tap.y);
    tap = null; dragging = false;
  }
};
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const base = view.mode === 'area' ? view.focusDist : view.homeDist;
  tween = null; ctl.dist = clamp(ctl.dist * Math.exp(e.deltaY * 0.0012), base * 0.72, base * 1.35); wake();
}, { passive: false });
canvas.addEventListener('dblclick', (e) => e.preventDefault());
let hoverTarget = 0;

function handleTap(x, y) {
  if (view.mode === 'area') {
    const g = pickNode(x, y);
    if (g) { openGame(g.id); return; }
    const r = pickRegion(x, y);
    if (r >= 0 && r < 5 && r !== view.area) { focusArea(CATS[r].id); return; }
    if (r === -1) home();
    return;
  }
  const r = pickRegion(x, y);
  if (r >= 0 && r < 5) focusArea(CATS[r].id);
}

/* ========================================================== DOM UI */
const areaLayer = $('#areaLayer'), nodeLayer = $('#nodeLayer'), leaders = $('#leaders');
const SVGNS = 'http://www.w3.org/2000/svg';
const ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
const ICON_HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6Z"/></svg>';
const doneIn = (a) => a.games.filter((g) => SAMPLE.done[g.id]).length;

const AL = AREA.map((a) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'area-label';
  b.style.setProperty('--c', `var(--c-${a.id})`);
  b.setAttribute('aria-label', `${a.name}, ${a.lobe.toLowerCase()}: ${doneIn(a)} di ${a.games.length} completati oggi`);
  b.innerHTML = `<span class="n">${a.name}</span><span class="k"><i></i>${doneIn(a)}/${a.games.length}</span>`;
  b.addEventListener('click', () => focusArea(a.id));
  areaLayer.appendChild(b);
  const line = document.createElementNS(SVGNS, 'line');
  const dot = document.createElementNS(SVGNS, 'circle'); dot.setAttribute('r', '3');
  dot.style.stroke = `var(--c-${a.id})`;
  leaders.append(line, dot);
  return { a, b, line, dot, w: 0, h: 0 };
});
const NL = GAMES.map((g) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'node-label'; b.hidden = true;
  b.style.setProperty('--c', `var(--c-${g.category})`);
  const done = SAMPLE.done[g.id];
  b.setAttribute('aria-label', `${g.title}: ${g.subtitle}. ${done ? `Sfida di oggi completata in ${done}` : 'Sfida di oggi da giocare'}${SAMPLE.favs.has(g.id) ? '. Tra i preferiti' : ''}`);
  b.innerHTML = `<span class="t">${g.title}${SAMPLE.favs.has(g.id) ? `<span class="fav">${ICON_HEART}</span>` : ''}</span><span class="s">${g.subtitle}</span>${done ? `<span class="d">${ICON_CHECK}Fatta · ${done}</span>` : ''}`;
  b.addEventListener('click', () => openGame(g.id));
  nodeLayer.appendChild(b);
  return { g, b, w: 0, h: 0 };
});
function measure() {
  for (const l of AL) { l.w = l.b.offsetWidth; l.h = l.b.offsetHeight; }
}

const _s = {}, _h = {}, _n = new THREE.Vector3(), _cam = new THREE.Vector3(), _w = new THREE.Vector3();
let safeTop = 0, hudTop = 600;
function spread(group, W) {
  group.sort((a, b) => a.x - b.x);
  for (let it = 0; it < 8; it++) {
    for (let i = 1; i < group.length; i++) {
      const need = (group[i].l.w + group[i - 1].l.w) / 2 + 10, gap = group[i].x - group[i - 1].x;
      if (gap < need) { const p = (need - gap) / 2; group[i].x += p; group[i - 1].x -= p; }
    }
    for (const g of group) g.x = clamp(g.x, 10 + g.l.w / 2, W - 10 - g.l.w / 2);
  }
  // se non c'è spazio: seconda riga alternata
  for (let i = 1; i < group.length; i++) {
    if (group[i].x - group[i - 1].x < (group[i].l.w + group[i - 1].l.w) / 2 + 4 && !group[i - 1].row) group[i].row = 1;
  }
}
function layoutLabels() {
  if (view.mode === 'home' || (tween && tween.to.focus === 0)) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const h of HULL) { toScreen(h, _h); x0 = Math.min(x0, _h.x); x1 = Math.max(x1, _h.x); y0 = Math.min(y0, _h.y); y1 = Math.max(y1, _h.y); }
    const cy = (y0 + y1) / 2;
    const minY = safeTop + 64, maxY = hudTop - 6;
    const top = [], bot = [];
    for (const l of AL) {
      toScreen(l.a.anchor, _s);
      _n.copy(l.a.normal).applyQuaternion(brain.quaternion);
      _cam.copy(camera.position).sub(_w.copy(l.a.anchor).applyMatrix4(brain.matrixWorld)).normalize();
      const vis = sstep(-0.15, 0.2, _n.dot(_cam));
      const it = { l, sx: _s.x, sy: _s.y, x: _s.x, vis, row: 0 };
      (_s.y < cy - (y1 - y0) * 0.08 ? top : bot).push(it);
    }
    spread(top, W); spread(bot, W);
    const place = (it, isTop) => {
      const { l } = it;
      let y = isTop ? y0 - 14 - l.h - it.row * (l.h + 2) : y1 + 12 + it.row * (l.h + 2);
      y = clamp(y, minY, maxY - l.h);
      const x = it.x - l.w / 2;
      l.b.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      l.b.style.opacity = it.vis.toFixed(2);
      l.b.style.pointerEvents = it.vis > 0.3 ? 'auto' : 'none';
      const ly = isTop ? y + l.h - 2 : y + 2;
      l.line.setAttribute('x1', it.sx.toFixed(1)); l.line.setAttribute('y1', it.sy.toFixed(1));
      l.line.setAttribute('x2', it.x.toFixed(1)); l.line.setAttribute('y2', ly.toFixed(1));
      l.line.style.opacity = (it.vis * 0.9).toFixed(2); l.dot.style.opacity = it.vis.toFixed(2);
      l.dot.setAttribute('cx', it.sx.toFixed(1)); l.dot.setAttribute('cy', it.sy.toFixed(1));
    };
    top.forEach((i) => place(i, true)); bot.forEach((i) => place(i, false));
  }
  if (view.mode === 'area') {
    const cx = W / 2;
    for (const n of NL) {
      if (n.g.cat !== view.area) continue;
      toScreen(NODE_V[n.g.i], _s);
      if (!n.w) { n.w = n.b.offsetWidth; n.h = n.b.offsetHeight; }
      const right = _s.x >= cx;
      const off = 0.24 * 0.3 * (H / (2 * TANH)) / Math.max(0.5, camera.position.distanceTo(_w.copy(NODE_V[n.g.i]).applyMatrix4(brain.matrixWorld))) + 8;
      let x = right ? _s.x + off : _s.x - off - n.w;
      x = clamp(x, 6, W - 6 - n.w);
      n.b.classList.toggle('right', !right);
      n.b.style.transform = `translate3d(${x.toFixed(1)}px,${(_s.y - n.h / 2).toFixed(1)}px,0)`;
    }
  }
}

/* ====================================================== NAVIGAZIONE */
const body = document.body;
function setView(mode) { body.dataset.view = mode; }
function focusArea(id) {
  const r = CAT_INDEX[id]; if (r === undefined) return;
  closeSheet(true);
  const a = AREA[r];
  view.mode = 'area'; view.area = r; setView('area');
  U.uFocus.value = r;
  if (tween && tween.to.focus === 1) U.uFocusAmt.value = 0;
  goTo({ yaw: a.yaw, pitch: a.pitch, dist: view.focusDist, yN: -0.1, zt: 1.0, focus: 1 }, 1.25);
  document.documentElement.style.setProperty('--area', `var(--c-${id})`);
  $('#areaTitle').textContent = a.name;
  $('#areaLobe').textContent = a.lobe;
  $('#areaCount').innerHTML = `<b>${doneIn(a)}</b> di ${a.games.length} completati oggi`;
  for (const n of NL) { const on = n.g.cat === r; n.b.hidden = !on; n.b.classList.remove('on'); n.w = 0; }
  clearTimeout(focusArea.t);
  focusArea.t = setTimeout(() => NL.forEach((n) => n.g.cat === r && n.b.classList.add('on')), REDUCED ? 0 : 650);
}
function home() {
  closeSheet(true);
  if (view.mode === 'home') return;
  view.mode = 'home'; setView('home');
  NL.forEach((n) => { n.b.classList.remove('on'); n.b.hidden = true; });
  goTo({ yaw: HOME.yaw, pitch: HOME.pitch, dist: view.homeDist, yN: view.homeY, zt: 0, focus: 0 }, 1.1);
  const back = AL[view.area]; view.area = -1;
  if (back && document.activeElement && document.activeElement.closest('.top-area')) back.b.focus({ preventScroll: true });
}
$('#backBtn').addEventListener('click', home);

/* ---------- scheda gioco ---------- */
const sheet = $('#sheet'), scrim = $('#scrim');
let sheetGame = null, lastFocus = null, level = 'normale';
function openGame(id) {
  const g = GAME[id]; if (!g) return;
  if (view.mode !== 'area' || view.area !== g.cat) focusArea(g.category);
  sheetGame = g; U.uSel.value = g.i;
  sheet.style.setProperty('--g', `var(--c-${g.category})`);
  $('#gCat').textContent = `${CATS[g.cat].name} · ${CATS[g.cat].lobe}`;
  $('#gTitle').textContent = g.title;
  $('#gSub').textContent = g.subtitle;
  $('#gDesc').textContent = g.description;
  const done = SAMPLE.done[g.id];
  const daily = $('#gDaily');
  daily.classList.toggle('done', !!done);
  daily.innerHTML = done
    ? `<div><p class="card-cap">Sfida di oggi</p><p class="what">Completata<small>Domani ti aspetta la prossima</small></p></div><p class="time" aria-label="Tempo ${done}">${ICON_CHECK}${done}</p>`
    : `<div><p class="card-cap">Sfida di oggi</p><p class="what">Da giocare<small>Una al giorno, livello normale</small></p></div><button class="btn primary" type="button" id="gPlay">Gioca</button>`;
  const play = $('#gPlay'); if (play) play.addEventListener('click', () => toast(`Qui parte ${g.title} · sfida di oggi`));
  syncFav();
  lastFocus = document.activeElement;
  scrim.hidden = false; sheet.hidden = false;
  requestAnimationFrame(() => { scrim.classList.add('on'); sheet.classList.add('on'); });
  setTimeout(() => sheet.focus({ preventScroll: true }), 30);
  wake();
}
function closeSheet(silent) {
  if (sheet.hidden) return;
  sheet.classList.remove('on'); scrim.classList.remove('on'); U.uSel.value = -1;
  setTimeout(() => { if (!sheet.classList.contains('on')) { sheet.hidden = true; scrim.hidden = true; } }, REDUCED ? 0 : 450);
  if (!silent && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  sheetGame = null; wake();
}
function syncFav() {
  const on = SAMPLE.favs.has(sheetGame.id), b = $('#gFav');
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? 'Togli dai preferiti' : 'Aggiungi ai preferiti');
}
$('#gFav').addEventListener('click', () => {
  if (!sheetGame) return;
  const id = sheetGame.id;
  SAMPLE.favs.has(id) ? SAMPLE.favs.delete(id) : SAMPLE.favs.add(id);
  syncFav();
  const n = NL[sheetGame.i], g = sheetGame;
  n.b.querySelector('.t').innerHTML = `${g.title}${SAMPLE.favs.has(id) ? `<span class="fav">${ICON_HEART}</span>` : ''}`; n.w = 0;
  toast(SAMPLE.favs.has(id) ? 'Aggiunto ai preferiti' : 'Tolto dai preferiti');
});
$('#gClose').addEventListener('click', () => closeSheet());
// il click "fantasma" del tocco che apre la scheda non deve richiuderla
let scrimDown = false;
scrim.addEventListener('pointerdown', () => { scrimDown = true; });
scrim.addEventListener('click', () => { if (scrimDown) closeSheet(); scrimDown = false; });
$('#gLevels').addEventListener('click', (e) => {
  const b = e.target.closest('[data-level]'); if (!b) return;
  level = b.dataset.level;
  $('#gLevels').querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
});
$('#gTrain').addEventListener('click', () => sheetGame && toast(`Qui parte ${sheetGame.title} · allenamento ${level}`));
// trascina giù per chiudere
{
  let y0 = null;
  sheet.addEventListener('pointerdown', (e) => { if (sheet.scrollTop <= 0 && e.target.closest('.handle, .sheet-row, .g-title')) y0 = e.clientY; });
  sheet.addEventListener('pointermove', (e) => { if (y0 !== null && e.clientY - y0 > 0) sheet.style.transform = `translateY(${e.clientY - y0}px)`; });
  const up = (e) => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; sheet.style.transform = ''; if (d > 90) closeSheet(); };
  sheet.addEventListener('pointerup', up); sheet.addEventListener('pointercancel', up);
}

/* ---------- toast ---------- */
const toastEl = $('#toast');
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove('on'), 2200);
}

/* ---------- schermate ---------- */
const page = $('#page'), pageBody = $('#pageBody');
const MONTH = { year: 2026, month: 11, today: 21,
  days: { 1: 3, 2: 5, 3: 2, 5: 4, 6: 6, 8: 3, 9: 2, 10: 5, 12: 7, 13: 3, 14: 4, 15: 2, 16: 3, 18: 4, 19: 6, 20: 3, 21: 5 } };
const PAGES = {
  calendario() {
    const first = (new Date(MONTH.year, MONTH.month, 1).getDay() + 6) % 7;
    let cells = ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((d) => `<span class="wd" aria-hidden="true">${d}</span>`).join('');
    for (let i = 0; i < first; i++) cells += '<span aria-hidden="true"></span>';
    for (let d = 1; d <= 31; d++) {
      const n = MONTH.days[d] || 0, cls = ['day'];
      if (n) cls.push('lit'); if (d >= 18 && d <= 21) cls.push('streak');
      if (d === MONTH.today) cls.push('today'); if (d > MONTH.today) cls.push('future');
      const label = `${d} dicembre${n ? `: ${n} sfide` : ''}${d === MONTH.today ? ', oggi' : ''}`;
      cells += `<span class="${cls.join(' ')}" role="img" aria-label="${label}">${d}${n ? `<i style="--s:${3 + n * 0.8}px"></i>` : ''}</span>`;
    }
    return `<h2 id="pageTitle">Calendario</h2><p class="lead">Ogni punto è un giorno di allenamento.<br>La luce cresce con le sfide fatte.</p>
      <p class="sec"><span>Dicembre 2026</span><span>${SAMPLE.streak} giorni di fila</span></p>
      <div class="cal">${cells}</div>
      <div class="legend"><span><i></i>sfide completate</span><span style="display:flex;align-items:center;gap:6px"><span style="width:14px;height:14px;border-radius:50%;outline:1px solid var(--accent);display:inline-block"></span>oggi</span></div>
      <p class="foot">dati di esempio</p>`;
  },
  preferiti() {
    const list = [...SAMPLE.favs].map((id) => GAME[id]);
    return `<h2 id="pageTitle">Preferiti</h2><p class="lead">I giochi a cui torni volentieri, a portata di tocco.</p>
      <div class="rows">${list.map((g) => `<button class="row" type="button" data-game="${g.id}" style="--c:var(--c-${g.category})">
        <i class="nd" aria-hidden="true"></i><span><span class="t">${g.title}</span><span class="s" style="display:block">${g.subtitle === CATS[g.cat].name ? g.subtitle : `${g.subtitle} · ${CATS[g.cat].name}`}</span></span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button>`).join('') || '<p class="lead">Nessun preferito. Tocca il cuore in una scheda gioco.</p>'}</div>`;
  },
  profilo() {
    const per = AREA.map((a) => ({ a, n: [14, 9, 17, 12, 10][a.r] }));
    return `<h2 id="pageTitle" class="sr" style="position:absolute;clip:rect(0 0 0 0)">Profilo</h2>
      <div class="mono" aria-hidden="true">${SAMPLE.nick[0]}</div>
      <p style="font-family:var(--serif);font-size:40px;font-style:italic;line-height:1">${SAMPLE.nick}</p>
      <p class="lead" style="margin-top:6px">Allenamento quotidiano dal 2 dicembre</p>
      <div class="big"><div><b>5</b><span>oggi</span></div><div><b>${SAMPLE.streak}</b><span>di fila</span></div><div><b>62</b><span>in totale</span></div></div>
      <p class="sec"><span>Equilibrio delle aree</span><span>dicembre</span></p>
      <div class="bars">${per.map(({ a, n }) => `<div class="bar" style="--c:var(--c-${a.id})"><span>${a.name}</span><span class="tr"><i style="width:${(n / 17) * 100}%"></i></span><em>${n}</em></div>`).join('')}</div>
      <p class="foot">dati di esempio</p>`;
  },
  impostazioni() {
    const sw = Object.entries(PALETTES).map(([id, p]) => {
      const dots = Object.values(p.cats).map((c, i) => { const a = (i / 5) * 6.283 - 1.57; return `<i style="left:${50 + Math.cos(a) * 28}%;top:${50 + Math.sin(a) * 28}%;background:${c};box-shadow:0 0 6px ${c}"></i>`; }).join('');
      return `<button class="sw" type="button" role="radio" aria-checked="${id === paletteId}" data-pal="${id}">
        <span class="orb" style="background:radial-gradient(circle at 50% 45%,${p.bg1},${p.bg0} 75%)">${dots}</span><span>${p.title}</span></button>`;
    }).join('');
    return `<h2 id="pageTitle">Impostazioni</h2><p class="lead">Ogni palette ridipinge interfaccia e cervello.</p>
      <p class="sec"><span>Palette</span><span id="palName">${PALETTES[paletteId].title}</span></p>
      <div class="swatches" role="radiogroup" aria-label="Palette">${sw}</div>
      <p class="sec"><span>Esperienza</span></p>
      <button class="opt" type="button" role="switch" aria-checked="${forceReduce}" data-opt="reduce"><span><span class="t">Riduci movimento</span><span class="s" style="display:block">Niente rotazione automatica, transizioni immediate</span></span><span class="tog"></span></button>
      <button class="opt" type="button" role="switch" aria-checked="true" data-opt="sound"><span><span class="t">Suoni</span><span class="s" style="display:block">Anteprima, non collegato</span></span><span class="tog"></span></button>
      <button class="opt" type="button" role="switch" aria-checked="false" data-opt="haptic"><span><span class="t">Vibrazione</span><span class="s" style="display:block">Anteprima, non collegato</span></span><span class="tog"></span></button>
      <p class="foot">BrainBoard · prototipo della home 3D</p>`;
  },
};
let pageReturn = null;
function openPage(name) {
  if (!PAGES[name]) return;
  closeSheet(true);
  pageReturn = document.activeElement;
  pageBody.innerHTML = PAGES[name]();
  page.dataset.page = name; page.hidden = false; page.scrollTop = 0;
  requestAnimationFrame(() => page.classList.add('on'));
  setTimeout(() => page.focus({ preventScroll: true }), 30);
  running = false; // la scena è coperta: niente rendering
}
function closePage() {
  if (page.hidden) return;
  page.classList.remove('on');
  setTimeout(() => { if (!page.classList.contains('on')) page.hidden = true; }, REDUCED ? 0 : 400);
  if (pageReturn && document.contains(pageReturn)) pageReturn.focus({ preventScroll: true });
  wake();
}
document.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => openPage(b.dataset.page)));
$('#pageBack').addEventListener('click', closePage);
pageBody.addEventListener('click', (e) => {
  const g = e.target.closest('[data-game]');
  if (g) { closePage(); openGame(g.dataset.game); return; }
  const s = e.target.closest('[data-pal]');
  if (s) {
    setPalette(s.dataset.pal);
    pageBody.querySelectorAll('[data-pal]').forEach((x) => x.setAttribute('aria-checked', String(x === s)));
    $('#palName').textContent = PALETTES[paletteId].title; return;
  }
  const o = e.target.closest('[data-opt]');
  if (o) {
    const on = o.getAttribute('aria-checked') !== 'true';
    o.setAttribute('aria-checked', String(on));
    if (o.dataset.opt === 'reduce') { forceReduce = on; applyMotion(); }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!page.hidden) closePage(); else if (!sheet.hidden) closeSheet(); else if (view.mode === 'area') home();
});

/* ---------- palette ---------- */
function setPalette(id) {
  const p = PALETTES[id]; if (!p) return;
  paletteId = id;
  const root = document.documentElement.style;
  for (const k of ['bg0', 'bg1', 'ink', 'muted', 'line', 'glow', 'accent']) root.setProperty(`--${k}`, p[k]);
  root.setProperty('--on-accent', p.onAccent);
  for (const [c, v] of Object.entries(p.cats)) root.setProperty(`--c-${c}`, v);
  CATS.forEach((c, i) => U.uCol.value[i].set(p.cats[c.id]));
  U.uCol.value[5].set(p.base).lerp(new THREE.Color(p.deep), 0.35);
  U.uBase.value.set(p.base); U.uDeep.value.set(p.deep); U.uSignal.value.set(p.signal);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', p.bg0);
  try { localStorage.setItem('bb-proto-palette', id); } catch (_) {}
  wake();
}
function applyMotion() {
  REDUCED = forceReduce || mqReduce.matches;
  body.classList.toggle('reduced', REDUCED);
  U.uMotion.value = REDUCED ? 0 : 1;
  wake();
}
mqReduce.addEventListener?.('change', applyMotion);

/* ---------- testata e "oggi" ---------- */
{
  const d = new Date();
  $('#date').textContent = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'long' }).format(d);
  const done = Object.keys(SAMPLE.done).length;
  $('#doneNum').textContent = done; $('#doneOf').textContent = `/${GAMES.length}`; $('#streakNum').textContent = SAMPLE.streak;
  const th = $('#thread'); const slots = GAMES.length + (CATS.length - 1) * 0.9; let s = 0, last = -1;
  for (const g of GAMES) {
    if (last !== -1 && g.cat !== last) s += 0.9;
    const i = document.createElement('i');
    i.style.left = `${(s / (slots - 1)) * 100}%`; i.style.setProperty('--c', `var(--c-${g.category})`);
    if (SAMPLE.done[g.id]) i.className = 'on';
    th.appendChild(i); s++; last = g.cat;
  }
}

/* ======================================================== LOOP */
let running = false, last = 0, lastInteract = performance.now(), live = 1, autoDir = 1, autoV = 0;
let introT = 0, introOn = true;
function wake() {
  lastInteract = performance.now();
  if (!running && !document.hidden && page.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}
function frame(now) {
  if (!running) return;
  if (document.hidden) { running = false; return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const idle = (now - lastInteract) / 1000;
  live += ((idle < 14 ? 1 : 0) - live) * Math.min(1, dt * 0.8);
  U.uTime.value += dt * live * (REDUCED ? 0.3 : 1);

  if (introOn) {
    introT += dt / (REDUCED ? 0.01 : 1.25);
    U.uIntro.value = Math.min(1, introT);
    if (introT >= 1) introOn = false;
  }
  stepTween(dt);
  U.uHoverAmt.value += (hoverTarget - U.uHoverAmt.value) * Math.min(1, dt * 12);

  const busy = ptrs.size > 0 || tween;
  if (!busy) {
    ctl.yaw += ctl.vy * dt; ctl.pitch = clamp(ctl.pitch + ctl.vp * dt, -0.7, 1.05);
    const decay = Math.exp(-dt * 3.2); ctl.vy *= decay; ctl.vp *= decay;
    if (view.mode === 'home' && !REDUCED && idle > 2.5 && Math.abs(ctl.vy) < 0.02) {
      if (ctl.yaw > HOME.yaw + 0.45) autoDir = -1; else if (ctl.yaw < HOME.yaw - 0.45) autoDir = 1;
      autoV += (autoDir * 0.07 * live - autoV) * Math.min(1, dt * 0.6);
      ctl.yaw += autoV * dt;
    } else autoV *= Math.exp(-dt * 4);
  }
  dust.rotation.y += dt * 0.01 * live * U.uMotion.value;
  applyCamera();
  updateSignals(dt * live * (REDUCED ? 0.4 : 1));
  renderer.render(scene, camera);
  layoutLabels();

  const settled = !busy && !introOn && Math.abs(ctl.vy) < 1e-3 && Math.abs(ctl.vp) < 1e-3 && live < 0.02 && U.uHoverAmt.value < 0.01;
  if (settled) { running = false; return; }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  U.uScale.value = (H * DPR) / (2 * TANH);
  fitDistances();
  layoutNodes(W / H);
  if (!tween) {
    if (view.mode === 'home') { ctl.dist = view.homeDist; ctl.yN = view.homeY; }
    else { ctl.dist = view.focusDist; }
  }
  safeTop = parseFloat(getComputedStyle(document.querySelector('.top')).paddingTop) || 14;
  hudTop = document.querySelector('.hud').getBoundingClientRect().top;
  measure(); NL.forEach((n) => (n.w = 0));
  wake();
}
addEventListener('resize', resize);

function endIntro() {
  introT = 1; U.uIntro.value = 1; introOn = false;
  body.classList.remove('is-intro');
  wake();
}

/* ======================================================== AVVIO */
let saved = null; try { saved = localStorage.getItem('bb-proto-palette'); } catch (_) {}
setPalette(PALETTES[saved] ? saved : 'sage');
applyMotion();
resize();
ctl.dist = view.homeDist; ctl.yN = view.homeY;
document.fonts && document.fonts.ready.then(() => { measure(); wake(); });
setTimeout(() => body.classList.remove('is-intro'), REDUCED ? 0 : 1350);
addEventListener('pointerdown', () => { if (body.classList.contains('is-intro')) endIntro(); }, { capture: true });
wake();

console.info('build ms', Math.round(performance.now() - T0));
body.classList.add('ready');
window.bb = { focusArea, openGame, home, setPalette, openPage, closePage, _ctl: ctl, _U: U };
};
requestAnimationFrame(() => setTimeout(main, 40));
})();
