import {initQuests,options,setOptions,addDay} from './quest-rules.mjs';
import {applyPreset,validatePreset,editPreset,presetList,defaultPreset} from './streak-presets.mjs';
import {change05} from './rework.mjs';
import {readViews} from './views.mjs';
import {reconcile,setFreezePauseFor} from './freeze.mjs';
import {restFor,settle,migrate05,starter} from './rework.mjs';
import {db,one,all,run,check,number,field} from './store.mjs';
import {dateKey,ordinal,streak,approvedDays,qualifiedDays} from './bank.mjs';
import {join} from 'node:path';
if(!one("SELECT name FROM sqlite_master WHERE name='challenges'")){
 if(one('SELECT id FROM users LIMIT 1'))db.prepare('VACUUM INTO ?').run(join(process.env.QUEST_DATA||'data','before-04-'+Date.now()+'.sqlite'));
 db.exec(`BEGIN;
 CREATE TABLE challenges(id INTEGER PRIMARY KEY,family TEXT REFERENCES families,title TEXT,description TEXT,kind TEXT,target INTEGER,starts TEXT,ends TEXT,prize INTEGER,experience TEXT,minimum INTEGER,done INTEGER DEFAULT 0);
 CREATE TABLE participants(challenge INTEGER REFERENCES challenges,child INTEGER REFERENCES users,contribution INTEGER DEFAULT 0,PRIMARY KEY(challenge,child));
 CREATE TABLE contributions(challenge INTEGER REFERENCES challenges,submission INTEGER REFERENCES submissions,PRIMARY KEY(challenge,submission));
 CREATE TABLE family_options(family TEXT PRIMARY KEY REFERENCES families,board INTEGER DEFAULT 0);
 CREATE TABLE child_options(child INTEGER PRIMARY KEY REFERENCES users,enabled INTEGER DEFAULT 1,minimum INTEGER DEFAULT 1,weeklyGoal INTEGER DEFAULT 5,rule TEXT);
 CREATE TABLE medals(child INTEGER REFERENCES users,days INTEGER,awarded TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(child,days));
 CREATE TABLE hidden_activity(uid INTEGER REFERENCES users,item TEXT,PRIMARY KEY(uid,item));
 COMMIT;`);
}
migrate05();initQuests();
if(!one("SELECT name FROM sqlite_master WHERE name='freeze_state'")){
 if(one('SELECT id FROM users LIMIT 1'))db.prepare('VACUUM INTO ?').run(join(process.env.QUEST_DATA||'data','before-06-'+Date.now()+'.sqlite'));
 db.exec("BEGIN;CREATE TABLE freeze_state(child INTEGER PRIMARY KEY REFERENCES users ON DELETE CASCADE,start TEXT NOT NULL,uses TEXT DEFAULT '[]',readyAt INTEGER DEFAULT 0);UPDATE appearance SET settings=json_set(settings,'$.mode','light');");
 for(const c of all("SELECT u.id,f.zone FROM users u JOIN families f ON f.id=u.family WHERE u.role='child'"))run('INSERT INTO freeze_state(child,start) VALUES(?,?)',c.id,dateKey(new Date(),c.zone));
 db.exec('COMMIT');
}

