import {dateKey} from './bank.mjs';
import {settle} from './rework.mjs';
import {changeView} from './views.mjs';
import {configureBoard} from './weekly.mjs';
import {change05,validatedLook} from './rework.mjs';
import {newAction,onApproval} from './family-systems.mjs';
import {rewardsForApproval,defaultRules} from './bank.mjs';
import {artwork} from './artwork.mjs';
import {db,one,run,atomic,available,balance,check,field,number} from './store.mjs';
export function act(action,b,u){return atomic(()=>{
 if(action==='weeklySettings')return configureBoard(u,b);
 if(action==='parentProfile'){check(u.role==='adult','נדרשת כניסת הורה',403);check(b.look&&typeof b.look==='object');
   check(/^(?:av[1-4]-(?:[1-9]|1\d|20)|av5-[1-4])$/.test(b.avatar)||/^parent-(?:[1-9]|1\d|2[0-6])$/.test(b.avatar)||['🌟','🦊','🐱','🐼','🐸','🐯'].includes(b.avatar));
   run('UPDATE users SET name=?,avatar=? WHERE id=?',field(b.name),b.avatar,u.id);run('INSERT OR REPLACE INTO appearance VALUES(?,?)',u.id,JSON.stringify(validatedLook(b.look)));return;}
 if(['clearCompleted','markViewed'].includes(action))return changeView(action,b,u);
 if(['eligibility','appearance','tracking','zone','rest','editChallenge','endChallenge','pauseChallenge'].includes(action))return change05(action,b,u);
 const adult=u.role==='adult';if(['streakTemplate','competition','kidOptions','hideActivity','challenge'].includes(action))return newAction(action,b,u);
 const owned=(table,id)=>one('SELECT x.* FROM '+table+' x JOIN users u ON u.id=x.child WHERE x.id=? AND u.family=? AND (? OR x.child=?)',id,u.family,Number(adult),u.id);
 const capOk=(r,child)=>!r.cap||one("SELECT count(*) n FROM orders WHERE child=? AND reward=? AND status IN ('approved','delivered')",child,r.id).n<r.cap;
 const reward=id=>one('SELECT * FROM rewards WHERE id=? AND family=?',id,u.family);
 const record=(child,delta,reason,source)=>run('INSERT INTO ledger(child,delta,reason,source) VALUES(?,?,?,?)',child,delta,reason,source);
 if(action==='contributeSaving'){check(!adult);const id=number(b.id),amount=number(b.amount),source='saving:'+id+':'+u.id+':'+field(b.request,70);if(one('SELECT id FROM ledger WHERE source=?',source))return;
 const today=dateKey(new Date(),one('SELECT zone FROM families WHERE id=?',u.family).zone);
 check(one("SELECT c.id FROM challenges c JOIN participants p ON p.challenge=c.id WHERE c.id=? AND c.family=? AND c.kind='saving' AND c.done=0 AND c.deleted=0 AND c.disabled=0 AND p.child=? AND p.withdrawn=0 AND starts<=? AND ends>=?",id,u.family,u.id,today,today));check(balance(u.id)>=amount,'אין מספיק כוכבים');record(u.id,-amount,'תרומה לחיסכון המשפחתי',source);run('UPDATE participants SET contribution=contribution+? WHERE challenge=? AND child=?',amount,id,u.id);settle(id);return;}
 if(action==='pin'||action==='unpin'){
   check(!adult,'פעולה לילד בלבד',403);
   if(action==='unpin')run('DELETE FROM pins WHERE child=? AND reward=?',u.id,b.id);
   else {
     const r=reward(b.id);check(r?.active&&!r.deleted,'הפרס אינו זמין');
     run('DELETE FROM pins WHERE child=?',u.id);
     run('INSERT INTO pins(child,reward,priority) VALUES(?,?,1)',u.id,b.id);
   }
   return;
 }
 if(action==='profile'){check(u.role==='child'&&u.custom,'שינוי פרופיל מוגבל',403);check(['Galaxy','Ocean','Forest'].includes(b.theme));run('UPDATE users SET name=?,avatar=?,theme=? WHERE id=?',field(b.name),field(b.avatar,12),b.theme,u.id);return;}
 function reviewTask(t,ok){run('INSERT INTO events(family,actor,kind,label,object) VALUES(?,?,?,?,?)',u.family,u.id,ok?'approve':'reject',t.title,t.id);run('UPDATE tasks SET status=? WHERE id=?',ok&&t.frequency!=='daily'?'done':'open',t.id);
 run("UPDATE submissions SET status=?,reviewer=?,reviewed=CURRENT_TIMESTAMP WHERE task=? AND status='pending'",ok?'approved':'rejected',adult?u.id:null,t.id);if(ok)rewardsForApproval(db,t.child,u.family,one('SELECT * FROM submissions WHERE task=? ORDER BY id DESC LIMIT 1',t.id),t.points,t.boostable);if(ok)onApproval(t.child,one('SELECT * FROM submissions WHERE task=? ORDER BY id DESC LIMIT 1',t.id),t.points);if(ok)record(t.child,t.points,t.title,'submission:'+one('SELECT MAX(id) id FROM submissions WHERE task=?',t.id).id);}
 if(action==='submit'){const task=owned('tasks',b.id);check(!adult&&task?.status==='open'&&available(task),'המשימה אינה זמינה',409);run("UPDATE tasks SET status='pending' WHERE id=?",b.id);run('INSERT INTO submissions(task) VALUES(?)',b.id);run('INSERT INTO events(family,actor,kind,label,object) VALUES(?,?,?,?,?)',u.family,u.id,action,task.title,b.id);if(task.frequency==='daily'&&task.requiresApproval===0)reviewTask(task,true);return;}
 if(action==='buy'){check(!adult);const r=reward(b.id);const key=field(b.request,70);if(one('SELECT id FROM orders WHERE child=? AND request=?',u.id,key))return;
 check(r?.active&&r.stock>0&&capOk(r,u.id)&&balance(u.id)>=r.price,'הפרס אינו זמין למימוש',409);check(!one("SELECT id FROM orders WHERE child=? AND reward=? AND status='pending'",u.id,r.id),'כבר יש בקשה ממתינה',409);
 run('INSERT INTO events(family,actor,kind,label,object) VALUES(?,?,?,?,?)',u.family,u.id,'buy',r.title,r.id);run('INSERT INTO orders(child,reward,title,price,request) VALUES(?,?,?,?,?)',u.id,r.id,r.title,r.price,key);return;}
 check(adult,'נדרשת הרשאת מבוגר',403);
 if(action==='deleteReward'){
   const r=reward(b.id);check(r&&!r.deleted,'הפרס כבר נמחק',404);
   check(!one("SELECT id FROM orders WHERE reward=? AND status='pending'",b.id),'יש לטפל בבקשות הממתינות לפני המחיקה',409);
   run('DELETE FROM pins WHERE reward=?',b.id);
   run('UPDATE rewards SET active=0,deleted=1 WHERE id=?',b.id);return;
 }
 if(action==='deleteTask'){
   const t=owned('tasks',b.id);check(t&&!t.archived&&t.status!=='pending','יש לטפל בבקשת האישור לפני המחיקה',409);
   run('UPDATE tasks SET archived=2,enabled=0 WHERE id=?',t.id);return;
 }
 if(action==='deleteChallenge'){
   check(run('UPDATE challenges SET disabled=1,deleted=1 WHERE id=? AND family=? AND deleted=0',b.id,u.family).changes,'האתגר לא נמצא',404);return;
 }
 if(action==='bonus'){const rule={...defaultRules};if(b.boostTasks){check(b.child&&Array.isArray(b.boostTasks)&&b.boostTasks.every(id=>one('SELECT t.id FROM tasks t JOIN users u ON u.id=t.child WHERE t.id=? AND t.child=? AND u.family=?',id,b.child,u.family)));rule.boostTasks=[...new Set(b.boostTasks)];}for(const k of ['days','amount','threshold','extra','cap'])rule[k]=number(b[k]??0,0);rule.tiers=String(b.tiers||'').trim().split(',').filter(x=>x.trim()).map(x=>{const m=x.trim().match(/^(\d{1,3})\s*=\s*(\d{1,5})$/);check(m,'הקלד יעדים בתבנית 7=25,14=50');return [number(Number(m[1])),number(Number(m[2]))];});check(rule.tiers.length<=12&&new Set([...(rule.days?[rule.days]:[]),...rule.tiers.map(x=>x[0])]).size===rule.tiers.length+(rule.days?1:0),'כל ציון דרך צריך יום שונה');rule.giftDay=number(b.giftDay??0,0);rule.gift=number(b.gift??0,0);if(rule.giftDay)check(reward(rule.gift),'בחר פרס מהחנות');rule.multiplier=Number(b.multiplier||1);check([1,1.1,1.2].includes(rule.multiplier));rule.badges=String(b.badges||'').split(',').map(x=>Number(x.trim())).filter(Boolean);check(rule.badges.length<=12&&rule.badges.every(x=>Number.isInteger(x)&&x>0&&x<=365));if(b.child){check(one("SELECT id FROM users WHERE family=? AND role='child' AND id=?",u.family,b.child));run('INSERT OR IGNORE INTO child_options(child) VALUES(?)',b.child);run('UPDATE child_options SET rule=? WHERE child=?',JSON.stringify(rule),b.child);}else run('UPDATE families SET bonus=? WHERE id=?',JSON.stringify(rule),u.family);return;}
 if(action==='visibility'){check(reward(b.id)?.deleted===0);run('UPDATE rewards SET active=1-active WHERE id=?',b.id);return;}
 if(action==='adjust'){const child=one("SELECT id FROM users WHERE family=? AND role='child' AND id=?",u.family,b.id);check(child);const delta=b.direction?(b.direction==='add'?1:-1)*number(b.amount):b.delta;if(b.direction)check(['add','subtract'].includes(b.direction));b.reason=b.reason||'תיקון יתרה';check(Number.isSafeInteger(delta)&&delta!==0&&Math.abs(delta)<=100000,'יש לבחור מספר נקודות תקין');const source='manual:'+u.id+':'+field(b.request,70);if(one('SELECT id FROM ledger WHERE source=?',source))return;const available=balance(child.id),amount=Math.max(delta,-available);
 if(amount!==delta)check(b.confirm==='yes'&&Number(b.available)===available,'היתרה הזמינה היא '+available+' כוכבים. להפחית רק את היתרה הזמינה ולהמשיך?',400);
 const income=Number(b.income)?one("SELECT x.*, x.delta-COALESCE((SELECT sum(amount) FROM income_reversals WHERE income=x.id),0) net FROM ledger x WHERE x.child=? AND x.id=? AND delta>0 AND source NOT LIKE 'refund:%' AND source NOT LIKE 'repair:%' AND (source NOT LIKE 'manual:%' OR EXISTS(SELECT 1 FROM manual_income mi WHERE mi.id=x.id))",child.id,b.income):null;
 if(Number(b.income))check(income&&amount<0&&income.net>=-amount,'הסכום גדול מההכנסה שנותרה לביטול');
 record(child.id,amount,field(b.reason),source);
 const debit=one('SELECT id FROM ledger WHERE source=?',source).id;
 if(income)run('INSERT INTO income_reversals VALUES(?,?,?)',debit,income.id,-amount);
 if(!income && amount<0 && b.includeIncome===true){
   const rows=db.prepare("SELECT x.id, x.delta-COALESCE((SELECT sum(amount) FROM income_reversals WHERE income=x.id),0) AS remaining FROM ledger x WHERE x.child=? AND x.delta>0 AND x.source NOT LIKE 'refund:%' AND x.source NOT LIKE 'repair:%' AND x.source NOT LIKE 'saving:%' AND (x.source NOT LIKE 'manual:%' OR EXISTS(SELECT 1 FROM manual_income m WHERE m.id=x.id)) ORDER BY x.created DESC,x.id DESC").all(child.id);
   let left=-amount;
   for(const row of rows){if(!left)break;const part=Math.min(row.remaining,left);if(part>0){run('INSERT INTO income_reversals VALUES(?,?,?)',debit,row.id,part);left-=part;}}
   check(left===0,'אין מספיק הכנסה רשומה לביטול. אפשר לבחור שינוי יתרה בלבד.');
 }
 if(amount>0&&b.includeIncome===true)run('INSERT INTO manual_income VALUES(?)',debit);
 run('INSERT INTO events(family,actor,kind,label,object) VALUES(?,?,?,?,?)',u.family,u.id,action,b.reason,child.id);return;}
 if(action==='permission'){check(one("SELECT id FROM users WHERE id=? AND family=? AND role='child'",b.id,u.family));run('UPDATE users SET custom=1-custom WHERE id=?',b.id);return;}
 if(action==='archive'){const t=owned('tasks',b.id);check(t&&!t.archived&&t.status!=='pending','יש לטפל בבקשת האישור לפני ארכוב');run('UPDATE tasks SET archived=1,enabled=0 WHERE id=?',t.id);return;}
 if(action==='toggle'){const t=owned('tasks',b.id);check(t&&!t.archived);run('UPDATE tasks SET enabled=1-enabled WHERE id=?',b.id);return;}
 if(action==='task'||action==='reward'){
 if(action==='task'&&['once','daily','weekly','selected','temporary','legacy'].includes(b.frequency)){
   const kind=b.frequency;
   if(kind==='legacy'){const old=b.id?owned('tasks',b.id):b.legacySchedule;check(old&&!old.scheduleKind&&['once','daily'].includes(old.frequency));Object.assign(b,{frequency:old.frequency,days:old.days,every:old.every,starts:old.starts,ends:old.ends});}
   else {if(kind==='weekly')check(/^[0-6]$/.test(b.days),'יש לבחור יום אחד');if(kind==='temporary')check(b.starts&&b.ends,'חסרים תאריכי התחלה וסיום');
     b.scheduleKind=kind;if(kind!=='temporary'&&b.every===undefined){b.starts='';b.ends='';}
     if(!['weekly','selected'].includes(kind)&&b.days===undefined)b.days='0123456';
     b.every=b.every||1;b.frequency=kind==='once'?'once':'daily';
   }
 }
 const image=artwork(b.image);if(b.savePreset){const keys=['title','description','icon','points','color','category','scheduleKind','frequency','days','daily','every','starts','ends','stock','active','image','cap'];const preset=Object.fromEntries(keys.filter(k=>k in b).map(k=>[k,b[k]]));run('INSERT INTO presets(family,kind,settings) VALUES(?,?,?)',u.family,action,JSON.stringify(preset));}
 run('INSERT INTO events(family,actor,kind,label,object) VALUES(?,?,?,?,?)',u.family,u.id,action+(b.id?'-edit':'-create'),field(b.title),b.id||null);
 const values=[field(b.title),String(b.description||'').slice(0,300),field(b.icon||'⭐',12),number(b.points)];
 if(action==='task'){const children=Array.isArray(b.children)?[...new Set(b.children)]:[b.child];check(children.length>0&&children.length<=100&&(!b.id||children.length===1));for(const child of children){check(one("SELECT id FROM users WHERE id=? AND family=? AND role='child' AND inactive=0",child,u.family));if(b.id){const t=owned('tasks',b.id);check(t?.status==='open'&&!t.archived);run('UPDATE tasks SET title=?,description=?,icon=?,points=?,child=? WHERE id=?',...values,child,b.id);}else run('INSERT INTO tasks(title,description,icon,points,child) VALUES(?,?,?,?,?)',...values,child);const tid=b.id||Number(one('SELECT last_insert_rowid() id').id);if(b.recommendedTime!==undefined||b.requiresApproval!==undefined){const time=b.recommendedTime||'';check(!time||/^([01]\d|2[0-3]):[0-5]\d$/.test(time));check(['0','1'].includes(String(b.requiresApproval??1)));run('UPDATE tasks SET recommendedTime=?,requiresApproval=? WHERE id=?',time,Number(b.requiresApproval??1),tid);}run('UPDATE tasks SET scheduleKind=? WHERE id=?',b.scheduleKind||'',tid);const starts=b.starts||'',ends=b.ends||'';for(const d of [starts,ends])check(!d||(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d));check(!starts||!ends||starts<=ends,'תאריך הסיום קודם להתחלה');const every=b.frequency==='weekly'?7:number(b.every||1);run('UPDATE tasks SET starts=?,ends=?,every=? WHERE id=?',starts||(every>1?new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date()):''),ends,every,tid);run('UPDATE tasks SET boostable=? WHERE id=?',Number(String(b.boostable??1)!=='0'),tid);const days=b.days??'0123456';check(/^[0-6]{1,7}$/.test(days));const color=b.color??'#ede6ff';check(/^#[0-9a-f]{6}$/i.test(color));run('UPDATE tasks SET frequency=?,days=?,daily=?,category=?,color=?,image=? WHERE id=?',b.frequency==='daily'||b.frequency==='weekly'||b.frequency==='interval'?'daily':'once',days,number(b.daily??1),String(b.category||'').slice(0,40),color,image,tid);}}
 else if(b.id){check(reward(b.id)?.deleted===0);run('UPDATE rewards SET title=?,description=?,icon=?,price=?,stock=?,active=? WHERE id=?',...values,number(b.stock,0),Number(b.active!==false),b.id);}
 else run('INSERT INTO rewards(title,description,icon,price,stock,family,active) VALUES(?,?,?,?,?,?,?)',...values,number(b.stock,0),u.family,Number(b.active!==false));if(action==='reward'){const id=b.id||Number(one('SELECT last_insert_rowid() id').id);const color=b.color||'#f5e5ff';check(/^#[0-9a-f]{6}$/i.test(color));run('UPDATE rewards SET image=?,color=?,category=?,cap=? WHERE id=?',image,color,String(b.category||'').slice(0,40),number(b.cap??0,0),id);}return;}
 if(action==='approve'||action==='reject'){const t=owned('tasks',b.id);check(t?.status==='pending','הבקשה כבר טופלה',409);reviewTask(t,action==='approve');return;}
 const order=owned('orders',b.id);check(order,'הבקשה לא נמצאה',404);let status;
 if(action==='accept'){const r=reward(order.reward);check(order.status==='pending'&&r.active&&r.stock>0&&capOk(r,order.child)&&balance(order.child)>=order.price,'אין יתרה או מלאי מספיקים, או שהבקשה כבר טופלה',409);record(order.child,-order.price,order.title,'order:'+order.id);run('UPDATE rewards SET stock=stock-1 WHERE id=?',r.id);status='approved';}
 else if(action==='decline'){check(order.status==='pending');status='rejected';}
 else if(action==='deliver'){check(order.status==='approved');status='delivered';}
 else if(action==='cancel'){check(order.status==='approved');record(order.child,order.price,'החזר · '+order.title,'refund:'+order.id);run('UPDATE rewards SET stock=stock+1 WHERE id=?',order.reward);status='cancelled';}
 else check(false);
 run('INSERT INTO events(family,actor,kind,label,object) VALUES(?,?,?,?,?)',u.family,u.id,action,order.title,order.id);
 run('UPDATE orders SET status=?,reviewer=?,updated=CURRENT_TIMESTAMP WHERE id=?',status,u.id,order.id);
 });}

