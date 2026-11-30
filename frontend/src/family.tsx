import { Fragment, useRef } from 'react';
import { Button, ActionMenu } from './components';

interface Child {
  id: number; name: string; handle?: string; inactive: number; balance: number; custom: boolean; avatar: string; portrait?: string;
}
interface Props {
  childrenList: Child[]; links: string[]; add: () => void;
  command: (op: string, id: number, button: HTMLButtonElement) => void;
  copy: (element: HTMLElement) => void;
}
function CopyLink({url,copy}:{url:string;copy:Props['copy']}) {
  const code=useRef<HTMLElement>(null);
  return <><code ref={code}>{url}</code><Button onClick={()=>code.current && copy(code.current)}>העתקה</Button></>;
}
export function Family({childrenList,links,add,command,copy}:Props) {
  const action=(child:Child,op:string,label:string)=><Button kind={['disable','remove','purge','disconnect'].includes(op)?'caution':'secondary'} onClick={e=>command(op,child.id,e.currentTarget)}><img width={22} height={22} alt="" src={'/icons/'+(({remove:'delete',purge:'delete',disable:'hide',add:'star',subtract:'star',invite:'add',restore:'approve',disconnect:'logout'} as Record<string,string>)[op]||'edit')+'.png'}/>{label}</Button>;
  const inactive=childrenList.filter(c=>c.inactive);
  return <><Button onClick={add}>הוספת ילד +</Button>
    {childrenList.map(c=>c.inactive ? (c===inactive[0] && <details className="inactive" key="inactive"><summary>פרופילים שהוסרו או הושבתו</summary>
      {inactive.map(child=><article key={child.id} className="row"><b>{child.avatar} {child.name}</b>
        <span>{child.inactive===2?'הוסר מהרשימה':'חשבון מושבת'}</span>{action(child,'restore','החזרת פרופיל')}
        {child.inactive===2 && action(child,'purge','מחיקת פרופיל ריק')}</article>)}</details>) :
      <article key={c.id} className="row">{c.portrait?<img src={c.portrait} className="brand-art" width={54} height={54} alt=""/>:<span className="icon">{c.avatar}</span>}
        <div className="details"><b>{c.name}</b><p>{c.handle?'שם משתמש · '+c.handle:'פרופיל משפחתי'}</p></div>
        <b className="points">{c.balance} ⭐</b>{action(c,'setup','הגדרת כניסה לילד')}
        <ActionMenu label="אפשרויות פרופיל">
          {action(c,'invite','צרף ילד בקישור')}{action(c,'revoke','ביטול הזמנה')}{action(c,'permission',c.custom?'נעילת עריכת פרופיל':'התרת עריכת פרופיל')}
          {c.handle && action(c,'resetChild','איפוס קוד גישה')}{action(c,'add','➕ הוסף כוכבים')}{action(c,'subtract','➖ הורד כוכבים')}
          {action(c,'editChild','עריכת פרופיל')}{action(c,'disconnect','ניתוק מכשירים')}{action(c,'disable','השבתת חשבון')}{action(c,'remove','הסרה מהמשפחה')}
        </ActionMenu></article>)}
    <details><summary>כתובת לחיבור טלפון</summary>{links.map(url=><Fragment key={url}><CopyLink url={url} copy={copy}/></Fragment>)}</details></>;
}
export type FamilyProps=Props;
