import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const tmp=()=>mkdtempSync(join(tmpdir(),'kochavit-ui-'));
const dataDir=tmp();
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,QUEST_DATA:dataDir,PORT:'0'}});
const url=String((await once(server.stdout,'data'))[0]).trim(),processes=[server],errors=[];
async function browser(phone){
 const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+tmp(),'about:blank']);processes.push(edge);
 const endpoint=await new Promise((r,j)=>{edge.stderr.on('data',s=>{const m=String(s).match(/DevTools listening on (ws:\/\/\S+)/);if(m)r(m[1]);});setTimeout(()=>j(Error('browser unavailable')),10000).unref();});
 const tabs=await(await fetch('http://'+new URL(endpoint).host+'/json/list')).json();
 const ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const handlers=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);handlers.get(m.id)?.(m.result);handlers.delete(m.id);};
 const call=(method,params={})=>new Promise(r=>{handlers.set(++id,r);ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.result.description);return r.result.value;};
 await call('Runtime.enable');await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});if(phone)await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await call('Page.navigate',{url});
 async function wait(expr){for(let i=0;i<110;i++){if(await ev('Boolean('+expr+')'))return;await new Promise(r=>setTimeout(r,100));}throw Error(expr);}
 const selector=text=>"Array.from(document.querySelectorAll('button')).find(b=>b.textContent==="+JSON.stringify(text)+"&&b.offsetWidth)";
 const click=async text=>{await ev("(()=>{const d=document.querySelector('#nav .more');if(d&&Array.from(d.querySelectorAll('button')).some(b=>b.textContent==="+JSON.stringify(text)+"))d.open=true;})()");if(!await ev('!!'+selector(text))&&await ev('state.user?.role===\'adult\' && adultMenu.some(m=>m[1]==='+JSON.stringify(text)+')'))await ev('sharedMenu()');await wait('!!'+selector(text));await ev(selector(text)+'.click()');};
 async function fill(values){await ev('(()=>{const f=document.querySelector("#form");for(const [k,v] of Object.entries('+JSON.stringify(values)+')){const input=f.elements.namedItem(k);input.value=v;input.dispatchEvent(new Event("input",{bubbles:true}));}f.requestSubmit();})()');}
 async function mobile(width){await call('Emulation.setDeviceMetricsOverride',{width,height:720,deviceScaleFactor:1,mobile:true});await ev('render()');}
 async function fits(){const result=await ev("(()=>{const dlg=document.querySelector('dialog[open]');if(document.documentElement.scrollWidth>innerWidth+1)return 'page';if(dlg&&(dlg.scrollWidth>dlg.clientWidth+1||dlg.getBoundingClientRect().right>innerWidth+1||dlg.getBoundingClientRect().left< -1))return 'dialog';return ''})()");if(result)throw Error('mobile overflow: '+result);}
 async function shot(name){if(!process.env.SHOTS)return;await new Promise(r=>setTimeout(r,500));writeFileSync(join(process.env.SHOTS,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));}return {wait,ev,click,fill,mobile,fits,shot,desktop:()=>call('Emulation.setDeviceMetricsOverride',{width:1280,height:860,deviceScaleFactor:1,mobile:false})};
}
try {
 const page=await browser(true);
 const samples=[];
 for(let i=0;i<5;i++){
  await page.ev('location.reload()');
  await new Promise(resolve=>setTimeout(resolve,250));
  await page.wait("document.querySelector('#page button') && performance.getEntriesByType('navigation')[0].loadEventEnd>0");
  await page.ev("window.sampleFrames=[];let last=0;requestAnimationFrame(function tick(t){if(last)sampleFrames.push(t-last);last=t;if(sampleFrames.length<60)requestAnimationFrame(tick)})");
  await page.wait('window.sampleFrames?.length===60');
  samples.push(await page.ev("({loadMs:performance.getEntriesByType('navigation')[0].loadEventEnd,heapBytes:performance.memory.usedJSHeapSize,idleFrameP95Ms:[...sampleFrames].sort((a,b)=>a-b)[56]})"));
 }
 writeFileSync(process.argv[2],JSON.stringify({page:'login',browser:'Headless Edge',width:390,samples},null,2));
} finally {for(const process of processes)process.kill();}