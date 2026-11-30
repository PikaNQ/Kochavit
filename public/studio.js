let selectedKid=0,kidTab='overview',libraryTab='active',boardSort='progress';
let logFilters={period:'week',type:'all',kid:0,start:'',end:'',hidden:false,limit:50};
const num=v=>Number(v)||0;
function go(id){tab=id;render();window.scrollTo(0,0);}
function tiles(p,items){const group=node('div',null,'tiles');for(const [icon,title,value,fn] of items){const tile=fn?button('',fn):node('div');tile.className='stat-tile';tile.append(art(icon,46),node('small',title),node('strong',String(value)));group.append(tile);}p.append(group);}
function heading(p,title,icon){const h=node('h2',null,'studio-heading');h.append(art(icon,36),node('span',title));p.append(h);}
function tabs(p,items,value,select){const row=node('div',null,'segments');for(const [id,label] of items){const b=button(label,()=>select(id));b.setAttribute('aria-pressed',String(id===value));row.append(b);}p.append(row);}
function meter(value,total){const m=node('progress');m.max=total||1;m.value=Math.min(value,total||1);return m;}
function goalOf(c){return (c.pins||[]).map(x=>state.rewards.find(r=>r.id===x.reward&&r.active&&r.stock)).find(Boolean);}
function goalPanel(p,c,childMode){const r=goalOf(c);const box=node('section',null,'goal-panel');const img=r?.image?node('img'):r?itemArt(r,90):art('pig',90);if(r?.image){img.src=r.image;img.alt='';img.width=img.height=90;}box.append(img);const body=node('div');body.append(node('small','יעד החיסכון'),node('h2',r?r.title:'מה בא לך לחסוך?'));if(r){const pct=Math.min(100,Math.floor(c.balance*100/r.price));body.append(node('b','⭐ '+c.balance+' מתוך '+r.price+' · '+pct+'%'),meter(c.balance,r.price),node('small',c.balance>=r.price?'היעד זמין למימוש':'עוד '+(r.price-c.balance)+' כוכבים ליעד'));}if(childMode){body.append(artButton('shop',r?'לפרס בחנות':'לבחירת יעד',()=>{go('shop');if(r)document.querySelector('[data-reward="'+r.id+'"]')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}));if(r)body.append(button('החלפת יעד',()=>go('shop')));}box.append(body);p.append(box);}
function memberTile(p,c){const b=button('',()=>{selectedKid=c.id;kidTab='overview';go('kid');});b.className='member-tile';const goal=goalOf(c);const today=dayOf(new Date());b.append(portrait(c.avatar,56),node('h3',c.name),stars(c.balance,24),node('small','היום '+c.completionDays.filter(d=>d===today).length+' הושלמו · '+state.tasks.filter(t=>t.child===c.id&&t.status==='pending').length+' בהמתנה'),node('small','🔥 '+(c.options.enabled?c.streak.current:0)+' ימי התמדה'));if(goal)b.append(node('b',goal.title),meter(c.balance,goal.price));p.append(b);}
function parentHome(p){
 const today=dayOf(new Date()),pending=rows=>rows.filter(r=>r.status==='pending').map(r=>({...r,caption:who(r.child)+' · '+r.title}));
 const active=state.challenges.find(c=>!c.disabled&&!c.done&&c.ends>=today);
 KochavitUI.parentHome(p,{week:state.weekIncome,tasks:pending(state.tasks),orders:state.orders.filter(o=>['pending','approved'].includes(o.status)).map(o=>({...o,caption:who(o.child)+' · '+o.title})),
   members:state.children.filter(c=>!c.inactive).map(c=>({...c,today:c.completionDays.filter(d=>d===today).length,
     pending:state.tasks.filter(t=>t.child===c.id&&t.status==='pending').length,streak:c.options.enabled?c.streak.current:0,goal:goalOf(c)})),
   add:childForm,edit:editor,member:id=>{selectedKid=id;kidTab='overview';go('kid');},act,
   challenge:host=>{if(active)challengeCard(host,active);},recent:recentActivity});
}
function graphMini(p,title,values){const box=node('section',null,'mini');box.append(node('h3',title));const bars=node('div',null,'bars'),max=Math.max(1,...values.map(x=>x[1]));for(const [key,v] of values){const b=button('',()=>{caption.textContent=key+' · '+v;});b.style.height=Math.max(2,100*v/max)+'%';b.ariaLabel=key+' · '+v;bars.append(b);}const caption=node('small',values[0][0]+' — '+values.at(-1)[0]);box.append(bars,caption);p.append(box);}
function childCenter(p){
 const c=state.children.find(x=>x.id===selectedKid&&!x.inactive);if(!c){go('overview');return;}
 const stats=summarize(state.ledger.filter(r=>r.child===c.id),c.id);
 KochavitUI.center(p,{name:c.name,tab:kidTab,select:id=>{kidTab=id;render();},
   metrics:[['wallet','יתרה',c.balance],['bonus','הכנסה מצטברת',stats.earned.reduce((n,r)=>n+r.delta,0)],['shop','מומשו',stats.spent],['tasks','משימות שהושלמו',c.completionDays.length]],
   goal:host=>goalPanel(host,c,false),tasks:state.tasks.filter(x=>x.child===c.id&&x.enabled&&x.status!=='done').map(t=>({...t,
     iconUrl:iconFiles[itemImages[t.icon]],open:t.status==='open',label:names[t.status]})),
   edit:id=>editor('task',state.tasks.find(t=>t.id===id)),approve:(b,id)=>act(b,'approve',id,'אושר'),
   progress:host=>{const dates=Array.from({length:14},(_,i)=>new Date(Date.now()-(13-i)*86400000)).map(dayOf);
     graphMini(host,'כוכבים שהורווחו · שבועיים',dates.map(d=>[d,stats.earned.filter(r=>dayOf(bankDate(r))===d).reduce((n,r)=>n+r.delta,0)]));
     graphMini(host,'משימות שהושלמו · שבועיים',dates.map(d=>[d,c.completionDays.filter(v=>v===d).length]));streakView(host,c);},
   manage:host=>{host.append(artButton('tasks','הוספת משימה',()=>editor('task',{child:c.id})),artButton('flame','ניהול התמדה',()=>personalRule(c)),artButton('settings','ניהול חשבון',()=>go('family')));familyControls(host,c);}
 });if(kidTab==='activity')historyPage(p,c.id);
}
function streakView(p,c){if(!c?.options?.enabled){p.append(node('p','ההתמדה כבויה בפרופיל הזה'));return;}
 const box=node('section',null,'streak-panel');box.append(art('flame',84),node('strong',c.streak.current+' ימים'),node('small','שיא אישי · '+c.streak.longest+' ימים'));const days=node('div',null,'calendar-strip');for(let i=6;i>=0;i--){const d=new Date(Date.now()-i*86400000),ok=c.streak.dates.includes(dayOf(d));days.append(node('span',d.toLocaleDateString('he-IL',{weekday:'short'})+' '+(ok?'★':'·'),ok?'lit':''));}box.append(days);const r=c.options.rule||state.rules;
 const next=[...(r.days?[[r.days,r.amount+' ⭐']]:[]),...(r.tiers||[]).map(([n,a])=>[n,a+' ⭐']),...(r.badges||[]).map(n=>[n,'מדליה']),...(r.threshold?[[r.threshold,'בונוס למשימות']]:[]),...(r.giftDay?[[r.giftDay,'פרס התמדה']]:[])].filter(([n])=>n>c.streak.current).sort((a,b)=>a[0]-b[0])[0];if(next)box.append(node('b','בעוד '+(next[0]-c.streak.current)+' ימים · '+next[1]),meter(c.streak.current,next[0]));if(c.medals.length)box.append(node('b','🏅 '+c.medals.map(m=>m.days+' ימים').join(' · ')));p.append(box);}
