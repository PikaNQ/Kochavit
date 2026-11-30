import {useState,useEffect} from 'react';
import {Button} from './components';
const categories={progress:['היעד האישי','flag','כל אישור נספר בשבוע שבו ניתן, מול היעד האישי.'],tasks:['משימות','tasks','משימות שונות שהושלמו מתוך המשימות שהוקצו השבוע. כל משימה נספרת פעם אחת.'],consistency:['התמדה','flame','ימי ביצוע שונים מתוך ימי המשימות המתוכננים, עד היעד השבועי האישי.'],improvement:['שיפור אישי','chart','שיעור העמידה ביעד האישי בהשוואה לשבוע הקודם. כל עלייה מזכה בגביע.'],stars:['כוכבים','star','כוכבי בסיס ממשימות שאושרו השבוע, מתוך שווי המשימות השונות שהוקצו.'],saving:['חיסכון','pig','יתרת הכוכבים מתוך מחיר הפרס שנבחר כיעד החיסכון.']};
type Key=keyof typeof categories;
const keys=Object.keys(categories) as Key[];
type Metric={n:number;d:number;won:boolean;pct:number|null};
type Member={id:number;name:string;avatar:string;savingTitle?:string;metrics:Record<Key,Metric>};
type Week={week:string;end:string;zone:string;resetAt:number;categories:Key[];bonuses:Partial<Record<Key,number>>;members:Member[]};
type Settings={members:number[]|null;categories:Key[];goals:Record<number,number>;bonuses:Partial<Record<Key,number>>};
export interface BoardProps {uid:number;adult:boolean;current:Week|null;history:Week[];manage:()=>void}
export interface ConfigProps {kids:{id:number;name:string;options:{weeklyGoal:number}}[];enabled:boolean;settings:Settings;save:(value:Settings&{enabled:boolean})=>void}
const art=(name:string,size=36)=><img className="brand-art" alt="" src={'/icons/'+name+'.png'} width={size} height={size}/>;
const portrait=(m:Member)=><span className="award-face">{/^av/.test(m.avatar)?art(m.avatar,50):m.avatar}</span>;
function Summary({w,uid,adult}:{w:Week;uid:number;adult:boolean}){return <>{w.members.filter(m=>adult||m.id===uid).map(m=><div className="award-result" key={m.id}>{portrait(m)}<div><b>{m.name}</b><p>{w.categories.filter(k=>m.metrics[k].won).map(k=>categories[k][0]+(w.bonuses[k]?' (+'+w.bonuses[k]+' ⭐)':'')).join(' · ')||'השבוע נשמר ביומן האישי'}</p></div></div>)}</>}
export function Board(p:BoardProps){
 const [now,tick]=useState(Date.now),[announce,setAnnounce]=useState(false),w=p.current,last=p.history[0];
 useEffect(()=>{const t=setInterval(()=>tick(Date.now()),30000);return()=>clearInterval(t);},[]);
 useEffect(()=>{if(p.adult||!last)return;const id='weekly-award:'+p.uid+':'+last.week;if(!localStorage.getItem(id)&&last.members.some(m=>m.id===p.uid&&last.categories.some(k=>m.metrics[k].won))){setAnnounce(true);localStorage.setItem(id,'1');}},[p.uid,p.adult,last?.week]);
 const minutes=w?Math.max(0,Math.ceil((w.resetAt-now)/60000)):0;
 return <><section className="award-hero">{art('trophy',74)}<h2>אלופי השבוע</h2><p>כל ילד שעומד בתנאי הקטגוריה זוכה בגביע משלו.</p>{w&&<p>נותרו {Math.floor(minutes/1440)} ימים, {Math.floor(minutes%1440/60)} שעות ו־{minutes%60} דקות · איפוס ביום ראשון בחצות לפי {w.zone}</p>}{p.adult&&<Button onClick={p.manage}>ניהול אלופי השבוע</Button>}</section>
 {announce&&last&&<section className="award-reveal"><div aria-hidden="true" className="award-confetti">{Array.from({length:10},(_,i)=><i key={i} style={{left:i*10+'%',animationDelay:i%3*.12+'s'}}>✦</i>)}</div>{art('trophy',60)}<h2>הגביעים שלך הגיעו!</h2><Summary w={last} uid={p.uid} adult={false}/><Button onClick={()=>setAnnounce(false)}>סגירה</Button></section>}
 {!w&&<p>אלופי השבוע בהפסקה.</p>}{w&&(!w.members.length||!w.categories.length)&&<p>כאן יופיעו הישגים אחרי בחירת משתתפים וקטגוריות.</p>}
 {w&&<div className="award-grid">{w.categories.map(k=><section key={k} className={'award-category category-'+k}><h3>{art(categories[k][1])}{categories[k][0]}</h3><p>{categories[k][2]}</p>{w.members.map(m=>{const v=m.metrics[k];return <article key={m.id} className="award-result" data-won={v.won}>{portrait(m)}<div><b>{m.name}</b><p>{v.pct===null?(k==='saving'?'עדיין אין יעד חיסכון':k==='improvement'?'דרוש שבוע קודם עם פעילות להשוואה':'עדיין אין משימות מתאימות השבוע'):k==='improvement'?Math.round(100*v.n)+'% מהיעד מול '+Math.round(100*v.d)+'% בשבוע הקודם':v.n+' מתוך '+v.d+' · '+v.pct+'%'+(k==='saving'?' · '+m.savingTitle:'')}</p>{v.pct!==null&&<progress aria-label={categories[k][0]+' · '+m.name} value={Math.min(100,v.pct)} max={100}/>}</div>{v.won&&art('medal',30)}</article>})}</section>)}</div>}
 {!!p.history.length&&<section><h3>סיכומי השבועות</h3>{p.history.map((h,i)=><details key={h.week} open={i===0}><summary>השבוע שהסתיים ב־{h.end}</summary><Summary w={h} uid={p.uid} adult={p.adult}/></details>)}</section>}</>;
}
export function BoardConfig(p:ConfigProps){
 const [enabled,setEnabled]=useState(p.enabled),[members,setMembers]=useState(p.settings.members??p.kids.map(k=>k.id)),[cats,setCats]=useState(p.settings.categories),[common,setCommon]=useState(5);
 const [goals,setGoals]=useState<Record<number,number>>(Object.fromEntries(p.kids.map(k=>[k.id,p.settings.goals[k.id]||k.options.weeklyGoal||5]))),[bonuses,setBonuses]=useState(p.settings.bonuses);
 const input=(value:number,update:(v:number)=>void,min=1)=><input type="number" min={min} max={100000} required value={Number.isNaN(value)?'':value} onChange={e=>update(e.target.valueAsNumber)}/>;
 return <><label><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/>הפעלת אלופי השבוע</label><h3>הילדים והיעדים שלהם</h3>
 <label>יעד אחיד {input(common,setCommon)}</label><Button onClick={()=>{if(common>=1&&common<=100000)setGoals(Object.fromEntries(p.kids.map(c=>[c.id,common])));}}>החלת יעד על כל הילדים</Button>
 {p.kids.map(c=><div key={c.id} className="award-config"><label><input type="checkbox" checked={members.includes(c.id)} onChange={e=>setMembers(e.target.checked?[...members,c.id]:members.filter(id=>id!==c.id))}/>{c.name}</label><label>יעד שבועי {input(goals[c.id],n=>setGoals({...goals,[c.id]:n}))}</label></div>)}
 <h3>קטגוריות ובונוסים</h3>{keys.map(k=><div className="award-config" key={k}><label><input type="checkbox" checked={cats.includes(k)} onChange={e=>setCats(e.target.checked?[...cats,k]:cats.filter(x=>x!==k))}/>{categories[k][0]}</label><label>בונוס כוכבים {input(bonuses[k]??0,n=>setBonuses({...bonuses,[k]:n}),0)}</label></div>)}
 <p>בונוס ניתן פעם אחת בסוף השבוע. 0 משאיר את הגביע ללא בונוס.</p><Button kind="confirm" onClick={e=>{if(e.currentTarget.form?.reportValidity())p.save({enabled,members,categories:cats,goals,bonuses});}}>שמירת הגדרות</Button></>;
}
