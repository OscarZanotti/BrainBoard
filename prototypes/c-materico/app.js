/* BrainBoard — prototipo "Materico". Vanilla JS + three.js r160 (globale THREE). */
(() => {
'use strict';

/* ================= DATI ================= */
const AREAS = [
  { id:'logica',  name:'Logica',         games:['torri','orbita','circuito','bilancia'] },
  { id:'visuale', name:'Logica visiva',  games:['sentiero','nonogram','mosaico'] },
  { id:'numeri',  name:'Numeri',         games:['sudoku','somma','serie','frazioni'] },
  { id:'memoria', name:'Memoria',        games:['eco','duo','lampo'] },
  { id:'parole',  name:'Parole',         games:['anagrammi','lessico','alfabeto'] },
];
const GAMES = {
  alfabeto:{title:'Alfabeto',subtitle:'Dalla A alla Z',description:'Metti in ordine alfabetico le parole, una alla volta.'},
  anagrammi:{title:'Anagrammi',subtitle:'Ricomponi le lettere',description:'Riordina le lettere e scopri le parole grazie ai loro indizi.'},
  bilancia:{title:'Bilancia',subtitle:'Deduzione in equilibrio',description:'Deduci il peso di ogni forma dagli indizi.'},
  circuito:{title:'Circuito',subtitle:'Collega la corrente',description:'Ruota i pezzi e completa una catena di collegamenti.'},
  duo:{title:'Duo',subtitle:'Coppie per associazione',description:'Ricorda le carte e abbina ciascuna figura alla sua parola.'},
  eco:{title:'Eco',subtitle:'Ricorda la sequenza',description:'Memorizza sequenze di caselle e ripeti l’ordine.'},
  frazioni:{title:'Frazioni',subtitle:'Quantità a colpo d’occhio',description:'Riconosci le quantità equivalenti confrontando barre colorate.'},
  lampo:{title:'Lampo',subtitle:'Occhio al dettaglio',description:'Scova l’unico simbolo diverso, griglia dopo griglia.'},
  lessico:{title:'Lessico',subtitle:'Scova l’intruso',description:'Scegli la parola che non appartiene alla categoria.'},
  mosaico:{title:'Mosaico',subtitle:'Ricostruisci la stampa',description:'Scambia le tessere per ricreare il modello di forme e colori.'},
  nonogram:{title:'Nonogram',subtitle:'Logica visiva',description:'Colora le caselle seguendo gli indizi e scopri la figura nascosta.'},
  orbita:{title:'Orbita',subtitle:'Sistemazione cosmica',description:'Conta i pianeti nelle righe e nelle colonne.'},
  sentiero:{title:'Sentiero',subtitle:'Trova la strada, un passo alla volta',description:'Attraversa il reticolo raccogliendo i segnali in ordine, senza tornare sulle caselle già visitate.'},
  serie:{title:'Serie',subtitle:'Ritmo e deduzione',description:'Scopri la regola e completa le sequenze di numeri.'},
  somma:{title:'Somma',subtitle:'Tessere numeriche',description:'Scegli le tessere giuste e raggiungi il totale indicato.'},
  sudoku:{title:'Sudoku',subtitle:'Numeri e deduzione',description:'Completa la griglia con tutti i numeri.'},
  torri:{title:'Torri',subtitle:'Posiziona le torri',description:'Una torre su ogni riga e colonna.'},
};
// Dati di esempio
const DONE = { sudoku:'4:12', eco:'1:05', torri:'2:30', anagrammi:'3:08', sentiero:'2:47' };
const STREAK = 4, NICK = 'Ospite';
const favs = new Set(['nonogram','lampo']);
const GAME_AREA = {}; AREAS.forEach(a => a.games.forEach(g => GAME_AREA[g] = a.id));
const AREA = Object.fromEntries(AREAS.map(a => [a.id, a]));

/* ================= PALETTE (unica fonte di colore per UI e scena) ================= */
const PALETTES = {
  sage:     { name:'Salvia',  bg:'#C5D0B5', hi:'#DDE4D0', lo:'#A3B293', ink:'#1D2A21', ink2:'#46584A', paper:'#F4F3E9', paper2:'#E4E5D6', plinth:'#EEEDE2',
              a:{ logica:'#F08A3E', visuale:'#2F8C79', numeri:'#F3C24A', memoria:'#6B7ED0', parole:'#E87A9C' } },
  rose:     { name:'Petalo',  bg:'#EBC9C4', hi:'#F6DFDA', lo:'#D6ABA6', ink:'#36191F', ink2:'#6E4A50', paper:'#FBF1EE', paper2:'#F1E0DC', plinth:'#FAEDE9',
              a:{ logica:'#EE6B4D', visuale:'#8AA36F', numeri:'#F6B866', memoria:'#9A78C2', parole:'#C9446E' } },
  lavender: { name:'Lavanda', bg:'#CFCBE6', hi:'#E4E1F3', lo:'#B2ACD3', ink:'#1F1B3A', ink2:'#4D4870', paper:'#F5F4FB', paper2:'#E6E4F2', plinth:'#F1F0F9',
              a:{ logica:'#F2916A', visuale:'#4FA6A0', numeri:'#EDC85C', memoria:'#5D5BC9', parole:'#D774B0' } },
  ocean:    { name:'Marea',   bg:'#B4D3D6', hi:'#D2E6E7', lo:'#94BCC0', ink:'#0F2A30', ink2:'#3B5A60', paper:'#F1F7F6', paper2:'#DDEBEA', plinth:'#EDF5F4',
              a:{ logica:'#F2845C', visuale:'#1F8F86', numeri:'#F4C35A', memoria:'#3F6FC4', parole:'#B07CC8' } },
  sand:     { name:'Sabbia',  bg:'#E6D3B3', hi:'#F2E5CD', lo:'#D2BB95', ink:'#30231A', ink2:'#66513F', paper:'#FBF5EA', paper2:'#F0E5D2', plinth:'#F8F0E2',
              a:{ logica:'#D9603C', visuale:'#6F8F5A', numeri:'#E9A93A', memoria:'#5C7C9C', parole:'#B8607A' } },
};
let palId = 'sage';
try { palId = localStorage.getItem('bb-proto-pal') || 'sage'; if (!PALETTES[palId]) palId = 'sage'; } catch(e) {}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let RM = reduced.matches;
reduced.addEventListener?.('change', e => { RM = e.matches; wake(); });

/* ================= RENDERER / SCENA ================= */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

// Ambiente da studio generato (softbox), una volta sola, per riflessi morbidi
function buildEnv() {
  const pm = new THREE.PMREMGenerator(renderer);
  const room = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(20,20,20), new THREE.MeshBasicMaterial({ color:0x8a8478, side:THREE.BackSide }));
  room.add(box);
  const soft = (w,h,c,x,y,z,s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(s), side:THREE.DoubleSide })); m.position.set(x,y,z); m.lookAt(0,0,0); room.add(m); };
  soft(8,6,'#fff4e6',-4,8,5,3.2);   // chiave calda
  soft(5,8,'#e8f0ff',9,2,-2,1.6);   // riempimento freddo
  soft(12,3,'#ffffff',0,-9,0,0.7);  // rimbalzo dal piano
  const rt = pm.fromScene(room, 0.04);
  pm.dispose();
  return rt.texture;
}
scene.environment = buildEnv();

