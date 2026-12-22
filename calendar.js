// Local civil dates, at noon to avoid DST transitions. No UTC conversion.
const pad = n => String(n).padStart(2, '0');
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export function parseDay(key) {
  if(typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [y,m,d]=key.split('-').map(Number);
  if(y<1900||y>9999)return null;
  const date=new Date(y,m-1,d,12);
  return dateKey(date)===key?date:null;
}
export function playableDay(key,today=dateKey()) {return parseDay(key)&&key<=today?key:today;}
export const CAL_VIEWS = ['day','week','month','year'];
export const normalizeView = view => CAL_VIEWS.includes(view)?view:'month';
export const monthStart = date => new Date(date.getFullYear(),date.getMonth(),1,12);
export function weekStart(date) {return new Date(date.getFullYear(),date.getMonth(),date.getDate()-(date.getDay()+6)%7,12);}
export const addDays = (date,n) => new Date(date.getFullYear(),date.getMonth(),date.getDate()+n,12);
export function monthDays(date) {return new Date(date.getFullYear(),date.getMonth()+1,0,12).getDate();}
export const monthOffset = date => (monthStart(date).getDay()+6)%7;
export function calendarStep(key,view,step,today=dateKey()) {
  const d=parseDay(key);if(!d)return null;
  let next, period;
  if(view==='day'||view==='week'){
    next=addDays(d,step*(view==='week'?7:1));period=view==='week'?weekStart(next):next;
  } else {
    const start=new Date(d.getFullYear()+(view==='year'?step:0),d.getMonth()+(view==='month'?step:0),1,12);
    next=new Date(start.getFullYear(),start.getMonth(),Math.min(d.getDate(),monthDays(start)),12);
    period=view==='year'?new Date(start.getFullYear(),0,1,12):start;
  }
  if(period.getFullYear()<1900||dateKey(period)>today)return null;
  return playableDay(dateKey(next),today);
}
export const calendarRoute=(date,view='month')=>`calendar/${date}/${normalizeView(view)}`;
