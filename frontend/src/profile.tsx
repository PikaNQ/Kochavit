import {useState} from 'react';
import {Button} from './components';

type Look=Record<string,string>;
export interface ProfileProps {
  parent?:boolean;embedded?:boolean;name:string; avatar:string; initial:Look; defaults:Look; palette:Record<string,string>;
  avatars:string[]; sets:string[]; save:(look:Look)=>void;
}
const labels:Record<string,string>={accent:'צבע אישי',frame:'מסגרת',back:'רקע לאווטאר',banner:'באנר',card:'כרטיס אישי'};
export function Profile({name,avatar,initial,defaults,palette,avatars,sets,save,embedded,parent}:ProfileProps){
  const [look,setLook]=useState<Look>({...defaults,...initial,avatar});
  const [group,setGroup]=useState(parent?0:Math.max(0,Math.floor(avatars.indexOf(avatar)/20)));
  const choices:Record<string,string[][]>={
    accent:Object.keys(palette).map((key,i)=>[key,['סגול','כחול','ורוד','ירוק','כתום','טורקיז','זהב','שזיף','כחול לילה','אלמוג'][i]]),
    frame:[['plain','חלקה'],['gold','זהב'],['orbit','מסלול']],
    back:[['lilac','לילך'],['mint','מנטה'],['peach','אפרסק'],['lagoon','לגונה'],['dusk','שעת ערב'],['petal','עלי כותרת']],
    banner:[['space','כוכבים'],['sea','גלים'],['dawn','זריחה'],['magic','קסם'],['forest','טבע'],['fire','אש'],['ice','קרח'],['game','גיימינג'],['rainbow','קשת']],
    card:[['round','מעוגל'],['ticket','כרטיס']]
  };
  choices.frame.push(...[["ring-1-1","סגול שקוף"],["ring-1-2","פנינה"],["ring-1-3","כוכבים זהובים"],["ring-1-4","הילה זהובה"],["ring-1-5","עננים רכים"],["ring-1-6","סרטי פסטל"],["ring-1-7","חרוזים"],["ring-1-8","קשת עדינה"]],...(parent?[["ring-2-1","עלי דפנה"],["ring-2-2","כתר מלכות"],["ring-2-3","גביע מכונף"],["ring-2-4","להבה"],["ring-2-5","גבישי קרח"],["ring-2-6","שובל כוכב"],["ring-2-7","מגן"],["ring-2-8","תיבת אוצר"]]:[["ring-3-1","גלקסיה"],["ring-3-2","שונית"],["ring-3-3","חורשה קסומה"],["ring-3-4","דרקון"],["ring-3-5","ממתקים"],["ring-3-6","ניאון"],["ring-3-7","זריחה בעננים"],["ring-3-8","ירח"]]));
  if(!parent)choices.banner.push(["grove","חורשה"],["lake","אגם"],["twilight","דמדומים"]);
  if(parent){
    choices.banner=[['space','שמי לילה'],['office','שולחן עבודה'],['teal','צמיחה'],['sunlight','אור בוקר'],['planner','יומן'],['clouds','עננים'],['grove','חורשה'],['lake','אגם'],['meadow','נדנדה'],['savings','חיסכון'],['cup','גביע'],['twilight','דמדומים'],...choices.banner.filter(c=>c[0]===look.banner&&c[0]!=='space')];
    choices.frame.push(['silver','כסף'],['laurel','דפנה']);
  }
  function change(value:Look){setLook(value);if(embedded)save(value);}
  const pick=(key:string,value:string)=>change({...look,[key]:value});
  return <section className="profile-studio"><div aria-label="תצוגה מקדימה" className="look-preview" data-banner={look.banner} data-frame={look.frame} data-back={look.back} data-card={look.card}
    style={{borderInlineStartColor:palette[look.accent]}}>
    <span className="profile-face">{avatars.includes(look.avatar)?<img className="brand-art" alt="" src={'/icons/'+look.avatar+'.png'} width={68} height={68}/>:<span className="emoji-face">{look.avatar}</span>}</span>
    <b>{name||'הפרופיל שלי'}</b></div><fieldset><legend>אווטאר</legend>
    <div className="swatches">{sets.map((set,i)=><Button key={set} aria-pressed={i===group} onClick={()=>setGroup(i)}>{set}</Button>)}</div>
    <div className="avatar-grid">{(parent?avatars:avatars.slice(group*20,group*20+20)).map(value=><Button key={value} aria-label={sets[group]+' '+value.split('-')[1]}
      aria-pressed={look.avatar===value} onClick={()=>pick('avatar',value)}><img className="brand-art" width={48} height={48} alt="" src={'/icons/'+value+'.png'}/></Button>)}</div>
    {!parent&&<div className="swatches">{['🦊','🐱','🐼','🐸','🐯'].map(value=><Button key={value} aria-pressed={look.avatar===value} onClick={()=>pick('avatar',value)}>{value}</Button>)}</div>}
    </fieldset>{Object.entries(choices).map(([key,items])=><fieldset key={key}><legend>{labels[key]}</legend>
      <div className="swatches">{items.map(([value,label])=><Button key={value} aria-pressed={look[key]===value}
        className={key==='banner'?'theme-tile':undefined} data-banner={key==='banner'?value:undefined}
        onClick={()=>pick(key,value)}><i aria-hidden="true" className={'sample sample-'+key} data-value={value} data-banner={key==='banner'?value:undefined} style={key==='accent'?{background:palette[value]}:undefined}/>{label}</Button>)}</div></fieldset>)}
    {!embedded && <Button onClick={()=>save(look)}>שמירת העיצוב</Button>}
    <Button onClick={()=>{change({...defaults,avatar:parent?'parent-1':'🦊'});setGroup(0);}}>חזרה לברירת המחדל</Button></section>;
}
