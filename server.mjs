import {familyState} from './family-systems.mjs';
import {maintenance} from './operator.mjs';
import http from 'node:http';
import {networkInterfaces} from 'node:os';
import {readFileSync} from 'node:fs';
import {dateKey} from './bank.mjs';
import {rollWeek,weeklyState} from './weekly.mjs';
import {home,check,all,one} from './store.mjs';
import {current,accounts,authActions} from './accounts.mjs';
import {act} from './actions.mjs';
const remote=process.env.PUBLIC_ORIGIN;
if(remote && new URL(remote).origin!==remote)throw Error('PUBLIC_ORIGIN must be an exact origin');
if(remote && !remote.startsWith('https://'))throw Error('HTTPS required');
const files={'/quest-builder.js':'quest-builder.js','/ui.css':'ui.css','/fonts/ui-Regular.woff':'fonts/ui-Regular.woff','/fonts/ui-Bold.woff':'fonts/ui-Bold.woff','/screens.js':'screens.js','/polish.js':'polish.js','/polish.css':'polish.css','/workshop.js':'workshop.js','/journey.js':'journey.js','/design.css':'design.css','/pickers.js':'pickers.js','/activity.js':'activity.js','/studio.js':'studio.js','/icons.js':'icons.js','/bank.js':'bank.js','/sw.js':'sw.js','/':'index.html','/style.css':'style.css','/app.js':'app.js','/icon.png':'icon.png','/manifest.webmanifest':'manifest.webmanifest'};
const types={woff:'font/woff',html:'text/html',css:'text/css',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'};
function localInterfaces(){try{return networkInterfaces();}catch{return {};}}
const weekCache=new Map();
function weekly(family,force=false){const zone=one('SELECT zone FROM families WHERE id=?',family).zone,day=dateKey(new Date(),zone),last=weekCache.get(family);
 if(!force&&last?.day===day&&last.zone===zone)return last.body;const body=rollWeek(family);weekCache.set(family,{zone,day,body});return body;}
const listeners=new Map();
setInterval(()=>{for(const {family} of all('SELECT DISTINCT family FROM weekly_records WHERE closed=0')){const last=weekCache.get(family);weekly(family);if(last!==weekCache.get(family))changed(family);}},30000).unref();
function changed(family){for(const res of listeners.get(family)||[])res.write('data: refresh\n\n');}
const server=http.createServer(async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 try{
 if(req.method==='GET'&&/^\/icons\/[a-z0-9-]+\.(png|jpg|webp|svg)$/.test(req.url)){try{const bytes=readFileSync(new URL('./public'+req.url,import.meta.url));res.setHeader('Content-Type',req.url.endsWith('svg')?'image/svg+xml':req.url.endsWith('webp')?'image/webp':req.url.endsWith('jpg')?'image/jpeg':'image/png');return res.end(bytes);}catch{return send(404,{});}}
 if(req.method==='GET'&&Object.hasOwn(files,req.url)){const f=files[req.url];res.setHeader('Content-Type',types[f.split('.').pop()]);return res.end(readFileSync(new URL('./public/'+f,import.meta.url)));}
 if(req.method==='GET'&&req.url==='/version')return res.end('kochavit-0.7.7');
 const u=current(req);
 if(req.method==='GET'&&req.url==='/api/changes'){
   check(u?.family,'יש להתחבר',401);
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});res.write(': ready\n\n');
   const group=listeners.get(u.family)||new Set();listeners.set(u.family,group);group.add(res);
   const timer=setInterval(()=>{if(!current(req))res.end();else res.write(': heartbeat\n\n');},20000);
   res.on('close',()=>{clearInterval(timer);group.delete(res);if(!group.size)listeners.delete(u.family);});return;
 }
 if(req.method==='GET'&&req.url==='/api/home'){if(!u)return send(200,{user:null});const board=u.family?weekly(u.family):null;const state=home(u);familyState(u,state);if(u.family)weeklyState(u,state,board);if(u.role==='adult')state.links=remote?[remote]:Object.values(localInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal).map(a=>'http://'+a.address+':'+server.address().port);return send(200,state);}
 check(req.method==='POST'&&req.url.startsWith('/api/'),'לא נמצא',404);check(req.headers['content-type']==='application/json'&&(!req.headers.origin||req.headers.origin===(remote||'http://'+req.headers.host)),'בקשה נדחתה',403);
 const chunks=[];let length=0;for await(const c of req){length+=c.length;check(length<=(['/api/task','/api/reward'].includes(req.url)?76000:8192),'בקשה גדולה מדי',413);chunks.push(c);}
 const b=JSON.parse(Buffer.concat(chunks));check(b&&typeof b==='object');const action=req.url.slice(5);
 if(action==='maintenance')return send(200,maintenance(req,b));
 if(u?.family)weekly(u.family);
 if(authActions.includes(action)){const data=accounts(action,b,req,res,u);if(u?.family){weekly(u.family,true);changed(u.family);}return send(200,data);}
 check(u,'יש להתחבר',401);check(u.family,'יש ליצור משפחה תחילה',403);act(action,b,u);weekly(u.family,true);changed(u.family);send(200,{ok:true});
 }catch(e){if(!e.status&&!(e instanceof SyntaxError))console.error(e.message);send(e.status||(e instanceof SyntaxError?400:500),{error:e.status?e.message:'הפעולה לא הושלמה. בדוק את הנתונים ונסה שוב'});}
});
server.listen(Number(process.env.PORT||4175),process.env.FAMILY_LAN==='1'?'0.0.0.0':'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));

