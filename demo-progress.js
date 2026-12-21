import {DIFFICULTIES, MAX_CHECKS, hintLimit, scoreResult} from './scoring.js';
// Personal history, never a trusted competitive score.
export const GAME_IDS = Object.freeze(['torri','orbita','sentiero','nonogram','sudoku','circuito','bilancia','mosaico','somma','serie','frazioni','eco','duo','lampo','anagrammi','lessico','alfabeto']);
export const MAX_RESULTS = 4000, MAX_BODY = 900000;
export class InputError extends Error { constructor(code, status=400) { super(code); this.code=code; this.status=status; } }
const fail = () => { throw new InputError('invalid_progress'); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const number = (n, lo, hi, integer=false) => typeof n==='number' && Number.isFinite(n) && n>=lo && n<=hi && (!integer || Number.isInteger(n));
function validDay(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10) === s; }
export function username(raw) {
  if (typeof raw !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{2,23}$/.test(raw)) throw new InputError('invalid_username');
  return raw;
}
export function cleanResult(r) {
  if (!object(r) || !GAME_IDS.includes(r.gameId) || !validDay(r.date) ||
      !['daily','practice'].includes(r.mode) || !DIFFICULTIES.includes(r.difficulty) ||
      (r.mode==='daily' && r.difficulty!=='normal') ||
      typeof r.id!=='string' || !/^[A-Za-z0-9_-]{1,100}$/.test(r.id) ||
      !number(r.time,0,604800) || !number(r.moves,0,1000000,true) || !number(r.errors,0,1000000,true) ||
      !number(r.accuracy,0,100) || typeof r.createdAt!=='string' || r.createdAt.length>40 || !Number.isFinite(Date.parse(r.createdAt))) fail();
  // Do not store profile names embedded in local game records.
  if ((r.hints!==undefined && !number(r.hints,0,hintLimit(r.gameId),true)) || (r.checks!==undefined && !number(r.checks,0,MAX_CHECKS,true))) fail();
  const record = {id:r.id,gameId:r.gameId,date:r.date,mode:r.mode,difficulty:r.difficulty,time:r.time,moves:r.moves,errors:r.errors,accuracy:r.accuracy,createdAt:new Date(r.createdAt).toISOString(),hints:r.hints??0,checks:r.checks??0,scoringVersion:r.scoringVersion===1?1:0};
  return {...record,...scoreResult(record,{legacy:record.scoringVersion!==1})};
}
export function cleanSettings(patch) {
  if (!object(patch)) fail();
  const out = {};
  for (const [k,v] of Object.entries(patch)) {
    if (['motion','sound','music','haptics'].includes(k) && typeof v === 'boolean') out[k]=v;
    else if (['volume','musicVolume'].includes(k) && number(v,0,1)) out[k]=v;
    else if (k==='material' && ['chalk','quadretti','avorio','puntini'].includes(v)) out[k]=v;
    else if (k==='theme' && ['sage','lavender','sand','ocean','rose'].includes(v)) out[k]=v;
    else if (['background','pieces'].includes(k) && (v===null || (typeof v==='string' && /^#[\da-f]{6}$/i.test(v)))) out[k]=v;
    else if (k==='favorites' && Array.isArray(v) && v.length<=GAME_IDS.length && v.every(x=>GAME_IDS.includes(x))) out[k]=[...new Set(v)];
    else fail();
  }
  return out;
}
export function mergeProgress(current, input) {
  if (!object(input) || !Array.isArray(input.results) || input.results.length>MAX_RESULTS || !Number.isSafeInteger(input.revision) || input.revision<0) fail();
  const records = new Map(current.results.map(r=>[r.id,r]));
  // Existing IDs immutable; the first accepted daily result wins across devices.
  const daily = new Set(current.results.filter(r=>r.mode==='daily').map(r=>r.gameId+'|'+r.date));
  for (const raw of input.results) {
    const r=cleanResult(raw), key=r.gameId+'|'+r.date;
    if (records.has(r.id) || (r.mode==='daily' && daily.has(key))) continue;
    records.set(r.id,r); if (r.mode==='daily') daily.add(key);
  }
  const next = {results:[...records.values()],settings:{...current.settings,...cleanSettings(input.settingsPatch??{})}};
  if (next.results.length>MAX_RESULTS || new TextEncoder().encode(JSON.stringify(next)).length>MAX_BODY) throw new InputError('capacity',413);
  return next;
}
