import {migrateAccounting,netIncome,category,incomePeriods} from './accounting.mjs';
import {streak,approvedDays} from './bank.mjs';
import {upgrade} from './upgrade.mjs';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
const dir=process.env.QUEST_DATA||'data';
mkdirSync(dir,{recursive:true});
export const db=new DatabaseSync(join(dir,'accounts.sqlite'));
if(db.prepare("SELECT 1 FROM pragma_table_info('tasks') WHERE name='scheduleKind'").get()&&!db.prepare("SELECT 1 FROM sqlite_master WHERE name='weekly_settings'").get())db.prepare('VACUUM INTO ?').run(join(dir,'before-072-'+Date.now()+'.sqlite'));
db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS families(id TEXT PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,family TEXT REFERENCES families,login TEXT,name TEXT,role TEXT CHECK(role IN ('adult','child')),hash TEXT,recovery TEXT,avatar TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(family,login));
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER REFERENCES users,expires INTEGER);
CREATE TABLE IF NOT EXISTS attempts(key TEXT PRIMARY KEY,n INTEGER,until INTEGER);
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,child INTEGER REFERENCES users,title TEXT,description TEXT,points INTEGER CHECK(points>0),icon TEXT,status TEXT DEFAULT 'open');
CREATE TABLE IF NOT EXISTS submissions(id INTEGER PRIMARY KEY,task INTEGER REFERENCES tasks,status TEXT DEFAULT 'pending',submitted TEXT DEFAULT CURRENT_TIMESTAMP,reviewer INTEGER REFERENCES users,reviewed TEXT);
CREATE TABLE IF NOT EXISTS rewards(id INTEGER PRIMARY KEY,family TEXT REFERENCES families,title TEXT,description TEXT,icon TEXT,price INTEGER CHECK(price>0),stock INTEGER CHECK(stock>=0),active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,child INTEGER REFERENCES users,reward INTEGER REFERENCES rewards,title TEXT,price INTEGER,status TEXT DEFAULT 'pending',request TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP,reviewer INTEGER,updated TEXT,UNIQUE(child,request));
CREATE UNIQUE INDEX IF NOT EXISTS pending_reward ON orders(child,reward) WHERE status='pending';
CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY,child INTEGER REFERENCES users,delta INTEGER,reason TEXT,source TEXT UNIQUE,created TEXT DEFAULT CURRENT_TIMESTAMP);`);
// Additive migrations keep existing accounts and balances.
for(const [table,fields] of Object.entries({users:{theme:"TEXT DEFAULT 'Galaxy'",custom:"INTEGER DEFAULT 1"},tasks:{recommendedTime:"TEXT DEFAULT ''",requiresApproval:'INTEGER DEFAULT 1',frequency:"TEXT DEFAULT 'once'",days:"TEXT DEFAULT '0123456'",daily:"INTEGER DEFAULT 1",color:"TEXT DEFAULT '#ede6ff'",category:"TEXT DEFAULT ''",enabled:"INTEGER DEFAULT 1",archived:"INTEGER DEFAULT 0",image:"TEXT DEFAULT ''"},rewards:{color:"TEXT DEFAULT '#f5e5ff'",category:"TEXT DEFAULT ''",cap:"INTEGER DEFAULT 0",image:"TEXT DEFAULT ''"}})){
 const columns=db.prepare('PRAGMA table_info('+table+')').all().map(c=>c.name);
 for(const [name,type] of Object.entries(fields))if(!columns.includes(name))db.exec('ALTER TABLE '+table+' ADD COLUMN '+name+' '+type);
}
upgrade(db,dir);
if(!db.prepare("SELECT 1 FROM sqlite_master WHERE name='income_reversals'").get()&&db.prepare('SELECT id FROM users LIMIT 1').get())db.prepare('VACUUM INTO ?').run(join(dir,'before-073-'+Date.now()+'.sqlite'));
if(!db.prepare("SELECT 1 FROM sqlite_master WHERE name='manual_income'").get()&&db.prepare('SELECT id FROM users LIMIT 1').get())db.prepare('VACUUM INTO ?').run(join(dir,'before-074-'+Date.now()+'.sqlite'));
migrateAccounting(db);
if(!db.prepare("SELECT name FROM pragma_table_info('users') WHERE name='inactive'").get()){
 if(db.prepare('SELECT id FROM users LIMIT 1').get())db.prepare('VACUUM INTO ?').run(join(dir,'before-03-'+Date.now()+'.sqlite'));
 db.exec("BEGIN; ALTER TABLE users ADD COLUMN inactive INTEGER DEFAULT 0; ALTER TABLE families ADD COLUMN bonus TEXT DEFAULT '{}'; ALTER TABLE tasks ADD COLUMN starts TEXT DEFAULT ''; ALTER TABLE tasks ADD COLUMN ends TEXT DEFAULT ''; ALTER TABLE tasks ADD COLUMN every INTEGER DEFAULT 1; CREATE TABLE pins(child INTEGER REFERENCES users,reward INTEGER REFERENCES rewards,priority INTEGER,PRIMARY KEY(child,reward)); COMMIT;");
}
if(!db.prepare("SELECT name FROM pragma_table_info('tasks') WHERE name='boostable'").get())db.exec("ALTER TABLE tasks ADD COLUMN boostable INTEGER DEFAULT 1");
export const one=(sql,...args)=>db.prepare(sql).get(...args);
export const all=(sql,...args)=>db.prepare(sql).all(...args);
export const run=(sql,...args)=>db.prepare(sql).run(...args);
export function atomic(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
export function check(ok,message='הפעולה אינה זמינה',status=400){if(!ok)throw Object.assign(Error(message),{status});}
export function field(value,max=80){check(typeof value==='string'&&value.trim().length>0&&value.length<=max,'בדוק את השדות');return value.trim();}
export function number(n,min=1){check(Number.isSafeInteger(n)&&n>=min&&n<=100000,'המספר מחוץ לטווח');return n;}
export const balance=id=>one('SELECT COALESCE(sum(delta),0) AS n FROM ledger WHERE child=?',id).n;
export function home(u){
 const children=all("SELECT id,name,avatar,custom,handle,inactive FROM users WHERE family=? AND role='child' AND (?='adult' OR id=?) ORDER BY id",u.family,u.role,u.id);
 const scoped=(query)=>all(query+" JOIN users u ON u.id=x.child WHERE u.family=? AND (?='adult' OR u.id=?) ORDER BY x.id DESC",u.family,u.role,u.id);
 const ledger=scoped('SELECT x.*, EXISTS(SELECT 1 FROM income_reversals rev WHERE rev.debit=x.id) AS reverses, EXISTS(SELECT 1 FROM manual_income mi WHERE mi.id=x.id) AS included, '+netIncome+' AS net FROM ledger x').map(r=>({...r,category:category(r),isIncome:!!r.included||['task','bonus'].includes(category(r))}));
 const income=incomePeriods(ledger,one('SELECT zone FROM families WHERE id=?',u.family)?.zone||'Asia/Jerusalem');
 return {income,weekIncome:income.family.week,pins:u.role==='child'?all('SELECT reward,priority FROM pins WHERE child=? ORDER BY priority DESC,reward',u.id):[],rules:JSON.parse(one('SELECT bonus FROM families WHERE id=?',u.family)?.bonus||'{}'),familyName:one("SELECT name FROM families WHERE id=?",u.family)?.name||"",events:u.role==="adult"?all("SELECT e.*,u.name actorName FROM events e JOIN users u ON u.id=e.actor WHERE e.family=? ORDER BY e.id DESC",u.family):[],presets:u.role==="adult"?all("SELECT kind,settings FROM presets WHERE family=?",u.family).map(p=>({...JSON.parse(p.settings),kind:p.kind})):[],user:{handle:u.handle,id:u.id,name:u.name,role:u.role,family:u.family,avatar:u.avatar,custom:u.custom,theme:u.theme},children:children.map(c=>({...c,balance:balance(c.id),streak:streak(approvedDays(db,c.id))})),tasks:scoped('SELECT x.* FROM tasks x').map(t=>({...t,available:available(t)})) .filter(t=>!t.archived && (u.role==='adult'||t.status==='pending'||(t.enabled&&(t.available||t.status==='done')))),orders:scoped('SELECT x.* FROM orders x'),ledger,rewards:all('SELECT * FROM rewards WHERE family=? AND deleted=0',u.family)};
}

const day=date=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',dateStyle:'short'}).format(date);
export function available(t){
 const todayKey=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date());if(!t.enabled||(t.starts&&todayKey<t.starts)||(t.ends&&todayKey>t.ends))return false;if(t.every>1&&t.starts&&Math.round((Date.parse(todayKey)-Date.parse(t.starts))/86400000)%t.every!==0)return false;if(t.frequency!=='daily')return true;
 const today=new Date();const weekday=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Jerusalem',weekday:'short'}).format(today);
 if(!t.days.includes(String(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(weekday))))return false;
 const recent=all("SELECT submitted FROM submissions WHERE task=? AND status='approved' AND submitted>=datetime('now','-2 days')",t.id);
 return recent.filter(r=>day(new Date(r.submitted.replace(' ','T')+'Z'))===day(today)).length<t.daily;
}

