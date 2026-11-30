import {Button} from './components';
type Filters={period:string;type:string;kid:number;start:string;end:string;hidden:boolean;limit:number};
export interface HistoryProps {
  filters:Filters;adult:boolean;fixed:boolean;childrenList:{id:number;name:string}[];
  items:{item:string;type:string;title:string;delta:number|null;summary:string;detail:string}[];
  more:boolean;set:(key:string,value:string|number|boolean)=>void;
  visibility:(id?:string)=>void;load:()=>void;
}
const periods=[['today','היום'],['yesterday','אתמול'],['week','השבוע'],['month','החודש'],['custom','טווח תאריכים'],['all','כל הפעילות']];
const types=[['all','כל הסוגים'],['income','הכנסות'],['expense','הוצאות'],['task','משימות'],['reward','פרסים'],['bonus','בונוסים'],['adjust','תיקוני יתרה']];
export function History(p:HistoryProps){
  const f=p.filters;
  const choose=(label:string,key:'period'|'type'|'kid',options:string[][])=><label className="filter-field">{label}
    <select aria-label={label} value={f[key]} onChange={e=>p.set(key,key==='kid'?Number(e.target.value):e.target.value)}>
    {options.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>;
  const icons:Record<string,string>={task:'tasks',reward:'gift',adjust:'wallet',bonus:'flame'};
  const img=(key:string,size:number)=><img src={'/icons/'+key+'.png'} width={size} height={size} className="brand-art" alt="" draggable={false}/>;
  return <><h2 className="studio-heading">{img('history',36)}<span>היסטוריית פעילות</span></h2>
    <div className="filter-bar">{choose('תקופה','period',periods)}{choose('סוג','type',types)}
      {p.adult&&!p.fixed&&choose('פרופיל','kid',[['0','כל הילדים'],...p.childrenList.map(c=>[String(c.id),c.name])])}
      {f.period==='custom' && (['start','end'] as const).map(key=><label key={key}>{key==='start'?'מתאריך':'עד תאריך'}
        <input type="date" value={f[key]} onChange={e=>p.set(key,e.target.value)}/></label>)}</div>
    {p.adult && <div className="segments">{[false,true].map(v=><Button key={String(v)} aria-pressed={v===f.hidden}
      onClick={()=>p.set('hidden',v)}>{v?'הוסתרו':'תצוגה רגילה'}</Button>)}</div>}
    {p.adult && p.items.length>0 && <Button onClick={()=>p.visibility()}>{f.hidden?'שחזור השורות המוצגות':'הסתרת השורות המוצגות'}</Button>}
    {!p.items.length && <p>אין פעילות שמתאימה למסננים</p>}
    {p.items.map(r=><details key={r.item} className={'entry type-'+r.type}><summary><article className="transaction"
      data-flow={r.delta==null?'neutral':r.delta>0?'income':'expense'}>{img(icons[r.type]||'history',36)}
      <div><b>{r.title}</b><small>{r.summary}</small></div>
      {r.delta!=null && <span className="star-amount" aria-label={r.delta+' כוכבים'}>{img('star',19)}<b>{r.delta<0?'−':'+'}{Math.abs(r.delta)}</b></span>}
      </article></summary><small>{r.detail}</small>{p.adult&&<Button onClick={()=>p.visibility(r.item)}>{f.hidden?'הצגה מחדש':'הסתרה מהתצוגה'}</Button>}</details>)}
    {p.more&&<Button onClick={p.load}>הצגת פעולות נוספות</Button>}</>;
}
