// Run on the host computer after creating the destination family and child.
import {DatabaseSync} from 'node:sqlite';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
process.env.QUEST_DATA ||=join(process.env.LOCALAPPDATA,'Kochavit','data');
const [family,login]=process.argv.slice(2);
const path=join(process.env.QUEST_DATA,'family.sqlite');
if(!family||!login||!existsSync(path))throw Error('Usage: node import-legacy.mjs FAMILY CHILD_LOGIN (legacy family.sqlite must exist)');
const {db,one,run,atomic,check}=await import('./store.mjs');
const child=one("SELECT id FROM users WHERE family=? AND handle=? AND role='child'",family,login);
check(child,'Unknown child');
const old=new DatabaseSync(path,{readOnly:true});
db.exec('CREATE TABLE IF NOT EXISTS legacy_imports(original INTEGER PRIMARY KEY, task INTEGER REFERENCES tasks)');
atomic(()=>{for(const task of old.prepare('SELECT * FROM tasks').all()){
 if(one('SELECT task FROM legacy_imports WHERE original=?',task.id))continue;
 const id=Number(run('INSERT INTO tasks(child,title,description,points,icon,status) VALUES(?,?,?,?,?,?)',child.id,task.title,task.description,task.points,task.icon,task.status).lastInsertRowid);
 run('INSERT INTO legacy_imports VALUES(?,?)',task.id,id);
 if(task.status==='pending')run('INSERT INTO submissions(task) VALUES(?)',id);
 const entry=old.prepare('SELECT * FROM awards WHERE task=?').get(task.id);
 if(entry)run('INSERT INTO ledger(child,delta,reason,source,created) VALUES(?,?,?,?,?)',child.id,entry.points,task.title,'legacy:'+task.id,entry.created);
}});console.log('Import complete. Original database preserved.');