const hemi = new THREE.HemisphereLight(0xfff6ea, 0x8f8a7a, 0.65); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff1df, 2.6); key.position.set(-3, 6, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0xdfe9ff, 0.9); rim.position.set(4, 2, -5); scene.add(rim);

/* ---------- rumore simplex 3D (compatto) ---------- */
const snoise = (() => {
  const g = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
  const p = new Uint8Array(512); let s = 1337;
  const perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const F3 = 1/3, G3 = 1/6;
  return (x, y, z) => {
    const s0 = (x + y + z) * F3, i = Math.floor(x + s0), j = Math.floor(y + s0), k = Math.floor(z + s0);
    const t = (i + j + k) * G3, x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
    let i1,j1,k1,i2,j2,k2;
    if (x0 >= y0) { if (y0 >= z0) {i1=1;j1=0;k1=0;i2=1;j2=1;k2=0;} else if (x0 >= z0) {i1=1;j1=0;k1=0;i2=1;j2=0;k2=1;} else {i1=0;j1=0;k1=1;i2=1;j2=0;k2=1;} }
    else { if (y0 < z0) {i1=0;j1=0;k1=1;i2=0;j2=1;k2=1;} else if (x0 < z0) {i1=0;j1=1;k1=0;i2=0;j2=1;k2=1;} else {i1=0;j1=1;k1=0;i2=1;j2=1;k2=0;} }
    const pts = [[x0,y0,z0,0,0,0],[x0-i1+G3,y0-j1+G3,z0-k1+G3,i1,j1,k1],[x0-i2+2*G3,y0-j2+2*G3,z0-k2+2*G3,i2,j2,k2],[x0-1+3*G3,y0-1+3*G3,z0-1+3*G3,1,1,1]];
    let n = 0;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    for (const [a,b,c,di,dj,dk] of pts) {
      let tt = 0.6 - a*a - b*b - c*c;
      if (tt > 0) { const gi = g[p[ii+di+p[jj+dj+p[kk+dk]]] % 12]; tt *= tt; n += tt * tt * (gi[0]*a + gi[1]*b + gi[2]*c); }
    }
    return 32 * n;
  };
})();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- lobi: argilla soft-touch ---------- */
// x = fronte, y = alto, z = lato verso la camera
const LOBE_DEF = {
  logica:  { c:[ 0.78, 0.22, 0], s:[0.92, 0.80, 0.98], seed:1.3, fissure:true },
  numeri:  { c:[-0.18, 0.62, 0], s:[0.84, 0.62, 0.94], seed:4.1, fissure:true },
  visuale: { c:[-0.98, 0.10, 0], s:[0.62, 0.66, 0.86], seed:7.7, fissure:true },
  parole:  { c:[ 0.16,-0.42, 0.08], s:[0.88, 0.46, 0.98], seed:2.9, fissure:false },
  memoria: { c:[-0.78,-0.6, 0], s:[0.56, 0.42, 0.8], seed:5.5, fissure:false, fine:true },
};
const BRAIN_C = new THREE.Vector3(-0.05, 0.05, 0);

