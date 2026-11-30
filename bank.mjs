import {reconcile} from './freeze.mjs';
const zone=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'});
export const dateKey=(d,tz='Asia/Jerusalem')=>tz==='Asia/Jerusalem'?zone.format(d):new Intl.DateTimeFormat('sv-SE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
function bridged(a,b,rests){if(!Number.isFinite(a))return false;for(let i=a+1;i<b;i++)if(!rests.has(i))return false;return Number.isFinite(a);}
export const ordinal=key=>Math.floor(Date.parse(key+'T12:00:00Z')/86400000);
export function qualifiedDays(rows,min=1,tz){const counts=new Map();for(const r of rows){const key=dateKey(new Date(r.submitted.replace(' ','T')+'Z'),tz);counts.set(key,(counts.get(key)||0)+1);}return rows.filter(r=>counts.get(dateKey(new Date(r.submitted.replace(' ','T')+'Z'),tz))>=min);}
export function streak(submitted,now=new Date(),protectedDays=[],tz){
 const dates=[...new Set(submitted.map(x=>dateKey(new Date(x.submitted.replace(' ','T')+'Z'),tz)))].sort();
 let longest=0,length=0,last=-Infinity;const today=ordinal(dateKey(now,tz)),rests=new Set(protectedDays.map(ordinal));
 for(const day of dates){const n=ordinal(day);length=bridged(last,n,rests)?length+1:1;last=n;longest=Math.max(longest,length);}
 return {dates,longest,current:bridged(last,today,rests)?length:0};
}
export const defaultRules={days:0,amount:0,threshold:0,extra:0,multiplier:1,cap:0};
export function approvedDays(db,id){return db.prepare("SELECT submitted FROM submissions s JOIN tasks t ON t.id=s.task WHERE child=? AND s.status='approved'").all(id);}
export function eligibleRows(db,id){return db.prepare("SELECT s.submitted FROM submissions s JOIN tasks t ON t.id=s.task WHERE t.child=? AND s.status='approved' AND (NOT EXISTS(SELECT 1 FROM streak_filter WHERE child=t.child) OR EXISTS(SELECT 1 FROM streak_filter WHERE child=t.child AND task=t.id))").all(id);}
export function rewardsForApproval(db,child,family,submission,base,boostable=true){
 const fam=db.prepare('SELECT tracking,zone FROM families WHERE id=?').get(family);if(!fam.tracking)return;const tz=fam.zone,rests=new Set(db.prepare('SELECT day FROM rest_days WHERE child=?').all(child).map(r=>ordinal(r.day)));
 const options=db.prepare('SELECT * FROM child_options WHERE child=?').get(child);if(options?.enabled===0)return;for(const day of reconcile(db,child,tz,true,options?.minimum||1).uses)rests.add(ordinal(day));const rule=options?.rule?JSON.parse(options.rule):JSON.parse(db.prepare('SELECT bonus FROM families WHERE id=?').get(family).bonus||'{}');
 
 const {dates}=streak(qualifiedDays(eligibleRows(db,child),options?.minimum||1,tz),new Date(),[],tz);
 const credit=db.prepare('INSERT OR IGNORE INTO ledger(child,delta,reason,source) VALUES(?,?,?,?)');
 let run=0,prev=-Infinity;
 for(const day of dates){const n=ordinal(day);run=bridged(prev,n,rests)?run+1:1;prev=n;
 if(rule.giftDay===run&&rule.gift){const gift=db.prepare('SELECT * FROM rewards WHERE family=? AND id=? AND active=1 AND stock>0').get(family,rule.gift);if(gift){const request='streak-gift:'+rule.giftDay;const inserted=db.prepare("INSERT OR IGNORE INTO orders(child,reward,title,price,request,status,updated) VALUES(?,?,?,0,?,'approved',CURRENT_TIMESTAMP)").run(child,gift.id,'פרס התמדה · '+gift.title,request);if(inserted.changes)db.prepare('UPDATE rewards SET stock=stock-1 WHERE id=?').run(gift.id);}}
 for(const d of rule.badges||[])if(run===d)db.prepare('INSERT OR IGNORE INTO medals(child,days) VALUES(?,?)').run(child,d);
 for(const [days,amount] of [[rule.days,rule.amount],...(rule.tiers||[])])if(days&&run===days&&amount)credit.run(child,amount,'ציון דרך · '+run+' ימים','milestone:'+child+':'+days);}
 const key=dateKey(new Date(submission.submitted.replace(' ','T')+'Z'),tz);let count=0;
 let last=ordinal(key)+1;for(const day of dates.filter(d=>d<=key).reverse()){const n=ordinal(day);if(!bridged(n,last,rests))break;count++;last=n;}
 if(boostable&&(!rule.boostTasks?.length||rule.boostTasks.includes(submission.task))&&rule.threshold&&count>=rule.threshold){const prefix='boost:'+child+':'+key+':';const spent=db.prepare('SELECT COALESCE(sum(delta),0) n FROM ledger WHERE source LIKE ?').get(prefix+'%').n;
 const value=Math.min(Math.max(0,rule.cap-spent),Math.floor(base*(rule.multiplier-1)+1e-8)+rule.extra);
 if(value>0)credit.run(child,value,'בונוס התמדה · '+count+' ימים',prefix+submission.id);}
}
