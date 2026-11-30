import {all,one,run,db,check} from './store.mjs';
db.exec(`CREATE TABLE IF NOT EXISTS viewed_items(uid INTEGER REFERENCES users ON DELETE CASCADE, area TEXT, item TEXT, PRIMARY KEY(uid,area,item));
CREATE TABLE IF NOT EXISTS cleared_tasks(uid INTEGER REFERENCES users ON DELETE CASCADE,task INTEGER REFERENCES tasks ON DELETE CASCADE,PRIMARY KEY(uid,task));`);
export function readViews(u,state){
 const cleared=new Set(all('SELECT task FROM cleared_tasks WHERE uid=?',u.id).map(r=>r.task));
 state.tasks=state.tasks.filter(t=>!cleared.has(t.id));
 if(u.role==='adult'){state.notices=parentNotices(u);return;}
 const read=new Set(all('SELECT area,item FROM viewed_items WHERE uid=?',u.id).map(r=>r.area+':'+r.item));
 state.unseen={tasks:state.tasks.filter(t=>t.available&&t.status==='open').map(t=>String(t.id)),mine:state.orders.map(o=>o.id+'-'+o.status)};
 for(const area of Object.keys(state.unseen))state.unseen[area]=state.unseen[area].filter(key=>!read.has(area+':'+key));
}
export function changeView(action,b,u){
 check(Array.isArray(b.items)&&b.items.length<=500);
 if(b.area==='parent'&&action==='markViewed'){check(u.role==='adult');const items=new Set(b.items);for(const n of parentNotices(u))if(items.has(n.item))run('INSERT OR IGNORE INTO viewed_items VALUES(?,?,?)',u.id,'parent',n.item);return;}
 if(action==='clearCompleted'){
   for(const task of b.items){
     check(one("SELECT t.id FROM tasks t JOIN users c ON c.id=t.child WHERE t.id=? AND t.status='done' AND c.family=? AND (?='adult' OR c.id=?)",task,u.family,u.role,u.id));
     run('INSERT OR IGNORE INTO cleared_tasks VALUES(?,?)',u.id,task);
   }return;
 }
 check(u.role==='child'&&['tasks','mine'].includes(b.area));
 for(const item of b.items){
   const found=b.area==='tasks'?one('SELECT id FROM tasks WHERE child=? AND CAST(id AS TEXT)=?',u.id,item):one("SELECT id FROM orders WHERE child=? AND CAST(id AS TEXT)||'-'||status=?",u.id,item);
   if(found)run('INSERT OR IGNORE INTO viewed_items VALUES(?,?,?)',u.id,b.area,item);
 }
}

function parentNotices(u){
 const rows=all(`SELECT 'task:'||s.id item,t.id target,t.title,c.name,s.submitted created,'task' kind FROM submissions s JOIN tasks t ON t.id=s.task JOIN users c ON c.id=t.child WHERE c.family=? AND s.status='pending'
 UNION ALL SELECT 'reward:'||o.id,o.id,o.title,c.name,o.created,'reward' FROM orders o JOIN users c ON c.id=o.child WHERE c.family=? AND o.status='pending' ORDER BY created DESC,item DESC`,u.family,u.family);
 const seen=new Set(all("SELECT item FROM viewed_items WHERE uid=? AND area='parent'",u.id).map(r=>r.item));
 const updates=all("SELECT 'info:'||id item,id target,title,'' name,ends created,'info' kind FROM challenges WHERE family=? AND done=1 AND deleted=0 ORDER BY id DESC LIMIT 10",u.family);
 return [...rows,...updates].map(r=>({...r,read:seen.has(r.item)}));
}
