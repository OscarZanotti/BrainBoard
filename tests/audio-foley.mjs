import assert from 'node:assert/strict';
const file = new URL('../audio.js', import.meta.url).href;
let ms=0,id=0;
const timeoutMap=new Map(), intervalMap=new Map();
function advance(delta){const end=ms+delta;while(true){const next=[...timeoutMap.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;ms=next[1].at;timeoutMap.delete(next[0]);next[1].f();}ms=end;}
globalThis.setTimeout=(f,d)=>{timeoutMap.set(++id,{f,at:ms+d});return id;};globalThis.clearTimeout=i=>timeoutMap.delete(i);
globalThis.setInterval=(f,d)=>{intervalMap.set(++id,{f,d});return id;};globalThis.clearInterval=i=>intervalMap.delete(i);
Object.defineProperty(globalThis,'performance',{value:{now:()=>ms}});
class Param {value=0;events=[];setValueAtTime(v,t){this.events.push(['set',v,t]);this.value=v;}linearRampToValueAtTime(v,t){this.events.push(['lin',v,t]);this.value=v;}exponentialRampToValueAtTime(v,t){assert(v>0);this.events.push(['exp',v,t]);this.value=v;}cancelScheduledValues(){}cancelAndHoldAtTime(){}}
class Node {connected=false;connect(){this.connected=true;}disconnect(){this.connected=false;}}
class Gain extends Node {gain=new Param();}
class Filter extends Node {frequency=new Param();Q=new Param();}
class Osc extends Node {frequency=new Param();startAt=null;stopAt=null;start(at){this.startAt=at;}stop(at){this.stopAt=at;} }
const contexts=[];
class AC {get currentTime(){return ms/1000;}state='suspended';destination={};gains=[];oscs=[];noises=[];sampleRate=48000;events={};resumes=0;suspends=0;
 constructor(){contexts.push(this);}
 createGain(){const g=new Gain();this.gains.push(g);return g;}
 createBuffer(ch,length,rate){const data=new Float32Array(length);return {duration:length/rate,getChannelData:()=>data};}
 createBufferSource(){const o=new Osc();this.noises.push(o);return o;}
 createBiquadFilter(){return new Filter();}
 createOscillator(){const o=new Osc();this.oscs.push(o);return o;}
 addEventListener(t,f){this.events[t]=f;}
 resume(){this.resumes++;this.state='running';this.events.statechange?.();return Promise.resolve();}
 suspend(){this.suspends++;this.state='suspended';this.events.statechange?.();return Promise.resolve();}
 close(){this.state='closed';return Promise.resolve();}
 retire(){for(const o of [...this.oscs,...this.noises])if(!o.retired&&o.stopAt!==null&&o.stopAt<=this.currentTime){o.retired=true;o.onended?.();}}
}
globalThis.AudioContext=AC;
const documentMock=()=>({hidden:false,events:{},addEventListener(t,f){this.events[t]=f;},send(t,event={}){this.events[t]?.({isTrusted:true,...event});}});
const target={textContent:'A',disabled:false,closest(selector){return selector==='[data-silent]'||selector.startsWith('[data-nav]')?null:this;},getAttribute(){return null;}};
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
let d=globalThis.document=documentMock();
let p={sound:true,music:false,volume:.65,musicVolume:.35};
const a=await import(file+'?a');
a.initAudio(()=>p);a.updateAudio();a.feedback('complete');assert.equal(contexts.length,0);
d.send('click',{isTrusted:false,target});advance(40);assert.equal(contexts.length,0);
d.send('click',{target});await flush();advance(40);let ac=contexts[0];assert.equal(contexts.length,1);assert.equal(ac.resumes,1);assert.equal(ac.noises.length,1);assert.equal(ac.oscs.length,1);assert.equal(ac.gains[1].gain.value,.65);assert.equal(intervalMap.size,0);
advance(100);ac.retire();d.send('click',{target});a.feedback('correct');assert.equal(ac.noises.length,5);advance(40);assert.equal(ac.noises.length,5,'semantic replaces tap');
advance(100);a.feedback('wrong');assert.equal(ac.noises.length,8);a.feedback('complete');assert.equal(ac.noises.length,12);
advance(1000);ac.retire();
const navTarget={...target,closest(selector){return selector==='[data-silent]'?null:this;}};
d.send('click',{target:navTarget});a.feedback('board-wipe');assert.equal(ac.noises.length,17);advance(40);assert.equal(ac.noises.length,17,'no extra generic cue on navigation');
advance(1000);ac.retire();a.feedback('chalk-write');assert.equal(ac.noises.length,19);
advance(1000);ac.retire();a.feedback('erase');assert.equal(ac.noises.length,22);assert.equal(ac.oscs.length,2,'chalk tap and completion resonance');
advance(1000);ac.retire();p.sound=false;p.music=true;a.updateAudio();assert.equal(ac.gains[1].gain.value,0);assert.equal(ac.gains[2].gain.value,.35);assert.equal(ac.oscs.length,8);assert.equal(intervalMap.size,1);
p.musicVolume=.2;a.updateAudio();assert.equal(ac.gains[2].gain.value,.2);assert.equal(intervalMap.size,1,'no duplicate timers');
p.musicVolume=0;a.updateAudio();assert.equal(intervalMap.size,0);p.musicVolume=.3;a.updateAudio();assert.equal(intervalMap.size,1);
d.hidden=true;d.send('visibilitychange');await flush();assert.equal(ac.state,'suspended');assert.equal(intervalMap.size,0);assert.equal(ac.gains[2].gain.value,0);d.hidden=false;d.send('visibilitychange');await flush();assert.equal(ac.state,'running');assert.equal(intervalMap.size,1);
p.music=false;a.updateAudio();assert.equal(intervalMap.size,0);assert.equal(ac.gains[2].gain.value,0);
// Existing music preference must not trigger autoplay on page initialization.
d=globalThis.document=documentMock();p={sound:false,music:true};const b=await import(file+'?b');b.initAudio(()=>p);b.updateAudio();assert.equal(contexts.length,1);d.send('pointerdown');await flush();assert.equal(contexts.length,2);assert.equal(intervalMap.size,1);p.music=false;b.updateAudio();assert.equal(intervalMap.size,0);
// First audio setting changed from all off, without a second gesture.
d=globalThis.document=documentMock();p={sound:false,music:false};const c=await import(file+'?c');c.initAudio(()=>p);d.send('click',{target});await flush();assert.equal(contexts.length,2);p.music=true;c.updateAudio();await flush();assert.equal(contexts.length,3);assert.equal(intervalMap.size,1);p.music=false;c.updateAudio();assert.equal(intervalMap.size,0);
// Unsupported Web Audio remains safe and silent.
delete globalThis.AudioContext;d=globalThis.document=documentMock();p={sound:true,music:true};const fallback=await import(file+'?fallback');fallback.initAudio(()=>p);d.send('click',{target});advance(40);fallback.feedback('correct');fallback.updateAudio();assert.equal(contexts.length,3);
console.log('Audio: foley assertions passed (slate, chalk, felt erasure, tap suppression, gesture, volume, visibility and music).');
