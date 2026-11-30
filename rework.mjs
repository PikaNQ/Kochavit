import {setFreezePauseFor} from './freeze.mjs';
import {dateKey} from './bank.mjs';
import {db,one,run,all,check,number,field} from './store.mjs';
import {join} from 'node:path';
export const starter={days:3,amount:2,tiers:[[7,4]],badges:[14,30],threshold:20,extra:1,cap:3,multiplier:1};
export function migrate05(){if(!one("SELECT name FROM sqlite_master WHERE name='rest_days'")){
 if(one('SELECT id FROM users LIMIT 1'))db.prepare('VACUUM INTO ?').run(join(process.env.QUEST_DATA||'data','before-05-'+Date.now()+'.sqlite'));
 db.exec(`BEGIN;
 CREATE TABLE streak_filter(child INTEGER REFERENCES users,task INTEGER REFERENCES tasks,PRIMARY KEY(child,task));
 CREATE TABLE rest_days(child INTEGER REFERENCES users,day TEXT,PRIMARY KEY(child,day));
 CREATE TABLE appearance(child INTEGER PRIMARY KEY REFERENCES users,settings TEXT NOT NULL);
 ALTER TABLE challenges ADD COLUMN disabled INTEGER DEFAULT 0;
 ALTER TABLE participants ADD COLUMN withdrawn INTEGER DEFAULT 0;
 ALTER TABLE families ADD COLUMN zone TEXT DEFAULT 'Asia/Jerusalem';
 ALTER TABLE families ADD COLUMN tracking INTEGER DEFAULT 1;
 ALTER TABLE families ADD COLUMN initialized INTEGER DEFAULT 0;
 UPDATE families SET initialized=1 WHERE bonus NOT IN ('','{}') OR EXISTS(SELECT 1 FROM child_options o JOIN users u ON o.child=u.id WHERE u.family=families.id);
 COMMIT;`);
}
}
export function validatedLook(b){
 const allowed={accent:['purple','blue','pink','green','orange','teal','gold','plum','navy','coral'],frame:['plain','gold','orbit','silver','laurel',"ring-1-1","ring-1-2","ring-1-3","ring-1-4","ring-1-5","ring-1-6","ring-1-7","ring-1-8","ring-2-1","ring-2-2","ring-2-3","ring-2-4","ring-2-5","ring-2-6","ring-2-7","ring-2-8","ring-3-1","ring-3-2","ring-3-3","ring-3-4","ring-3-5","ring-3-6","ring-3-7","ring-3-8"],banner:['space','dawn','sea','magic','forest','fire','ice','game','rainbow','office','teal','sunlight','planner','clouds','grove','lake','meadow','savings','cup','twilight'],back:['lilac','mint','peach','lagoon','dusk','petal'],card:['round','ticket']};
 const values={mode:'light'};for(const [key,list] of Object.entries(allowed)){check(list.includes(b[key]));values[key]=b[key];}return values;
}
export const restFor=id=>all('SELECT day FROM rest_days WHERE child=?',id).map(r=>r.day);
import {setOptions,options,endQuest,unlock} from './quest-rules.mjs';
export function change05(action,b,u){
 if(action==='appearance'){
  check(u.role==='child'&&u.custom,'עריכת פרופיל נעולה',403);
  const values=validatedLook(b);
  /* avatar and layout are saved together */
  
  check(/^(?:av[1-4]-(?:[1-9]|1\d|20)|av5-[1-4])$/.test(b.avatar)||['🦊','🐱','🐼','🐸','🐯'].includes(b.avatar));
  run('INSERT OR REPLACE INTO appearance VALUES(?,?)',u.id,JSON.stringify(values));run('UPDATE users SET avatar=? WHERE id=?',b.avatar,u.id);return;
 }
 check(u.role==='adult','נדרשת הרשאת הורה',403);
 if(action==='tracking'){const fam=one('SELECT * FROM families WHERE id=?',u.family);if(!fam.initialized&&!Object.keys(JSON.parse(fam.bonus||'{}')).length)run('UPDATE families SET bonus=? WHERE id=?',JSON.stringify(starter),u.family);for(const c of db.prepare("SELECT id FROM users WHERE family=? AND role='child'").all(u.family))setFreezePauseFor(db,c.id,'family',b.enabled!=='1',dateKey(new Date(),fam.zone));run('UPDATE families SET initialized=1,tracking=? WHERE id=?',Number(b.enabled==='1'),u.family);return;}
 if(action==='zone'){check(typeof b.zone==='string'&&b.zone.length>0&&b.zone.length<100);try{new Intl.DateTimeFormat('en',{timeZone:b.zone}).format();}catch{check(false);}run('UPDATE families SET zone=? WHERE id=?',b.zone,u.family);return;}
 if(action==='eligibility'){check(one("SELECT id FROM users WHERE family=? AND role='child' AND id=?",u.family,b.child));check(Array.isArray(b.tasks)&&b.tasks.every(t=>one('SELECT id FROM tasks WHERE child=? AND id=?',b.child,t)));run('DELETE FROM streak_filter WHERE child=?',b.child);for(const id of new Set(b.tasks))run('INSERT INTO streak_filter VALUES(?,?)',b.child,id);return;}
 if(action==='rest'){check(one("SELECT id FROM users WHERE id=? AND family=? AND role='child' AND inactive=0",b.child,u.family));check(validDate(b.day));if(b.remove)run('DELETE FROM rest_days WHERE child=? AND day=?',b.child,b.day);else run('INSERT OR IGNORE INTO rest_days VALUES(?,?)',b.child,b.day);return;}
 const c=one('SELECT * FROM challenges WHERE id=? AND family=?',b.id,u.family);check(c&&!c.deleted&&!c.done,'אתגר שהושלם נשמר בהיסטוריה',409);
 check(!options(c.id).ended,'האתגר הסתיים');
 if(action==='endChallenge'){endQuest(c.id);return;}
 if(action==='pauseChallenge'){run('UPDATE challenges SET disabled=? WHERE id=?',Number(!c.disabled),c.id);return;}
 const ids=[...new Set(b.children||[])];check(ids.length&&ids.every(id=>one("SELECT id FROM users WHERE id=? AND family=? AND role='child' AND inactive=0",id,u.family)));
 check(validDate(b.ends)&&b.ends>=c.starts);const target=number(Number(b.target)),prize=b.experience?0:number(Number(b.prize),0);
 const members=all('SELECT * FROM participants WHERE challenge=?',c.id);
 const kind=b.kind||c.kind;check(['tasks','stars','days','filtered','saving'].includes(kind));
 const cfg=options(c.id),progress=members.some(m=>m.contribution);
 if(kind==='filtered')check(String(b.options?.filter??cfg.filter).trim(),'דרוש שם משימה או קטגוריה');
 check(!progress||kind===c.kind,'לאחר תרומה אפשר ליצור אתגר חדש עם יחידת מדידה אחרת');
 const minimum=number(Number(b.minimum??c.minimum),0);
 const active=members.filter(m=>!m.withdrawn),impact=(b.options&&JSON.stringify(b.options.goals||{})!==JSON.stringify(cfg.goals||{}))||minimum!==Number(c.minimum||0)||(b.options&&JSON.stringify(b.options.stages)!==JSON.stringify(cfg.stages))||target!==c.target||prize!==c.prize||String(b.experience||'')!==c.experience||b.ends!==c.ends||active.length!==ids.length||active.some(m=>!ids.includes(m.child));
 check(!impact||!members.some(m=>m.contribution)||b.confirm==='yes','השינוי ישפיע על יעד, תגמול, תאריך או משתתפים באתגר שכבר התקדם. התרומות שנצברו יישמרו. להמשיך?',409);
 setOptions(c.id,b.options,target,ids);
 const start=b.starts??c.starts;check(validDate(start)&&start<=b.ends);
 run('UPDATE challenges SET kind=?,minimum=?,starts=? WHERE id=?',kind,minimum,start,c.id);
 run('UPDATE challenges SET title=?,description=?,target=?,prize=?,experience=?,ends=? WHERE id=?',field(b.title),String(b.description||'').slice(0,280),target,prize,String(b.experience||'').slice(0,120),b.ends,c.id);
 run('UPDATE participants SET withdrawn=1 WHERE challenge=?',c.id);for(const id of ids)run('INSERT INTO participants(challenge,child) VALUES(?,?) ON CONFLICT(challenge,child) DO UPDATE SET withdrawn=0',c.id,id);
 settle(c.id);
}
export function settle(id){
 const c=one('SELECT * FROM challenges WHERE id=? AND done=0 AND disabled=0',id);if(!c)return;
 const members=all('SELECT * FROM participants WHERE challenge=?',id),active=members.filter(m=>!m.withdrawn);
 const cfg=options(id);if(cfg.ended)return;unlock(c,members,active);
 if(!active.length||members.reduce((n,m)=>n+m.contribution,0)<c.target||active.some(m=>m.contribution<(cfg.goals?.[m.child]||c.minimum)))return;
 run('UPDATE challenges SET done=1 WHERE id=?',id);
 for(const m of active)if(c.prize)run('INSERT OR IGNORE INTO ledger(child,delta,reason,source) VALUES(?,?,?,?)',m.child,c.prize,'אתגר משפחתי · '+c.title,'challenge:'+id+':'+m.child);
}
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}

