import {CreationButton} from './components';
import { Fragment,useState } from 'react';
import { Button, ActionMenu } from './components';

interface Task {
  frequency:string; id: number; title: string; points: number; status: string; color: string; enabled: boolean;
  requiresApproval:number; available: boolean; icon: string; iconUrl?: string; image?: string; caption: string;
}
interface Goal { title: string; icon: string; iconUrl?: string; balance: number; price: number }
type Act = (button: HTMLButtonElement, operation: string, id: number, message: string) => void;
export interface TaskProps {
  routineTemplates:()=>void;clear:(ids:number[])=>void; adult: boolean; hasChildren: boolean; tasks: Task[]; goal?: Goal;
  create: (frequency?:string) => void; templates: () => void; family: () => void;
  edit: (id: number, copy: boolean) => void; archive: (id: number) => void; remove:(id:number)=>void; act: Act;
}
function Art({ item }: { item: { icon: string; iconUrl?: string; image?: string } }) {
  if (item.image) return <img src={item.image} width={52} height={52} alt=""/>;
  if (item.iconUrl) return <img className="brand-art" src={item.iconUrl} width={48} height={48} alt="" draggable={false}/>;
  return <span className="icon">{item.icon}</span>;
}
function TaskRow({ task, controls }: { task: Task; controls: TaskProps }) {
  const { adult, act, edit, archive } = controls;
  const manage = (label: string, icon: string, click: (button: HTMLButtonElement) => void) =>
    <Button title={label} aria-label={label} onClick={e=>click(e.currentTarget)}>
      <img className="brand-art" src={'/icons/'+icon+'.png'} width={25} height={25} alt=""/>{label}</Button>;
  const status = task.enabled ? 'פעילה' : 'מושהית';
  return <article className="row" style={{borderInlineStart:'5px solid '+task.color}}>
    <Art item={task}/><div className="details"><b>{adult && <i className="status-dot" data-on={!!task.enabled} role="img" aria-label={status} title={status}/>}{task.title}</b>
    <p>{task.caption}</p></div><b className="points">{task.points} ⭐</b>
    {adult && <ActionMenu label="ניהול">
      {manage('שכפול','copy',()=>edit(task.id,true))}
      {task.status!=='done' && manage(task.enabled?'השהיה':'הפעלה',task.enabled?'pending':'approve',b=>act(b,'toggle',task.id,'עודכן'))}
      {task.status!=='pending' && manage('הסתרה','hide',()=>archive(task.id))}
      {task.status==='open' && manage('עריכה','edit',()=>edit(task.id,false))}
      {task.status!=='pending' && manage('מחיקה לצמיתות','delete',()=>controls.remove(task.id))}
    </ActionMenu>}
    {!adult && task.status==='open' && !!task.available && <Button onClick={e=>act(e.currentTarget,'submit',task.id,task.requiresApproval===0?'המשימה הושלמה':'✦ נשלח לאישור!')}>סיימתי</Button>}
    {adult && task.status==='pending' && <><Button kind="confirm" onClick={e=>act(e.currentTarget,'approve',task.id,'הכוכבים נוספו')}>אישור</Button>
    <Button onClick={e=>act(e.currentTarget,'reject',task.id,'המשימה חזרה לילד')}>החזרה</Button></>}
  </article>;
}
const sections = [['pending','ממתינות לאישור'],['open','משימות פתוחות'],['done','משימות שהושלמו']];
export function Tasks(props: TaskProps) {
  const { adult, tasks, goal } = props;
  const [query,setQuery]=useState('');
  return <>{adult ? <><h2>משימות המשפחה</h2><p>{tasks.filter(t=>t.status==='pending').length} משימות ממתינות לאישור</p>
    {!props.hasChildren && <Button onClick={props.family}>הוספת הילד הראשון</Button>}</> :
    <>{goal && <article className="row"><Art item={goal}/><div className="details"><b>{goal.title}</b><p>ההתקדמות לפרס</p></div>
    <b className="points">{goal.balance} / {goal.price}</b><progress max={goal.price} value={goal.balance}/></article>}<h2>המשימות שלי</h2></>}
    {(adult?['daily','once']:['all']).map(group=><section className={adult?'task-family':undefined} key={group}>
    {adult&&<div className="task-group-head"><h3>{group==='once'?'משימות חד־פעמיות':'משימות קבועות'}</h3>{props.hasChildren&&<CreationButton onClick={()=>props.create(group)}>{group==='once'?'משימה חד־פעמית חדשה':'משימה קבועה חדשה'}</CreationButton>}{props.hasChildren&&<CreationButton templates onClick={group==='daily'?props.routineTemplates:props.templates}>{group==='daily'?'תבניות למשימות קבועות':'בחירה מתבנית'}</CreationButton>}</div>}
    {sections.map(([status,label])=>{
      const rows=tasks.filter(t=>t.status===status && (!adult || (t.frequency==='once')===(group==='once')));
      if(status==='done')return rows.length>0 && <details key={status} className="finished-tasks"><summary>{label} · {rows.length}</summary>
        <label>סינון לפי שם משימה<input value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <Button onClick={()=>props.clear(rows.map(t=>t.id))}>ניקוי הרשימה מהתצוגה שלי</Button>
        {rows.filter(t=>t.title.includes(query.trim())).map(t=><TaskRow key={t.id} task={t} controls={props}/>)}</details>;
      return rows.length>0 && <Fragment key={status}><h3>{label}</h3>{rows.map(t=><TaskRow key={t.id} task={t} controls={props}/>)}</Fragment>;
    })}
    </section>)}
    {!tasks.length && <p>עדיין אין משימות</p>}</>;
}
