const bankZone=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'});
const dayOf=x=>state.zone&&state.zone!=='Asia/Jerusalem'?new Intl.DateTimeFormat('sv-SE',{timeZone:state.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(x):bankZone.format(x);
const dayNumber=s=>Math.round(Date.parse(s+'T12:00:00Z')/86400000-.5);
let bankRange='week';
function bankDate(row){return new Date(row.created.replace(' ','T')+'Z');}
function summarize(rows,child){
 const earned=rows.filter(r=>r.isIncome&&r.net>0).map(r=>({...r,delta:r.net}));
 const totals=child?state.income.children[child]:state.income.family;
 const spent=-rows.filter(r=>['purchase','refund'].includes(r.category)).reduce((sum,r)=>sum+r.delta,0);
 return {today:0,week:0,month:0,...totals,earned,spent};
}
function entries(p,rows){for(const r of rows){const d=node('details',null,'entry'),s=node('summary');s.append(node('span',r.delta>0?'✦':'🎁'),node('b',r.reason),node('strong',(r.delta>0?'+':'')+r.delta));d.append(s,node('small',bankDate(r).toLocaleString('he-IL')+' · פעולה '+r.id));p.append(d);}}
function bankHome(p){
 const child=state.children[0],stats=summarize(state.ledger);
 const today=dayOf(new Date()),now=dayNumber(today);
 const dates=stats.earned.map(r=>dayNumber(dayOf(bankDate(r))));
 const start={day:now,week:now-new Date(now*86400000).getUTCDay(),month:dayNumber(today.slice(0,7)+'-01'),year:dayNumber(today.slice(0,4)+'-01-01'),all:dates.reduce((a,n)=>Math.min(a,n),now)}[bankRange];
 const span=now-start+1;
 const count={day:24,week:7,month:new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7),0)).getUTCDate(),year:12,all:Math.min(24,span)}[bankRange];
 const bins=Array(count).fill(0);
 const hours=new Intl.DateTimeFormat('en-GB',{timeZone:state.zone||'Asia/Jerusalem',hour:'2-digit',hourCycle:'h23'});
 stats.earned.forEach((r,i)=>{const n=dates[i];if(n<start||n>now)return;
 const index=bankRange==='day'?Number(hours.format(bankDate(r)))%24:bankRange==='year'?new Date(n*86400000).getUTCMonth():bankRange==='all'?Math.floor((n-start)*count/span):n-start;
 bins[index]+=r.delta;});
 const fmt=n=>new Date(n*86400000).toLocaleDateString('he-IL',{timeZone:'UTC'});
 const chart=bins.map((value,i)=>{
 let tick=fmt(start+i);
 if(bankRange==='day')tick=String(i).padStart(2,'0')+':00';
 if(bankRange==='year')tick=(i+1)+'/'+today.slice(0,4);
 if(bankRange==='all'){const first=start+Math.ceil(i*span/count),last=start+Math.ceil((i+1)*span/count)-1;tick=fmt(first)+(last>first?' – '+fmt(last):'');}
 return {value,label:tick+' · '+value+' ⭐'};});
 KochavitUI.childHome(p,{challenge:host=>{const today=dayOf(new Date()),active=state.challenges.filter(c=>!c.done&&!c.disabled&&c.starts<=today&&c.ends>=today);if(active.length){const shortcut=artButton('challenge','האתגר המשפחתי',()=>{const f=show('האתגר המשפחתי');active.forEach(q=>challengeCard(f,q));});shortcut.classList.add('challenge-shortcut');host.append(shortcut);active.forEach(q=>challengeCard(host,q));}else if(state.challenges[0]?.done)challengeCard(host,state.challenges[0]);},wallet:host=>flowWallet(host,child,stats),goal:host=>goalPanel(host,child,true),recent:recentActivity,weekly:weeklyPreview,
   count:state.tasks.filter(t=>t.available&&t.status==='open').length,tasks:()=>go('tasks'),
   metrics:[['הרווחתי היום',stats.today],['השבוע',stats.week],['החודש',stats.month],['מימשתי בחנות',stats.spent]],
   range:bankRange,select:v=>{bankRange=v;render();},bins:chart,
   summary:new Date(start*86400000).toLocaleDateString('he-IL',{timeZone:'UTC'})+' – '+fmt(now)+' · סה״כ '+bins.reduce((a,b)=>a+b,0)+' ⭐'});
}
function adjustment(c,dir){form(dir==='add'?'אישור הוספה':'אישור הפחתה',[['amount','מספר כוכבים','number',1],['reason','סיבה (רשות)']],'adjust',{id:c.id,direction:dir,available:c.balance,request:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')});const f=$('#form');f.elements.reason.required=false;
 {const label=node('label', 'לכלול את הכוכבים בהכנסות ובסטטיסטיקות של הילד');const box=node('input');box.type='checkbox';box.name='includeIncome';label.prepend(box);if(dir==='subtract')label.append(node('small','ההפחתה תקוזז מההכנסות האחרונות לפי תאריך הרישום שלהן.'));f.querySelector('button[type=submit],button:not([type])')?.before(label);}
 const preview=node('p');const draw=()=>preview.textContent='יתרה אחרי התיקון: '+Math.max(0,c.balance+(dir==='add'?1:-1)*Number(f.elements.amount.value))+' ⭐';f.elements.amount.oninput=draw;draw();f.append(preview);}
async function joinScreen(invite){try{const c=await api('inviteInfo',{invite});form(c.configured?'כניסה של '+c.name:'הפעלת הפרופיל של '+c.name,[['secret',c.configured?'הקוד האישי הקיים':'בחר קוד אישי · 6–12 ספרות','password']],'join',{invite},()=>{toast('נכנסת לפרופיל שלך');if(!c.configured){const f=show('הפרופיל שלך מוכן');f.append(node('p','בכניסה הבאה השתמש בשם הזה ובקוד שבחרת.'));copyValue(f,state.user.handle);}});}catch(e){toast(e.message);}}
function familyControls(d,c){if(c.handle)d.append(button('איפוס קוד גישה',()=>form('קביעת קוד חדש',[['secret','קוד חדש · 6–12 ספרות','password']],'resetChild',{id:c.id})));d.append(button('➕ הוסף כוכבים',()=>adjustment(c,'add')),button('➖ הורד כוכבים',()=>adjustment(c,'subtract')),button('עריכת פרופיל',()=>form('שמירת פרופיל',[['name','שם','text',c.name],['avatar','אווטאר',avatars,c.avatar]],'editChild',{id:c.id})),button('ניתוק מכשירים',()=>form('ניתוק כל המכשירים',[],'disconnect',{id:c.id})),button('השבתת חשבון',()=>form('אישור השבתה · '+c.name,[],'disable',{id:c.id})),button('הסרה מהמשפחה',()=>form('הסרת '+c.name+' מהרשימה ושמירת ההיסטוריה',[],'remove',{id:c.id})));}