function displacement(def, nx, ny, nz) {
  const [sx, sy, sz] = def.s, k = def.seed, f = def.fine ? 5.2 : 2.5;
  const px = nx * sx, py = ny * sy, pz = nz * sz;
  let d;
  if (def.fine) { // cervelletto: lamelle orizzontali morbide
    const band = Math.sin(ny * 17 + snoise(px*1.6+k, py*1.6, pz*1.6) * 1.3);
    d = -0.035 * Math.pow(0.5 + 0.5 * band, 2.5);
  } else {
    // circonvoluzioni larghe e arrotondate, come argilla premuta col pollice
    // solchi: le linee di livello zero del rumore diventano scanalature morbide su una superficie liscia
    const n = snoise(px * f + k, py * f - k, pz * f + k * 0.5);
    d = -0.052 * Math.exp(-(n * n) / 0.045) + 0.012;
  }
  if (def.fissure && ny > -0.3) d -= 0.09 * Math.exp(-Math.pow(nz * sz / 0.07, 2)) * smooth(-0.3, 0.3, ny);
  return d;
}
function surfacePoint(def, n, out) { // punto sulla superficie deformata, in coordinate locali al lobo
  const [sx, sy, sz] = def.s;
  const en = new THREE.Vector3(n.x / sx, n.y / sy, n.z / sz).normalize();
  const d = displacement(def, n.x, n.y, n.z);
  return out.set(n.x * sx + en.x * d, n.y * sy + en.y * d, n.z * sz + en.z * d);
}
function lobeGeometry(def) {
  const geo = new THREE.SphereGeometry(1, 132, 90);
  const pos = geo.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    surfacePoint(def, v, o); pos.setXYZ(i, o.x, o.y, o.z);
  }
  smoothNormals(geo);
  return geo;
}
// normali morbide anche sulle cuciture della sfera
function smoothNormals(geo) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position, nor = geo.attributes.normal, map = new Map();
  const key = i => `${Math.round(pos.getX(i)*1e4)},${Math.round(pos.getY(i)*1e4)},${Math.round(pos.getZ(i)*1e4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i); let a = map.get(k); if (!a) map.set(k, a = [0,0,0]);
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  for (let i = 0; i < pos.count; i++) { const a = map.get(key(i)), l = Math.hypot(...a) || 1; nor.setXYZ(i, a[0]/l, a[1]/l, a[2]/l); }
}

const brain = new THREE.Group(); scene.add(brain);
const lobes = {};
AREAS.forEach((a, idx) => {
  const def = LOBE_DEF[a.id];
  const mat = new THREE.MeshPhysicalMaterial({ color:0xffffff, roughness:0.5, metalness:0,
    sheen:0.7, sheenRoughness:0.55, envMapIntensity:0.75 });
  const mesh = new THREE.Mesh(lobeGeometry(def), mat);
  const home = new THREE.Vector3(...def.c);
  mesh.position.copy(home);
  mesh.userData.area = a.id;
  brain.add(mesh);
  const pull = home.clone().sub(BRAIN_C); pull.z += 0.9; pull.normalize();
  lobes[a.id] = { id:a.id, idx, def, mesh, mat, home, pullDir:pull,
    pull:new Spring(0), sq:new Spring(0), sc:new Spring(1), dim:new Spring(0), intro:new Spring(1), introDelay:idx * 0.07 };
});

/* ---------- piedistallo in ceramica + ombre a macchia ---------- */
const PLINTH_Y = -1.32;
const plinthGeo = (() => {
  const pts = [], R = 1.3, H = 0.42, r = 0.18;
  pts.push(new THREE.Vector2(0, -H));
  for (let i = 0; i <= 8; i++) { const a = -Math.PI/2 + (i/8) * Math.PI/2; pts.push(new THREE.Vector2(R - r + Math.cos(a)*r, -H + r + Math.sin(a)*r)); }
  for (let i = 0; i <= 8; i++) { const a = (i/8) * Math.PI/2; pts.push(new THREE.Vector2(R - r + Math.cos(a)*r, -r + Math.sin(a)*r)); }
  pts.push(new THREE.Vector2(0, 0));
  return new THREE.LatheGeometry(pts, 96);
})();
const plinthMat = new THREE.MeshStandardMaterial({ color:0xffffff, roughness:0.82, envMapIntensity:0.5 });
const plinth = new THREE.Mesh(plinthGeo, plinthMat); plinth.position.y = PLINTH_Y; scene.add(plinth);

function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0,0,128,128);
  const t = new THREE.CanvasTexture(c); return t;
}
const blobTex = blobTexture();
const shadowMat = new THREE.MeshBasicMaterial({ map:blobTex, transparent:true, depthWrite:false, color:0x000000, opacity:0.32 });
const brainShadow = new THREE.Mesh(new THREE.PlaneGeometry(1,1), shadowMat);
brainShadow.rotation.x = -Math.PI/2; brainShadow.position.y = PLINTH_Y + 0.004; brainShadow.scale.set(3.2, 2.0, 1); scene.add(brainShadow);
const floorShadowMat = shadowMat.clone(); floorShadowMat.opacity = 0.22;
const floorShadow = new THREE.Mesh(new THREE.PlaneGeometry(1,1), floorShadowMat);
floorShadow.rotation.x = -Math.PI/2; floorShadow.position.y = PLINTH_Y - 0.425; floorShadow.scale.set(3.9, 3.0, 1); scene.add(floorShadow);
plinth.renderOrder = 0; brainShadow.renderOrder = 1;

/* ---------- perle dei giochi (InstancedMesh) + fili ---------- */
const GAME_IDS = AREAS.flatMap(a => a.games);
const pearlMat = new THREE.MeshPhysicalMaterial({ color:0xffffff, roughness:0.22, clearcoat:1, clearcoatRoughness:0.12, envMapIntensity:1.1 });
const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 32, 22), pearlMat, GAME_IDS.length);
pearls.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
brain.add(pearls);
const ringMat = new THREE.MeshBasicMaterial({ color:0xffffff });
const doneIds = GAME_IDS.filter(g => DONE[g]);
const rings = new THREE.InstancedMesh(new THREE.RingGeometry(1.3, 1.42, 64), ringMat, doneIds.length);
rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
brain.add(rings);

const games = {};
AREAS.forEach(a => {
  const L = lobes[a.id], n = a.games.length;
  a.games.forEach((g, i) => {
    // borchie sul lato rivolto alla camera, distribuite su un piccolo arco
    // piccola costellazione incastonata: angolo d'oro, così non sembrano in fila
    const ga = i * 2.399 + L.idx, rr = 0.28 + 0.22 * Math.sqrt((i + 0.5) / n);
    const dir = new THREE.Vector3(Math.cos(ga) * rr * 1.2, Math.sin(ga) * rr + (a.id === 'parole' || a.id === 'memoria' ? -0.1 : 0.12), 1).normalize();
    const stud = surfacePoint(L.def, dir, new THREE.Vector3());
    games[g] = { id:g, area:a.id, i, idx:GAME_IDS.indexOf(g), stud, normal:dir.clone(), t:new Spring(0),
      out:new THREE.Vector3(), ctrl:new THREE.Vector3(), done:!!DONE[g], ringIdx:doneIds.indexOf(g) };
  });
});

// fili: tubi pre-allocati, ricalcolati sulla curva viva (pochi vertici)
const TUBE_SEG = 28, TUBE_RAD = 6, MAX_THREADS = 4;
const threadMat = new THREE.MeshStandardMaterial({ color:0xffffff, roughness:0.5 });
const threads = [];
for (let k = 0; k < MAX_THREADS; k++) {
  const vcount = (TUBE_SEG + 1) * (TUBE_RAD + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vcount * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vcount * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const idx = [];
  for (let s = 0; s < TUBE_SEG; s++) for (let r = 0; r < TUBE_RAD; r++) {
    const a = s * (TUBE_RAD + 1) + r, b = a + TUBE_RAD + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, threadMat); m.visible = false; m.frustumCulled = false;
  brain.add(m); threads.push(m);
}
const _b = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function bez(p0, p1, p2, t, out) { const u = 1 - t; return out.set(0,0,0).addScaledVector(p0, u*u).addScaledVector(p1, 2*u*t).addScaledVector(p2, t*t); }
function writeTube(mesh, p0, p1, p2, tEnd, rad) {
  const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal;
  const [c, nx, tg, ax, by] = _b;
  const ref = new THREE.Vector3(0, 1, 0);
  let vi = 0;
  for (let s = 0; s <= TUBE_SEG; s++) {
    const t = (s / TUBE_SEG) * tEnd;
    bez(p0, p1, p2, t, c);
    bez(p0, p1, p2, Math.min(1, t + 0.01), nx).sub(bez(p0, p1, p2, Math.max(0, t - 0.01), tg)).normalize();
    ax.crossVectors(nx, ref).normalize(); if (ax.lengthSq() < 0.1) ax.set(1,0,0);
    by.crossVectors(ax, nx).normalize();
    const taper = rad * (1 - 0.35 * (s / TUBE_SEG));
    for (let r = 0; r <= TUBE_RAD; r++) {
      const a = (r / TUBE_RAD) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const ox = ax.x*ca + by.x*sa, oy = ax.y*ca + by.y*sa, oz = ax.z*ca + by.z*sa;
      pos.setXYZ(vi, c.x + ox*taper, c.y + oy*taper, c.z + oz*taper);
      nor.setXYZ(vi, ox, oy, oz); vi++;
    }
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
}

/* ================= MOLLE ================= */
function Spring(v) { this.v = v; this.t = v; this.vel = 0; }
Spring.prototype.step = function (dt, k, c) {
  if (RM) { this.v = this.t; this.vel = 0; return; }
  const h = 1 / 240; let rem = dt;
  while (rem > 1e-6) { const d = Math.min(h, rem); const a = -k * (this.v - this.t) - c * this.vel; this.vel += a * d; this.v += this.vel * d; rem -= d; }
};
Spring.prototype.idle = function () { return Math.abs(this.v - this.t) < 5e-4 && Math.abs(this.vel) < 5e-4; };
Spring.prototype.snap = function () { this.v = this.t; this.vel = 0; };

/* ================= CAMERA ORBITALE A MANO ================= */
const cam = {
  theta:new Spring(0.42), phi:new Spring(1.22), r:new Spring(12), tx:new Spring(BRAIN_C.x), ty:new Spring(-0.1), tz:new Spring(0),
  vT:0, vP:0, minR:4, maxR:18,
};
let view = { w:innerWidth, h:innerHeight };
function homeRadius() {
  const aspect = view.w / view.h, tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const needW = 3.35, needH = 3.9; // ingombro di cervello + piedistallo
  return Math.max(needW / (2 * tan * aspect * 0.97), needH / (2 * tan * 0.6));
}
function applyCamera() {
  const t = cam.theta.v, p = cam.phi.v, r = cam.r.v;
  const tx = cam.tx.v, ty = cam.ty.v, tz = cam.tz.v;
  camera.position.set(tx + r * Math.sin(p) * Math.sin(t), ty + r * Math.cos(p), tz + r * Math.sin(p) * Math.cos(t));
  camera.lookAt(tx, ty, tz);
  // in home il cervello sta leggermente sopra il centro, per lasciare spazio al progresso
  camera.setViewOffset(view.w, view.h, 0, view.h * viewShift.v, view.w, view.h);
}
let homeShift = 0.035; const viewShift = new Spring(0.035);

/* ================= STATO ================= */
const state = { mode:'intro', area:null, game:null, sheet:false, screen:null };
let lastInteract = performance.now(), running = false, prevT = 0, idleT = 0;

function setHomeCamera() {
  cam.theta.t = 0.42; cam.phi.t = 1.3; cam.r.t = homeRadius();
  cam.tx.t = BRAIN_C.x + 0.14; cam.ty.t = -0.42; cam.tz.t = 0;
  cam.minR = cam.r.t * 0.62; cam.maxR = cam.r.t * 1.25; viewShift.t = homeShift;
}
const AREA_VIEW = { // direzione da cui guardare il lobo estratto
  logica:[0.9, 1.2], numeri:[0.2, 1.02], visuale:[-0.55, 1.2], parole:[0.45, 1.4], memoria:[-0.35, 1.38],
};
const tmpCam = new THREE.PerspectiveCamera();
const FOCUS_SHIFT = 0.19;
function focusTargets(id) {
  const L = lobes[id];
  const [th, ph] = AREA_VIEW[id];
  const camDir = new THREE.Vector3(Math.sin(ph)*Math.sin(th), Math.cos(ph), Math.sin(ph)*Math.cos(th));
  // il lobo si stacca: un po' verso l'esterno, molto verso chi guarda
  const P = L.home.clone().addScaledVector(L.pullDir, 0.35).addScaledVector(camDir, 0.9);
  L.pullVec = P.clone().sub(L.home);
  const aspect = view.w / view.h, tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const diam = 2 * Math.max(L.def.s[0], L.def.s[2]) * FOCUS_SCALE;
  const r = Math.max(diam / (2 * tan * Math.min(aspect, 1.1) * 0.6), diam / (2 * tan * 0.34)) + 0.9;
  tmpCam.fov = camera.fov; tmpCam.aspect = aspect; tmpCam.near = 0.1; tmpCam.far = 100;
  tmpCam.setViewOffset(view.w, view.h, 0, view.h * FOCUS_SHIFT, view.w, view.h);
  tmpCam.position.copy(P).addScaledVector(camDir, r);
  tmpCam.lookAt(P); tmpCam.updateMatrixWorld(); tmpCam.updateProjectionMatrix();
  const A = AREA[id], n = A.games.length;
  // le perle pendono sotto il lobo come un piccolo mobile: due file
  const k = Math.min(1, view.h / 844), kx = Math.min(1.25, view.w / 390);
  const lay = n === 4 ? [[-94,178],[94,178],[-94,318],[94,318]] : [[-94,178],[94,178],[0,318]];
  const cy = view.h * (0.5 - FOCUS_SHIFT), cx = view.w / 2;
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDir, P.clone().addScaledVector(camDir, 0.6));
  const ray = new THREE.Raycaster();
  // slot assegnati in base alla posizione della borchia, così i fili non si incrociano
  const studX = g => { const w = P.clone().add(games[g].stud.clone().multiplyScalar(FOCUS_SCALE)).project(tmpCam); return w.x; };
  const order = [...A.games].sort((a, b) => studX(a) - studX(b));
  const slotOrder = n === 4 ? [0, 2, 3, 1] : [0, 2, 1]; // sinistra→destra: alto-sx, basso-sx, (basso-dx), alto-dx
  A.games.forEach(g => {
    const i = slotOrder[order.indexOf(g)];
    const sx = cx + lay[i][0] * kx, sy = cy + lay[i][1] * k;
    ray.setFromCamera(new THREE.Vector2(sx / view.w * 2 - 1, -(sy / view.h) * 2 + 1), tmpCam);
    const hit = new THREE.Vector3(); ray.ray.intersectPlane(plane, hit);
    const G = games[g];
    G.out.copy(hit);
    const start = P.clone().add(G.stud.clone().multiplyScalar(FOCUS_SCALE));
    // il filo esce dal lobo verso l'esterno e poi scende morbido sulla perla
    const side = hit.clone().sub(start); side.y = 0;
    G.ctrl.copy(start).lerp(hit, 0.45).addScaledVector(camDir, 0.45).addScaledVector(side, 0.32);
    G.ctrl.y = start.y - 0.15;
  });
  return { P, th, ph, r };
}
const FOCUS_SCALE = 1.12;

function focusArea(id) {
  if (!lobes[id]) return;
  closeSheet(true); closeScreen(true);
  if (state.mode === 'area' && state.area === id) return;
  if (state.area && state.area !== id) retractArea(state.area);
  skipIntro();
  state.mode = 'area'; state.area = id;
  const f = focusTargets(id); state.f = f;
  const L = lobes[id];
  L.pull.t = 1; L.sc.t = FOCUS_SCALE;
  AREAS.forEach(a => { lobes[a.id].dim.t = a.id === id ? 0 : 1; if (a.id !== id) lobes[a.id].sc.t = 0.94; });
  AREA[id].games.forEach((g, i) => { const G = games[g]; G.delay = 0.12 + i * 0.06; G.t.t = 1; });
  cam.tx.t = f.P.x; cam.ty.t = f.P.y; cam.tz.t = f.P.z;
  cam.theta.t = nearestAngle(cam.theta.v, f.th); cam.phi.t = f.ph; cam.r.t = f.r;
  cam.minR = f.r * 0.75; cam.maxR = f.r * 1.3; viewShift.t = FOCUS_SHIFT;
  document.body.classList.add('focus');
  const A = AREA[id], d = A.games.filter(g => DONE[g]).length;
  $('#areahead').hidden = false;
  $('#areaTitle').textContent = A.name;
  $('#areaMeta').innerHTML = `${A.games.length} giochi · <b>${d === 0 ? 'nessuno fatto oggi' : d === 1 ? '1 fatto oggi' : d + ' fatti oggi'}</b>`;
  document.documentElement.style.setProperty('--area', `var(--a-${id})`);
  buildGameLabels(id);
  hideHint();
  if (kbd) setTimeout(() => $$('.lab.game')[0]?.querySelector('.hit')?.focus({ preventScroll:true }), RM ? 0 : 500);
  wake();
}
function retractArea(id) {
  const L = lobes[id]; L.pull.t = 0;
  AREA[id].games.forEach(g => { games[g].t.t = 0; games[g].delay = 0; });
}
function home() {
  closeSheet(true); closeScreen(true);
  skipIntro();
  const prev = state.area;
  if (prev) retractArea(prev);
  state.mode = 'home'; state.area = null;
  AREAS.forEach(a => { lobes[a.id].dim.t = 0; lobes[a.id].sc.t = 1; });
  setHomeCamera();
  cam.theta.t = nearestAngle(cam.theta.v, cam.theta.t);
  document.body.classList.remove('focus');
  $('#areahead').hidden = true;
  clearGameLabels();
  if (prev && kbd) setTimeout(() => areaLabels[prev]?.focus({ preventScroll:true }), 50);
  wake();
}
const nearestAngle = (from, to) => to + Math.round((from - to) / (Math.PI * 2)) * Math.PI * 2;

/* ================= DOM HELPERS ================= */
let kbd = false;
addEventListener('keydown', () => kbd = true, true);
addEventListener('pointerdown', () => kbd = false, true);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const labelsEl = $('#labels');
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const HEART_S = '<svg class="fav" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/></svg>';

const areaLabels = {};
AREAS.forEach(a => {
  const b = document.createElement('button');
  b.className = 'lab area';
  b.style.setProperty('--c', `var(--a-${a.id})`);
  const d = a.games.filter(g => DONE[g]).length;
  b.innerHTML = `${a.name} <small>${d}/${a.games.length}</small>`;
  b.setAttribute('aria-label', `${a.name}: ${a.games.length} giochi, ${d === 1 ? '1 fatto' : d + ' fatti'} oggi. Apri l'area`);
  b.addEventListener('click', () => focusArea(a.id));
  labelsEl.appendChild(b); areaLabels[a.id] = b;
});
// ancore etichette area (locali al lobo): nel punto più visibile
const LABEL_PUSH = { logica:0.75, numeri:1.25, visuale:0.6, parole:1.1, memoria:1.25 };
let gameLabels = [];
function buildGameLabels(id) {
  clearGameLabels();
  AREA[id].games.forEach(g => {
    const G = GAMES[g], el = document.createElement('div');
    el.className = 'lab game out';
    el.innerHTML = `<button class="hit" aria-label="${G.title}, ${G.subtitle}${DONE[g] ? ', sfida di oggi completata' : ''}${favs.has(g) ? ', preferito' : ''}. Apri la scheda"></button>
      <span class="t" aria-hidden="true">${G.title}${favs.has(g) ? HEART_S : ''}</span><span class="s" aria-hidden="true">${G.subtitle}</span>
      ${DONE[g] ? `<span class="done" aria-hidden="true">${CHECK}${DONE[g]}</span>` : ''}`;
    el.querySelector('.hit').addEventListener('click', () => openGame(g));
    el.dataset.g = g;
    labelsEl.appendChild(el); gameLabels.push(el);
  });
}
function clearGameLabels() { gameLabels.forEach(e => e.remove()); gameLabels = []; }

