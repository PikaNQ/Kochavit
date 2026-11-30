function chooser(label,options,value,change){const l=node('label',label,'filter-field'),s=node('select');s.ariaLabel=label;for(const [id,text] of options)s.add(new Option(text,id));s.value=value;s.onchange=()=>change(s.value);l.append(s);return l;}
function historyPage(p,fixed){
 const f=logFilters,adult=state.user.role==='adult';
 const entries=activityItems();
 const today=dayOf(new Date()),day=dayNumber(today),start=day-new Date(today+'T12:00Z').getUTCDay();const child=fixed||(adult?f.kid:0);
 const items=entries.filter(r=>{const d=dayOf(bankDate({created:r.date})),n=dayNumber(d);return (!child||r.child===child)&&(!adult||state.hidden.includes(r.item)===f.hidden)&&(f.type==='all'||f.type===r.type||f.type==='income'&&r.delta>0||f.type==='expense'&&r.delta<0)&&({today:n===day,yesterday:n===day-1,week:n>=start,month:d.slice(0,7)===today.slice(0,7),custom:(!f.start||d>=f.start)&&(!f.end||d<=f.end),all:true})[f.period];}).sort((a,b)=>b.date.localeCompare(a.date));
 const target=node('div');target.style.display='contents';p.append(target);
 const visible=items.slice(0,f.limit).map(r=>{
   const date=bankDate({created:r.date});
   return {...r,summary:[adult?(who(r.child)||r.actor):'',date.toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit',timeZone:state.zone})].filter(Boolean).join(' · '),
     detail:[who(r.child),r.actor,date.toLocaleString('he-IL')].filter(Boolean).join(' · ')};
 });
 KochavitUI.historyPage(target,{filters:f,adult,fixed:!!fixed,childrenList:state.children,items:visible,more:items.length>f.limit,
   set:(k,v)=>{f[k]=v;f.limit=50;render();},load:()=>{f.limit+=50;render();},
   visibility:id=>form(id?'אישור':'אישור שינוי התצוגה',[],'hideActivity',{items:id?[id]:items.slice(0,Math.min(1000,f.limit)).map(r=>r.item),restore:f.hidden})});
}
function taskEstimate(f){const d=node('details');d.append(node('summary','עזרה בבחירת תגמול'));f.elements.points.parentNode.after(d);let age=8,minutes=10,effort=1,complexity=1;const output=node('strong');const value=()=>Math.max(1,Math.round(minutes/3*effort*complexity*(age<9?1.2:1)));const update=()=>output.textContent='⭐ '+value();for(const [title,val,max,set] of [['גיל',age,18,v=>age=v],['דקות',minutes,120,v=>minutes=v],['מאמץ',effort,3,v=>effort=v],['מורכבות',complexity,3,v=>complexity=v]]){const l=node('label',title),i=node('input');i.type='range';i.min=1;i.max=max;i.value=val;l.append(i);d.append(l);i.oninput=()=>{set(Number(i.value));l.firstChild.textContent=title+' · '+i.value;update();};}update();d.append(output,button('השתמש בהמלצה',()=>{f.elements.points.value=value();f.elements.points.dispatchEvent(new Event('input',{bubbles:true}));d.open=false;}));}
function priceAssistant(f){const d=node('details',null,'smart-price');d.append(node('summary','הפעל כלכלה חכמה'));f.elements.points.parentNode.after(d);const kids=state.children.filter(c=>!c.inactive);if(!kids.length){d.append(node('p','הוסף ילד לחישוב מחיר'));return;}
 const chosen=new Set([kids[0].id]);const group=node('div',null,'swatches');d.append(group);const rates=new Map(kids.map(k=>{const rows=summarize(state.ledger.filter(x=>x.child===k.id)).earned.filter(r=>Date.now()-bankDate(r)<14*86400000);return [k.id,rows.length>=3?Math.max(1,Math.round(rows.reduce((v,r)=>v+r.delta,0)/14)):null];}));
 const box=node('div',null,'calculator'),result=node('strong'),source=node('p'),times=node('small');d.append(box);const inputs=[];for(const [title,max,val] of [['הכנסה יומית',300,20],['ימי חיסכון',120,7],['אחוז לחיסכון',100,100]]){const l=node('label'),b=node('b'),i=node('input');i.type='range';i.min=1;i.max=max;i.value=val;i.ariaLabel=title;l.append(b,i);box.append(l);i.oninput=()=>paint();inputs.push({i,b,title});}
 function paint(){for(const {i,b,title} of inputs)b.textContent=title+' · '+i.value;const [rate,days,percent]=inputs.map(x=>Number(x.i.value));const price=Math.max(1,Math.round(rate*days*percent/100));result.textContent='⭐ '+price;times.textContent=kids.filter(k=>chosen.has(k.id)).map(k=>k.name+' · '+Math.ceil(price/((rates.get(k.id)||rate)*percent/100))+' ימים').join(' | ');return price;}
 function reset(){const vals=Array.from(chosen,id=>rates.get(id)).filter(Boolean);inputs[0].i.value=vals.length?Math.round(vals.reduce((a,b)=>a+b)/vals.length):20;source.textContent=vals.length?'מבוסס על הכנסות ב־14 הימים האחרונים. אפשר לשנות את ההערכה.':'אין מספיק פעילות. ההכנסה היומית היא הערכה שתוכל לשנות.';paint();}
 for(const c of kids){const b=button(c.name,()=>{if(chosen.has(c.id)){if(chosen.size===1)return;chosen.delete(c.id);}else chosen.add(c.id);b.setAttribute('aria-pressed',chosen.has(c.id));reset();});b.setAttribute('aria-pressed',chosen.has(c.id));group.append(b);}box.append(source,result,times,button('השתמש במחיר המומלץ',()=>{f.elements.points.value=paint();f.elements.points.dispatchEvent(new Event('input',{bubbles:true}));d.open=false;}));reset();}
function recent05(p){const rows=activityItems().filter(x=>!state.hidden.includes(x.item)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);for(const x of rows){const r=node('div',null,'recent-line');const icon=({task:'tasks',reward:'gift',adjust:'wallet',bonus:'flame'})[x.type];r.append(art(icon,36),node('b',[who(x.child)||x.actor,x.title].filter(Boolean).join(' · ')),node('small',bankDate({created:x.date}).toLocaleString('he-IL',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})));if(x.delta!=null)r.append(stars((x.delta>0?'+':'')+x.delta,18));p.append(r);}if(!rows.length)p.append(node('p','כאן תופיע הפעילות המשפחתית'));p.append(button('לכל הפעילות',()=>go('history')));}
function setupDays(f){
 const {days,frequency,starts,ends,every,daily}=f.elements,group=node('div',null,'day-buttons');
 days.type='hidden';days.parentElement.append(group);
 const buttons=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'].map((day,i)=>{
   const btn=button(day,()=>{const value=String(i),set=new Set(days.value);if(frequency.value==='weekly')days.value=value;
     else {if(set.has(value)&&set.size>1)set.delete(value);else set.add(value);days.value=[...set].sort().join('');}paint();});
   group.append(btn);return btn;
 });
 function paint(){const k=frequency.value;
   if(k==='weekly')days.value=days.value[0]||'0';
   for(const [input,show] of [[days,['weekly','selected'].includes(k)],[starts,k==='temporary'],[ends,k==='temporary'],[every,false],[daily,k!=='once']]){
     input.parentElement.hidden=!show;input.disabled=!show;
   }
   starts.required=ends.required=k==='temporary';buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(days.value.includes(i))));
 }
 frequency.addEventListener('change',paint);paint();
}


