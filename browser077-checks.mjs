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
 await a.wait("document.querySelector('.parent-stats')");await c.wait("document.querySelector('.graph')");
 for(const width of [320,390,1024]){
  for(const session of [a,c]){if(width===1024)await session.desktop();else await session.mobile(width);}
  await a.ev("go('overview')");await a.fits();
  await a.wait("document.querySelectorAll('.stat-tile').length===3&&Array.from(document.querySelectorAll('.stat-tile')).every(card=>{const [i,n,t]=Array.from(card.children,x=>x.getBoundingClientRect());return i.bottom<=n.top+1 && n.bottom<=t.top+1&&Math.abs(i.x+i.width/2-n.x-n.width/2)<2})");await a.shot('overview-'+width);
  await a.ev("go('tasks')");await a.shot('tasks-'+width);await a.click('משימה קבועה חדשה');
  await a.ev("var freq=document.querySelector('[name=frequency]');freq.value='selected';freq.dispatchEvent(new Event('change',{bubbles:true}))");
  await a.fits();await a.wait("document.querySelector('.routine-form').scrollWidth<=document.querySelector('.routine-form').clientWidth+1");await a.shot('routine-'+width);await a.ev("document.querySelector('dialog').close()");
  await a.ev("go('settings')");await a.click('עריכת הפרופיל שלי');const size=()=>a.ev("JSON.stringify([document.querySelector('.look-preview').offsetWidth,document.querySelector('.look-preview').offsetHeight])");const before=await size();await a.click('כתר מלכות');assert.equal(await size(),before);
  await a.wait("getComputedStyle(document.querySelector('.profile-face'),'::after').backgroundImage.includes('ring-2-2.png')");await a.ev("document.querySelector('.look-preview').scrollIntoView({block:'center'})");await a.shot('profile-'+width);await a.ev("document.querySelector('.sample-frame[data-value=ring-2-2]').scrollIntoView({block:'center'})");await a.shot('frames-'+width);
  await a.ev("document.querySelector('#form .avatar-grid button:last-child').click()");await a.fill({name:'הורה'});await a.wait("state.look.frame==='ring-2-2'&&state.user.avatar==='parent-26'");
  await a.ev("go('shop')");await a.wait("document.querySelector('.reward-card')");await a.ev("if(!document.querySelector('.shop-approvals button[aria-expanded=true]'))document.querySelector('.shop-approvals button').click()");await a.wait("document.querySelector('.reward-card')&&document.querySelector('.shop-approvals h2')");await a.shot('shop-'+width);await a.click('מוסתרים');await a.wait("document.querySelector('.shop-approvals h2')&&!document.querySelector('.reward-card')");await a.click('פעילים');
  await a.ev("document.querySelector('.parent-bell').click()");await a.wait("getComputedStyle(document.querySelector('.notice-card b')).backgroundColor==='rgba(0, 0, 0, 0)'");await a.shot('notices-'+width);await a.click('סגירה');
  await c.ev("go('overview')");await c.fits();await c.wait("document.querySelector('#page .challenge-shortcut')&&!document.querySelector('#childbar .challenge-shortcut')");await c.shot('child-'+width);
  for(const [period,n] of [['day',24],['week',7],['month',28],['year',12],['all',1]]){
   await c.ev("var sel=document.querySelector('.graph select');sel.value="+JSON.stringify(period)+";sel.dispatchEvent(new Event('change',{bubbles:true}))");await c.wait("document.querySelectorAll('.bars button').length>="+n+"&&Array.from(document.querySelectorAll('.bars button')).some(b=>b.title.endsWith('10000 ⭐')&&b.firstChild.getBoundingClientRect().height>100)");}
  await c.ev("bankRange='week';render();document.querySelector('.graph').scrollIntoView({block:'center'});Array.from(document.querySelectorAll('.bars button')).find(b=>b.title.endsWith('10000 ⭐')).click()");await c.wait("document.querySelector('.graph small').textContent.includes('10000')");await c.shot('graph-'+width);
 }
 await c.mobile(320);await c.ev("go('preferences')");await c.click('הרפתקה');await c.ev("document.querySelector('.avatar-grid button').click()");await c.click('שונית');await c.click('לגונה');await c.click('אלמוג');await c.click('שמירת העיצוב');await c.wait("state.look.accent==='coral'&&state.look.frame==='ring-3-2'&&state.look.back==='lagoon'&&state.user.avatar==='av5-1'");
 await c.ev("location.reload()");await c.wait("typeof state!=='undefined'&&state.look?.frame==='ring-3-2'");await c.ev("go('overview')");await c.wait("document.querySelector('.wallet-avatar img')?.naturalWidth>0 && getComputedStyle(document.querySelector('.wallet-avatar'),'::after').backgroundImage.includes('ring-3-2')");
 await c.fits();await c.wait("Array.from(document.querySelectorAll('#nav button')).filter(b=>b.offsetWidth).every((b,i,bs)=>Math.abs(b.getBoundingClientRect().top-bs[0].getBoundingClientRect().top)<2)");
 await c.ev("drawer();window.swipeQA=(type,x,y)=>{const e=new Event(type,{bubbles:true,cancelable:true});e.touches=type==='touchend'?[]:[{clientX:x,clientY:y}];e.changedTouches=[{clientX:x,clientY:y}];document.querySelector('dialog').dispatchEvent(e)};swipeQA('touchstart',8,80);swipeQA('touchmove',38,80)");
 await c.wait("document.querySelector('dialog').style.transform.includes('30px')&&Number(document.querySelector('dialog').style.getPropertyValue('--shade'))<.48");await c.ev("swipeQA('touchend',38,80)");await c.wait("document.querySelector('dialog').open&&!document.querySelector('dialog').style.transform");await c.ev("swipeQA('touchstart',8,80);swipeQA('touchmove',148,82);swipeQA('touchend',148,82)");await c.wait("!document.querySelector('dialog').open");
 assert.deepEqual(errors,[]);db.close();console.log('PASS 077 store independence, period charts, tasks, notices, drawer gestures, dashboard geometry, handset navigation and both saved profiles');
}