/* ================= SCHEDA GIOCO ================= */
let level = 'Normale', selPearl = null;
function openGame(id) {
  const G = GAMES[id]; if (!G) return;
  const area = GAME_AREA[id];
  if (state.area !== area) focusArea(area);
  closeScreen(true);
  state.game = id; state.sheet = true;
  document.documentElement.style.setProperty('--area', `var(--a-${area})`);
  const A = AREA[area];
  $('#gArea').textContent = `${A.name} · ${A.games.indexOf(id) + 1} di ${A.games.length}`;
  $('#gTitle').textContent = G.title;
  $('#gSub').textContent = G.subtitle;
  $('#gDesc').textContent = G.description;
  const daily = $('#gDaily');
  if (DONE[id]) {
    daily.className = 'daily done';
    daily.innerHTML = `<span class="stamp">${CHECK}</span><div class="dtext"><h3>Sfida di oggi completata</h3><p>Tempo ${DONE[id]} · domani ne arriva una nuova</p></div>`;
  } else {
    daily.className = 'daily';
    daily.innerHTML = `<div class="dtext"><h3>Sfida di oggi</h3><p>Una sola, uguale per tutti, livello Normale</p></div><button class="play" id="gDailyPlay">Gioca</button>`;
    daily.querySelector('#gDailyPlay').addEventListener('click', () => toast(`Qui parte il gioco`, `${G.title}, sfida di oggi`));
  }
  syncFav();
  $('#scrim').hidden = false; $('#sheet').hidden = false;
  // la camera si avvicina alla perla scelta e la porta sopra la scheda
  const Gp = games[id].out.clone().lerp(state.f.P, 0.4);
  cam.tx.t = Gp.x; cam.ty.t = Gp.y; cam.tz.t = Gp.z; cam.r.t = state.f.r * 1.12; viewShift.t = 0.3;
  document.body.classList.add('sheet-open');
  selPearl = id;
  AREA[area].games.forEach(g => { games[g].t.t = g === id ? 1 : 0; games[g].delay = 0; });
  wake();
  setTimeout(() => (kbd ? (DONE[id] ? $('#gTrain') : $('#gDailyPlay')) : $('#sheet'))?.focus({ preventScroll:true }), 30);
}
function syncFav() {
  const on = favs.has(state.game), b = $('#gFav');
  b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Togli dai preferiti' : 'Aggiungi ai preferiti');
}
function closeSheet(silent) {
  if (!state.sheet) return;
  state.sheet = false; $('#sheet').hidden = true; $('#scrim').hidden = true;
  const g = state.game; state.game = null; selPearl = null; document.body.classList.remove('sheet-open');
  if (state.mode === 'area' && state.f) { const f = state.f;
    AREA[state.area].games.forEach((gg, i) => { games[gg].t.t = 1; games[gg].delay = i * 0.04; }); cam.tx.t = f.P.x; cam.ty.t = f.P.y; cam.tz.t = f.P.z; cam.r.t = f.r; viewShift.t = FOCUS_SHIFT; wake(); }
  if (!silent && g) $(`.lab.game[data-g="${g}"] .hit`)?.focus({ preventScroll:true });
}
$('#gClose').addEventListener('click', () => closeSheet());
$('#scrim').addEventListener('click', () => closeSheet());
$('#gFav').addEventListener('click', () => {
  const g = state.game; favs.has(g) ? favs.delete(g) : favs.add(g); syncFav();
  if (state.area) buildGameLabels(state.area);
  toast(favs.has(g) ? 'Aggiunto ai preferiti' : 'Tolto dai preferiti', GAMES[g].title);
});
$$('#gLevels button').forEach(b => b.addEventListener('click', () => {
  level = b.dataset.l; $$('#gLevels button').forEach(x => x.setAttribute('aria-checked', x === b));
}));
$('#gLevels').addEventListener('keydown', e => {
  const bs = $$('#gLevels button'), i = bs.findIndex(b => b.dataset.l === level);
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (d) { const nb = bs[(i + d + 3) % 3]; nb.click(); nb.focus(); e.preventDefault(); }
});
$('#gTrain').addEventListener('click', () => toast('Qui parte il gioco', `${GAMES[state.game].title}, allenamento ${level.toLowerCase()}`));