function activityItems(){
 const labels={submit:'השלמת משימה',approve:'אישור משימה',reject:'החזרת משימה',accept:'אישור פרס',buy:'בקשת פרס',deliver:'אספקה',decline:'דחייה',cancel:'ביטול פרס',adjust:'תיקון יתרה','task-create':'יצירת משימה','task-edit':'עריכת משימה','reward-create':'יצירת פרס','reward-edit':'עריכת פרס'};
 const entries=state.ledger.map(r=>({item:'l'+r.id,child:r.child,date:r.created,title:r.reason+(r.category==='manual'?(r.isIncome?' · נכלל בהכנסה':' · יתרה בלבד'):r.category==='correction'?(r.reverses?' · ביטול עסקה קודמת':' · יתרה בלבד'):''),delta:r.delta,type:({bonus:'bonus',manual:'adjust',correction:'adjust',repair:'adjust',purchase:'reward',refund:'reward',saving:'adjust',task:'task'})[r.category]||'adjust'}));
 for(const e of state.events||[]){const t=state.tasks.find(t=>t.id===e.object),o=state.orders.find(o=>o.id===e.object);entries.push({item:'e'+e.id,date:e.created,title:(labels[e.kind]||e.kind)+' · '+e.label,type:e.kind==='adjust'?'adjust':/task|approve|reject|submit/.test(e.kind)?'task':'reward',child:e.childId||((e.kind==='approve'||e.kind==='reject'||e.kind==='submit')?t?.child:['accept','deliver','decline','cancel'].includes(e.kind)?o?.child:e.kind==='adjust'?e.object:null),actor:e.actorName});}
 return entries;}
