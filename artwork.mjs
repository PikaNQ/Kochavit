import {check} from './store.mjs';
export function artwork(value){
 if(!value)return '';
 check(typeof value==='string'&&value.length<=65536,'התמונה גדולה מדי');
 const prefix='data:image/jpeg;base64,';
 check(value.startsWith(prefix),'יש לבחור תמונה תקינה');
 const image=Buffer.from(value.slice(prefix.length),'base64');
 check(image[0]===255&&image[1]===216&&image.at(-2)===255&&image.at(-1)===217,'התמונה אינה תקינה');
 return value;
}
