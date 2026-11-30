import {useEffect,useState,type ReactNode} from 'react';
import {Button} from './components';
type Freeze={available:boolean;readyAt:number;uses:string[]};
interface Props {
  today:string; enabled:boolean; minimum:number; current:number; longest:number; dates:string[]; rests:string[];
  pending:boolean; freeze:Freeze; next?:{n:number;text:string};
  bonus:string; children: ReactNode;
}
const week=['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'];
const image=(name:string,size:number)=><img className="brand-art" src={'/icons/'+name+'.png'} alt="" width={size} height={size} draggable={false}/>;
function FreezeCard({freeze}:{freeze:Freeze}){
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    if(freeze.available)return;
    const id=setInterval(()=>setNow(Date.now()),30000);
    return ()=>clearInterval(id);
  },[freeze.available]);
  const left=Math.max(0,freeze.readyAt-now),hours=Math.ceil(left/3600000),duration=7*86400000;
  return <article className="freeze-card" data-charging={!freeze.available}>{image('frozen',78)}
    <div><h3>הגנת רצף</h3><b>{freeze.available?'ההגנה שלך זמינה':'ההגנה נטענת'}</b><span className="numeric">{freeze.available?'1/1':'0/1'}</span></div>
    {freeze.available?<small>אם יחסר יום פעילות, הכוכב הקפוא ישמור על הרצף.</small>:<>
      <small>מתחדשת בעוד {Math.floor(hours/24)} ימים ו־{hours%24} שעות</small><progress max={duration} value={duration-left}/></>}
    {!!freeze.uses.length && <small>יום שהוקפא · {freeze.uses.at(-1)}</small>}</article>;
}
export function Journey(p:Props){
  const [offset,shiftMonth]=useState(0);
  const heading=<h2 className="studio-heading">{image('calendar',36)}<span>מרכז ההתמדה</span></h2>;
  if(!p.enabled)return <>{heading}<p>מעקב ההתמדה כבוי כרגע</p></>;
  const utc=(day:string)=>new Date(day+'T12:00Z');
  const first=utc(p.today);first.setUTCDate(first.getUTCDate()-first.getUTCDay());
  const month=utc(p.today);month.setUTCDate(1);month.setUTCMonth(month.getUTCMonth()+offset);
  const days=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate();
  const currentDone=p.dates.includes(p.today),currentRest=p.rests.includes(p.today);
  const status=currentDone?'השלמת את היום!':currentRest?'היום מוגן':p.pending?'משימה מחכה לאישור':'היעד להיום · '+p.minimum+' משימות מאושרות';
  function dot(start:Date,offset:number,label:string){
    const date=new Date(start.getTime()+offset*86400000).toISOString().slice(0,10);
    const done=p.dates.includes(date),ice=p.freeze.uses.includes(date),rest=p.rests.includes(date)||ice;
    const state=done?'done':ice?'ice':rest?'rest':date===p.today?'now':date<p.today?'past':'future';
    return <div key={date} className="day-dot" data-state={state}
      title={date+' · '+(done?'הושלם':rest?'מוגן':date===p.today?'היום':date<p.today?'ללא השלמה':'עתידי')}>
      <b>{label}</b>{ice&&!done?image('frozen',18):<span>{done?'✓':rest?'◇':date===p.today?'היום':'·'}</span>}</div>;
  }
  return <>{heading}<section className="fire-hero">{image(currentRest&&!currentDone?'shield':'flame',92)}
    <strong>{p.current}</strong><b>ימי התמדה</b><p>{status}</p><small>שיא אישי · {p.longest}</small></section>
    <div className="seven">{week.map((name,i)=>dot(first,i,name))}</div><FreezeCard freeze={p.freeze}/>
    {p.next && <section className="milestone">{image('medal',50)}<h3>עוד {p.next.n-p.current} ימים</h3>
      <p>{p.next.text} · ביום {p.next.n}</p><progress value={p.current} max={p.next.n}/></section>}
    {p.bonus && <p className="milestone">⚡ בונוס פעיל · {p.bonus}</p>}
    <div className="month-head"><Button aria-label="החודש הקודם" onClick={()=>shiftMonth(value=>value+(-1))}>‹</Button>
      <b>{month.toLocaleDateString('he-IL',{month:'long',year:'numeric',timeZone:'UTC'})}</b>
      <Button aria-label="החודש הבא" onClick={()=>shiftMonth(value=>value+(1))}>›</Button></div>
    <div className="month-grid">{week.map(name=><small key={name}>{name}</small>)}
      {Array.from({length:month.getUTCDay()},(_,i)=><span key={'blank'+i}/>)}
      {Array.from({length:days},(_,i)=>dot(month,i,String(i+1)))}</div>{p.children}</>;
}
export type JourneyProps=Omit<Props,'children'>;
