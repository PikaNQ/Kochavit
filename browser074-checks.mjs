import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes} from 'node:crypto';
import {join} from 'node:path';

export async function check(browser,dir,errors){
 const db=new DatabaseSync(join(dir,'accounts.sqlite'));
 const tokens=Array.from({length:2},()=>randomBytes(32).toString('hex'));
 db.exec("INSERT INTO families(id,name) VALUES('qa','משפחה'); INSERT INTO users(id,family,name,avatar,role) VALUES(1,'qa','הורה','parent-1','adult'),(2,'qa','ילד','av1-1','child')");
 tokens.forEach((t,i)=>db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(createHash('sha256').update(t).digest('hex'),i+1,Date.now()+3600000));
 db.exec("INSERT INTO challenges(id,family,title,description,kind,target,starts,ends,minimum,experience,prize) VALUES(1,'qa','מסע','יחד','tasks',5,'2020-01-01','2099-01-01',6,'',3); INSERT INTO participants(challenge,child,contribution) VALUES(1,2,5); INSERT INTO ledger(child,delta,source) VALUES(2,10000,'submission:qa');INSERT INTO rewards(id,family,title,price,stock) VALUES(1,'qa','סרט',2,20)");
 for(let i=0;i<10;i++){db.prepare("INSERT INTO tasks(id,child,title,points,status) VALUES(?,2,?,1,'pending')").run(i+1,'משימה '+i);db.prepare('INSERT INTO submissions(task) VALUES(?)').run(i+1);}
 const a=await browser(false,tokens[0]),c=await browser(true,tokens[1]);
 await a.wait("document.querySelector('.notice-count')?.textContent==='9+'");await c.wait("document.querySelector('.my-contribution')?.textContent.includes('6')");
 for(const width of [320,360,390,430,1024]){
 for(const session of [a,c]){await session.mobile(width);await session.fits();}
 await a.wait("document.querySelector('.weekly-total')?.textContent==='10,000' && document.querySelector('.weekly-total').getBoundingClientRect().right<=innerWidth && document.fonts.check('16px Kochavit')");
 await c.wait("document.querySelector('.trail img')?.naturalWidth>0 && document.querySelector('.trail').getBoundingClientRect().width<=innerWidth && document.querySelector('.trail-ink').getAttribute('stroke-dashoffset')>0");
 }
 await c.mobile(390);await c.ev("go('team')");await c.wait("document.querySelector('.expedition')");await c.ev("document.querySelector('.expedition').scrollIntoView({block:'center'})");if(!process.env.QT_LEGACY)await c.shot('child-route-074');
 await a.ev("adjustment(state.children[0],'add')");await a.wait("document.querySelector('[name=includeIncome]')");await a.ev("document.querySelector('[name=includeIncome]').click()");await a.fill({amount:100});await a.wait("state.weekIncome===10100");
 await a.ev("adjustment(state.children[0],'subtract')");await a.ev("document.querySelector('[name=includeIncome]').click()");await a.fill({amount:100});await a.wait("state.weekIncome===10000&&state.children[0].balance===10000");
 await c.wait("state.income.family.today===10000 && state.income.family.month===10000");
 await a.ev("document.querySelector('.parent-bell').click()");await a.wait("document.querySelectorAll('.notice-card').length===10");await a.wait("Array.from(document.querySelectorAll('.notice-card, .notice-card b, .notice-card small')).every(e=>getComputedStyle(e).color==='rgb(51, 37, 65)')");await a.ev("document.querySelector('.notice-card').click()");await a.wait("document.querySelector('.notice-count')?.textContent==='9'&&state.notices.length===10");
 for(const [i,page] of ['overview','shop'].entries()){
 db.prepare("INSERT INTO orders(child,reward,title,price,request,status) VALUES(2,1,'סרט',2,?,'pending')").run('qa'+i);
 await a.ev("sync(true)");await a.wait("state.orders.some(o=>o.status==='pending')");await a.ev("go('"+page+"')");
 if(page==='shop')await a.click('בקשות למימוש פרסים · 2');await a.click('אישור וחיוב');await a.wait("state.orders.filter(o=>o.status==='approved').length==="+(i+1));
 }
 await a.wait("document.querySelector('.shop-approvals')?.textContent.includes('אושר וממתין למסירה')");await a.click('סופק');await a.wait("state.orders.filter(o=>o.status==='delivered').length===1 && document.querySelector('.open-count')?.textContent==='1'");
 assert.equal(db.prepare("SELECT count(*) n FROM ledger WHERE source LIKE 'order:%'").get().n,2);
 await a.ev("go('streaks')");await a.wait("document.querySelectorAll('.preset-summary').length===3");
 await a.click('עריכת התחלה קלה');await a.fill({minimum:2,goal:6,days:4,amount:3});await a.wait("state.streakPresets.find(s=>s.key==='gentle').goal===6");
 await a.click('ברירת מחדל לילדים חדשים');await a.fill({template:'gentle'});await a.wait("state.defaultPreset==='gentle'");
 await a.ev("go('settings')");await a.click('עריכת הפרופיל שלי');await a.click('הורים');await a.ev("document.querySelector('#form .avatar-grid button:nth-child(2)').click()");await a.wait("document.querySelectorAll('#form .avatar-grid button').length===26 && !document.querySelector('#form .swatches')?.textContent.includes('🦊')");await a.click('שולחן עבודה');await a.click('טורקיז');await a.click('מסלול');await a.click('מנטה');await a.click('כרטיס');await a.ev("window.expectedScene=getComputedStyle(document.querySelector('.look-preview')).backgroundImage");await a.fill({name:'הורה בדיקה'});await a.wait("state.user.avatar==='parent-2' && document.querySelector('#avatar img')?.src.endsWith('/parent-2.png')");
 await a.ev("go('overview')");await a.wait("getComputedStyle(document.querySelector('main>.hero')).backgroundImage===window.expectedScene && document.body.dataset.banner==='office' && document.body.dataset.frame==='orbit' && state.look.accent==='teal'");
 await a.ev("go('tasks')");await a.click('משימה קבועה חדשה');await a.wait("document.querySelector('[name=frequency]').value==='daily'");await a.fill({title:'משימה יומית חדשה'});await a.wait("state.tasks.some(t=>t.frequency==='daily'&&t.title==='משימה יומית חדשה')");await a.wait("document.querySelector('.task-family').innerText.includes('משימה יומית חדשה')");
 await a.click('משימה חד־פעמית חדשה');await a.wait("document.querySelector('[name=frequency]').value==='once'");await a.fill({title:'משימה חד פעמית חדשה'});await a.wait("document.querySelectorAll('.task-family')[1].innerText.includes('משימה חד פעמית חדשה')");
 await c.ev("go('tasks')");await c.wait("document.body.innerText.includes('משימה יומית חדשה')&&document.body.innerText.includes('משימה חד פעמית חדשה') && !document.querySelector('.task-family')");
 await a.ev('location.reload()');await a.wait("typeof state!=='undefined'&&state.look?.banner==='office'&&state.user.avatar==='parent-2'");
 await c.mobile(360);await c.ev("go('preferences')");await c.click('טבע');await c.click('אפרסק');await c.click('מסלול');await c.fits();const expected=await c.ev("getComputedStyle(document.querySelector('.look-preview')).backgroundImage");assert.ok(expected.includes('child-route.png'));await c.click('שמירת העיצוב');await c.wait("state.look.banner==='forest' && state.look.back==='peach'");await c.ev('location.reload()');await c.wait("document.querySelector('.cashbook') && document.body.dataset.frame==='orbit' && getComputedStyle(document.querySelector('.cashbook')).backgroundImage==="+JSON.stringify(expected));await c.fits();
 for(const mode of ['browser','standalone']){
  await c.mode(mode);
  if(mode==='standalone'&&!await c.ev("matchMedia('(display-mode: standalone)').matches")){
   await c.ev("const standalone=document.createElement('style');standalone.textContent=Array.from(document.styleSheets).flatMap(s=>Array.from(s.cssRules)).filter(r=>r.conditionText?.includes('display-mode: standalone')).flatMap(r=>Array.from(r.cssRules).map(x=>x.cssText)).join(' ');document.head.append(standalone);if(!standalone.textContent)throw Error('missing standalone styles')");
  }
  for(const w of [320,360,412]){
   await c.mobile(w);await c.ev("go('overview');document.querySelector('.wallet-top h1').textContent='משפחה'.repeat(12)");
   await c.wait("Math.abs(visualViewport.width-"+w+")<=1 && document.documentElement.scrollWidth<="+(w+1)+" && Math.abs(document.querySelector('.cashbook').getBoundingClientRect().x+document.querySelector('.cashbook').getBoundingClientRect().width/2-"+(w/2)+")<3");
  }
 }
 await a.ev("go('tasks')");await a.click('תבניות למשימות קבועות');await a.click('🪥 צחצוח שיניים בערב');await a.wait("document.querySelector('[name=recommendedTime]').value==='20:00'");await a.ev("window.confirm=()=>false;const i=document.querySelector('[name=title]');i.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#close').click()");await a.wait("document.querySelector('dialog').open");await a.ev("window.confirm=()=>true;document.querySelector('#close').click()");await a.wait("!document.querySelector('dialog').open");
 assert.deepEqual(errors,[]);db.close();console.log('PASS parent and child, phone widths, weekly total, gated journey, income UI, 9+/9 read counter, approvals at home and shop, template cards');
}
