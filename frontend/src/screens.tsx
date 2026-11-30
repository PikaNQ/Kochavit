import {Journey,type JourneyProps} from './journey';
import {Board,BoardConfig,type BoardProps,type ConfigProps} from './weekly';
import {Quest,Team,type TeamProps} from './community';
import {History,type HistoryProps} from './history';
import {ParentHome,ChildHome,type ParentProps,type ChildProps} from './dashboards';
import {Center,JourneyAdmin,type CenterProps,type AdminProps} from './management';
import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import { Button } from './components';
import { Tasks, type TaskProps } from './tasks';
import { Shop, type ShopProps } from './shop';
import { Family, type FamilyProps } from './family';
import { Profile, type ProfileProps } from './profile';
export { api, home } from './api';
export {fields,clearFields} from './fields';

type Role = 'adult' | 'child';
type LoginActions = {
  enter: (role: Role, legacy?: boolean) => void;
  register: () => void;
  recover: (legacy: boolean) => void;
};

function Icon({ name, size }: { name: string; size: number }) {
  return <img className="brand-art" src={'/icons/' + name + '.png'} width={size} height={size} alt="" draggable={false}/>;
}

function Login({ actions }: { actions: LoginActions }) {
  return <>
    <h2>מי נכנס היום?</h2>
    <Button onClick={() => actions.enter('adult')}><Icon name="family" size={25}/>אני הורה</Button>
    <Button onClick={() => actions.enter('child')}><Icon name="profile" size={25}/>אני ילד</Button>
    <Button onClick={actions.register}>הרשמה להורים חדשים</Button>
    <Button onClick={() => actions.recover(false)}>שכחתי סיסמה</Button>
    <details><summary>כניסה מחשבון בגרסה הקודמת</summary>
      <Button onClick={() => actions.enter('adult', true)}>הורה עם קוד משפחה</Button>
      <Button onClick={() => actions.enter('child', true)}>ילד עם קוד משפחה</Button>
      <Button onClick={() => actions.recover(true)}>שחזור חשבון ישן</Button>
    </details>
  </>;
}

type MenuItem = { id: string; label: string; icon: string; symbol: string; unread?:boolean };
const roots = new Map<Element, Root>();
function mount(host: Element, content: ReactNode) {
  const root = createRoot(host);
  roots.set(host, root);
  flushSync(() => root.render(content));
}
export function reset() {
  for (const [host,root] of roots) {
    if (host.closest('dialog[open]')) continue;
    root.unmount();
    roots.delete(host);
  }
}
export function resetDialog(dialog: Element) {
  for (const [host,root] of roots) {
    if (!dialog.contains(host)) continue;
    root.unmount();
    roots.delete(host);
  }
}
export function login(host: Element, actions: LoginActions) {
  mount(host, <Login actions={actions}/>);
}
export function navigation(host: Element, items: MenuItem[], active: string, select: (id: string) => void) {
  mount(host, items.map(item => <Button key={item.id} data-icon={item.symbol}
    aria-pressed={active === item.id} onClick={() => select(item.id)}>
    <Icon name={item.icon} size={32}/>{item.label}{item.unread&&<i className="unread" aria-label="תוכן חדש"/>}</Button>));
}

