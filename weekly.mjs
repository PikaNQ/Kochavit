import {all,one,run,db,check,atomic,number,balance} from './store.mjs';
import {dateKey,ordinal} from './bank.mjs';
export const keys=['progress','tasks','consistency','improvement','stars','saving'];
const defaultConfig={members:null,categories:keys,goals:{},bonuses:{}};
db.exec(`CREATE TABLE IF NOT EXISTS weekly_settings(family TEXT PRIMARY KEY REFERENCES families,settings TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS weekly_records(family TEXT REFERENCES families,week TEXT,closed INTEGER DEFAULT 0,body TEXT NOT NULL,PRIMARY KEY(family,week));
CREATE TABLE IF NOT EXISTS weekly_plan(family TEXT,week TEXT,child INTEGER REFERENCES users ON DELETE CASCADE,task INTEGER REFERENCES tasks,day TEXT,points INTEGER,PRIMARY KEY(family,week,child,task,day));`);
const iso=n=>new Date(n*86400000).toISOString().slice(0,10);
const cfg=f=>JSON.parse(one('SELECT settings FROM weekly_settings WHERE family=?',f)?.settings||'null')||defaultConfig;
export function configureBoard(u,b){
 check(u.role==='adult','נדרשת כניסת הורה',403);
 const ids=all("SELECT id FROM users WHERE role='child' AND family=? AND inactive=0",u.family).map(x=>x.id);
 check(Array.isArray(b.members)&&b.members.every(id=>ids.includes(id)));
 check(Array.isArray(b.categories)&&b.categories.every(k=>keys.includes(k)));
 const goals={},bonuses={};for(const id of ids)goals[id]=number(b.goals[id]);for(const k of keys)bonuses[k]=number(b.bonuses[k]||0,0);
 const settings={members:[...new Set(b.members)],categories:[...new Set(b.categories)],goals,bonuses};
 run('INSERT OR REPLACE INTO weekly_settings VALUES(?,?)',u.family,JSON.stringify(settings));
 run('INSERT OR REPLACE INTO family_options VALUES(?,?)',u.family,Number(b.enabled===true));
}
function metric(n,d){return {n,d,pct:d?Math.round(100*n/d):null,won:d>0&&n>=d};}
function member(c,settings,period,today,previous){
 const {week,end,zone,family}=period,goal=settings.goals[c.id]||c.weeklyGoal||5;
 const completed=all("SELECT t.id task,s.submitted,COALESCE(s.reviewed,s.submitted) approved,l.delta-COALESCE((SELECT sum(amount) FROM income_reversals WHERE income=l.id),0) AS delta FROM submissions s JOIN tasks t ON t.id=s.task JOIN ledger l ON l.source='submission:'||s.id WHERE t.child=? AND s.status='approved' AND COALESCE(s.reviewed,s.submitted)>=datetime(?,'-2 days')",c.id,week).map(x=>({...x,day:dateKey(new Date(x.approved.replace(' ','T')+'Z'),zone),performed:dateKey(new Date(x.submitted.replace(' ','T')+'Z'),zone)})).filter(x=>x.day>=week&&x.day<=end);
 run('DELETE FROM weekly_plan WHERE family=? AND week=? AND child=? AND day>=?',family,week,c.id,today);
 const tasks=all('SELECT * FROM tasks WHERE child=? AND enabled=1 AND archived=0',c.id);
 for(const t of tasks){if(t.frequency==='once'&&t.status==='done')continue;
  for(let i=ordinal(today);i<=ordinal(end);i++){const day=iso(i),dow=new Date(day+'T12:00Z').getUTCDay();
   if((t.starts&&day<t.starts)||(t.ends&&day>t.ends)||(t.every>1&&t.starts&&(i-ordinal(t.starts))%t.every!==0)||(t.frequency==='daily'&&!t.days.includes(String(dow))))continue;
   run('INSERT OR IGNORE INTO weekly_plan VALUES(?,?,?,?,?,?)',family,week,c.id,t.id,day,t.points);
  }}
 const plan=all('SELECT task,day,points FROM weekly_plan WHERE family=? AND week=? AND child=?',family,week,c.id);
 const assigned=new Map(plan.map(x=>[x.task,x.points]));for(const x of completed)if(!assigned.has(x.task))assigned.set(x.task,x.delta);
 const days=new Set(completed.filter(x=>x.performed>=week&&x.performed<=end).map(x=>x.performed)),scheduledDays=new Set([...plan,...completed].map(x=>x.day));
 const recurring=new Set(tasks.filter(t=>t.frequency==='daily').map(t=>t.id));
 const slots=new Set([...plan,...completed].map(x=>recurring.has(x.task)?x.task+'-'+x.day:String(x.task)));
 const pin=one('SELECT r.title,r.price FROM pins p JOIN rewards r ON r.id=p.reward WHERE p.child=? AND r.active=1 AND r.deleted=0',c.id);
 const prior=previous?.metrics.progress,comparable=prior&&previous.metrics.tasks.d>0;
 const currentRate=completed.length/goal,oldRate=comparable?prior.n/prior.d:0;
 const improvement={n:currentRate,d:oldRate,pct:comparable?Math.round(100*currentRate):null,won:!!comparable&&currentRate>oldRate};
 const metrics={progress:metric(completed.length,goal),tasks:metric(new Set(completed.map(x=>x.task)).size,assigned.size),consistency:metric(days.size,Math.min(goal,scheduledDays.size,slots.size,7)),improvement,stars:metric(completed.reduce((n,x)=>n+x.delta,0),[...assigned.values()].reduce((a,b)=>a+b,0)),saving:metric(pin?balance(c.id):0,pin?.price||0)};
 return {id:c.id,name:c.name,avatar:c.avatar,goal,savingTitle:pin?.title,metrics};
}
export function rollWeek(family,now=new Date()){
 const zone=one('SELECT zone FROM families WHERE id=?',family).zone,today=dateKey(now,zone),start=ordinal(today)-new Date(today+'T12:00Z').getUTCDay();
 const week=iso(start),end=iso(start+6),next=iso(start+7),settings=cfg(family);
 return atomic(()=>{
 for(const row of all('SELECT week,body FROM weekly_records WHERE family=? AND closed=0 AND week<?',family,week)){
 const old=JSON.parse(row.body);for(const c of old.members)for(const k of old.categories){const amount=old.bonuses[k];if(amount&&c.metrics[k].won)run('INSERT OR IGNORE INTO ledger(child,delta,source,reason) VALUES(?,?,?,?)',c.id,amount,'weekly:'+family+':'+row.week+':'+c.id+':'+k,'בונוס אלופי השבוע');}
 run('UPDATE weekly_records SET closed=1 WHERE family=? AND week=?',family,row.week);}
 if(!one('SELECT board FROM family_options WHERE family=?',family)?.board){run('DELETE FROM weekly_records WHERE family=? AND week=? AND closed=0',family,week);return null;}
 const prior=JSON.parse(one('SELECT body FROM weekly_records WHERE family=? AND closed=1 AND week=?',family,iso(start-7))?.body||'null');
 const kids=all("SELECT u.id,u.name,u.avatar,o.weeklyGoal FROM users u LEFT JOIN child_options o ON o.child=u.id WHERE u.family=? AND u.role='child' AND u.inactive=0 ORDER BY u.id",family);
 const members=kids.filter(c=>!settings.members||settings.members.includes(c.id)).map(c=>member(c,settings,{family,week,end,zone},today,prior?.members.find(x=>x.id===c.id)));
 let lo=Date.parse(next)-86400000,hi=lo+172800000;while(hi-lo>1){const mid=Math.floor((hi+lo)/2);if(dateKey(new Date(mid),zone)<next)lo=mid;else hi=mid;}
 const body={week,end,zone,resetAt:hi,categories:settings.categories,bonuses:settings.bonuses,members};
 run('INSERT INTO weekly_records(family,week,body) VALUES(?,?,?) ON CONFLICT(family,week) DO UPDATE SET body=excluded.body WHERE body<>excluded.body',family,week,JSON.stringify(body));return body;
 });}
export function weeklyState(u,state,current){
 const history=all('SELECT body FROM weekly_records WHERE family=? AND closed=1 ORDER BY week DESC',u.family).map(x=>JSON.parse(x.body));
 state.weekly={current,history:history.map(w=>({...w,members:w.members.filter(c=>u.role==='adult'||c.id===u.id)})).filter(w=>w.members.length)};
 if(u.role==='adult')state.weekly.settings=cfg(u.family);
}
