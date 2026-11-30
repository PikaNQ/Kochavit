import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {db,one,run,check} from './store.mjs';
db.exec('CREATE TABLE IF NOT EXISTS operators(name TEXT PRIMARY KEY,hash TEXT);CREATE TABLE IF NOT EXISTS maintenanceLog(id INTEGER PRIMARY KEY,at TEXT DEFAULT CURRENT_TIMESTAMP,name TEXT,action TEXT);');
const digest=value=>createHash('sha256').update(value).digest();
export function provision(){check(!one('SELECT name FROM operators LIMIT 1'),'כבר הוגדר מנהל מערכת');const key=randomBytes(32).toString('base64url');run('INSERT INTO operators VALUES(?,?)','owner',digest(key).toString('hex'));run('INSERT INTO maintenanceLog(name,action) VALUES(?,?)','owner','provision');return key;}
export function maintenance(req,b){
 check(['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress),'זמין מהמחשב המארח בלבד',403);
 const name=b.operator==='owner'?'owner':'unknown';const recent=one("SELECT count(*) n FROM maintenanceLog WHERE action='denied' AND at>datetime('now','-10 minutes')").n;check(recent<8,'נסה שוב בעוד עשר דקות',429);
 const op=one('SELECT hash FROM operators WHERE name=?',name);
 if(!op||typeof b.key!=='string'||!timingSafeEqual(digest(b.key),Buffer.from(op.hash,'hex'))){run("INSERT INTO maintenanceLog(name,action) VALUES(?,'denied')",name);check(false,'פרטי ניהול שגויים',403);}
 check(['metrics','cleanup'].includes(b.operation));run('INSERT INTO maintenanceLog(name,action) VALUES(?,?)',name,b.operation);
 if(b.operation==='cleanup'){run('DELETE FROM sessions WHERE expires<=?',Date.now());run('DELETE FROM invites WHERE expires<=?',Date.now());}
 return {families:one('SELECT count(*) n FROM families').n,profiles:one('SELECT count(*) n FROM users').n,sessions:one('SELECT count(*) n FROM sessions WHERE expires>?',Date.now()).n};
}