function personalRule(c){selectedKid=c.id;go('streaks');}
function challengeCard(p,c){const host=node('div');p.append(host);KochavitUI.quest(host,{items:[c],today:dayOf(new Date()),adult:state.user.role==='adult',...questControls([c])});}
function questControls(items){return {viewer:state.user.id,end:id=>form('סיום האתגר ושמירת התרומות',[],'endChallenge',{id}),deposit:id=>form('תרומה מהיתרה לחיסכון המשפחתי',[['amount','כוכבים לתרומה','number',1]],'contributeSaving',{id,request:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')}),remove:id=>form('מחיקת האתגר לצמיתות · '+items.find(c=>c.id===id).title,[],'deleteChallenge',{id}),edit:id=>editQuest(items.find(c=>c.id===id)),pause:id=>form('אישור שינוי מצב האתגר',[],'pauseChallenge',{id})};}
function teamPage(p){
 const items=state.challenges,adult=state.user.role==='adult';
 KochavitUI.team(p,{items,today:dayOf(new Date()),adult,canCreate:adult&&state.children.some(c=>!c.inactive),create:()=>questBuilder(undefined,true),templates:()=>questBuilder(),
   ...questControls(items)});
}
function boardPage(p){const adult=state.user.role==='adult',weekly=state.weekly;
 KochavitUI.board(p,{adult,uid:state.user.id,current:weekly.current,history:weekly.history,manage:()=>{const f=show('ניהול אלופי השבוע'),host=node('div');f.append(host);
 KochavitUI.boardConfig(host,{enabled:state.boardEnabled,kids:state.children.filter(c=>!c.inactive),settings:weekly.settings,save:v=>save05('weeklySettings',v)});}});}