let toastT;
function toast(msg, sub) {
  const t = $('#toast'); t.innerHTML = `${msg}${sub ? `<small>${sub}</small>` : ''}`;
  t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ================= SCHERMATE SECONDARIE ================= */
const SCREENS = {
  calendario: { title:'Calendario', render() {
    const now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
    const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    const played = new Set([2,3,5,8,9,10,12,15,16, today - 3, today - 2, today - 1, today]);
    const cols = ['logica','visuale','numeri','memoria','parole'];
    let h = `<p class="month">${now.toLocaleDateString('it-IT', { month:'long', year:'numeric' })}</p><div class="cal">`;
    ['lu','ma','me','gi','ve','sa','do'].forEach(d => h += `<span class="wd">${d}</span>`);
    for (let i = 0; i < first; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const on = played.has(d) && d <= today;
      h += `<span class="d${on ? ' on' : ''}${d === today ? ' today' : ''}${d > today ? ' future' : ''}" style="--c:var(--a-${cols[d % 5]})" aria-label="${d}${on ? ', giocato' : ''}">${d}</span>`;
    }
    h += `</div><div class="legend"><span><i></i>giorno giocato</span><span><i class="t"></i>oggi</span></div>
      <h3>Serie in corso</h3><p class="note">${STREAK} giorni di fila. Basta una sfida al giorno per tenerla viva.</p>`;
    return h;
  }},
  preferiti: { title:'Preferiti', render() {
    if (!favs.size) return `<p class="note">Nessun preferito. Apri la scheda di un gioco e tocca il cuore.</p>`;
    return `<div class="glist">${[...favs].map(g => `<button class="gitem" data-g="${g}" style="--c:var(--a-${GAME_AREA[g]})"><span class="pearl"></span><span><b>${GAMES[g].title}</b><span>${AREA[GAME_AREA[g]].name} · ${GAMES[g].subtitle}</span></span></button>`).join('')}</div>`;
  }, bind(el) { el.querySelectorAll('.gitem').forEach(b => b.addEventListener('click', () => { closeScreen(true); openGame(b.dataset.g); })); } },
  profilo: { title:'Profilo', render() {
    return `<div class="prof"><div class="avatar" aria-hidden="true">${NICK[0]}</div><div><b>${NICK}</b><span>Profilo locale, su questo dispositivo</span></div></div>
      <div class="stats"><div><b>${STREAK}</b><span>giorni di fila</span></div><div><b>${Object.keys(DONE).length}</b><span>sfide oggi</span></div><div><b>17</b><span>giochi</span></div></div>
      <span class="sample">Dati di esempio del prototipo</span>`;
  }},
  impostazioni: { title:'Impostazioni', render() {
    return `<h3 style="margin-top:0">Palette</h3><div class="pals" role="radiogroup" aria-label="Palette">${Object.entries(PALETTES).map(([id, p]) =>
      `<button class="pal" role="radio" aria-checked="${id === palId}" data-p="${id}"><span class="sw" style="--pbg:${p.bg}">${Object.values(p.a).map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${p.name}</b><span class="ck">${CHECK}</span></button>`).join('')}</div>
      <h3>Movimento</h3><div class="row">Animazioni<span>${RM ? 'ridotte dal sistema' : 'complete'}</span></div>
      <p class="note">Con “riduci movimento” attivo il cervello resta in 3D, ma senza rotazione automatica e con passaggi istantanei.</p>`;
  }, bind(el) { el.querySelectorAll('.pal').forEach(b => b.addEventListener('click', () => { setPalette(b.dataset.p); el.querySelectorAll('.pal').forEach(x => x.setAttribute('aria-checked', x === b)); })); } },
};
let screenOpener = null;
function openScreen(id) {
  const S = SCREENS[id]; if (!S) return;
  closeSheet(true);
  state.screen = id; screenOpener = document.activeElement;
  $('#sTitle').textContent = S.title;
  const body = $('#sBody'); body.innerHTML = S.render(); S.bind?.(body);
  $('#screen').hidden = false; if (kbd) $('#sBack').focus({ preventScroll:true });
}
function closeScreen(silent) {
  if (!state.screen) return;
  state.screen = null; $('#screen').hidden = true;
  if (!silent) screenOpener?.focus?.({ preventScroll:true });
}
$('#sBack').addEventListener('click', () => closeScreen());
$$('.dock button').forEach(b => b.addEventListener('click', () => openScreen(b.dataset.screen)));
$('#backBtn').addEventListener('click', () => home());
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (state.screen) closeScreen(); else if (state.sheet) closeSheet(); else if (state.mode === 'area') home();
});

