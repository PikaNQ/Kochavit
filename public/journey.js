const palette={purple:'#653bb2',blue:'#345cb3',pink:'#a03070',green:'#297049',orange:'#a04918',teal:'#197271',gold:'#875b13',plum:'#754475',navy:'#364c77',coral:'#a54944'};
const defaults={mode:'light',accent:'purple',frame:'plain',banner:'space',back:'lilac',card:'round'};
function applyLook(look={}){
 const v={...defaults,...look},body=document.body;
 body.dataset.night='false';
 body.dataset.banner=v.banner;body.dataset.frame=v.frame;body.dataset.card=v.card;body.dataset.back=v.back;
 body.style.setProperty('--accent',palette[v.accent]||palette.purple);
}

function topbar(u){
 document.querySelector('#childbar')?.remove();document.body.dataset.child=String(u?.role==='child');document.body.dataset.role=u?.role||'';applyLook(state.look||{});
 if(!u?.family)return;
 const h=node('div',null,'childbar');h.id='childbar';document.querySelector('header').append(h);
 const adult=u.role==='adult',c=state.children[0],today=dayOf(new Date());
 const quests=adult?[]:state.challenges.filter(q=>!q.done&&!q.disabled&&q.starts<=today&&q.ends>=today);
 KochavitUI.topbar(h,{version:document.querySelector("header > .brand .version").textContent,adult,notices:()=>parentInbox(),unread:(state.notices||[]).filter(n=>!n.read).length,family:state.familyName,menu:adult?sharedMenu:drawer,balance:c?.balance,wallet:()=>go('overview'),
   streak:c?.options.enabled?c.streak.current:undefined,done:!!c?.streak.dates.includes(today),rest:!!c?.protectedDays.includes(today),
   journey:()=>go('streaks'),challenge:quests.length?()=>{const f=show('האתגר המשפחתי');for(const q of quests){challengeCard(f,q);}}:undefined});
}
function drawer(){const f=show('החשבון שלי');const dlg=f.closest('dialog');dlg.classList.add('drawer');dlg.addEventListener('close',()=>dlg.classList.remove('drawer'),{once:true});
 const u=state.user;const head=node('div',null,'drawer-face');head.append(portrait(u.avatar,72),node('b',u.name),stars(state.children[0].balance));f.append(head);
 for(const [id,label,icon] of [['profile','הפרופיל שלי','profile'],['team','אתגרים משפחתיים','challenge'],...((state.boardEnabled||state.weekly?.history.length)?[['board','אלופי השבוע','trophy']]:[]),['history','היסטוריית פעילות','history'],...(state.children[0].medals.length?[['medals','הישגים','medal']]:[]),['streaks','מרכז ההתמדה','flame']])f.append(artButton(icon,label,()=>{dlg.close();go(id);}));
 f.append(artButton('logout','התנתקות',()=>{dlg.close();$('#exit').click();}));
}
function wallet05(p,c){const hero=node('section',null,'wallet voyage');
 const face=node('div',null,'hero-face');face.append(portrait(c.avatar,78));
 const content=node('div');content.append(node('span','הארנק האישי','eyebrow'),node('h1','היי, '+c.name+'!'),stars(c.balance,38));hero.append(face,content);p.append(hero);
 const next=state.tasks.filter(t=>t.available&&t.status==='open');const b=artButton('tasks',next.length?'למשימות שלי · '+next.length:'המשימות שלי',()=>go('tasks'));b.className='primary next-task';p.append(b);
}
function weeklyPreview(p){const w=state.weekly.current,history=state.weekly.history;if(!w&&!history.length)return;const box=node('section',null,'weekly-preview');box.append(art('trophy',60),node('h2','אלופי השבוע'));const mine=w?.members.find(m=>m.id===state.user.id);if(mine)box.append(node('p',mine.metrics.progress.n+' מתוך '+mine.goal+' משימות ליעד האישי'));if(history.length)box.append(node('b','סיכום השבוע האחרון מחכה לך'));box.append(button('למרכז אלופי השבוע',()=>go('board')));p.append(box);}
function collection(p){
 const labels={delivered:'התקבל',pending:'ממתין לאישור',approved:'אושר · בדרך אליי'};
 const items=state.orders.map(order=>{
   const reward=state.rewards.find(r=>r.id===order.reward);
   return {...order,image:reward?.image,icon:itemImages[reward?.icon]||'gift',label:labels[order.status]||names[order.status]||order.status};
 });
 KochavitUI.collection(p,items,()=>go('shop'));
}