db.exec("CREATE TABLE IF NOT EXISTS freeze_pauses(child INTEGER REFERENCES users ON DELETE CASCADE,scope TEXT,starts TEXT,ends TEXT);CREATE INDEX IF NOT EXISTS freeze_pause_child ON freeze_pauses(child);");
if(!one("SELECT name FROM pragma_table_info('tasks') WHERE name='scheduleKind'")){
 if(one('SELECT id FROM users LIMIT 1')) db.prepare('VACUUM INTO ?').run(join(process.env.QUEST_DATA||'data','before-071-'+Date.now()+'.sqlite'));
 db.exec(`BEGIN IMMEDIATE;
 ALTER TABLE tasks ADD COLUMN scheduleKind TEXT;
 ALTER TABLE rewards ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0;
 ALTER TABLE challenges ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0;
 DELETE FROM pins WHERE rowid NOT IN (SELECT (SELECT p.rowid FROM pins p WHERE p.child=x.child ORDER BY p.priority DESC,p.reward LIMIT 1) FROM pins x GROUP BY x.child);
 UPDATE pins SET priority=1;
 CREATE UNIQUE INDEX single_goal_per_child ON pins(child);
 COMMIT;`);
}
export function newAction(action,b,u){
 check(u.role==='adult','נדרשת כניסת הורה',403);
 const kid=id=>one("SELECT id FROM users WHERE id=? AND family=? AND role='child' AND inactive=0",id,u.family);
 if(action==='streakTemplate'){
   validatePreset(b.template);if(b.scope==='edit'){editPreset(u.family,b);return;}
   if(b.scope==='future'){run('INSERT OR REPLACE INTO streak_defaults VALUES(?,?)',u.family,b.template);return;}
   const ids=b.child?[b.child]:all("SELECT id FROM users WHERE family=? AND role='child' AND inactive=0",u.family).map(c=>c.id);
   check(ids.length&&ids.every(kid));for(const id of ids)applyPreset(id,b.template);
   return;
 }
 if(action==='competition'){run('INSERT INTO family_options VALUES(?,?) ON CONFLICT(family) DO UPDATE SET board=excluded.board',u.family,Number(b.enabled==='1'));return;}
 if(action==='kidOptions'){check(kid(b.child));if(b.tasks)change05('eligibility',b,u);run('INSERT OR IGNORE INTO child_options(child) VALUES(?)',b.child);setFreezePauseFor(db,b.child,'child',b.enabled!=='1',dateKey(new Date(),one('SELECT zone FROM families WHERE id=?',u.family).zone));run('UPDATE child_options SET enabled=?,minimum=?,weeklyGoal=? WHERE child=?',Number(b.enabled==='1'),number(b.minimum),number(b.weeklyGoal),b.child);return;}
 if(action==='hideActivity'){check(Array.isArray(b.items)&&b.items.length<=1000);for(const item of b.items){check(typeof item==='string'&&/^[le][0-9]+$/.test(item));const id=Number(item.slice(1));check(item[0]==='l'?one('SELECT l.id FROM ledger l JOIN users u ON u.id=l.child WHERE l.id=? AND u.family=?',id,u.family):one('SELECT id FROM events WHERE id=? AND family=?',id,u.family));if(b.restore)run('DELETE FROM hidden_activity WHERE uid=? AND item=?',u.id,item);else run('INSERT OR IGNORE INTO hidden_activity VALUES(?,?)',u.id,item);}return;}
 check(action==='challenge');const ids=[...new Set(b.children||[])];check(ids.length&&ids.every(kid),'בחר משתתפים מהמשפחה');check(['tasks','stars','days','filtered','saving'].includes(b.kind));for(const d of [b.starts,b.ends])check(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d)));check(b.ends>=b.starts&&b.ends>=dateKey(new Date(),one('SELECT zone FROM families WHERE id=?',u.family).zone),'בדוק את תקופת האתגר');
 const experience=String(b.experience||'').trim().slice(0,120),prize=experience?0:number(b.prize,0);const id=run('INSERT INTO challenges(family,title,description,kind,target,starts,ends,prize,experience,minimum) VALUES(?,?,?,?,?,?,?,?,?,?)',u.family,field(b.title),String(b.description||'').slice(0,280),b.kind,number(b.target),b.starts,b.ends,prize,experience,number(b.minimum||0,0)).lastInsertRowid;
 if(b.kind==='filtered')check(String(b.options?.filter||'').trim(),'יש לבחור שם משימה או קטגוריה');
 setOptions(id,b.options,Number(b.target),ids);
 for(const child of ids)run('INSERT INTO participants(challenge,child) VALUES(?,?)',id,child);
}
export function onApproval(child,submission,points){
 const day=dateKey(new Date(submission.submitted.replace(' ','T')+'Z'),one('SELECT f.zone FROM families f JOIN users u ON u.family=f.id WHERE u.id=?',child).zone);
 for(const c of all('SELECT c.* FROM challenges c JOIN participants p ON p.challenge=c.id WHERE p.child=? AND p.withdrawn=0 AND disabled=0 AND deleted=0 AND done=0 AND starts<=? AND ends>=?',child,day,day)){
 if(c.kind==='saving')continue;
 if(c.kind==='filtered'){const task=one('SELECT title,category FROM tasks WHERE id=?',submission.task),filter=options(c.id).filter;if(!filter||!(task.title.includes(filter)||task.category===filter))continue;}
 if(!run('INSERT OR IGNORE INTO contributions VALUES(?,?)',c.id,submission.id).changes)continue;
 if(c.kind==='days')addDay(c.id,child,day);else run('UPDATE participants SET contribution=contribution+? WHERE challenge=? AND child=?',c.kind==='stars'?points:1,c.id,child);
 settle(c.id);
 }
}
export function familyState(u,state){
 if(!u.family)return;readViews(u,state);state.defaultPreset=defaultPreset(u.family)||null;if(u.role==='adult')state.streakPresets=presetList(u.family);
 const fam=one('SELECT zone,tracking,initialized FROM families WHERE id=?',u.family);Object.assign(state,fam);state.look=JSON.parse(one('SELECT settings FROM appearance WHERE child=?',u.id)?.settings||'{}');
 const approved=all("SELECT t.child,t.id task,s.submitted FROM submissions s JOIN tasks t ON t.id=s.task JOIN users x ON x.id=t.child WHERE x.family=? AND s.status='approved'",u.family);
 const now=ordinal(dateKey(new Date(),fam.zone)),start=now-new Date(dateKey(new Date(),fam.zone)+'T12:00Z').getUTCDay();
 const weekday=r=>ordinal(dateKey(new Date(r.submitted.replace(' ','T')+'Z'),fam.zone));
 const stats=all("SELECT id,name,avatar FROM users WHERE role='child' AND family=? AND inactive=0",u.family).map(c=>{
 const options=one('SELECT * FROM child_options WHERE child=?',c.id)||{enabled:1,minimum:1,weeklyGoal:5};const rows=approved.filter(t=>t.child===c.id);const filters=all('SELECT task FROM streak_filter WHERE child=?',c.id).map(r=>r.task);const freeze=reconcile(db,c.id,fam.zone,options.enabled&&fam.tracking,options.minimum);const st=streak(qualifiedDays(rows.filter(r=>!filters.length||filters.includes(r.task)),options.minimum,fam.zone),new Date(),[...restFor(c.id),...freeze.uses,...freeze.pending],fam.zone);const count=rows.filter(r=>weekday(r)>=start).length;
 const stars=state.ledger.filter(r=>r.child===c.id&&r.isIncome&&weekday({submitted:r.created})>=start).reduce((n,r)=>n+r.net,0);
 const detail=state.children.find(k=>k.id===c.id);if(detail){Object.assign(detail,{look:JSON.parse(one("SELECT settings FROM appearance WHERE child=?",c.id)?.settings||"{}"),freeze,eligible:filters,protectedDays:restFor(c.id),options:{...options,enabled:Number(!!options.enabled&&!!fam.tracking),participant:options.enabled,rule:options.rule?JSON.parse(options.rule):null},streak:st,completionDays:rows.map(r=>dateKey(new Date(r.submitted.replace(' ','T')+'Z'),fam.zone)),pins:all('SELECT reward,priority FROM pins WHERE child=? ORDER BY priority DESC,reward',c.id),medals:all('SELECT days,awarded FROM medals WHERE child=? ORDER BY days',c.id)});}
 const spent=all("SELECT created,delta FROM ledger WHERE child=? AND (source LIKE 'order:%' OR source LIKE 'refund:%')",c.id).filter(r=>weekday({submitted:r.created})>=start).reduce((n,r)=>n-r.delta,0);return {...c,count,stars,saved:stars?Math.max(0,Math.min(100,Math.round(100*(stars-spent)/stars))):null,streak:fam.tracking&&options.enabled?st.current:0,goal:options.weeklyGoal,improvement:count-rows.filter(r=>weekday(r)>=start-7&&weekday(r)<=now-7).length};
 });
 state.boardEnabled=!!one('SELECT board FROM family_options WHERE family=?',u.family)?.board;state.board=state.boardEnabled?stats:[];
 state.hidden=u.role==='adult'?all('SELECT item FROM hidden_activity WHERE uid=?',u.id).map(x=>x.item):[];
 state.challenges=all('SELECT * FROM challenges WHERE family=? AND deleted=0 ORDER BY id DESC',u.family).map(c=>({...c,options:options(c.id),unlocked:all("SELECT stage FROM quest_unlocks WHERE id=?",c.id).map(r=>r.stage),members:all('SELECT p.child,p.contribution,p.withdrawn,u.name,u.avatar FROM participants p JOIN users u ON u.id=p.child WHERE challenge=?',c.id)})).filter(c=>u.role==='adult'||c.members.some(m=>m.child===u.id&&!m.withdrawn));
}
