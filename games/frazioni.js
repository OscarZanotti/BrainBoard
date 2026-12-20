/* Frazioni — match the visual quantity, regardless of how many equal parts are used. */
function rng(seed) {
  let n = (Number(seed) >>> 0) ^ 0xf1a20c7d;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let t = n;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(items, random) {
  const values = [...items];
  for(let i=values.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [values[i], values[j]]=[values[j],values[i]];
  }
  return values;
}

export function equivalent(a, b) {return a.n*b.d === b.n*a.d;}

export function generatePuzzle(seed = 0, difficulty = 'normal') {
  const random = rng(seed);
  if (difficulty==='hard') {
    // Abstract equivalents: close numerical distractors and no visual bars.
    const candidates=[{n:2,d:3},{n:3,d:4},{n:3,d:7},{n:5,d:7},{n:5,d:8},{n:7,d:9},{n:4,d:9},{n:5,d:11},{n:7,d:12},{n:11,d:12}];
    const rounds=shuffle(candidates,random).slice(0,7).map(f=>{
      const scale=3+Math.floor(random()*2);
      const target={n:f.n*scale,d:f.d*scale},correct={...f};
      const near=[];
      for(let d=Math.max(2,f.d-3);d<=f.d+5;d++)for(let n=1;n<d;n++){
        const option={n,d},delta=Math.abs(n/d-f.n/f.d);
        if(delta>0.01&&delta<0.20&&!near.some(x=>equivalent(x,option)))near.push(option);
      }
      near.sort((a,b)=>Math.abs(a.n/a.d-f.n/f.d)-Math.abs(b.n/b.d-f.n/f.d));
      const choices=shuffle([correct,...shuffle(near.slice(0,8),random).slice(0,3)],random);
      return {target,choices,solution:choices.findIndex(x=>equivalent(x,target))};
    });
    return {rounds};
  }
  const base = [
    {n:1,d:2},{n:1,d:3},{n:2,d:3},{n:1,d:4},{n:3,d:4},
    {n:1,d:5},{n:2,d:5},{n:3,d:5},{n:4,d:5}
  ];
  const rounds = shuffle(base, random).slice(0, difficulty==='easy'?3:5).map((fraction, index) => {
    const targetScale = difficulty!=='easy' && index > 1 && random() < .5 ? 2 : 1;
    const correctScale = targetScale === 2 ? 1 : 2;
    const target = {n:fraction.n*targetScale,d:fraction.d*targetScale};
    const correct = {n:fraction.n*correctScale,d:fraction.d*correctScale};
    // Denominators are at most 10, all displayed with equal-width bars.
    const pool = [{n:Math.max(1,correct.n-1),d:correct.d},{n:Math.min(correct.d-1,correct.n+1),d:correct.d}];
    for(let d=Math.max(2,correct.d-2);d<=Math.min(10,correct.d+2);d++) {
      for(let n=1;n<d;n++) {
        const f={n,d};
        if(Math.abs(f.n/f.d-target.n/target.d)>=0.09 && Math.abs(f.n/f.d-target.n/target.d)<=0.45) pool.push(f);
      }
    }
    const distractors=[];
    for(const f of shuffle(pool, random)) {
      if(equivalent(f,correct)||distractors.some(known=>equivalent(known,f))) continue;
      distractors.push(f);if(distractors.length===(difficulty==='easy'?1:2))break;
    }
    const choices=shuffle([correct,...distractors],random);
    return {target,choices,solution:choices.findIndex(f=>equivalent(f,target))};
  });
  return {rounds};
}

export function isRoundSolved(round, choiceIndex) {
  const choice=round.choices[choiceIndex];
  return Number.isInteger(choiceIndex) && !!choice && equivalent(round.target, choice);
}
export function isSolved(puzzle, choices) {
  return Array.isArray(choices) && choices.length === puzzle.rounds.length
    && puzzle.rounds.every((round,i)=>isRoundSolved(round,choices[i]));
}

const styles = `
.frac-puzzle{width:min(100%,390px);margin:0 auto;display:grid;gap:13px;min-width:0}
.frac-puzzle .game-note{margin:0}
.frac-puzzle .frac-steps{display:flex;justify-content:center;gap:6px}
.frac-puzzle .frac-steps i{display:block;width:min(26px,11%);height:7px;border-radius:20px;background:#e4e0d5}
.frac-puzzle .frac-steps i.done{background:#6d729d}
.frac-puzzle .frac-steps i.current{background:#dcb25c}
.frac-puzzle .frac-round{text-align:center;color:#64726a;font-size:.82rem;font-weight:650}
.frac-puzzle .frac-target{display:grid;gap:9px;padding:12px;border-radius:16px;background:#f5e8bd;border:1px solid #e8d5a5;color:#785b26}
.frac-puzzle .frac-target-head{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.85rem;font-weight:750}
.frac-puzzle .frac-label{display:inline-flex;align-items:center;justify-content:center;gap:3px;font-size:.98rem;min-width:35px;font-weight:850;font-variant-numeric:tabular-nums}
.frac-puzzle .frac-meter{width:100%;height:34px;display:grid;grid-template-columns:repeat(var(--size),minmax(0,1fr));gap:2px;box-sizing:border-box;border-radius:7px;overflow:hidden;padding:0;min-width:0}
.frac-puzzle .frac-segment{display:block;min-width:0;background:#f0f3ef;border:1px solid #d4dfd4;border-radius:3px}
.frac-puzzle .frac-segment.filled{background:#779cc6;border-color:#6a8cb3}
.frac-puzzle .frac-target .frac-segment{background:#fffbef;border-color:#dccd9e}
.frac-puzzle .frac-target .frac-segment.filled{background:#d5a94e;border-color:#b78d3e}
.frac-puzzle .frac-choices{display:grid;gap:9px}
.frac-puzzle .frac-choice.game-action{display:grid;grid-template-columns:minmax(0,1fr) 38px;align-items:center;gap:10px;width:100%;padding:11px 10px 11px 12px;background:#fafbfa;border-color:#d4dcd2;border-radius:14px;min-height:57px;color:#426477;text-align:left;overflow:hidden}
.frac-puzzle .frac-choice:not(:disabled):hover{background:#edf4f7;border-color:#95b3c2}
.frac-puzzle .frac-choice.wrong{background:#f8e6e0;border-color:#cd9a91;color:#a44439;opacity:1}
.frac-puzzle .frac-choice.wrong .frac-segment.filled{background:#c99087;border-color:#b47c74}
.frac-puzzle .frac-choice:active{transform:scale(.987)}
.frac-puzzle.frac-abstract .frac-target-head{display:grid;justify-items:center;gap:4px}
.frac-puzzle.frac-abstract .frac-target .frac-label{font-size:clamp(2rem,10vw,3rem)}
.frac-puzzle.frac-abstract .frac-choices{grid-template-columns:repeat(2,minmax(0,1fr))}
.frac-puzzle.frac-abstract .frac-choice.game-action{display:grid;grid-template-columns:1fr;min-height:74px;text-align:center;padding:12px}
.frac-puzzle.frac-abstract .frac-choice .frac-label{font-size:clamp(1.35rem,6vw,1.8rem)}
.frac-puzzle .frac-status{min-height:2.5em;text-align:center;font-size:.85rem;font-weight:650;margin:0}
.frac-puzzle .frac-status.good{color:#32704d}
.frac-puzzle .frac-status.error{color:#a44439}
`;

function makeBar(fraction) {
  const meter = document.createElement('span');
  meter.className='frac-meter';
  meter.style.setProperty('--size', String(fraction.d));
  meter.setAttribute('aria-hidden','true');
  for(let i=0;i<fraction.d;i++){
    const segment=document.createElement('i');
    segment.className='frac-segment'+(i<fraction.n?' filled':'');
    meter.append(segment);
  }
  return meter;
}
function makeLabel(fraction) {
  const label=document.createElement('span');
  label.className='frac-label';
  label.textContent=`${fraction.n}/${fraction.d}`;
  return label;
}
function create(container, ctx) {
  const puzzle=generatePuzzle(ctx.seed, ctx.difficulty);
  const hard=ctx.difficulty==='hard';
  let index=0,moves=0,errors=0,finished=false,disposed=false;
  const abort=new AbortController(),options={signal:abort.signal};
  container.innerHTML=`<style>${styles}</style><section class="frac-puzzle${hard?' frac-abstract':''}">
    <p class="game-note">${hard?'Trova la frazione equivalente all’obiettivo, anche se numeratore e denominatore sono diversi.':'Trova la barra che contiene la stessa quantità colorata dell’obiettivo, anche se è divisa in un numero diverso di parti.'}</p>
    <div class="frac-steps" aria-hidden="true">${puzzle.rounds.map(()=>'<i></i>').join('')}</div>
    <p class="frac-round"></p>
    <div class="frac-target">
      <div class="frac-target-head"><span>Obiettivo</span></div>
    </div>
    <div class="frac-choices" role="group" aria-label="Barre da confrontare"></div>
    <p class="frac-status" role="status"></p>
  </section>`;
  const root=container.querySelector('.frac-puzzle');
  const steps=[...root.querySelectorAll('.frac-steps i')],counter=root.querySelector('.frac-round');
  const target=root.querySelector('.frac-target'),head=root.querySelector('.frac-target-head');
  const choices=root.querySelector('.frac-choices'),status=root.querySelector('.frac-status');
  function choose(button,i) {
    if(finished||disposed||button.disabled)return;
    moves++;
    if(!isRoundSolved(puzzle.rounds[index],i)){
      errors++;ctx.feedback?.('wrong');
      button.disabled=true;button.classList.add('wrong');
      status.textContent='Questa frazione rappresenta una quantità diversa.';
      status.className='frac-status error';
      return;
    }
    if(++index===puzzle.rounds.length){
      finished=true;
      choices.querySelectorAll('button').forEach(button=>{button.disabled=true;});
      steps.forEach(dot=>{dot.classList.add('done');dot.classList.remove('current');});
      status.textContent='Perfetto! Tutte le quantità trovate.';
      status.className='frac-status good';
      ctx.complete({moves,errors});
      return;
    }
    ctx.feedback?.('correct');
    render();
    status.textContent='Esatto! Cerca la prossima quantità.';
    status.className='frac-status good';
    choices.firstElementChild?.focus({preventScroll:true});
  }
  function render(){
    const round=puzzle.rounds[index];
    counter.textContent=`Obiettivo ${index+1}/${puzzle.rounds.length}`;
    steps.forEach((dot,i)=>{dot.classList.toggle('done',i<index);dot.classList.toggle('current',i===index);});
    head.querySelector('.frac-label')?.remove();
    head.append(makeLabel(round.target));
    target.querySelector('.frac-meter')?.remove();
    if(!hard)target.append(makeBar(round.target));
    target.setAttribute('aria-label',hard?`Obiettivo: frazione ${round.target.n} su ${round.target.d}`:`Obiettivo: ${round.target.n} parti colorate su ${round.target.d}`);
    choices.replaceChildren();
    round.choices.forEach((fraction,i)=>{
      const button=document.createElement('button');
      button.type='button';button.className='game-action frac-choice';
      button.dataset.index=String(i);
      button.setAttribute('aria-label',hard?`Frazione ${fraction.n} su ${fraction.d}`:`${fraction.n} parti colorate su ${fraction.d}`);
      if(!hard)button.append(makeBar(fraction));
      button.append(makeLabel(fraction));
      button.addEventListener('click',()=>choose(button,i),options);
      choices.append(button);
    });
  }
  render();
  return()=>{disposed=true;abort.abort();container.replaceChildren();};
}

export const game = {
  id:'frazioni',title:'Frazioni',subtitle:'Quantità a colpo d’occhio',
  description:'Riconosci le quantità equivalenti confrontando barre colorate.',
  icon:'½',accent:'#a6a6d9',category:'numeri',create
};