/* ================= PALETTE ================= */
const col = new THREE.Color(), col2 = new THREE.Color();
function setPalette(id) {
  const p = PALETTES[id]; if (!p) return;
  palId = id; try { localStorage.setItem('bb-proto-pal', id); } catch(e) {}
  const r = document.documentElement.style;
  r.setProperty('--bg', p.bg); r.setProperty('--bg-hi', p.hi); r.setProperty('--bg-lo', p.lo);
  r.setProperty('--ink', p.ink); r.setProperty('--ink-2', p.ink2); r.setProperty('--paper', p.paper); r.setProperty('--paper-2', p.paper2);
  Object.entries(p.a).forEach(([k, v]) => r.setProperty(`--a-${k}`, v));
  document.querySelector('meta[name=theme-color]').content = p.bg;
  // scena
  AREAS.forEach(a => {
    const L = lobes[a.id];
    L.base = new THREE.Color(p.a[a.id]);
    L.mat.sheenColor = new THREE.Color(p.a[a.id]).lerp(new THREE.Color('#ffffff'), 0.55);
  });
  plinthMat.color.set(p.plinth);
  hemi.groundColor.set(p.lo);
  threadMat.color.set(p.ink).lerp(col.set(p.paper), 0.25);
  ringMat.color.set(p.ink);
  shadowMat.color.set(p.ink).lerp(col.set(p.lo), 0.35); floorShadowMat.color.copy(shadowMat.color);
  GAME_IDS.forEach(g => {
    const G = games[g], c = new THREE.Color(p.a[G.area]);
    if (!G.done) c.lerp(col2.set(p.paper), 0.72); // porcellana: non ancora fatto
    pearls.setColorAt(G.idx, c);
  });
  pearls.instanceColor.needsUpdate = true;
  $$('.track i').forEach(i => i.style.setProperty('--c', p.a[i.dataset.a]));
  wake();
}

/* ================= TRACCIA PROGRESSO ================= */
(() => {
  const t = $('#track');
  AREAS.forEach(a => a.games.forEach(g => { const i = document.createElement('i'); i.dataset.a = a.id; if (DONE[g]) i.className = 'on'; t.appendChild(i); }));
  // prima i fatti, a sinistra
  [...t.children].sort((a, b) => b.classList.contains('on') - a.classList.contains('on')).forEach(i => t.appendChild(i));
  $('#doneN').textContent = Object.keys(DONE).length; $('#totN').textContent = GAME_IDS.length; $('#streakN').textContent = STREAK;
  const d = new Date().toLocaleDateString('it-IT', { weekday:'long', day:'numeric', month:'long' });
  $('#date').textContent = d;
  $('#today').setAttribute('aria-label', `Oggi: ${Object.keys(DONE).length} sfide su ${GAME_IDS.length}, serie di ${STREAK} giorni`);
})();

/* ================= INPUT TOUCH ================= */
const pointers = new Map();
let gesture = null; // {type:'rotate'|'pinch', ...}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const lobeMeshes = AREAS.map(a => lobes[a.id].mesh);
let pressed = null;

