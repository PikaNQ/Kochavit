import {dateKey,ordinal} from './bank.mjs';
const DAY=86400000;
const key=n=>new Date(n*DAY).toISOString().slice(0,10);
function midnight(n,zone){
 let lo=(n-1)*DAY,hi=(n+1)*DAY;
 while(hi-lo>1){const mid=Math.floor((hi+lo)/2);if(ordinal(dateKey(new Date(mid),zone))<n)lo=mid;else hi=mid;}
 return hi;
}
// Replaying closed local days also reconciles a late approval or a retroactive parental rest day.
export function freezePlan({start,today,approved,pending,rest,zone,pauses=[]}){
 const first=ordinal(start),last=ordinal(today),days=new Set(approved),safe=new Set(rest),waiting=new Set(pending);
 let alive=false,readyAt=0;const uses=[];
 const prior=approved.filter(d=>d<start).sort().at(-1);
 if(prior){alive=true;for(let n=ordinal(prior)+1;n<first&&alive;n++)alive=safe.has(key(n));}
 for(let n=first;n<last;n++){
  const day=key(n);
  if(pauses.some(p=>p.starts<=day&&(!p.ends||day<p.ends))){alive=false;continue;}
  if(days.has(day)){alive=true;continue;}
  if(!alive||safe.has(day))continue;
  if(waiting.has(day))continue;
  const usedAt=midnight(n+1,zone);
  if(usedAt<readyAt){alive=false;continue;}
  uses.push(day);readyAt=usedAt+7*DAY;
 }
 return {uses,readyAt};
}
export function reconcile(db,child,zone,enabled,minimum,now=new Date()){
 const today=dateKey(now,zone);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 let row=get('SELECT * FROM freeze_state WHERE child=?',child);
 if(!row){db.prepare('INSERT INTO freeze_state(child,start) VALUES(?,?)').run(child,today);row={start:today,uses:'[]',readyAt:0};}
 const totals=new Map();
 const rows=db.prepare("SELECT s.status,s.submitted FROM submissions s JOIN tasks t ON t.id=s.task WHERE t.child=? AND s.status IN ('approved','pending') AND (NOT EXISTS(SELECT 1 FROM streak_filter WHERE child=t.child) OR EXISTS(SELECT 1 FROM streak_filter WHERE child=t.child AND task=t.id))").all(child);
 for(const r of rows){const d=dateKey(new Date(r.submitted.replace(' ','T')+'Z'),zone);const counts=totals.get(d)||{approved:0,pending:0};counts[r.status]++;totals.set(d,counts);}
 const approved=[],pending=[];for(const [day,x] of totals){if(x.approved>=minimum)approved.push(day);else if(x.approved+x.pending>=minimum)pending.push(day);}
 const rest=db.prepare('SELECT day FROM rest_days WHERE child=?').all(child).map(r=>r.day);
 const pauses=db.prepare('SELECT starts,ends FROM freeze_pauses WHERE child=?').all(child);
 const {uses,readyAt}=enabled?freezePlan({start:row.start,today,zone,approved,pending,rest,pauses}):{uses:JSON.parse(row.uses),readyAt:row.readyAt};
 if(enabled&&(row.uses!==JSON.stringify(uses)||row.readyAt!==readyAt))db.prepare('UPDATE freeze_state SET uses=?,readyAt=? WHERE child=?').run(JSON.stringify(uses),readyAt,child);
 return {uses,readyAt,pending,available:Number(+now>=readyAt)};
}

export function setFreezePauseFor(db,child,scope,disabled,day){
 const open=db.prepare('SELECT 1 FROM freeze_pauses WHERE child=? AND scope=? AND ends IS NULL').get(child,scope);
 if(disabled&&!open)db.prepare('INSERT INTO freeze_pauses(child,scope,starts) VALUES(?,?,?)').run(child,scope,day);
 if(!disabled&&open)db.prepare('UPDATE freeze_pauses SET ends=? WHERE child=? AND scope=? AND ends IS NULL').run(day,child,scope);
}