export function onboarding(host: Element, create: () => void) {
  mount(host, <><h2>ברוך הבא לכוכבית! ⭐</h2><p>עכשיו בוא נקים את המשפחה שלך.</p>
    <Button onClick={create}>יצירת משפחה</Button></>);
}
export function tasks(host: Element, props: TaskProps) {
  mount(host, <Tasks {...props}/>);
}
export function shop(host: Element, props: ShopProps) {
  mount(host, <Shop {...props}/>);
}
export function family(host: Element, props: FamilyProps) {
  mount(host, <Family {...props}/>);
}
export function profile(host: Element, props: ProfileProps) {
  mount(host, <Profile {...props}/>);
}
export function accountHub(host:Element,props:ProfileProps, handle:string, custom:boolean, edit:()=>void) {
  mount(host,<><Heading icon="profile">הפרופיל שלי</Heading>
    <section className="identity-strip">{props.avatars.includes(props.avatar)?<Icon name={props.avatar} size={54}/>:<span className="emoji-face">{props.avatar}</span>}
      <b>{props.name}</b><small>שם כניסה · {handle}</small>{!!custom&&<Button onClick={edit}><Icon name="edit" size={25}/>עריכת כינוי</Button>}</section>
    <Heading icon="sliders">הסטודיו שלי</Heading>{custom?<section className="personal-studio"><Profile {...props}/></section>:
      <p>עריכת הפרופיל נעולה. ההורה יכול לפתוח אותה במסך המשפחה.</p>}</>);
}
interface BarProps {
  version:string;
  notices?:()=>void;unread?:number;adult:boolean;family:string;menu:()=>void;balance:number;wallet:()=>void;challenge?:()=>void;
  streak?:number;done:boolean;rest:boolean;journey:()=>void;
}
export function topbar(host:Element,p:BarProps) {
  const status=p.done?'היום הושלם':p.rest?'יום מוגן':'ממתין להשלמה';
  mount(host,<><Button className="round-btn" aria-label="פתיחת התפריט" onClick={p.menu}>☰</Button>
    <b className="wordmark"><span className="brand-glyph" aria-hidden="true"/> כוכבית <small className="version" dir="ltr">{p.version}</small></b>
    {p.adult?<><span className="family-name">{p.family}</span><Button className="round-btn parent-bell" data-unread={!!p.unread} aria-label={p.unread?p.unread+" התראות חדשות":"מרכז התראות"} onClick={p.notices}><Icon name="bell" size={24}/>{!!p.unread&&<span dir="ltr" className="notice-count">{p.unread>9?"9+":p.unread}</span>}</Button></>:<>
      <Button className="balance-pill" aria-label={'יתרה · '+p.balance+' כוכבים'} onClick={p.wallet}>
        <span className="star-amount" aria-label={p.balance+' כוכבים'}><Icon name="star" size={28}/><b dir="ltr">{p.balance.toLocaleString('he-IL')}</b></span></Button>

      {p.streak!==undefined&&<Button className="fire-pill" title={status} aria-label={'מרכז ההתמדה · '+status}
        data-lit={p.done} onClick={p.journey}><Icon name="flame" size={25}/>{p.streak}{p.rest&&<Icon name="shield" size={19}/>}</Button>}</>}</>);
}
export function accountSettings(host: Element, handle: string, zone: () => void, change: () => void, rotate: () => void) {
  mount(host, <><Button onClick={zone}>אזור הזמן של המשפחה</Button>
    <p>שם המשתמש שלך · {handle}</p><Button onClick={change}>החלפת סיסמה</Button>
    <Button onClick={rotate}>יצירת מפתח שחזור חדש</Button></>);
}
function Heading({ icon, children }: { icon: string; children: ReactNode }) {
  return <h2 className="studio-heading"><Icon name={icon} size={36}/><span>{children}</span></h2>;
}
function MedalShelf({items}:{items: { days: number }[]}) {
  return (<><Heading icon="medal">ההישגים שלי</Heading>
    {items.length === 0 && <p>כאן יופיעו המדליות שייפתחו בדרך</p>}
    {items.map((item, i) => <div className="milestone" key={i}><Icon name="medal" size={48}/>
      <b>{item.days} ימי התמדה</b></div>)}</>);
}
interface OrderTile {
  id: number; title: string; status: string; label: string; price: number; image?: string; icon: string;
}
export function collection(host: Element, items: OrderTile[], shop: () => void) {
  const groups = [
    { title: 'בדרך אליי', pending: true },
    { title: 'האוסף שלי', pending: false }
  ];
  mount(host, <><Heading icon="gift">הפרסים שלי</Heading>
    {!items.length && <section className="empty-collection"><Icon name="gift" size={100}/>
      <h2>האוסף שלך מתחיל כאן</h2><Button onClick={shop}>לבחירת פרס בחנות</Button></section>}
    {groups.map(group => {
      const orders = items.filter(item => ['pending', 'approved'].includes(item.status) === group.pending);
      if (!orders.length) return null;
      return <section key={group.title}><h3>{group.title}</h3><div className="collection-grid">{orders.map(item =>
        <article key={item.id} className="collectible" data-status={item.status}>
          {item.image ? <img src={item.image} width={76} height={76} alt=""/> : <Icon name={item.icon} size={76}/>}
          <span className="status-chip">{item.label}</span><h3>{item.title}</h3>
          <span className="star-amount" aria-label={item.price+' כוכבים'}><Icon name="star" size={20}/><b>{item.price}</b></span>
        </article>)}</div></section>;
    })}</>);
}

export function medals(host:Element, items:{days:number}[]){mount(host,<MedalShelf items={items}/>);}
export function boardConfig(host:Element,props:ConfigProps){mount(host,<BoardConfig {...props}/>);}
export function quest(host:Element,team:TeamProps){const root=createRoot(host);roots.set(host,root);root.render(<Quest item={team.items[0]} team={team} preview={team.preview}/>);}
export function board(host:Element,props:BoardProps){mount(host,<Board {...props}/>);}
export function historyPage(host:Element,props:HistoryProps){mount(host,<History {...props}/>);}
export function parentHome(host:Element,props:ParentProps){mount(host,<ParentHome {...props}/>);}
export function childHome(host:Element,props:ChildProps){mount(host,<ChildHome {...props}/>);}
export function center(host:Element,props:CenterProps){mount(host,<Center {...props}/>);}
export function journeyAdmin(host:Element,props:AdminProps){mount(host,<JourneyAdmin {...props}/>);}
export function team(host:Element,props:TeamProps){mount(host,<Team {...props}/>);}
export function journey(host:Element, props:JourneyProps, items:{days:number}[]){
  mount(host,<Journey {...props}>{items.length>0 && <MedalShelf items={items}/>}</Journey>);
}
