import {Button} from './components';
import {WidgetHost,type Widget} from './dashboards';
const img=(key:string,size:number)=><img src={'/icons/'+key+'.png'} width={size} height={size} alt="" draggable={false} className="brand-art"/>;
const heading=(key:string,title:string)=><h2 className="studio-heading">{img(key,36)}<span>{title}</span></h2>;
export interface CenterProps {
  name:string;tab:string;select:(id:string)=>void;metrics:[string,string,number][];goal:Widget;progress:Widget;manage:Widget;
  tasks:{id:number;title:string;icon:string;iconUrl?:string;points:number;label:string;open:boolean}[];
  edit:(id:number)=>void;approve:(b:HTMLButtonElement,id:number)=>void;
}
export function Center(p:CenterProps){
  return <>{heading('profile',p.name)}<div className="segments">
    {[['overview','סקירה'],['progress','התקדמות'],['manage','ניהול'],['activity','היסטוריה']].map(([id,label])=>
      <Button key={id} aria-pressed={p.tab===id} onClick={()=>p.select(id)}>{label}</Button>)}</div>
    {p.tab==='overview'&&<><div className="tiles">{p.metrics.map(([icon,label,value])=><div key={icon} className="stat-tile">
      {img(icon,46)}<small>{label}</small><strong>{value}</strong></div>)}</div><WidgetHost draw={p.goal}/><h3>משימות פעילות</h3>
      {p.tasks.map(t=><article key={t.id} className="row">{t.iconUrl?<img className="brand-art" src={t.iconUrl} width={48} height={48} alt=""/>:<span className="icon">{t.icon}</span>}
        <div className="details"><b>{t.title}</b><p>{t.label}</p></div><b className="points">⭐ {t.points}</b>
        {t.open?<Button onClick={()=>p.edit(t.id)}>עריכה</Button>:<Button kind="confirm" onClick={e=>p.approve(e.currentTarget,t.id)}>אישור</Button>}</article>)}</>}
    {p.tab==='progress'&&<WidgetHost draw={p.progress}/>}
    {p.tab==='manage'&&<WidgetHost draw={p.manage}/>}</>;
}
interface Milestone {kind:string;n:number;text:string}
export interface AdminProps {
  initialized:boolean;tracking:boolean;toggle:()=>void;kids:{id:number;name:string}[];selected:number;select:(id:number)=>void;
  participant:boolean;minimum:number;days:string[];milestones:Milestone[];
  conditions:()=>void;add:()=>void;edit:(i:number)=>void;remove:(i:number)=>void;
  addRest:()=>void;removeRest:(day:string)=>void;
}
export function JourneyAdmin(p:AdminProps){
  const keys:Record<string,string>={stars:'star',badge:'medal',boost:'boost',gift:'gift'};
  return <>{heading('flame','מרכז ההתמדה')}<section className="journey-setup">{img('calendar',64)}
    <h2>{p.initialized?'התמדה משפחתית':'כל יום צעד קטן'}</h2><p>{p.initialized?'משימות שאושרו נספרות ביום שבו נשלחו.':'מתחילים במשימה אחת ביום. בדרך נפתחות מדליות ותוספות קטנות.'}</p>
    <Button onClick={p.toggle}>{!p.initialized?'הפעל מערכת התמדה':p.tracking?'השהיית המעקב המשפחתי':'חידוש המעקב'}</Button></section>
    {!!p.kids.length&&<><label className="filter-field">הגדרות עבור<select aria-label="הגדרות עבור" value={p.selected}
      onChange={e=>p.select(Number(e.target.value))}>{p.kids.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
      {heading('tasks','תנאי היום')}<Button onClick={p.conditions}>{p.participant?'פעיל':'כבוי'} · {p.minimum} משימות ביום</Button>
      {heading('medal','אבני דרך ובונוסים')}
      {p.milestones.map((m,i)=><div className="mile-row" key={m.kind+m.n}>{img(keys[m.kind],42)}<b>{m.n} ימים</b><span>{m.text}</span>
        <Button onClick={()=>p.edit(i)}>{img('edit',25)}עריכה</Button><Button kind="caution" onClick={()=>p.remove(i)}>{img('delete',25)}הסרה</Button></div>)}
      <Button onClick={p.add}>{img('add',25)}הוספת בונוס</Button>
      {heading('shield','ימי מנוחה')}<p>יום מוגן שומר על הרצף. המספר עולה ביום שבו הושלמו המשימות.</p>
      <Button onClick={p.addRest}>הוספת יום מוגן</Button>{p.days.map(d=><Button key={d} onClick={()=>p.removeRest(d)}>{d} · הסרה</Button>)}</>}</>;
}
