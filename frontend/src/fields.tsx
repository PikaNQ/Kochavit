import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';

type Field=[string,string,(string|[string|number,string][])?,(string|number)?];
const roots=new Set<Root>();
export function clearFields(){
  for(const root of roots)root.unmount();
  roots.clear();
}
export function fields(form:HTMLFormElement, descriptors:Field[], action:string){
  for(const [key,label,kind='text',value=''] of descriptors){
    const host=document.createElement('label');
    form.append(host);
    const root=createRoot(host);
    roots.add(root);
    const required=!['description','category','starts','ends'].includes(key);
    const multiple=key==='children';
    const complete=key==='login'?'username':key==='confirm'?'new-password':key==='secret'?(action==='login'?'current-password':'new-password'):undefined;
    flushSync(()=>root.render(<>{label}{Array.isArray(kind)?
      <select name={key} multiple={multiple} required={required}
        defaultValue={value===''?undefined:multiple?[String(value)]:String(value)}>
        {kind.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select>:
      <input type={kind} name={key} required={required} autoComplete={complete} defaultValue={value}
        min={kind==='number'?(key==='delta'?-100000:(['stock','cap'].includes(key)||(action==='streakTemplate'&&key==='amount'))?0:1):undefined}
        max={kind==='number'?100000:undefined}/>}</>));
  }
}
