import {db,one,run,check,number} from './store.mjs';
import {starter} from './rework.mjs';
db.exec('CREATE TABLE IF NOT EXISTS streak_defaults(family TEXT PRIMARY KEY REFERENCES families,template TEXT NOT NULL)');
const presets={gentle:[1,3,3,2],steady:[1,5,5,5],advanced:[2,8,7,8]};
export function validatePreset(k){check(Object.hasOwn(presets,k));}
db.exec('CREATE TABLE IF NOT EXISTS streak_preset_settings(family TEXT REFERENCES families,template TEXT, minimum INTEGER, goal INTEGER, days INTEGER, amount INTEGER,PRIMARY KEY(family,template))');
const names={gentle:'התחלה קלה',steady:'שגרה',advanced:'אתגר'};
export function presetList(family){return Object.entries(presets).map(([key,values])=>{
 const [minimum,goal,days,amount]=values;
 return {key,name:names[key],minimum,goal,days,amount,...one('SELECT minimum,goal,days,amount FROM streak_preset_settings WHERE family=? AND template=?',family,key)};
});}
export function editPreset(family,b){validatePreset(b.template);const values=['minimum','goal','days','amount'].map((k,i)=>number(Number(b[k]),i===3?0:1));
 run('INSERT OR REPLACE INTO streak_preset_settings VALUES(?,?,?,?,?,?)',family,b.template,...values);}
export function applyPreset(id,k){validatePreset(k);const family=one('SELECT family FROM users WHERE id=?',id).family;
 const {minimum,goal,days,amount}=presetList(family).find(p=>p.key===k);
 run('INSERT OR IGNORE INTO child_options(child) VALUES(?)',id);run('UPDATE child_options SET minimum=?,weeklyGoal=?,rule=? WHERE child=?',minimum,goal,JSON.stringify({...starter,days,amount,tiers:days===14?[]:[[14,10]]}),id);}
export const defaultPreset=f=>one('SELECT template FROM streak_defaults WHERE family=?',f)?.template;
