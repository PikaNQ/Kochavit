import {randomUUID} from 'node:crypto';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
export function upgrade(db,dir){
 if(db.prepare("SELECT 1 FROM pragma_table_info('users') WHERE name='handle'").get())return;
 const backup=join(dir,'before-3.sqlite');
 if(!existsSync(backup)&&db.prepare('SELECT id FROM users LIMIT 1').get())db.prepare('VACUUM INTO ?').run(backup);
 db.exec('BEGIN IMMEDIATE');
 try{db.exec(`ALTER TABLE users ADD COLUMN handle TEXT;
 CREATE UNIQUE INDEX unique_handle ON users(handle);
 CREATE TABLE invites(child INTEGER PRIMARY KEY REFERENCES users,token TEXT UNIQUE,expires INTEGER);
 CREATE TABLE presets(id INTEGER PRIMARY KEY,family TEXT REFERENCES families,kind TEXT,settings TEXT);
 CREATE TABLE events(id INTEGER PRIMARY KEY,family TEXT REFERENCES families,actor INTEGER REFERENCES users,kind TEXT,label TEXT,object INTEGER,created TEXT DEFAULT CURRENT_TIMESTAMP);`);
 const users=db.prepare('SELECT id,login FROM users ORDER BY id').all();
 const reserved=new Set(users.map(x=>x.login)),used=new Set();
 for(const u of users){let handle=u.login;if(used.has(handle)){do{handle=String(u.login).slice(0,24)+'-'+randomUUID().slice(0,8);}while(reserved.has(handle)||used.has(handle));}used.add(handle);db.prepare('UPDATE users SET handle=? WHERE id=?').run(handle,u.id);}
 db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
}
