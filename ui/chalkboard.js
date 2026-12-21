// The tray is a real drawing tool, isolated from the puzzle state.
// Drawing is temporary and lives only on the current board.
let board, layer, canvas, ctx, tray, cursor, label, active = false;
let current = '#f1ead6', mode = 'chalk', last = null, pointer = null, lastSound = 0, feedback = () => {}, timer;
const sticks = [
  ['Bianco','#f1ead6'], ['Logica','#9dc7f2'], ['Visiva','#91d9ba'],
  ['Numeri','#f3cc81'], ['Memoria','#c9b0ee'], ['Parole','#efacbd']
];
const clear = () => { if (!ctx || !canvas) return; ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.restore(); };
function syncSize() {
  if (!canvas || layer.hidden) return;
  const r = layer.getBoundingClientRect(), dpr = Math.min(2,window.devicePixelRatio || 1);
  const w = Math.max(1,Math.round(r.width*dpr)), h = Math.max(1,Math.round(r.height*dpr));
  if (canvas.width === w && canvas.height === h) return;
  const old = document.createElement('canvas'); old.width=canvas.width; old.height=canvas.height;
  if (old.width && old.height) old.getContext('2d').drawImage(canvas,0,0);
  canvas.width=w;canvas.height=h;ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
  if (old.width && old.height) ctx.drawImage(old,0,0,r.width,r.height);
}
function select(tool, color, name) {
  mode=tool; if (color) current=color;
  active=true;layer.hidden=false;layer.dataset.active='true';layer.dataset.tool=mode;
  label.textContent=tool==='eraser'?'Cancella il tuo disegno':'Disegno libero · '+name.toLowerCase();
  cursor.style.setProperty('--chalk-color',current);
  for(const b of tray.querySelectorAll('button[data-tool]')) b.setAttribute('aria-pressed',String(b.dataset.tool===tool&&(tool==='eraser'||b.dataset.color===color)));
  syncSize(); feedback('tap');
}
function done() {
  active=false;pointer=null;last=null;layer.dataset.active='false';cursor.hidden=true;
  for(const b of tray?.querySelectorAll('button[data-tool]')||[]) b.setAttribute('aria-pressed','false');
}
export function resetDrawing() {
  if (!layer) return;
  done();clear();layer.hidden=true;
}
export function wipeBoard() {
  if (!board) return;
  board.classList.remove('board-wiping');void board.offsetWidth;board.classList.add('board-wiping');
  clearTimeout(timer);timer=setTimeout(()=>board.classList.remove('board-wiping'),500);
}
function point(e) {
  const b=canvas.getBoundingClientRect();
  return {x:e.clientX-b.left,y:e.clientY-b.top,p:e.pressure||.5};
}
function draw(a,b) {
  if(!ctx)return;
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  if(mode==='eraser'){
    ctx.globalCompositeOperation='destination-out';ctx.strokeStyle='#000';ctx.lineWidth=28;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x+.01,b.y);ctx.stroke();
  } else {
    ctx.strokeStyle=current;ctx.globalAlpha=.72;ctx.lineWidth=2.2+Math.min(1,b.p)*2.1;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x+.01,b.y);ctx.stroke();
    // Fine-grained broken deposits: the mark has a powdery irregular surface.
    const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.min(120,Math.max(3,Math.ceil(d*2.7)));
    ctx.fillStyle=current;
    for(let i=0;i<n;i++){
      const t=i/n,x=a.x+(b.x-a.x)*t+(Math.random()-.5)*7,y=a.y+(b.y-a.y)*t+(Math.random()-.5)*7;
      ctx.globalAlpha=.12+Math.random()*.32;const size=.3+Math.random()*1.3;
      ctx.fillRect(x,y,size,size);
    }
  }
  ctx.restore();
  cursor.style.left=b.x+'px';cursor.style.top=b.y+'px';cursor.hidden=false;
  const now=performance.now();if(now-lastSound>175){lastSound=now;feedback(mode==='eraser'?'erase':'chalk-write');}
}
export function initChalkboard(opts={}) {
  if(!globalThis.document?.getElementById)return;
  board=document.getElementById('book');layer=document.getElementById('scratch-layer');canvas=document.getElementById('scratch-canvas');
  tray=document.getElementById('chalk-tools');cursor=document.getElementById('scratch-cursor');label=document.getElementById('scratch-label');
  if(!board||!layer||!canvas||!tray||!cursor)return;
  feedback=opts.feedback||(()=>{});
  tray.innerHTML='<div class="tray-sticks">'+sticks.map(([n,c])=>`<button type="button" class="chalk-stick" data-silent data-tool="chalk" data-color="${c}" data-name="${n}" aria-pressed="false" aria-label="Disegna con il gessetto ${n.toLowerCase()}" title="Gessetto ${n.toLowerCase()}" style="--chalk-color:${c}"><span></span></button>`).join('')+'</div><button type="button" class="tray-eraser" data-silent data-tool="eraser" aria-label="Cancellino per il disegno libero" title="Cancellino" aria-pressed="false"><span></span></button>';
  tray.addEventListener('click',e=>{const b=e.target.closest('button[data-tool]');if(!b)return;select(b.dataset.tool,b.dataset.color,b.dataset.name||'');});
  document.getElementById('scratch-clear').addEventListener('click',()=>{clear();feedback('erase');});
  document.getElementById('scratch-done').addEventListener('click',()=>{done();feedback('tap');});
  canvas.addEventListener('pointerdown',e=>{if(!active || pointer!==null)return;e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture?.(pointer);last=point(e);draw(last,last);});
  canvas.addEventListener('pointermove',e=>{if(!active||pointer!==e.pointerId||!last)return;e.preventDefault();const events=e.getCoalescedEvents?.()||[];for(const m of events.length?events:[e]){const next=point(m);draw(last,next);last=next;}});
  function up(e){if(pointer!==e.pointerId)return;try{canvas.releasePointerCapture?.(pointer);}catch{}pointer=null;last=null;cursor.hidden=true;}
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
  window.addEventListener('resize',()=>{if(!layer.hidden)syncSize();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();e.stopImmediatePropagation();done();}},true);
}