function pickLobe(x, y) {
  ndc.set((x / view.w) * 2 - 1, -(y / view.h) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(lobeMeshes, false)[0];
  if (hit) return hit.object.userData.area;
  // raggio di tocco generoso: il centro-lobo proiettato più vicino entro 44 px
  let best = null, bd = 44;
  AREAS.forEach(a => { const p = projectToScreen(lobes[a.id].mesh.position); const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = a.id; } });
  return best;
}
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, t0:performance.now() });
  interact();
  if (swallow || state.mode === 'intro') { skipIntro(); gesture = { type:'rotate', moved:true }; return; }
  cam.vT = cam.vP = 0;
  if (pointers.size === 1) {
    gesture = { type:'rotate', moved:false };
    const id = pickLobe(e.clientX, e.clientY);
    if (id && state.mode === 'home') { pressed = id; lobes[id].sq.t = 1; }
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { type:'pinch', d0:Math.hypot(a.x - b.x, a.y - b.y), r0:cam.r.t, moved:true };
    release();
  }
});
canvas.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(1, e.timeStamp - (p.ts || e.timeStamp - 16));
  p.x = e.clientX; p.y = e.clientY; p.ts = e.timeStamp;
  if (!gesture) return;
  if (gesture.type === 'rotate' && pointers.size === 1) {
    if (Math.hypot(p.x - p.x0, p.y - p.y0) > 8) { gesture.moved = true; release(); }
    if (!gesture.moved) return;
    const k = 2.6 / Math.min(view.w, view.h) * 2.2;
    cam.theta.t -= dx * k; cam.phi.t = clamp(cam.phi.t - dy * k, 0.55, 1.75);
    cam.theta.snap(); cam.phi.v = cam.phi.t; cam.phi.vel = 0;
    cam.vT = -dx * k / dt * 16; cam.vP = -dy * k / dt * 16;
    hideHint();
  } else if (gesture.type === 'pinch' && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    cam.r.t = clamp(gesture.r0 * gesture.d0 / Math.max(20, d), cam.minR, cam.maxR);
  }
  interact();
});
function endPointer(e) {
  const p = pointers.get(e.pointerId); if (!p) return;
  pointers.delete(e.pointerId);
  const tap = gesture && !gesture.moved && gesture.type === 'rotate' && performance.now() - p.t0 < 450;
  if (tap && e.type === 'pointerup') onTap(e.clientX, e.clientY);
  release();
  if (pointers.size === 0) { if (gesture?.type !== 'rotate' || !gesture.moved) cam.vT = cam.vP = 0; gesture = null; }
  else if (pointers.size === 1) { const q = [...pointers.values()][0]; q.x0 = q.x; q.y0 = q.y; gesture = { type:'rotate', moved:true }; }
  interact();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.r.t = clamp(cam.r.t * (1 + e.deltaY * 0.0012), cam.minR, cam.maxR); interact(); }, { passive:false });
document.addEventListener('gesturestart', e => e.preventDefault()); // iOS: niente zoom pagina
document.addEventListener('dblclick', e => e.preventDefault());

