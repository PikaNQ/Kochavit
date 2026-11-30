const $=s=>document.querySelector(s);
const {api,home}=KochavitUI;let state=home.current,tab='overview',pending=false,reading=false,noticeTimer;
const names={open:'זמינה',pending:'ממתינה לאישור',done:'אושרה',approved:'ממתין לאספקה',delivered:'סופק',cancelled:'בוטל',rejected:'נדחה'};
function node(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function button(label,click){const n=node('button',label);n.type='button';n.dataset.kind=/^(אישור|אשר|סופק|שמירה)/.test(label)?'confirm':/^(מחיק|הסר|השבת|ביטול והחזר)/.test(label)?'caution':'secondary';n.onclick=click;return n;}
function celebrate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(let i=0;i<8;i++){const star=node('span','✦','spark');star.setAttribute('aria-hidden','true');star.style.left=(12+i*10)+'%';star.style.animationDelay=(i%3)*0.08+'s';document.body.append(star);setTimeout(()=>star.remove(),1100);}}
function toast(text){$('#toast').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#toast').textContent='',4500);}
async function sync(force=false){const update=await home.load(force);document.getElementById('connection').textContent='';if(!update)return;const {previous:prev,fresh}=update;
 if(prev.user?.role==='adult'&&prev.user.id===fresh.user?.id){const count=s=>s.tasks.filter(t=>t.status==='pending').length+s.orders.filter(o=>o.status==='pending').length;if(count(fresh)>count(prev))toast('בקשה חדשה מחכה לאישור');}
 if(prev.user?.role==='child'&&prev.user.id===fresh.user?.id&&prev.ledger?.[0]?.id!==fresh.ledger?.[0]?.id&&fresh.ledger?.length){const x=fresh.ledger[0];if(x.delta>0)celebrate();toast((x.delta>0?'✦ נוספו ':'ירדו ')+Math.abs(x.delta)+' כוכבים · '+x.reason);}
 if(fresh.user?.role==='child'&&prev.user?.id===fresh.user.id){const old=prev.children[0],child=fresh.children[0];const pin=fresh.rewards.find(r=>r.id===fresh.pins[0]?.reward&&r.stock&&r.active);if(pin&&old.balance<pin.price&&child.balance>=pin.price)toast('⭐ הגעת ליעד שלך · '+pin.title);else if(child.streak.current>old.streak.current){celebrate();toast('🔥 '+child.streak.current+' ימי התמדה');}}
 if(prev.user?.id===fresh.user?.id&&fresh.user){if(fresh.challenges?.some(c=>c.done&&prev.challenges?.some(old=>old.id===c.id&&!old.done))){celebrate();toast('🏆 האתגר המשפחתי הושלם!');}else if(fresh.user.role==='child'&&fresh.children[0].medals.length>prev.children[0].medals.length){celebrate();toast('🏅 מדליה חדשה!');}}
 state=fresh;if(fresh.user?.role==='child'&&prev.user?.id===fresh.user.id){const mine=c=>c.members.find(m=>m.child===fresh.user.id)?.contribution||0;if(fresh.challenges.some(c=>mine(c)>mine(prev.challenges.find(x=>x.id===c.id)||{members:[]}))){document.body.classList.remove('quest-advanced');requestAnimationFrame(()=>document.body.classList.add('quest-advanced'));setTimeout(()=>document.body.classList.remove('quest-advanced'),1600);}}
 if(prev.user?.id!==fresh.user?.id||prev.user?.family!==fresh.user?.family){stream?.close();if(fresh.user?.family){stream=new EventSource('/api/changes');stream.onopen=stream.onmessage=signal;}}notifyFreeze(prev,fresh);render();if(prev.user?.id===fresh.user?.id&&fresh.user?.role==='child')rewardMoment(prev,fresh);}
let stream,signalTimer;function signal(){clearTimeout(signalTimer);signalTimer=setTimeout(()=>{if(reading||pending)signal();else refresh();},40);}
async function refresh(){if(reading||pending)return;reading=true;try{await sync();}catch(e){$('#connection').textContent=e.message;}finally{reading=false;}}
function show(title){KochavitUI.resetDialog(document.querySelector("dialog"));KochavitUI.clearFields();const f=$('#form');f.classList.remove('routine-form');f.dataset.dirty='';f.oninput=null;f.replaceChildren(node('h2',title));f.onsubmit=e=>e.preventDefault();if(!$('dialog').open)$('dialog').showModal();return f;}
function form(title,fields,action,extra={},after){
 const f=show(title);
 KochavitUI.fields(f,fields,action);
 if(action==='clearCompleted')f.append(node('p','רק הרשימה שלך תתנקה. ההיסטוריה והכוכבים נשמרים.'));
 if(['deleteTask','deleteReward','deleteChallenge'].includes(action))f.append(node('p','אחרי המחיקה לא יהיה אפשר לשחזר את הפריט. היסטוריית הפעילות, הכוכבים והמימושים שכבר נרשמו יישמרו.'));
 if(action==='task'||action==='reward'){
 const filter=node('input');filter.placeholder='חיפוש אייקון לפי קטגוריה';filter.setAttribute('aria-label',filter.placeholder);
 const select=f.elements.icon;filter.oninput=()=>{const query=filter.value.trim();const match=icons.filter(([v,text])=>text.includes(query));select.replaceChildren();for(const [id,label] of match){const o=node('option',label);o.value=id;select.append(o);}if(!match.length&&query.length<=12){const o=node('option',query);o.value=query;select.append(o);}draw();};select.before(filter);
 const preview=node('p',null,'preview');const draw=()=>preview.textContent=(f.elements.icon.value||'⭐')+' '+(f.elements.title.value||'תצוגה מקדימה')+' · '+f.elements.points.value+' ⭐';f.oninput=draw;draw();f.append(preview);
 }
 const submit=node('button',title);const error=node('p');error.setAttribute('role','alert');f.append(submit,error);configureForm(f,action,extra);
 f.onsubmit=async e=>{e.preventDefault();if(pending)return;const b={...extra,...Object.fromEntries(new FormData(f))};for(const k of ['child','stock','points','daily','cap','delta','amount','threshold','daysBonus','extra','every'])if(k in b)b[k]=Number(b[k]);if(f.elements.children?.selectedOptions)b.children=Array.from(f.elements.children.selectedOptions,o=>Number(o.value));if(action==='adjust')b.includeIncome=f.elements.includeIncome?.checked===true;if(action==='kidOptions'||action==='challenge'){for(const k of ['minimum','weeklyGoal','target','prize'])if(k in b)b[k]=Number(b[k]);}if(action==='bonus'){for(const k of ['days','amount','extra','threshold','cap','giftDay','gift'])b[k]=Number(b[k]);}if('active'in b)b.active=b.active==='1';pending=true;submit.disabled=true;
 try{if(action==='register'&&b.secret!==b.confirm)throw Error('הסיסמאות אינן תואמות');let data;try{data=await api(action==='routine'?'task':action,b);}catch(e){if(!['editChallenge','adjust'].includes(action)||!e.message.endsWith('להמשיך?'))throw e;if(action==='adjust')b.available=Number(e.message.match(/\d+/)?.[0]);if(!window.confirm(e.message))return;data=await api(action,{...b,confirm:'yes'});}$('dialog').close();if(data.recovery&&after)after(data);await sync(true);if(after&&!data.recovery)after(data);else if(!after)toast('נשמר בהצלחה');}catch(e){error.textContent=e.message;toast(e.message);}finally{pending=false;submit.disabled=false;}};
}
const avatars=['🦊','🐱','🐼','🐸','🐯'].map(i=>[i,i]);
const categories=[['מטלות בית','🏠','#e4d9ff'],['לימודים','📚','#cfe3ff'],['הרגלים אישיים','🪥','#c9f2ed'],['ספורט ופעילות','🏃','#ffdcc6'],['אחריות','🌱','#d8efd6'],['עזרה למשפחה','🤝','#ffe2af'],['יצירתיות','🎨','#ffdced'],['אחר','⭐','#ede6ff']];
const taskIdeas=[['לסדר את החדר',0,20,'להחזיר את הצעצועים למקום ולסדר את המיטה'],['להכין שיעורי בית',1,25],['לקרוא 20 דקות',1,15],['להשקות עציצים',4,10],['לעזור לפנות שולחן',5,10],['לסדר תיק לבית הספר',1,10],['לצחצח שיניים',2,5]];
const shopIdeas=[['Robux','🎮',100],['פיצה','🍕',60],['בחירת סרט','🎬',30],['צעצוע','🧸',80],['פעילות משפחתית','🎟️',120],['פרס בהפתעה','🎁',50]];
for(const [title,cat,points,desc] of [['למיין את סל הכביסה',0,12,'להפריד צבעוני ולבן'],['לנקות את שולחן הכתיבה',0,10,'לפנות חפצים ולנגב'],['לסדר מדף משחקים',0,15,'להחזיר כל משחק לקופסה'],['לתרגל חשבון',1,15,'לפתור חמישה תרגילים'],['להכין בקבוק מים',4,5,'למלא בקבוק למחר'],['להאכיל את חיית הבית',4,10,'לבדוק מים ואוכל'],['אימון תנועה',3,15,'לבחור פעילות לעשר דקות'],['לצייר סיפור',6,15,'לצייר שלוש תמונות שמספרות סיפור'],['לקרוא בקול',1,12,'להקריא עמוד לאח או להורה'],['לערוך שולחן',5,10,'להניח צלחות וסכו״ם'],['להתארגן לשינה',2,8,'להכין פיג׳מה ומים'],['לתרגל כלי נגינה',6,15,'לבחור קטע ולנגן עשר דקות']])taskIdeas.push([title,cat,points,desc]);
categories.push(['ניקיון','🧹','#bce7ed'],['סידור וארגון','🎒','#d2dafa'],['קריאה','📖','#f6d8b5']);for(const idea of taskIdeas){if(/לנקות|למיין/.test(idea[0]))idea[1]=8;if(/מדף|תיק לבית/.test(idea[0]))idea[1]=9;if(/לקרוא/.test(idea[0]))idea[1]=10;if(!idea[3])idea[3]=({'להכין שיעורי בית':'לבדוק ביומן ולהשלים את התרגילים','לקרוא 20 דקות':'לבחור ספר ולהקדיש זמן לקריאה','להשקות עציצים':'לבדוק את האדמה ולהשקות לפי הצורך','לעזור לפנות שולחן':'להחזיר כלים למטבח ולנגב את השולחן','לסדר תיק לבית הספר':'לבדוק מערכת ולהכין את הציוד למחר','לצחצח שיניים':'לצחצח בבוקר או בערב'})[idea[0]]||idea[0];}
let rewardFilter='active', rewardRequestsOpen=false;
shopIdeas.push(['יציאה לקולנוע','🎟️',75,'בילויים'],['בחירת משחק קופסה','🎲',40,'משחקים וגיימינג'],['טיול אופניים','🚲',45,'פעילויות'],['אפייה משותפת','🍪',30,'אוכל ופינוקים'],['חצי שעת משחק','🎮',25,'זמן מסך']);
function library(kind){const f=show('ספריית תבניות'),q=node('input'),filter=node('select'),list=node('div',null,'presets');if(kind==='task')list.classList.add('task-presets');q.placeholder='חיפוש לפי שם';q.ariaLabel=q.placeholder;filter.ariaLabel='סינון תבניות';
 const builtin=kind==='task'?taskIdeas.map(([title,i,points,description])=>({title,category:categories[i][0],icon:categories[i][1],color:categories[i][2],points,description})):shopIdeas.map(([title,icon,points,category])=>({title,icon,points,category:category||({'Robux':'משחקים וגיימינג','פיצה':'אוכל ופינוקים','בחירת סרט':'זמן מסך','צעצוע':'צעצועים','פעילות משפחתית':'פרסים משפחתיים','פרס בהפתעה':'פרסים בהתאמה אישית'})[title]}));
 const mine=state.presets.filter(x=>x.kind===kind);
 for(const s of ['מומלצות','התבניות שלי',...new Set(builtin.map(x=>x.category).filter(Boolean))])filter.append(node('option',s));
 function draw(){list.replaceChildren();for(const x of (filter.value==='התבניות שלי'?mine:builtin).filter(x=>(['התבניות שלי','מומלצות'].includes(filter.value)||x.category===filter.value)&&x.title.includes(q.value))){{const b=button('',()=>editor(kind,x));b.className='preset-tile';b.append(itemArt(x,50),node('b',x.title),node('small',x.category||'מותאם אישית'),stars(x.points,18));list.append(b);}};if(!list.childElementCount)list.append(node('p','אין תבניות מתאימות'));}q.oninput=filter.onchange=draw;f.append(q,filter,list);draw();}
async function copyCode(code){try{if(navigator.clipboard)await navigator.clipboard.writeText(code.textContent);else{const range=document.createRange();range.selectNodeContents(code);getSelection().removeAllRanges();getSelection().addRange(range);if(!document.execCommand('copy'))throw Error();}toast('הועתק');}catch{toast('אפשר לסמן ולהעתיק את הטקסט');}}
function copyValue(f,value){const code=node('code',value);f.append(code,button('העתקה',()=>copyCode(code)));}
function recovery(data){const f=show('מפתח השחזור שלך 🔑');f.append(node('p','שמור את המפתח במקום פרטי. הוא מוצג פעם אחת ומאפשר לבחור סיסמה חדשה. בלי הסיסמה והמפתח אין דרך לשחזר את החשבון.'));copyValue(f,data.recovery);}
function auth(){const p=$('#page');$('#title').textContent='ברוך הבא לכוכבית';$('#subtitle').textContent='המשפחה שלך';$('#avatar').replaceChildren(node('span',null,'brand-glyph'));const enter=(role,legacy=false)=>form(role==='adult'?'כניסת הורה':'כניסת ילד',[...(legacy?[['family','קוד המשפחה הישן']]:[]),['login','שם משתמש'],['secret',role==='adult'?'סיסמה':'קוד אישי','password']],'login',{role});
 KochavitUI.login(p,{
   enter,
   register:()=>form('יצירת חשבון',[['login','שם משתמש'],['secret','סיסמה · לפחות 10 תווים','password'],['confirm','אימות סיסמה','password']],'register',{},recovery),
   recover:legacy=>form(legacy?'שחזור חשבון':'שחזור סיסמה',[...(legacy?[['family','קוד משפחה ישן']]:[]),['login',legacy?'שם משתמש ישן':'שם משתמש'],['recovery','מפתח שחזור'],['secret','סיסמה חדשה','password']],'recover',{},recovery)
 });}
function childForm(){form('הוספת ילד',[['name','שם הילד'],['avatar','אווטאר',avatars]],'child',{},()=>{celebrate();tab='family';render();toast('הפרופיל נוסף למשפחה');});}
function familyView(p){
 const command=async(op,id,button)=>{
   const c=state.children.find(child=>child.id===id);
   if(op==='invite'){
     try{const data=await api('invite',{id});const f=show('הזמנה עבור '+c.name);f.append(node('p','הקישור אישי, חד־פעמי ותקף ל־15 דקות. שלח אותו לילד דרך הרשת הביתית.'));
       for(const url of (state.links.length?state.links:[location.origin]))copyValue(f,url+'/#join='+data.invite);
     }catch(e){toast(e.message);}return;
   }
   if(op==='revoke')return act(button,op,id,'ההזמנה בוטלה');
   if(op==='add'||op==='subtract')return adjustment(c,op);
   const dialogs={
     setup:['שמירת פרטי כניסה',[['login','שם משתמש','text',c.handle||''],['secret','קוד אישי · 6–12 ספרות','password']]],
     restore:['החזרת '+c.name,[]],purge:['מחיקה לצמיתות',[['confirmName','להקליד את שם הילד לאישור']]],
     permission:['שינוי הרשאת עריכה',[]],resetChild:['קביעת קוד חדש',[['secret','קוד חדש · 6–12 ספרות','password']]],
     editChild:['שמירת פרופיל',[['name','שם','text',c.name],['avatar','אווטאר',avatars,c.avatar]]],
     disconnect:['ניתוק כל המכשירים',[]],disable:['אישור השבתה · '+c.name,[]],remove:['הסרת '+c.name+' מהרשימה ושמירת ההיסטוריה',[]]
   };
   const [title,fields]=dialogs[op];form(title,fields,op,{id});
 };
 KochavitUI.family(p,{childrenList:state.children.map(c=>({...c,portrait:iconFiles[c.avatar]})),links:state.links,add:childForm,command,copy:copyCode});
}
function accountSettings(p){KochavitUI.accountSettings(p,state.user.handle,
 ()=>form('שמירת אזור זמן',[['zone','אזור זמן',[...new Set([state.zone,...Intl.supportedValuesOf('timeZone')])].map(v=>[v,v]),state.zone]],'zone'),
 ()=>form('החלפת סיסמה',[['current','סיסמה נוכחית','password'],['secret','סיסמה חדשה','password']],'change'),
 ()=>form('החלפת מפתח שחזור',[['current','סיסמה נוכחית','password']],'rotate',{},recovery));p.append(button('עריכת הפרופיל שלי',()=>{
 const u=state.user,params={avatar:u.avatar||'🌟',look:{...defaults,...state.look}};
 form('שמירת פרופיל ההורה',[['name','שם תצוגה','text',u.name]],'parentProfile',params);const box=node('div');$('#form button:not([type=button])').before(box);
 personalDesign(box,u,params.look,v=>{params.avatar=v.avatar;params.look=v;},true);}));}
function onboarding(p){KochavitUI.onboarding(p,()=>form('יצירת משפחה',[['familyName','שם המשפחה']],'family',{},()=>{tab='overview';render();celebrate();}));}
function overview(p,a){if(a)parentHome(p);else bankHome(p);}
function configureForm(f,action,params){
 if(action==='kidOptions'){const c=state.children.find(x=>x.id===params.child),panel=node('details');panel.append(node('summary','בחירת משימות מזכות'),node('p','בחירה ריקה כוללת את כל המשימות.'));params.tasks=[...c.eligible];
 for(const t of state.tasks.filter(t=>t.child===c.id)){const l=node('label',t.title),i=node('input');i.type='checkbox';i.checked=params.tasks.includes(t.id);i.onchange=()=>{params.tasks=i.checked?[...params.tasks,t.id]:params.tasks.filter(id=>id!==t.id);};l.prepend(i);panel.append(l);}f.querySelector('button:not([type=button])').before(panel);}

 for(const input of f.querySelectorAll('input[type=password]')){const b=button('הצגה',()=>{input.type=input.type==='password'?'text':'password';b.textContent=input.type==='password'?'הצגה':'הסתרה';});b.className='showpass';input.after(b);}
 if(action==='child'||action==='editChild'){
   const sel=f.elements.avatar,child=state.children?.find(c=>c.id===params.id),panel=node('details'),box=node('div');
   const choose=value=>{if(!Array.from(sel.options).some(o=>o.value===value))sel.add(new Option(value,value));sel.value=value;};
   choose(child?.avatar||sel.value);sel.parentElement.hidden=true;sel.parentElement.after(panel);
   panel.append(node('summary','גלריית אווטארים ועיצוב הפרופיל'),box);
   personalDesign(box,{name:child?.name||'',avatar:sel.value},child?.look||params.look,v=>{params.look=v;choose(v.avatar);},true);
 }
 if(action==='register'){const picker=node('details');picker.append(node('summary','בחירת אווטאר (רשות)'));avatarGallery(picker,'',v=>{params.avatar=v;picker.querySelector('summary').replaceChildren(portrait(v,34),node('span','האווטאר שנבחר'));});f.querySelector('button:not([type=button])').before(picker);const login=f.elements.login,secret=f.elements.secret,confirm=f.elements.confirm;secret.minLength=10;const hint=node('small');login.after(hint);let timer;login.oninput=()=>{clearTimeout(timer);login.setCustomValidity('');const name=login.value.trim();hint.textContent='';if(name)timer=setTimeout(async()=>{try{const r=await api('availability',{login:name});if(name!==login.value.trim())return;hint.textContent=r.available?'✓ השם פנוי':'השם כבר תפוס';login.setCustomValidity(r.available?'':'השם תפוס');}catch{}},350);};const error=node('small');confirm.after(error);secret.oninput=confirm.oninput=()=>{const mismatch=confirm.value&&confirm.value!==secret.value;error.textContent=mismatch?'הסיסמאות אינן תואמות':'';confirm.setCustomValidity(error.textContent);};}
 if(action==='task')setupDays(f);if(!['task','reward'].includes(action))return;if(f.elements.children?.multiple){const select=f.elements.children;select.parentElement.append(button('בחירת כל הילדים',()=>{for(const o of select.options)o.selected=true;select.dispatchEvent(new Event("change",{bubbles:true}));}));}
 const extra=node('details');extra.append(node('summary','אפשרויות נוספות'));for(const label of Array.from(f.querySelectorAll('label'))){if(!['title','points','child','children'].includes(label.querySelector('[name]').name))extra.append(label);}
 const pic=node('label','תמונה מהמכשיר'),upload=node('input');upload.type='file';upload.accept='image/jpeg,image/png,image/webp';pic.append(upload);extra.append(pic);upload.onchange=async()=>{const file=upload.files[0];if(!file)return;const submit=f.querySelector('button:not([type=button])');submit.disabled=true;try{if(file.size>8e6)throw Error('בחר תמונה קטנה מ־8MB');const img=await createImageBitmap(file);const ratio=Math.min(1,180/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();params.image=c.toDataURL('image/jpeg',.72);pic.firstChild.textContent='התמונה מוכנה לשמירה';}catch(e){toast('לא הצלחנו לקרוא את התמונה');}finally{submit.disabled=false;}};if(params.image)extra.append(button('הסרת תמונה',()=>{params.image='';upload.value='';toast('התמונה תוסר בשמירה');}));
 const save=node('label','שמור כתבנית ⭐'),checkbox=node('input');checkbox.type='checkbox';checkbox.name='savePreset';save.prepend(checkbox);f.insertBefore(extra,f.querySelector('button:not([type=button])'));extra.append(save);
}


const groups=['בית','לימודים','טבע','לימודים','אוכל','בריאות והרגלים','ספורט','חיות','משחקים','פרסים','אוכל','פרסים','פרסים','ניקיון'];
const icons=['🧸','📚','🌱','✏️','🍳','🪥','⚽','🐱','🎮','🎁','🍕','🎬','💎','🧹'].map((v,i)=>[v,v+' · '+groups[i]]);
const routinePresets=[
 ['צחצוח שיניים בבוקר','🪥','07:00'],['צחצוח שיניים בערב','🪥','20:00'],['סידור המיטה','🛏️',''],['הכנת תיק לבית הספר','🎒',''],['הכנת שיעורי בית','✏️',''],['סידור החדר','🧹',''],['קריאת ספר','📚',''],['פעילות גופנית','⚽',''],['האכלת חיית מחמד','🐱',''],['מקלחת','🚿',''],['פינוי השולחן','🍽️','']
];
function routineLibrary(){const f=show('תבניות למשימות קבועות'),grid=node('div',null,'routine-library');for(const [title,icon,time] of routinePresets)grid.append(button(icon+' '+title,()=>routineEditor({title,icon,recommendedTime:time})));f.append(grid);}
function routineEditor(t={}){
 const freq=['weekly','selected'].includes(t.scheduleKind)?t.scheduleKind:(t.days&&t.days!=='0123456'?'selected':'daily');
 const children=state.children.filter(c=>!c.inactive).map(c=>[c.id,c.name]);
 const allIcons=Array.from(new Set([t.icon||'📚',...routinePresets.map(r=>r[1]),...icons.map(r=>r[0])])).map(i=>[i,i]);
 form(t.id?'עריכת משימה קבועה':'יצירת משימה קבועה',[
 ['title','שם המשימה','text',t.title],['icon','אייקון',allIcons,t.icon],['points','כוכבים להשלמה','number',t.points??10],
 [t.id?'child':'children','למי המשימה?',children,t.child??children[0]?.[0]],['frequency','מתי חוזרים?', [['daily','כל יום'],['selected','ימים נבחרים'],['weekly','פעם בשבוע']],freq],
 ['days','ימי השבוע','text',t.days||'0123456'],['recommendedTime','שעה מומלצת (רשות)','time',t.recommendedTime],['starts','מתאריך (רשות)','date',t.starts],['ends','עד תאריך (רשות)','date',t.ends],
 ['description','תיאור (רשות)','text',t.description],['daily','השלמות מותרות ביום','number',t.daily??1],['requiresApproval','אישור הורה',[['1','נדרש אישור'],['0','השלמה מיידית']],String(t.requiresApproval??1)]
 ],'routine',{id:t.id,description:t.description||'',color:t.color,category:t.category,image:t.image||'',boostable:t.boostable??1,daily:t.daily??1,every:t.every||1});
 const f=$('#form');f.classList.add('routine-form');f.elements.recommendedTime.required=false;
 const days=f.elements.days,frequency=f.elements.frequency;days.type='hidden';
 const dayButtons=node('div',null,'day-buttons');days.parentElement.append(dayButtons);
 const btns=['א','ב','ג','ד','ה','ו','שבת'].map((d,i)=>{const b=button(d,()=>{const set=new Set(days.value);if(frequency.value==='weekly')days.value=String(i);else{if(set.has(String(i))&&set.size>1)set.delete(String(i));else set.add(String(i));days.value=[...set].sort().join('');}paint();});dayButtons.append(b);return b;});
 function paint(){if(frequency.value==='daily')days.value='0123456';if(frequency.value==='weekly')days.value=days.value[0]||'0';days.parentElement.hidden=frequency.value==='daily';btns.forEach((b,i)=>b.setAttribute('aria-pressed',String(days.value.includes(i))));}
 frequency.onchange=paint;paint();
}
function editor(type,item={}){if(type==='task'&&item.frequency==='daily'&&(!item.id||['daily','selected','weekly',''].includes(item.scheduleKind||'')))return routineEditor(item);const task=type==='task';const fields=[['title','שם','text',item.title],['description','תיאור','text',item.description],['icon','אייקון',[...new Map([...icons,...categories.map(x=>[x[1],x[1]]),...(item.icon?[[item.icon,item.icon]]:[])]).entries()],item.icon],['points',task?'כוכבים להשלמה':'מחיר בכוכבים','number',item.points??item.price??10]];
 if(task)fields.push([item.id?'child':'children','שיוך לילדים',state.children.filter(c=>!c.inactive).map(c=>[c.id,c.name]),item.child??state.children[0]?.id],['frequency','תדירות',[['once','חד־פעמית'],['daily','יומית'],['selected','ימים נבחרים'],['weekly','שבועית'],['temporary','זמנית'],...((item.every>1||item.starts||item.ends)&&!item.scheduleKind?[['legacy','שמירת התזמון הקיים']]:[])],item.scheduleKind||((item.every>1||item.starts||item.ends)?'legacy':item.frequency==='daily'&&item.days&&item.days!=='0123456'?'selected':item.frequency)],['days','ימי חזרה','text',item.days??'0123456'],['boostable','תוספת התמדה למשימה',[['1','זכאית'],['0','ללא תוספת']],String(item.boostable??1)],['starts','תאריך התחלה','date',item.starts],['ends','תאריך סיום','date',item.ends],['every','מרווח בימים','number',item.every||1],['daily','השלמות ביום','number',item.daily??1],['category','קטגוריה',categories.map(([n])=>[n,n]),item.category||'אחר'],['color','צבע הכרטיס','color',item.color??'#ede6ff']);else fields.push(['category','קטגוריה','text',item.category],['color','צבע','color',item.color||'#f5e5ff'],['cap','מימושים לילד · 0 ללא הגבלה','number',item.cap||0],['stock','מלאי','number',item.stock??1],['active','זמינות',[['1','זמין'],['0','מושהה']],String(Number(item.active??1))]);
 form(item.id?'שמירת שינויים':task?'יצירת משימה':'הוספת פרס',fields,type,{...(item.id?{id:item.id}:{}),...(task&&!item.scheduleKind&&(item.every>1||item.starts||item.ends)?{legacySchedule:{frequency:item.frequency,days:item.days,every:item.every,starts:item.starts,ends:item.ends}}:{}),image:item.image||''});const f=$('#form');if(!task)priceAssistant(f);else taskEstimate(f);if(task)f.elements.category.onchange=()=>{const item=categories.find(([n])=>n===f.elements.category.value);if(![...f.elements.icon.options].some(o=>o.value===item[1]))f.elements.icon.add(new Option(item[1],item[1]));f.elements.icon.value=item[1];f.elements.color.value=item[2];};}
async function act(btn,action,id,message){if(pending)return;pending=true;btn.disabled=true;btn.textContent='שולחת…';try{await api(action,{id});await sync(true);if(action==='submit'||action==='deliver')celebrate();toast(message);}catch(e){toast(e.message);render();}finally{pending=false;}}
function action(label,op,id,msg){const b=button(label,()=>act(b,op,id,msg));return b;}
function decorate(row,item){row.style.borderInlineStart='5px solid '+item.color;if(item.image){const img=node('img');img.src=item.image;img.alt='';img.width=52;img.height=52;row.firstChild.replaceWith(img);}}
function card(icon,title,desc,tag){const row=node('article',null,'row');const d=node('div',null,'details');d.append(node('b',title),node('p',desc));row.append(avatars05.includes(icon)?portrait(icon):itemImages[icon]?art(itemImages[icon],48):node('span',icon,'icon'),d,node('b',tag,'points'));$('#page').append(row);return row;}
const who=id=>state.children.find(c=>c.id===id)?.name||'';
const readingAreas=new Set();
function markVisible(uid,area,items){
 const key=uid+':'+area;if(readingAreas.has(key))return;readingAreas.add(key);
 requestAnimationFrame(async()=>{try{if(state.user?.id===uid&&tab===area&&!document.hidden){await api('markViewed',{area,items});signal();}}catch{}finally{readingAreas.delete(key);}});
}
function render(){
 const u=state.user,a=u?.role==='adult',p=$('#page'),nav=$('#nav');KochavitUI.reset();topbar(u);p.replaceChildren();nav.replaceChildren();$('#exit').hidden=!u;$('#title').textContent=u?'שלום, '+u.name:'ברוכים הבאים לכוכבית';$('#avatar').replaceChildren((avatars05.includes(u?.avatar)||a&&parentFaces.includes(u?.avatar))?portrait(u.avatar,78):document.createTextNode(u?.avatar||'🪐'));$('#subtitle').textContent=u?(a?'מרכז ההורים · '+state.familyName:'המרחב האישי שלי'):'משימות ופרסים למשפחה';
 document.body.classList.toggle('welcome',!u||!u.family);document.body.dataset.theme=u?.theme||'Galaxy';if(!u){auth();return;}
 if(!u.family){onboarding(p);return;}
 const menu=a?[['overview','סקירה'],['tasks','משימות'],['shop','פרסים'],['family','משפחה'],['history','היסטוריה'],['settings','הגדרות'],['streaks','התמדה'],['team','אתגרים'],['board','אלופי השבוע']]:[['overview','בית'],['tasks','משימות'],['shop','חנות'],['mine','הפרסים שלי']];
 const symbols={overview:'✦',tasks:'☑',shop:'🎁',family:'⌂',mine:'🎀'}; KochavitUI.navigation(nav,menu.slice(0,4).map(([id,label])=>({id,label,icon:iconRoles[id]||id,symbol:symbols[id],unread:!!state.unseen?.[id]?.length})),tab,id=>{tab=id;render();});
 if(!a&&state.unseen?.[tab]?.length&&!document.hidden)markVisible(u.id,tab,state.unseen[tab].slice(0,500));
 if(!a){const c=state.children[0];if(tab==='streaks'){childJourney(p,c);return;}if(tab==='preferences'){accountHub(p);return;}if(tab==='medals'){medalShelf(p,c);return;}if(tab==='mine'){collection(p);return;}if(tab==='profile'||tab==='account'){accountHub(p);return;}}
 if(tab==='kid'&&a){childCenter(p);return;}if(tab==='history'){historyPage(p);return;}if(tab==='team'){teamPage(p);return;}if(tab==='board'){boardPage(p);return;}if(tab==='streaks'&&a){journeyAdmin(p);return;}
 if(tab==='overview'){overview(p,a);return;}if(tab==='settings'&&a){accountSettings(p);return;}
 if(tab==='profile'&&!a){p.append(button('היסטוריית כוכבים',()=>{tab='history';render();}));if(u.custom)p.append(button('עריכת הפרופיל',()=>form('שמירת פרופיל',[['name','כינוי','text',u.name],['avatar','אווטאר',['🦊','🐼','🐯','🐸','🐱'].map(i=>[i,i]),u.avatar],['theme','רקע',['Galaxy','Ocean','Forest'].map(i=>[i,i]),u.theme]],'profile')));return;}
 if(tab==='family'&&a){familyView(p);return;}
 if(tab==='tasks'){
   const iconUrl=item=>avatars05.includes(item.icon)?iconFiles[item.icon]:iconFiles[itemImages[item.icon]];
   const frequencies={once:'חד־פעמית',daily:'יומית',weekly:'שבועית',interval:'לפי מרווח'};
   const goal=!a&&state.rewards.filter(r=>r.active&&r.stock).sort((x,y)=>x.price-y.price)[0];
   const find=id=>state.tasks.find(t=>t.id===id);
   KochavitUI.tasks(p,{clear:items=>form("ניקוי משימות שהושלמו מהתצוגה שלי",[],"clearCompleted",{items}),adult:a,hasChildren:state.children.length>0,
     tasks:state.tasks.map(t=>({...t,iconUrl:iconUrl(t),caption:[a&&who(t.child),a&&({selected:"ימים נבחרים",temporary:"זמנית",weekly:"שבועית"}[t.scheduleKind]||frequencies[t.frequency]),t.recommendedTime,t.category,t.description,t.enabled?names[t.status]:'מושהית'].filter(Boolean).join(' · ')})),
     goal:goal?{...goal,iconUrl:iconUrl(goal),balance:state.children[0].balance}:undefined,
     create:frequency=>editor('task',{frequency}),templates:()=>library('task'),routineTemplates:routineLibrary,family:()=>go('family'),
     edit:(id,copy)=>editor('task',copy?{...find(id),id:null}:find(id)),
     remove:id=>form("מחיקת המשימה לצמיתות · "+find(id).title,[],"deleteTask",{id}),archive:id=>form('הסתרה '+find(id).title,[],'archive',{id}),act
   });return;
 }
 if(tab==='shop'){
   const reward=id=>state.rewards.find(r=>r.id===id);

   const shopHost=node('div');p.append(shopHost);KochavitUI.shop(shopHost,{remove:id=>form("מחיקת הפרס לצמיתות · "+state.rewards.find(r=>r.id===id).title,[],"deleteReward",{id}),adult:a,rewards:state.rewards.map(r=>({...r,iconUrl:iconFiles[itemImages[r.icon]]})),
     orders:state.orders,pins:state.pins||[],balance:state.children[0]?.balance||0,
     requestsOpen:rewardRequestsOpen,toggleRequests:()=>{rewardRequestsOpen=!rewardRequestsOpen;render();},filter:rewardFilter,select:id=>{rewardFilter=id;render();},create:()=>editor('reward'),
     templates:()=>library('reward'),edit:id=>editor('reward',reward(id)),buy:id=>{
       const r=reward(id);
       form('בקשת '+r.title+' · '+r.price+' כוכבים',[],'buy',{id,request:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')});
     },act,who,labels:names});return;
 }
 if(a){p.append(node('h2','פעילות המשפחה'));const labels={adjust:'תיקון כוכבים',buy:'בקשת פרס',submit:'שליחת משימה',approve:'אישור',reject:'החזרה',accept:'אישור פרס',deliver:'אספקה',cancel:'ביטול',decline:'דחייה','task-create':'יצירת משימה','reward-create':'יצירת פרס','reward-edit':'עריכת פרס','task-edit':'עריכת משימה'};for(const e of state.events)card('✦',e.label,e.actorName+' · '+e.created,labels[e.kind]||e.kind);}p.append(node('h2','היסטוריית כוכבים'));for(const l of state.ledger)card('✦',l.reason,who(l.child)+' · '+new Date(l.created.replace(' ','T')+'Z').toLocaleString('he-IL'),(l.delta>0?'+':'')+l.delta);if(!state.ledger.length)p.append(node('p','כאן יופיעו הכוכבים שנצברו ומימושי הפרסים'));
}
const modal=$('dialog'),formElement=$('#form');
function closePanel(){if(pending)return;if(formElement.dataset.dirty==='yes'&&!window.confirm('לצאת בלי לשמור את השינויים?'))return;modal.close();}
function markEdit(){if(formElement.querySelector('input,select,textarea')||formElement.querySelector('.profile-studio'))formElement.dataset.dirty='yes';}
formElement.addEventListener('input',markEdit);formElement.addEventListener('change',markEdit);
formElement.addEventListener('click',e=>{if(e.target.closest('.profile-studio button, .routine-form button[aria-pressed]'))markEdit();});
modal.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
const outside=e=>{const r=modal.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;};
let beganOutside=false,gesture=null;
modal.addEventListener('pointerdown',e=>{beganOutside=e.target===modal&&outside(e);});
modal.addEventListener('click',e=>{if(beganOutside&&e.target===modal&&outside(e)&&!formElement.querySelector('input,select,textarea'))closePanel();beganOutside=false;});
modal.addEventListener('touchstart',e=>{gesture=(modal.classList.contains('drawer')||(!formElement.querySelector('input,textarea,select')&&e.target.closest('#close,h2')&&modal.scrollTop===0))&&e.touches.length===1?{drawer:modal.classList.contains('drawer'),x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
let drawerTimer;
function moveDrawer(distance){modal.style.transform='translateX('+distance+'px)';modal.style.setProperty('--shade',String(.48*(1-Math.min(1,distance/modal.offsetWidth))));}
function resetSwipe(){clearTimeout(drawerTimer);modal.style.removeProperty('transform');modal.style.removeProperty('--shade');modal.removeAttribute('data-swiping');gesture=null;}
modal.addEventListener('close',resetSwipe);
modal.addEventListener('touchmove',e=>{
 if(!gesture?.drawer)return;
 const dx=e.touches[0].clientX-gesture.x,dy=e.touches[0].clientY-gesture.y;
 if(!gesture.drag){if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;if(dx<0||dx<Math.abs(dy)*1.3||e.touches.length!==1){gesture=null;return;}gesture.drag=true;modal.dataset.swiping='true';}
 if(e.cancelable)e.preventDefault();moveDrawer(Math.max(0,dx));
},{passive:false});
function settleSwipe(finish){modal.dataset.swiping='settling';moveDrawer(finish?modal.offsetWidth:0);clearTimeout(drawerTimer);drawerTimer=setTimeout(()=>{if(finish&&modal.open)closePanel();resetSwipe();},matchMedia('(prefers-reduced-motion:reduce)').matches?0:165);}
modal.addEventListener('touchcancel',()=>{if(gesture?.drag)settleSwipe(false);gesture=null;});
modal.addEventListener('touchend',e=>{
 if(!gesture)return;const dx=e.changedTouches[0].clientX-gesture.x,dy=e.changedTouches[0].clientY-gesture.y;
 if(gesture.drawer){if(gesture.drag||dx>75&&Math.abs(dy)<35)settleSwipe(dx>Math.min(90,modal.offsetWidth*.3));}
 else if(dy>80&&Math.abs(dx)<35)closePanel();gesture=null;
});
$('#close').onclick=closePanel;$('#exit').onclick=async()=>{try{await api('logout',{});tab='overview';await sync(true);}catch(e){toast(e.message);}};
if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('/sw.js').catch(()=>{});
refresh();setInterval(()=>{if(!document.hidden)refresh();},5000);window.addEventListener('focus',refresh);matchMedia('(max-width:650px)').addEventListener('change',()=>{if(state.user)render();});window.addEventListener('online',refresh);

const invite=new URLSearchParams(location.hash.slice(1)).get('join');if(invite){history.replaceState(null,'','/');joinScreen(invite);}
