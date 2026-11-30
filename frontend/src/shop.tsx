import {CreationButton} from './components';
import { Button } from './components';

type Act = (button: HTMLButtonElement, operation: string, id: number, message: string) => void;
interface Reward {
  id: number; title: string; description: string; price: number; stock: number; cap: number;
  active: boolean; icon: string; iconUrl?: string; image?: string; color: string;
}
interface Order { id: number; child: number; title: string; reward: number; status: string; price: number }
export interface ShopProps {
  adult: boolean; rewards: Reward[]; orders: Order[]; balance: number; pins: { reward: number; priority: boolean }[];
  requestsOpen:boolean; toggleRequests:()=>void; filter: string; select: (id: string) => void; create: () => void; templates: () => void;
  remove:(id:number)=>void; edit: (id: number) => void; buy: (id: number) => void; act: Act;
  who: (id: number) => string; labels: Record<string,string>;
}
function RewardRow({ reward: r, shop }: { reward: Reward; shop: ShopProps }) {
  const pin = shop.pins.find(p=>p.reward===r.id);
  const orders = shop.orders.filter(o=>o.reward===r.id);
  const missing = r.price-shop.balance;
  const capped = r.cap>0 && orders.filter(o=>['approved','delivered'].includes(o.status)).length>=r.cap;
  const unavailable = capped ? 'הגעת למגבלת המימוש' : !r.active || !r.stock ? 'אזל מהמלאי'
    : orders.some(o=>o.status==='pending') ? 'ממתין לאישור' : missing>0 ? 'חסרות '+missing+' כוכבים' : '';
  const stock = r.stock ? 'זמין' : 'אזל מהמלאי';
  const dot=(enabled:boolean,label:string)=><i className="status-dot" data-on={!!enabled} role="img" title={label} aria-label={label}/>;
  return <article className="row reward-card" data-reward={r.id} style={{borderInlineStart:'5px solid '+r.color}}>
    {r.image ? <img src={r.image} width={52} height={52} alt=""/> : r.iconUrl ? <img src={r.iconUrl}
      className="brand-art" width={48} height={48} draggable={false} alt=""/> : <span className="icon">{r.icon}</span>}
    <div className="details"><b>{r.title}</b><p>{r.description}</p></div><b className="points">{r.price} ⭐</b>
    {shop.adult ? <><small>{r.active?'מלאי '+r.stock:'מוסתר'}</small>{dot(r.active,r.active?'פעיל':'מוסתר')}
      <Button onClick={e=>shop.act(e.currentTarget,'visibility',r.id,'החנות עודכנה')}>{r.active?'הסתרה מהחנות':'החזרה לחנות'}</Button>
      <Button onClick={()=>shop.edit(r.id)}>עריכה</Button><Button kind="caution" onClick={()=>shop.remove(r.id)}><img src="/icons/delete.png" width={22} height={22} alt=""/>מחיקה לצמיתות</Button></> :
      <><span className="stock-state">{dot(r.stock>0,stock)}{stock}</span>
      <Button onClick={e=>shop.act(e.currentTarget,pin?.priority?'unpin':'pin',r.id,'יעד החיסכון עודכן')}>
        {pin?.priority?'הסרת היעד':pin?'הפיכה ליעד ראשי':'📌 נעיצת יעד'}</Button>
      {pin && !pin.priority && <Button onClick={e=>shop.act(e.currentTarget,'unpin',r.id,'היעד הוסר')}>הסרת נעיצה</Button>}
      <Button disabled={!!unavailable} onClick={()=>shop.buy(r.id)}>{unavailable||'מימוש ב־'+r.price+' ⭐'}</Button></>}
  </article>;
}
function Orders({shop,history,status}:{shop:ShopProps;history:boolean;status?:string}) {
  const operations:Record<string,string[][]>={pending:[['accept','אישור וחיוב','הפרס אושר'],['decline','דחייה','הבקשה נדחתה']],
    approved:[['deliver','סופק','האספקה נרשמה'],['cancel','ביטול והחזר','הכוכבים הוחזרו']]};
  return <><h2>{history?'היסטוריית פרסים':status==='approved'?'אושר וממתין למסירה':'ממתין לאישור'}</h2>
    {shop.orders.filter(o=>history?!operations[o.status]:o.status===status).map(o=><article key={o.id} className="row">
      <img src="/icons/gift.png" className="brand-art" alt="" width={48} height={48} draggable={false}/>
      <div className="details"><b>{o.title}</b><p>{!history && shop.who(o.child)+' · '}{({approved:'אושר וממתין למסירה',delivered:'נמסר לילד',pending:'ממתין לאישור',declined:'נדחה'} as Record<string,string>)[o.status]||shop.labels[o.status]}</p></div>
      <b className="points">{o.price} ⭐</b>
      {operations[o.status]?.map(([op,label,message])=><Button key={op} onClick={e=>shop.act(e.currentTarget,op,o.id,message)}>{label}</Button>)}
    </article>)}</>;
}
export function Shop(props: ShopProps) {
  const {adult,filter}=props;
  const tabs=[['active','פעילים'],['hidden','מוסתרים'],['completed','היסטוריית מימושים']];
  const rows=props.rewards.filter(r=>adult?['active','hidden'].includes(filter)&&!!r.active===(filter==='active'):r.active);
  const pending=props.orders.filter(o=>['pending','approved'].includes(o.status)).length;
  return <>{adult&&<section className="shop-approvals"><Button aria-expanded={props.requestsOpen} onClick={props.toggleRequests}><img src="/icons/gift.png" width={26} height={26} alt=""/>בקשות למימוש פרסים · <b className="open-count">{pending}</b></Button>{props.requestsOpen&&<><Orders shop={props} history={false} status="pending"/><Orders shop={props} history={false} status="approved"/></>}</section>}<h2>חנות הפרסים</h2>
    {adult && <><CreationButton onClick={props.create}>פרס חדש</CreationButton><CreationButton templates onClick={props.templates}>תבניות פרסים</CreationButton>
      <div className="segments">{tabs.map(([id,label])=><Button key={id} aria-pressed={filter===id} onClick={()=>props.select(id)}>{label}</Button>)}</div></>}
    {rows.map(r=><RewardRow key={r.id} reward={r} shop={props}/>)}
    {!props.rewards.some(r=>adult||r.active) && <p>הפרסים שהמבוגר יוסיף יופיעו כאן</p>}
    {adult && filter==='completed' && <Orders shop={props} history={filter==='completed'}/>}</>;
}