function release() {
  if (!pressed) return;
  const L = lobes[pressed]; L.sq.t = 0; L.sq.vel -= 6; pressed = null;
}
function onTap(x, y) {
  if (state.mode === 'home') {
    const id = pickLobe(x, y);
    if (id) { const L = lobes[id]; L.sq.t = 0; L.sq.vel = -9; L.sc.vel = 2.2; focusArea(id); }
  } else if (state.mode === 'area') {
    const id = pickLobe(x, y);
    if (id && id !== state.area) { focusArea(id); return; }
    if (id === state.area) { const L = lobes[id]; L.sc.vel = 1.6; wake(); return; }
    home(); // tocco fuori: torna indietro
  }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function interact() { lastInteract = performance.now(); wake(); }
let hintGone = false;
function hideHint() { if (!hintGone) { hintGone = true; $('#hint').classList.add('gone'); } }

/* ================= INTRO ================= */
const introEl = $('#intro');
let introStart = 0;
function startIntro() {
  state.mode = 'intro';
  setHomeCamera();
  cam.r.v = cam.r.t * 1.35; cam.theta.v = cam.theta.t - 0.9; cam.phi.v = 1.05;
  ['tx','ty','tz'].forEach(k => cam[k].snap());
  AREAS.forEach(a => { const L = lobes[a.id]; L.intro.v = 0; L.intro.t = 0; });
  introStart = performance.now();
  if (RM) { skipIntro(); return; }
  setTimeout(() => { if (state.mode === 'intro') endIntro(); }, 1400);
}
function endIntro() {
  if (state.mode !== 'intro') return;
  state.mode = 'home';
  introEl.classList.add('gone'); setTimeout(() => introEl.remove(), 500);
  document.body.classList.remove('intro');
  wake();
}
function skipIntro() {
  if (state.mode !== 'intro') return;
  AREAS.forEach(a => { const L = lobes[a.id]; L.intro.t = 1; if (RM) L.intro.snap(); });
  cam.r.t = homeRadius(); endIntro();
  if (RM) ['theta','phi','r'].forEach(k => cam[k].snap());
}
let swallow = false; // il tocco che salta l'intro non apre anche un'area
document.addEventListener('pointerdown', e => { swallow = state.mode === 'intro'; if (swallow) skipIntro(); }, true);

/* ================= LOOP ================= */
const v3 = new THREE.Vector3(), v3b = new THREE.Vector3(), mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sV = new THREE.Vector3();
const projV = new THREE.Vector3();
function projectToScreen(p) {
  projV.copy(p).applyMatrix4(brain.matrixWorld).project(camera);
  return { x:(projV.x + 1) / 2 * view.w, y:(1 - projV.y) / 2 * view.h, z:projV.z };
}
function wake() { if (!running && !document.hidden) { running = true; prevT = performance.now(); requestAnimationFrame(frame); } }

function frame(now) {
  const dt = Math.min(0.05, (now - prevT) / 1000); prevT = now;
  const tIntro = (now - introStart) / 1000;
  let busy = false;

  // intro: i lobi arrivano da fuori e si incastrano
  if (state.mode === 'intro' && !RM) {
    AREAS.forEach(a => { const L = lobes[a.id]; if (tIntro > 0.15 + L.introDelay) L.intro.t = 1; });
  }
  // inerzia della rotazione
  if (!gesture && (Math.abs(cam.vT) > 1e-4 || Math.abs(cam.vP) > 1e-4)) {
    cam.theta.t += cam.vT; cam.phi.t = clamp(cam.phi.t + cam.vP, 0.55, 1.75);
    const f = Math.pow(0.9, dt * 60); cam.vT *= f; cam.vP *= f; busy = true;
    if (RM) { cam.vT = cam.vP = 0; }
  }
  // auto-rotazione lenta in home (non con movimento ridotto), solo per un po' dopo l'ultima interazione
  const sinceI = (now - lastInteract) / 1000;
  const idleMotion = !RM && state.mode === 'home' && !state.screen && sinceI < 14;
  if (idleMotion && sinceI > 3 && !gesture) { cam.theta.t += dt * 0.07 * smooth(3, 5, sinceI) * (1 - smooth(11, 14, sinceI)); busy = true; }

  const camK = state.mode === 'intro' ? 30 : 70, camC = state.mode === 'intro' ? 11 : 16;
  ['theta','phi','r','tx','ty','tz'].forEach(k => { cam[k].step(dt, camK, camC); if (!cam[k].idle()) busy = true; });
  viewShift.step(dt, 70, 16); if (!viewShift.idle()) busy = true; applyCamera();
  applyCamera();

  // lobi
  const bob = idleMotion ? Math.sin(now / 1000 * 1.3) * 0.035 * (1 - smooth(10, 14, sinceI)) : 0;
  if (idleMotion) busy = true;
  brain.position.y = bob;
  AREAS.forEach(a => {
    const L = lobes[a.id];
    L.intro.step(dt, 120, 11); L.pull.step(dt, 160, 15); L.sq.step(dt, 420, 16); L.sc.step(dt, 300, 10); L.dim.step(dt, 90, 19);
    if (!(L.intro.idle() && L.pull.idle() && L.sq.idle() && L.sc.idle() && L.dim.idle())) busy = true;
    const ii = L.intro.v, spread = (1 - ii) * 2.4;
    L.mesh.position.copy(L.home).addScaledVector(L.pullDir, spread);
    if (L.pullVec) L.mesh.position.addScaledVector(L.pullVec, L.pull.v);
    L.mesh.position.y += (1 - ii) * 0.8;
    const s = L.sc.v * (0.55 + 0.45 * Math.min(1.2, ii)), sq = L.sq.v;
    L.mesh.scale.set(s * (1 + sq * 0.06), s * (1 - sq * 0.1), s * (1 + sq * 0.06));
    if (L.base) { L.mat.color.copy(L.base).lerp(col.set(PALETTES[palId].hi), L.dim.v * 0.72); L.mat.sheen = 0.7 - 0.4 * L.dim.v; }
  });
  brainShadow.scale.set(2.6 - bob * 4, 1.8 - bob * 3, 1);
  shadowMat.opacity = 0.42 - bob * 1.5;

  // perle
  let ti = 0;
  GAME_IDS.forEach(g => {
    const G = games[g], L = lobes[G.area];
    if (G.delay > 0 && G.t.t === 1) { G.delay -= dt; } else G.t.step(dt, 110, 13);
    if (!G.t.idle()) busy = true;
    const t = clamp(G.t.v, 0, 1.15);
    const start = v3.copy(L.mesh.position).add(v3b.copy(G.stud).multiply(L.mesh.scale));
    let pos;
    if (G.t.v < 0.001 && G.t.t === 0) pos = start;
    else pos = bez(start, G.ctrl, G.out, Math.min(1, t), sV).addScaledVector(v3b.subVectors(G.out, G.ctrl).normalize(), Math.max(0, G.t.v - 1) * 0.3);
    const size = 0.085 + 0.095 * smooth(0, 1, t);
    G.sel = G.sel || new Spring(0); G.sel.t = selPearl === g ? 1 : 0; G.sel.step(dt, 200, 12); if (!G.sel.idle()) busy = true;
    const scale = size * (L.pull.t ? 1 : L.mesh.scale.y) * (1 + 0.35 * G.sel.v) * (L.intro.v > 0.01 ? 1 : 0);
    mat4.compose(pos, q.identity(), v3b.set(scale, scale, scale));
    pearls.setMatrixAt(G.idx, mat4);
    if (G.ringIdx >= 0) {
      const rr = scale * smooth(0.4, 1, t);
      mat4.compose(pos, camera.quaternion, v3b.set(rr, rr, rr)); rings.setMatrixAt(G.ringIdx, mat4);
    }
    // fili verso il lobo estratto
    if (state.area === G.area || G.t.v > 0.002) {
      const th = threads[G.i];
      if (th && G.area === (state.area || G.area)) {
        th.visible = G.t.v > 0.01;
        if (th.visible) writeTube(th, start, G.ctrl, G.out, Math.min(1, t), 0.013);
        ti = Math.max(ti, G.i + 1);
      }
    }
    G.screen = projectToScreen(pos); G.screen.size = scale;
  });
  threads.forEach((th, i) => { if (i >= ti) th.visible = false; });
  if (!state.area && GAME_IDS.every(g => games[g].t.v < 0.01)) threads.forEach(th => th.visible = false);
  pearls.instanceMatrix.needsUpdate = true; rings.instanceMatrix.needsUpdate = true;

  renderer.render(scene, camera);
  placeLabels();

  if (busy || idleMotion || gesture) requestAnimationFrame(frame);
  else running = false;
}

function placeLabels() {
  // etichette aree
  const showA = state.mode === 'home';
  const placed = [];
  AREAS.forEach(a => {
    const el = areaLabels[a.id], L = lobes[a.id];
    const s = projectToScreen(L.mesh.position), c = projectToScreen(BRAIN_C);
    const e = projectToScreen(v3.copy(L.mesh.position).add(v3b.set(0, L.def.s[1], 0)));
    const rad = Math.abs(e.y - s.y);
    let dx = s.x - c.x, dy = s.y - c.y; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const w = el.offsetWidth || 110, h = 34;
    const ox = s.x + dx * rad * LABEL_PUSH[a.id], oy = s.y + dy * rad * LABEL_PUSH[a.id];
    let x = clamp(ox - w / 2, 10, view.w - w - 10), y = oy - h / 2;
    // evita sovrapposizioni semplici
    for (const o of placed) if (Math.abs(o.x - x) < (w + o.w) / 2 + 4 && Math.abs(o.y - y) < 36) y = o.y + (y < o.y ? -38 : 38);
    placed.push({ x, y, w });
    el.style.transform = `translate(${x}px,${y}px)`;
    el.classList.toggle('hide', !showA || L.intro.v < 0.9);
  });
  // etichette giochi
  gameLabels.forEach(el => {
    const G = games[el.dataset.g], s = G.screen;
    v3.copy(G.out).applyMatrix4(brain.matrixWorld);
    const rpx = G.screen.size / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.max(0.1, camera.position.distanceTo(v3)) * view.h / 2;
    const x = clamp(s.x - 75, 4, view.w - 154), y = s.y - 32;
    el.querySelector('.t').style.marginTop = `${Math.max(4, rpx * 1.5 - 28)}px`;
    el.style.transform = `translate(${x}px,${y}px)`;
    el.querySelector('.hit').style.transform = `translateX(${s.x - 75 - x}px)`;
    el.classList.toggle('out', G.t.v < 0.75 || s.z > 1 || state.sheet);
  });
}

/* ================= RESIZE / VISIBILITÀ ================= */
function resize() {
  view.w = innerWidth; view.h = innerHeight;
  renderer.setSize(view.w, view.h, false);
  camera.aspect = view.w / view.h; camera.updateProjectionMatrix();
  if (state.mode === 'home' || state.mode === 'intro') { const r = homeRadius(); cam.minR = r * 0.62; cam.maxR = r * 1.25; cam.r.t = r; }
  else if (state.area) { const id = state.area; state.area = null; state.mode = 'home'; focusArea(id); }
  wake();
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

/* ================= AVVIO ================= */
setPalette(palId);
resize();
startIntro();
wake();

window.bb = {
  focusArea, openGame, home, setPalette,
  openScreen, skipIntro,
  _lobeScreen: id => projectToScreen(lobes[id].mesh.position),
};
})();
