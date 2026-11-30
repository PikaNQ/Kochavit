import {db,run,one,all,check,number} from './store.mjs';
export function initQuests(){
 db.exec(`CREATE TABLE IF NOT EXISTS quest_options(id INTEGER PRIMARY KEY REFERENCES challenges,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS quest_days(id INTEGER REFERENCES challenges,child INTEGER REFERENCES users,day TEXT,PRIMARY KEY(id,child,day));
 CREATE TABLE IF NOT EXISTS quest_unlocks(id INTEGER REFERENCES challenges,stage TEXT,PRIMARY KEY(id,stage));`);
}
export function options(id){return JSON.parse(one('SELECT body FROM quest_options WHERE id=?',id)?.body||'{"filter":"","stages":[],"ended":false}');}
export function setOptions(id,data,target,children){
 const old=options(id);if(data===undefined)return;
 check(data&&Array.isArray(data.stages)&&data.stages.length<=12);
 const used=new Set(),stages=data.stages.map(s=>{
 check(typeof s.key==='string'&&/^[a-z0-9-]{1,48}$/.test(s.key)&&!used.has(s.key));used.add(s.key);
 const at=number(Number(s.at)),bonus=number(Number(s.bonus||0),0);check(at<target,'תחנת ביניים חייבת להיות לפני היעד');
 return {key:s.key,at,bonus,title:String(s.title||'תחנת דרך').slice(0,70)};
 }).sort((a,b)=>a.at-b.at);
 check(new Set(stages.map(s=>s.at)).size===stages.length,'דרוש יעד שונה לכל תחנה');
 const goals={};for(const child of children){const goal=Number(data.goals?.[child]||0);if(goal)goals[child]=number(goal);}
 run('INSERT OR REPLACE INTO quest_options VALUES(?,?)',id,JSON.stringify({stages,goals,filter:String(data.filter||'').trim().slice(0,80),ended:!!old.ended}));
}
export function endQuest(id){run('INSERT OR REPLACE INTO quest_options VALUES(?,?)',id,JSON.stringify({...options(id),ended:true}));run('UPDATE challenges SET disabled=1 WHERE id=?',id);}
export function unlock(c,members,active){
 const cfg=options(c.id),count=members.reduce((sum,m)=>sum+m.contribution,0);
 for(const s of cfg.stages){if(s.at>count||!run('INSERT OR IGNORE INTO quest_unlocks VALUES(?,?)',c.id,s.key).changes)continue;
 for(const m of active)if(s.bonus)run('INSERT OR IGNORE INTO ledger(child,delta,reason,source) VALUES(?,?,?,?)',m.child,s.bonus,c.title+' · '+s.title,'checkpoint:'+c.id+':'+s.key+':'+m.child);}
}
export function addDay(id,child,day){
 run('INSERT OR IGNORE INTO quest_days VALUES(?,?,?)',id,child,day);
 let last=0,current=0,best=0;
 for(const row of all('SELECT day FROM quest_days WHERE id=? AND child=? ORDER BY day',id,child)){const n=Date.parse(row.day)/86400000;current=n===last+1?current+1:1;best=Math.max(best,current);last=n;}
 run('UPDATE participants SET contribution=? WHERE challenge=? AND child=?',best,id,child);
}
