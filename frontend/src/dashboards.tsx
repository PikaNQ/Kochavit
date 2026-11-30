import {CreationButton} from './components';
import {useState} from 'react';
import {Button} from './components';
export type Widget=(host:HTMLElement)=>void;
// Some widgets are also used in dialogs. They own only the children of this host.
export function WidgetHost({draw}:{draw:Widget}) {
  return <div style={{display:'contents'}} ref={host=>{if(host){draw(host);return ()=>host.replaceChildren();}}}/>;
}
const img=(name:string,size:number)=><img className="brand-art" src={'/icons/'+name+'.png'} width={size} height={size} alt="" draggable={false}/>;
const amount=(n:number,size:number)=><span className="star-amount" aria-label={n+' כוכבים'}>{img('star',size)}<b dir="ltr">{n.toLocaleString('he-IL')}</b></span>;
export interface ParentProps {
  week:number; tasks:{id:number;caption:string;points:number}[];orders:{id:number;caption:string;status:string}[];
  members:{id:number;name:string;balance:number;avatar:string;today:number;pending:number;streak:number;goal?:{title:string;price:number}}[];
  add:()=>void;edit:(kind:string)=>void;member:(id:number)=>void;
  act:(b:HTMLButtonElement,op:string,id:number,message:string)=>void;challenge:Widget;recent:Widget;
}
export function ParentHome(p:ParentProps) {
  if(!p.members.length)return <Button onClick={p.add}>{img('children',25)}הוספת ילד ראשון</Button>;
  const inbox=()=>document.querySelector('#inbox')?.scrollIntoView();
  return <><div className="tiles parent-stats">{[[p.tasks.length,'משימות לאישור','tasks'],[p.orders.length,'בקשות לפרסים','gift']].map(([v,t,i])=>
    <Button className="stat-tile" key={i} onClick={inbox}>{img(String(i),46)}<strong>{v}</strong><small>{t}</small></Button>)}
    <div className="stat-tile" title="משימות, בונוסים ותוספות שסומנו כהכנסה">{img('wallet',46)}<strong dir="ltr" className="weekly-total">{p.week.toLocaleString('he-IL')}</strong><small>כוכבים השבוע</small></div></div>
    <h2 className="studio-heading">{img('children',36)}<span>הילדים שלי</span></h2><div className="member-grid">{p.members.map(c=>
      <Button key={c.id} className="member-tile" onClick={()=>p.member(c.id)}>{/^av[1-5]-\d+$/.test(c.avatar)?img(c.avatar,56):<span className="emoji-face">{c.avatar||'🦊'}</span>}
        <h3>{c.name}</h3>{amount(c.balance,24)}<small>היום {c.today} הושלמו · {c.pending} בהמתנה</small><small>🔥 {c.streak} ימי התמדה</small>
        {c.goal&&<><b>{c.goal.title}</b><progress max={c.goal.price||1} value={Math.min(c.balance,c.goal.price)}/></>}</Button>)}</div>
    <section className="inbox" id="inbox"><h2 className="studio-heading">{img('bell',36)}<span>מחכים לטיפול</span></h2>
      {p.tasks.map(t=><div id={"review-task-"+t.id} key={t.id} className="review-line"><b>{t.caption}</b>{amount(t.points,18)}<Button kind="confirm"
        onClick={e=>p.act(e.currentTarget,'approve',t.id,'הכוכבים נוספו')}>אישור</Button><Button onClick={e=>p.act(e.currentTarget,'reject',t.id,'המשימה הוחזרה')}>החזרה</Button></div>)}
      {p.orders.filter(o=>o.status==='pending').map(o=><div id={"review-reward-"+o.id} key={o.id} className="review-line"><b>{o.caption}</b><Button kind="confirm" onClick={e=>p.act(e.currentTarget,'accept',o.id,'הפרס אושר')}>אישור וחיוב</Button></div>)}
      {p.orders.some(o=>o.status==='approved')&&<h3>ממתינים למסירה</h3>}
      {p.orders.filter(o=>o.status==='approved').map(o=><div className="review-line" key={o.id}><b>{o.caption}</b><Button onClick={e=>p.act(e.currentTarget,'deliver',o.id,'המסירה נרשמה')}>סופק</Button></div>)}
      {!p.tasks.length&&!p.orders.length&&<p>הכול מעודכן</p>}</section>
    <div className="quick"><CreationButton onClick={()=>p.edit('task')}>משימה חדשה</CreationButton>
      <CreationButton onClick={()=>p.edit('reward')}>פרס חדש</CreationButton><Button onClick={p.add}>{img('add',25)}הוספת ילד</Button></div>
    <WidgetHost draw={p.challenge}/><WidgetHost draw={p.recent}/></>;
}
export interface ChildProps {
  wallet:Widget;challenge:Widget;goal:Widget;recent:Widget;weekly:Widget;count:number;tasks:()=>void;metrics:[string,number][];
  range:string;select:(v:string)=>void;bins:{value:number;label:string}[];summary:string;
}
export function ChildHome(p:ChildProps) {
  const [detail,setDetail]=useState('לחץ על עמודה לפרטים');
  const max=Math.max(1,...p.bins.map(b=>b.value));
  return <><WidgetHost draw={p.wallet}/><WidgetHost draw={p.challenge}/><WidgetHost draw={p.goal}/>
    <Button onClick={p.tasks}>{img('tasks',25)}למשימות שלי · {p.count}</Button><WidgetHost draw={p.recent}/><WidgetHost draw={p.weekly}/>
    <section className="metrics">{p.metrics.map(([label,v])=><div key={label}><small>{label}</small>{amount(v,18)}</div>)}</section>
    <section className="graph"><h2>כוכבים שהרווחתי</h2>
      <select aria-label="תקופה לגרף" value={p.range} onChange={e=>p.select(e.target.value)}>
        {[['day','היום'],['week','השבוע'],['month','החודש'],['year','השנה'],['all','כל הזמנים']].map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      <div className="bars income-chart">{p.bins.map((b,i)=><button key={i} type="button" 
        title={b.label} aria-label={b.label} onClick={()=>setDetail(b.label)}><i style={{height:(b.value?Math.max(4,100*b.value/max):1)+'%'}}/></button>)}</div><div className="chart-axis"><span>{p.bins[0]?.label.split(" · ")[0]}</span>{p.bins.length>1&&<span>{p.bins[p.bins.length-1].label.split(" · ")[0]}</span>}</div><small aria-live="polite">{p.bins.some(b=>b.value)?detail:"בתקופה הזאת עדיין לא נרשמו הכנסות"}</small><small>{p.summary}</small></section></>;
}
