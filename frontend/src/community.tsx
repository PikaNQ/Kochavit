import {CreationButton} from './components';
import {useEffect,useState} from 'react';
import {Button} from './components';
export interface Challenge {
  id:number;title:string;description:string;ends:string;target:number;prize:number;kind:string;
  starts:string;options?:{ended?:boolean;goals?:Record<number,number>;filter:string;stages:Stage[]};unlocked?:string[];disabled:boolean;done:boolean;experience:string;minimum:number;
  members:{child:number;avatar:string;name:string;contribution:number;withdrawn:boolean}[];
}
export interface TeamProps {
  viewer?:number;templates?:()=>void;preview?:boolean;items:Challenge[];today:string;adult:boolean;canCreate:boolean;create:()=>void;
  end?:(id:number)=>void;deposit?:(id:number)=>void;remove:(id:number)=>void;edit:(id:number)=>void;pause:(id:number)=>void;
}
const art=(name:string,size:number)=><img className="brand-art" src={'/icons/'+name+'.png'} width={size} height={size} draggable={false} alt=""/>;
export type Stage={key:string;title:string;at:number;bonus:number};
export const units:Record<string,string>={tasks:'משימות',filtered:'משימות',days:'ימי התמדה',stars:'כוכבים',saving:'כוכבים שנחסכו'};
const trailHeight=(x:number)=>50-23*Math.sin(x*Math.PI*2.7)-23*x;
const trailPath=Array.from({length:101},(_,i)=>(i?'L':'M')+i*3+' '+trailHeight(i/100)).join(' ');
export function Quest({item:c,team,preview=false}:{item:Challenge;team:TeamProps;preview?:boolean}){
 const n=c.members.reduce((sum,m)=>sum+m.contribution,0),unit=units[c.kind],ended=c.options?.ended||team.today>c.ends;
 const active=!c.disabled&&!c.done&&!ended&&team.today>=c.starts;
 const stages=[...(c.options?.stages||[]),{key:'finish',at:c.target,title:c.experience||'הפרס המשפחתי',bonus:c.prize}];
 const achieved=(s:Stage)=>s.key==='finish'?!!c.done:(c.unlocked||[]).includes(s.key);
 const next=stages.find(s=>!achieved(s));
 const activeMembers=c.members.filter(m=>!m.withdrawn);
 const personalGoal=(id:number)=>c.options?.goals?.[id]||c.minimum||0;
 const mine=activeMembers.find(m=>m.child===team.viewer);
 const short=activeMembers.filter(m=>m.contribution<personalGoal(m.child));
 const lastStation=(stages[stages.length-2]?.at||0)/c.target;
 const personalFraction=Math.min(1,...activeMembers.filter(m=>personalGoal(m.child)>0).map(m=>m.contribution/personalGoal(m.child)));
 const points=c.done?1:Math.min(1,n/Math.max(1,c.target),lastStation+(1-lastStation)*personalFraction);
 const key='quest-moment:'+c.id;
 const [before]=useState(()=>{if(preview)return n;const stored=sessionStorage.getItem(key);return stored===null?n:Number(stored)});
 useEffect(()=>{if(!preview)sessionStorage.setItem(key,String(n))},[key,n,preview]);
 const advanced=!preview&&n>before;
 const [shown,setShown]=useState(advanced?before:n);
 useEffect(()=>{if(!advanced||matchMedia('(prefers-reduced-motion: reduce)').matches){setShown(n);return;}let frame=0;const start=performance.now();function tick(t:number){const ratio=Math.min(1,(t-start)/500);setShown(Math.round(before+(n-before)*ratio));if(ratio<1)frame=requestAnimationFrame(tick)}frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame)},[before,n,advanced]);
 return <article data-quest-id={c.id} className="quest-panel expedition" data-active={active} data-done={!!c.done} data-advanced={advanced}>
 <header className="quest-head"><div>{art('challenge',52)}</div><div><small>המסע המשפחתי</small><h2>{c.title}</h2></div><span>{c.done?'הושלם ✓':ended?'הסתיים':c.disabled?'מושהה':team.today<c.starts?'מתחיל '+c.starts:'עוד '+(1+Math.round((Date.parse(c.ends)-Date.parse(team.today))/86400000))+' ימים'}</span></header>
 {c.description&&<p>{c.description}</p>}<div className="quest-score"><strong>{shown.toLocaleString('he-IL')} מתוך {c.target.toLocaleString('he-IL')} {unit}</strong><span> {art('gift',23)} {c.experience||c.prize+' כוכבים לכל משתתף'}</span></div>
 <div className="trail" dir="ltr" aria-label="מסלול ההתקדמות"><svg viewBox="0 0 300 70" preserveAspectRatio="none" aria-hidden="true"><path d={trailPath} pathLength="100" fill="none" stroke="#cfc2e8" strokeWidth="6"/><path className="trail-ink" d={trailPath} fill="none" stroke="#8a53ce" strokeWidth="6" pathLength="100" strokeDasharray="100" strokeDashoffset={100*(1-Math.min(points,shown/Math.max(1,c.target)))}/></svg>
 {stages.map(s=><span key={s.key} title={s.title+' · '+s.at} aria-label={s.title} className={'trail-pin '+(s.key==='finish'?'finish':'')} data-state={achieved(s)?'done':s===next?'active':'waiting'} style={{left:(9+82*s.at/c.target)+'%',top:(19+64*trailHeight(s.at/c.target)/70)+'%'}}>{art(s.key==='finish'?(c.done?'quest-open':'quest-chest'):achieved(s)?'quest-check':s===next?'quest-light':'quest-wait',s.key==='finish'?56:42)}</span>)}</div>
 {c.done?<div className="quest-win" role="status">{advanced&&<span className="quest-confetti" aria-hidden="true">{Array.from({length:10},(_,i)=><i key={i} style={{left:i*10+'%',animationDelay:i*.04+'s'}}>{i%2?'✦':'◆'}</i>)}</span>}{art('quest-open',44)} המסע הושלם! {c.experience||c.prize+' כוכבים לכל משתתף'} ✦</div>:next&&<p>התחנה הבאה · <b>{next.title}</b>{next.at>n?' · נותרו '+(next.at-n)+' '+unit:''}{c.minimum>0?' · לפחות '+c.minimum+' מכל משתתף':''}</p>}
 <div className="stage-list">{stages.slice(0,-1).map(s=><span key={s.key} data-unlock={advanced&&before<s.at&&n>=s.at}>{achieved(s)?'✓':'◇'} {s.title} · {s.at} {unit}{s.bonus?' · '+s.bonus+' ⭐':''}</span>)}</div>
 {!team.adult&&!preview&&mine&&<p className="my-contribution"><b>התרומה שלי</b> · {mine.contribution} {unit}{personalGoal(mine.child)>0?' מתוך יעד אישי של '+personalGoal(mine.child):''}</p>}
 {n>=c.target&&!c.done&&short.length>0&&<p>היעד המשפחתי הושג. להשלמת המסע נשארו יעדים אישיים · {short.map(m=>m.name+' ('+(personalGoal(m.child)-m.contribution)+' '+unit+')').join(' · ')}</p>}
 <div className="quest-crew">{c.members.map(m=><span key={m.child} className="quest-member">{/^av/.test(m.avatar)?art(m.avatar,38):<span>{m.avatar}</span>}<span><b>{m.name}</b><small>{m.contribution}{(c.options?.goals?.[m.child]||c.minimum)>0?' / '+(c.options?.goals?.[m.child]||c.minimum):''} {unit}{m.withdrawn?' · השתתף בעבר':''}</small></span></span>)}</div>
 {!preview&&<div className="quest-actions">{team.adult?<>{!ended&&!c.done&&<><Button onClick={()=>team.edit(c.id)}>עריכת האתגר</Button><Button onClick={()=>team.pause(c.id)}>{c.disabled?'הפעלת האתגר':'השהיית האתגר'}</Button><Button onClick={()=>team.end?.(c.id)}>סיום האתגר</Button></>}<Button kind="caution" onClick={()=>team.remove(c.id)}>מחיקת האתגר</Button></>:active&&c.kind==='saving'&&<Button onClick={()=>team.deposit?.(c.id)}>תרומה לחיסכון</Button>}</div>}</article>;
}
export function Team(p:TeamProps) {
  const ended=(c:Challenge)=>c.done||c.options?.ended||c.ends<p.today;
  const cards=(items:Challenge[])=>items.map(c=><Quest key={c.id} item={c} team={p}/>);
  return <><h2 className="studio-heading">{art('challenge',36)}<span>אתגרים משפחתיים</span></h2>
    {p.canCreate && <><CreationButton onClick={p.create}>אתגר חדש</CreationButton><CreationButton templates onClick={()=>p.templates?.()}>תבניות אתגרים</CreationButton></>}
    {!p.items.length && <p>כאן יופיעו האתגרים המשותפים למשפחה.</p>}{cards(p.items.filter(c=>!ended(c)))}
    {p.items.some(ended) && <details><summary>אתגרים שהסתיימו</summary>{cards(p.items.filter(ended))}</details>}</>;
}
