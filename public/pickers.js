// Keep the underlying select as the form value while exposing touch-sized options.
function enhancePicker(select){
 if(select.dataset.enhanced)return;select.dataset.enhanced='1';
 const root=document.createElement('div');root.className='choice-control';
 const trigger=document.createElement('button');trigger.type='button';trigger.className='choice-trigger';trigger.setAttribute('aria-expanded','false');
 const list=document.createElement('div');list.className='choice-list';list.hidden=true;
 select.after(root);root.append(trigger,list);select.classList.add('value-control');select.tabIndex=-1;
 const label=select.ariaLabel||select.closest('label')?.firstChild?.textContent||'בחירה';
 function paint(){trigger.textContent=Array.from(select.selectedOptions,o=>o.textContent).join(' · ')||'בחירה';trigger.setAttribute('aria-label',label+' · '+trigger.textContent);for(const [i,b] of [...list.children].entries())b.setAttribute('aria-pressed',String(!!select.options[i]?.selected));}
 function close(){list.hidden=true;trigger.setAttribute('aria-expanded','false');}
 function open(){for(const other of document.querySelectorAll('.choice-list:not([hidden])'))if(other!==list){other.hidden=true;other.previousSibling.setAttribute('aria-expanded','false');}list.replaceChildren();for(const option of select.options){const b=document.createElement('button');b.type='button';b.textContent=option.textContent;b.disabled=option.disabled;b.onclick=()=>{if(select.multiple)option.selected=!option.selected;else select.value=option.value;select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));paint();if(!select.multiple){close();trigger.focus();}};list.append(b);}list.hidden=false;trigger.setAttribute('aria-expanded','true');paint();}
 trigger.onclick=()=>list.hidden?open():close();root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();close();trigger.focus();}});select.addEventListener('change',paint);select.addEventListener('invalid',e=>{e.preventDefault();open();trigger.focus();});new MutationObserver(paint).observe(select,{childList:true});paint();
}
new MutationObserver(mutations=>{for(const m of mutations)for(const added of m.addedNodes){if(added.nodeType!==1)continue;if(added.matches('select'))enhancePicker(added);for(const s of added.querySelectorAll('select'))enhancePicker(s);}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('pointerdown',e=>{for(const d of document.querySelectorAll('.choice-control'))if(!d.contains(e.target)&&!d.lastChild.hidden){d.lastChild.hidden=true;d.firstChild.setAttribute('aria-expanded','false');}});

