const questPatterns=[
 ['כולם יחד מסיימים 20 משימות','tasks',20,0,7],
 ['חמש משימות לכל ילד','tasks',5,5,7],
 ['אוספים 300 כוכבים','stars',300,0,7],
 ['שבעה ימים של התמדה','days',7,7,7],
 ['מסדרים חדר','filtered',5,5,14,'חדר'],
 ['אתגר בוקר טוב','filtered',5,0,7,'בוקר'],
 ['שבוע עזרה בבית','filtered',10,0,7,'בית'],
 ['חיסכון משפחתי','saving',100,0,14],
 ['אתגר סופ״ש','tasks',6,0,3]
];
function questBuilder(existing,blank=false){
 const kids=state.children.filter(c=>!c.inactive),today=dayOf(new Date());
 const plus=days=>new Date(Date.parse(today+'T12:00Z')+days*86400000).toISOString().slice(0,10);
 const key=()=>Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
 const d={title:'',description:'',children:kids.map(k=>k.id),kind:'tasks',target:20,minimum:0,prize:5,experience:'',starts:today,ends:plus(6),...existing,options:{goals:{...existing?.options?.goals},filter:existing?.options?.filter||'',stages:(existing?.options?.stages||[]).map(s=>({...s}))}};
 if(existing)d.children=existing.members.filter(m=>!m.withdrawn).map(m=>m.child);
 let step=existing||blank?1:0,saving=false;
 const f=show(existing?'עריכת האתגר':'יצירת מסע משפחתי'),head=node('p'),body=node('div',null,'quest-fields'),nav=node('div',null,'quest-actions'),error=node('p');error.setAttribute('role','alert');f.append(head,body,error,nav);
 function input(parent,object,name,label,type='text',attrs={}){
 const l=node('label',label),i=node('input');i.name=name;i.type=type;i.value=object[name]??'';Object.assign(i,attrs);i.oninput=()=>object[name]=type==='number'?Number(i.value):i.value;l.append(i);parent.append(l);return i;}
 function choose(pattern){if(pattern){const [name,kind,n,min,days,filter]=pattern;
 Object.assign(d,{title:name,kind,minimum:min,target:min?min*d.children.length:n,starts:today,ends:plus(days-1)});
 d.options={goals:{},filter:filter||'',stages:[{key:key(),title:'חצי הדרך',at:Math.max(1,Math.floor(d.target/2)),bonus:0}]};}step=1;draw();}
 function draw(){KochavitUI.resetDialog(body);body.replaceChildren();nav.replaceChildren();error.textContent='';head.textContent=['בחירת תבנית','שם ומשתתפים','יעד ותאריכים','תחנות ופרסים','תצוגה מקדימה'][step]+' · '+(step+1)+'/5';
 if(step===0){body.append(button('התחלה מאפס',()=>choose()));for(const p of questPatterns)body.append(button(p[0],()=>choose(p)));return;}
 if(step===1){input(body,d,'title','שם האתגר','text',{required:true,maxLength:100});input(body,d,'description','תיאור קצר');
 for(const k of kids){const l=node('label',k.name),i=node('input');i.type='checkbox';i.checked=d.children.includes(k.id);i.onchange=()=>{d.children=i.checked?[...d.children,k.id]:d.children.filter(id=>id!==k.id)};l.prepend(i);body.append(l);}}
 if(step===2){const l=node('label','איך מתקדמים?'),select=node('select');for(const [v,t] of [['tasks','משימות מאושרות'],['stars','כוכבים ממשימות'],['days','שיא ימים רצופים עם משימה מאושרת'],['filtered','משימות לפי שם או קטגוריה'],['saving','הפקדת כוכבים מהארנק']]){const o=node('option',t);o.value=v;select.append(o)}select.value=d.kind;select.disabled=!!existing?.members.some(m=>m.contribution);select.onchange=()=>{d.kind=select.value;draw()};l.append(select);body.append(l);if(d.kind==='filtered')input(body,d.options,'filter','שם משימה או קטגוריה','text',{required:true});
 input(body,d,'target','יעד משפחתי','number',{min:1,max:100000,required:true});input(body,d,'minimum','יעד לכל משתתף · 0 ליעד משותף בלבד','number',{min:0,max:100000});
 const custom=node('details');custom.append(node('summary','יעד שונה לכל ילד'));for(const kid of kids.filter(k=>d.children.includes(k.id)))input(custom,d.options.goals,kid.id,kid.name+' · 0 לשימוש ביעד המשותף','number',{min:0,max:100000});body.append(custom);
 input(body,d,'starts','מתחילים','date',{required:true});input(body,d,'ends','מסיימים','date',{min:d.starts,required:true});}
 if(step===3){input(body,d,'prize','פרס סופי בכוכבים לכל משתתף','number',{min:0,max:100000});input(body,d,'experience','או חוויה משפחתית');for(const s of d.options.stages){const group=node('fieldset');group.append(node('legend','תחנת דרך'));input(group,s,'title','שם התחנה','text',{required:true});input(group,s,'at','פותחים בהגעה ל','number',{min:1,max:d.target-1,required:true});input(group,s,'bonus','בונוס כוכבים לכל משתתף','number',{min:0,max:100000});group.append(button('הסרת תחנה',()=>{d.options.stages=d.options.stages.filter(x=>x!==s);draw()}));body.append(group);}
 if(d.options.stages.length<12)body.append(button('הוספת תחנה',()=>{d.options.stages.push({key:key(),title:'תחנה חדשה',at:Math.max(1,Math.floor(d.target/2)),bonus:0});draw()}));}
 if(step===4){const host=node('div');body.append(host);KochavitUI.quest(host,{preview:true,today,adult:false,items:[{...d,id:existing?.id||0,unlocked:existing?.unlocked||[],members:kids.filter(k=>d.children.includes(k.id)).map(k=>({...k,child:k.id,contribution:existing?.members.find(m=>m.child===k.id)?.contribution||0}))}]});}
 if(step>0)nav.append(button('חזרה',()=>{step--;draw()}));
 nav.append(button(step===4?'שמירת האתגר':'המשך',next));}
 async function next(){if(saving||!f.reportValidity())return;
 if(step===1&&!d.children.length){error.textContent='בחר לפחות משתתף אחד';return}
 if(step===2&&d.starts>d.ends){error.textContent='תאריך הסיום קודם להתחלה';return}
 if(step===3&&new Set(d.options.stages.map(s=>s.at)).size!==d.options.stages.length){error.textContent='יש לבחור יעד שונה לכל תחנה';return}
 if(step<4){step++;draw();return}
 saving=true;try{const op=existing?'editChallenge':'challenge';try{await api(op,d)}catch(e){if(!existing||!e.message.endsWith('להמשיך?'))throw e;if(!confirm(e.message))return;await api(op,{...d,confirm:'yes'})}
 $('dialog').close();await sync(true);toast('האתגר נשמר');}catch(e){error.textContent=e.message}finally{saving=false}}
 f.onsubmit=e=>{e.preventDefault();next()};draw();
}