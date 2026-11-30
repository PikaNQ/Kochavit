import {applyPreset,defaultPreset} from './streak-presets.mjs';
import {starter} from './rework.mjs';
import {validatedLook} from './rework.mjs';
import {randomBytes,scryptSync,createHash,timingSafeEqual} from 'node:crypto';
import {one,run,atomic,check,field} from './store.mjs';
const token=(bytes=32)=>randomBytes(bytes).toString('hex');
const digest=value=>createHash('sha256').update(value).digest('hex');
function hash(secret,salt=token(16)){return salt+':'+scryptSync(secret,salt,32,{N:32768,r:8,p:3,maxmem:67108864}).toString('hex');}
function password(b,min){check(typeof b==='string'&&b.length>=min&&b.length<=128,'בדוק את אורך הסיסמה או הקוד');return b;}
const loginName=b=>field(b,40).toLowerCase();
const familyId=b=>field(b,30).toLowerCase();
function session(uid,res){const key=token();run('INSERT INTO sessions VALUES(?,?,?)',digest(key),uid,Date.now()+7*86400000);res.setHeader('Set-Cookie','kochavit='+key+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800'+(process.env.PUBLIC_ORIGIN?'; Secure':''));}
const cookie=req=>(req.headers.cookie||'').match(/(?:^|; )kochavit=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
export function current(req){return one('SELECT u.* FROM users u JOIN sessions s ON s.uid=u.id WHERE s.token=? AND s.expires>? AND u.inactive=0',digest(cookie(req)),Date.now());}
function limit(key,max){const now=Date.now();run('DELETE FROM attempts WHERE until<?',now);const row=one('SELECT n FROM attempts WHERE key=?',key);check(!row||row.n<max,'יותר מדי ניסיונות. נסה בעוד עשר דקות',429);run('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET n=n+1',key,now+600000);}

function free(name,id=-1){return !one('SELECT id FROM users WHERE handle=? AND id<>?',name,id);}
function verify(secret,user){const expected=user?.hash||'0'.repeat(32)+':'+'0'.repeat(64);return timingSafeEqual(Buffer.from(hash(password(secret,1),expected.split(':')[0])),Buffer.from(expected))&&user?.hash;}
function authenticate(user,res){run('DELETE FROM sessions WHERE uid=?',user.id);session(user.id,res);}
export const authActions=['register','family','child','setup','invite','revoke','join','availability','login','logout','recover','resetChild','editChild','disable','remove','restore','disconnect','purge','inviteInfo','rotate','change'];
export function accounts(action,b,req,res,u){
 if(action==='logout'){run('DELETE FROM sessions WHERE token=?',digest(cookie(req)));res.setHeader('Set-Cookie','kochavit=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return {};}
 if(['change','rotate'].includes(action)){check(u?.role==='adult','נדרשת כניסת הורה',403);limit('verify:'+u.id,8);check(verify(b.current,u),'הסיסמה הנוכחית שגויה',403);
 return atomic(()=>{if(action==='change'){run('UPDATE users SET hash=? WHERE id=?',hash(password(b.secret,10)),u.id);authenticate(u,res);return {};}const recovery=token(24);run('UPDATE users SET recovery=? WHERE id=?',digest(recovery),u.id);return {recovery};});}
 if(action==='family'){check(u?.role==='adult'&&!u.family,'החשבון כבר משויך למשפחה',403);return atomic(()=>{const id=token(5);run('INSERT INTO families(id,name,tracking) VALUES(?,?,0)',id,field(b.familyName));run('UPDATE users SET family=? WHERE id=?',id,u.id);return {family:id};});}
 if(['child','setup','invite','revoke','resetChild','editChild','disable','remove','restore','disconnect','purge'].includes(action)){check(u?.role==='adult'&&u.family,'נדרשת כניסת הורה למשפחה',403);
 if(action==='child'){return atomic(()=>{const child=run("INSERT INTO users(family,name,role,avatar) VALUES(?,?,'child',?)",u.family,field(b.name),field(b.avatar||'🦊',12));run('INSERT OR IGNORE INTO child_options(child) VALUES(?)',child.lastInsertRowid);
 const preset=defaultPreset(u.family);if(preset)applyPreset(child.lastInsertRowid,preset);
 const family=one('SELECT initialized,bonus FROM families WHERE id=?',u.family);
 if(!family.initialized)run('UPDATE families SET tracking=1,initialized=1,bonus=? WHERE id=?',family.bonus==='{}'?JSON.stringify(starter):family.bonus,u.family);
 if(b.look)run('INSERT INTO appearance VALUES(?,?)',child.lastInsertRowid,JSON.stringify(validatedLook(b.look)));return {id:Number(child.lastInsertRowid)};});}
 const c=one("SELECT * FROM users WHERE id=? AND family=? AND role='child'",b.id,u.family);check(c,'הפרופיל לא נמצא',404);
 if(action==='purge'){check(c.inactive===2&&b.confirmName===c.name,'יש להסיר את הפרופיל ולהקליד את שמו');check(!one('SELECT challenge FROM participants WHERE child=?',c.id)&&!one('SELECT id FROM tasks WHERE child=?',c.id)&&!one('SELECT id FROM ledger WHERE child=?',c.id)&&!one('SELECT id FROM orders WHERE child=?',c.id)&&!one('SELECT id FROM events WHERE actor=?',c.id),'לפרופיל יש היסטוריה. ההסרה שומרת אותה ואין למחוק אותו');return atomic(()=>{for(const table of ['invites','pins','appearance','rest_days','streak_filter','medals','child_options'])run('DELETE FROM '+table+' WHERE child=?',c.id);run('DELETE FROM sessions WHERE uid=?',c.id);run('DELETE FROM users WHERE id=?',c.id);return {};});}
 if(action==='editChild'){return atomic(()=>{if(b.look)run('INSERT OR REPLACE INTO appearance VALUES(?,?)',c.id,JSON.stringify(validatedLook(b.look)));run('UPDATE users SET name=?,avatar=? WHERE id=?',field(b.name),field(b.avatar,12),c.id);return {};});}
 if(['disable','remove','restore','disconnect'].includes(action)){return atomic(()=>{if(action!=='disconnect')run('UPDATE users SET inactive=? WHERE id=?',action==='restore'?0:action==='remove'?2:1,c.id);run('DELETE FROM sessions WHERE uid=?',c.id);run('DELETE FROM invites WHERE child=?',c.id);return {};});}
 check(!c.inactive,'יש להפעיל את הפרופיל תחילה');if(action==='invite'){const invite=token(24);run('INSERT OR REPLACE INTO invites VALUES(?,?,?)',c.id,digest(invite),Date.now()+900000);return {invite};}
 if(action==='revoke'){run('DELETE FROM invites WHERE child=?',c.id);return {};}
 return atomic(()=>{setup(c,action==='resetChild'?c.handle:b.login,b.secret);return {};});}
 limit(req.socket.remoteAddress+':'+(action==='availability'?'check':'auth'),action==='availability'?300:70);
 if(action==='join'||action==='inviteInfo'){const c=one('SELECT u.* FROM invites i JOIN users u ON u.id=i.child WHERE token=? AND expires>? AND u.inactive=0',digest(field(b.invite,80)),Date.now());check(c,'ההזמנה פגה או כבר נוצלה. בקש מההורה קישור חדש',403);if(action==='join'&&c.hash)limit('invite-pin:'+c.id,8);if(action==='inviteInfo')return {name:c.name,configured:!!c.hash,handle:c.handle};return atomic(()=>{if(c.hash){check(verify(b.secret,c),'הקוד שגוי',403);run('DELETE FROM invites WHERE child=?',c.id);}else setup(c,b.login||('star-'+token(5)),b.secret);session(c.id,res);return {};});}
 const login=loginName(b.login);
 if(action==='availability')return {available:free(login)};
 if(action==='register'){check(free(login),'שם המשתמש תפוס',409);const recovery=token(24);
 return atomic(()=>{const uid=run("INSERT INTO users(handle,name,role,hash,recovery,avatar) VALUES(?,?,'adult',?,?,?)",login,login,hash(password(b.secret,10)),digest(recovery),/^(?:av[1-4]-(?:[1-9]|1\d|20)|av5-[1-4])$/.test(b.avatar)?b.avatar:'🌟').lastInsertRowid;session(Number(uid),res);return {recovery};});}
 const target=b.family?one('SELECT * FROM users WHERE family=? AND login=?',familyId(b.family),login):one('SELECT * FROM users WHERE handle=?',login);
 const key='user:'+(target?.id||login);limit(key,8);
 if(action==='recover'){check(target?.role==='adult'&&digest(field(b.recovery,80))===target.recovery,'פרטי השחזור שגויים',403);const recovery=token(24);return atomic(()=>{run('UPDATE users SET hash=?,recovery=? WHERE id=?',hash(password(b.secret,10)),digest(recovery),target.id);authenticate(target,res);run('DELETE FROM attempts WHERE key=?',key);return {recovery};});}
 check(verify(b.secret,target)&&!target.inactive&&(!b.role||target.role===b.role),'שם המשתמש או פרטי הכניסה שגויים',403);run('DELETE FROM attempts WHERE key=?',key);session(target.id,res);return {};
}
function setup(c,name,secret){const login=loginName(name);check(free(login,c.id),'שם המשתמש תפוס',409);check(typeof secret==='string'&&/^\d{6,12}$/.test(secret),'בחרו קוד של 6–12 ספרות');run('UPDATE users SET handle=?,hash=? WHERE id=?',login,hash(secret),c.id);run('DELETE FROM invites WHERE child=?',c.id);run('DELETE FROM sessions WHERE uid=?',c.id);}