function childJourney(p,c){
 const container=node('div');container.style.display='contents';p.append(container);
 const rule=c.options.rule||state.rules;
 KochavitUI.journey(container,{enabled:c.options.enabled,today:dayOf(new Date()),minimum:c.options.minimum,
   current:c.streak.current,longest:c.streak.longest,dates:c.streak.dates,rests:c.protectedDays,
   freeze:c.freeze,pending:state.tasks.some(t=>t.status==='pending'),
   next:milestones(rule).find(m=>m.n>c.streak.current),
   bonus:rule.threshold&&c.streak.current>=rule.threshold?bonusText(rule):''},c.medals);
}
function medalShelf(p,c){KochavitUI.medals(p,c.medals);}
function bonusText(r){return [r.extra?'תוספת '+r.extra+' כוכבים':'',r.multiplier>1?'מכפיל ×'+r.multiplier:'','למשימה זכאית, עד '+(r.cap||0)+' כוכבים נוספים ביום'].filter(Boolean).join(' · ');}
function milestones(r){return [...(r.days?[{n:r.days,kind:'stars',value:r.amount,text:r.amount+' כוכבים'}]:[]),...(r.tiers||[]).map(([n,v])=>({n,kind:'stars',value:v,text:v+' כוכבים'})),...(r.badges||[]).map(n=>({n,kind:'badge',text:'מדליה'})),...(r.threshold?[{n:r.threshold,kind:'boost',text:bonusText(r)}]:[]),...(r.giftDay?[{n:r.giftDay,kind:'gift',text:'פרס מהחנות'}]:[])].sort((a,b)=>a.n-b.n);}
async function save05(path,body){try{await api(path,body);await sync(true);$('dialog').close();toast('נשמר בהצלחה');}catch(e){toast(e.message);}}


function statusDot(enabled){const dot=node('i',null,'status-dot');dot.dataset.on=String(!!enabled);dot.role='img';dot.title=dot.ariaLabel=enabled?'פעיל':'מוסתר';return dot;}
function rewardMoment(prev,fresh){const c=fresh.children[0],before=prev.children[0];if(c.balance!==before.balance&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const b=document.querySelector('.balance-pill b');if(b){const start=performance.now();function step(t){if(!b.isConnected)return;const ratio=Math.min(1,(t-start)/350);b.textContent=Math.round(before.balance+(c.balance-before.balance)*ratio).toLocaleString('he-IL');if(ratio<1)requestAnimationFrame(step);}requestAnimationFrame(step);}}
 if(!c.options.enabled)return;const reached=milestones(c.options.rule||fresh.rules).filter(m=>m.n>before.streak.current&&m.n<=c.streak.current);if(!reached.length)return;
 const m=reached.at(-1),key='kochavit-mile-'+fresh.user.id+'-'+m.n;if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1');
 const card=node('aside',null,'mile-celebration');card.role='status';card.append(art('medal',70),node('strong',m.n+' ימי התמדה!'),node('p',m.text),button('המשך',()=>card.remove()));document.body.append(card);setTimeout(()=>card.remove(),6500);}

function parentInbox(kind){
 const f=show(kind==='reward'?'בקשות למימוש פרסים':'מרכז התראות');
 const list=(state.notices||[]).filter(n=>!kind||n.kind===kind);
 f.append(node('small',list.filter(n=>!n.read).length+' חדשות · '+list.filter(n=>n.kind!=='info').length+' בקשות ממתינות'));
 if(!list.length)f.append(node('p','הכול מעודכן'));
 for(const n of list){const b=button((n.read?'':'חדש · ')+n.name+' · '+n.title+' · '+(n.kind==='task'?'משימה לאישור':n.kind==='info'?'האתגר הושלם':'מימוש פרס'),async()=>{
 try{await api('markViewed',{area:'parent',items:[n.item]});await sync(true);$('dialog').close();if(n.kind==='info'){go('team');document.querySelector('[data-quest-id="'+n.target+'"]')?.closest('details')?.setAttribute('open','');document.querySelector('[data-quest-id="'+n.target+'"]')?.scrollIntoView();return;}go('overview');const row=document.getElementById('review-'+n.kind+'-'+n.target);row?.scrollIntoView({block:'center'});row?.querySelector('button')?.focus({preventScroll:true});}catch(e){toast(e.message);}
 });b.className='notice-card';b.dataset.read=String(n.read);const kindLabel=n.kind==='task'?'משימה ממתינה לאישור':n.kind==='reward'?'בקשת פרס ממתינה לאישור':'מידע · האתגר הושלם';const label=[n.name,kindLabel,n.read?'נקראה':'חדשה'].filter(Boolean).join(' · ');b.replaceChildren(art(n.kind==='task'?'notice-task':n.kind==='reward'?'notice-reward':'notice-info',36),node('b',n.title),node('small',label));f.append(b);}
}
