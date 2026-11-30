import type { ButtonHTMLAttributes, ReactNode } from 'react';
import star from '../../public/icons/star.png';
export function Button({kind, ...props}: ButtonHTMLAttributes<HTMLButtonElement> & {kind?:'confirm'|'secondary'|'caution'}) {
  const label=typeof props.children==='string'?props.children:props['aria-label']||'';
  const appearance=kind||(/^(אישור|אשר|סופק|שמירה)/.test(label)?'confirm':/^(מחיק|הסר|השבת|ביטול והחזר)/.test(label)?'caution':'secondary');
  return <button type="button" data-kind={appearance} {...props}/>;
}
export function ActionMenu({label,children}:{label:string;children:ReactNode}){
 return <details name="management" className="action-menu" onToggle={e=>{const menu=e.currentTarget,panel=menu.querySelector<HTMLElement>(".action-items");if(!menu.open||!panel||matchMedia("(max-width:650px)").matches)return;panel.style.translate="";const bounds=panel.getBoundingClientRect();const offset=Math.max(0,8-bounds.left)+Math.min(0,innerWidth-8-bounds.right);panel.style.translate=offset+"px 0";}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false;}} onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus();}}}>
  <summary>{label}</summary><div className="action-items" onClick={e=>{const menu=e.currentTarget.closest('details');if(menu)menu.open=false;}}>{children}</div></details>;
}
export function Card({children}: {children: ReactNode}) {
  return <article className="row">{children}</article>;
}
export function StarAmount({value}: {value:number}) {
  return <span className="star-amount" aria-label={value+' כוכבים'}><img width="28" height="28" src={star} alt=""/><b dir="ltr">{value}</b></span>;
}
export function ProgressBar({value,max,label}: {value:number;max:number;label:string}) {
  return <progress value={value} max={max} aria-label={label}/>;
}

export function CreationButton({templates=false,children,onClick}:{templates?:boolean;children:ReactNode;onClick:()=>void}){
 return <Button className="creation-action" onClick={onClick}><img width="24" height="24" alt="" src={'/icons/'+(templates?'template':'create-plus')+'.png'}/>{children}</Button>;
}
