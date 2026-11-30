const iconFiles=Object.fromEntries('home tasks shop gift profile history goal flame bonus family children settings add edit delete hide archive approve restore wallet trophy challenge bell help'.split(' ').map(k=>[k,'/icons/'+k+'.png']));
const iconRoles={overview:'home',mine:'gift',economy:'wallet',kid:'profile',streaks:'flame',team:'challenge',board:'trophy',coins:'bonus',subtract:'wallet',deposit:'add'};
function art(key,size=42){const img=document.createElement('img');img.src=iconFiles[iconRoles[key]||key]||iconFiles.help;img.alt='';img.className='brand-art';img.width=img.height=size;img.draggable=false;return img;}
function artButton(key,label,fn){const b=button(label,fn);b.prepend(art(key,25));return b;}

const avatarSets=['חיות','קסם','חלל','חברים','הרפתקה'];
const avatars05=Array.from({length:84},(_,i)=>'av'+(1+Math.floor(i/20))+'-'+(1+i%20));
const imageKeys='star pig income expense calc chart minus plus copy layers flag filter search invite link key logout repeat pending reject yes gear sliders group medal crown calendar boost locked unlocked shield handshake gaming screen meal candy toy outing film shopping book study broom chef sport tooth pet plant bag bed'.split(' ');
for(const k of [...imageKeys,...avatars05])iconFiles[k]='/icons/'+k+'.png';
const itemImages={'🎮':'gaming','🎬':'film','🎁':'gift','🍕':'meal','🧸':'toy','🎟️':'outing','📚':'book','🧹':'broom','🌱':'plant','✏️':'study','🪥':'tooth','⚽':'sport','🍳':'chef','🐱':'pet','🎨':'bonus','🛏️':'bed'};
const parentFaces=Array.from({length:26},(_,i)=>'parent-'+(i+1));
for(const key of [...parentFaces,'template','notice-task','notice-info','notice-reward','create-plus'])iconFiles[key]='/icons/'+key+'.png';
function portrait(value,size=54){return (avatars05.includes(value)||parentFaces.includes(value))?art(value,size):node('span',value||'🦊','emoji-face');}
function itemArt(item,size=64){if(item.image){const im=node('img');im.src=item.image;im.width=im.height=size;im.alt='';return im;}return art(itemImages[item.icon]||'gift',size);}
function stars(n,size=28){const wrap=node('span',null,'star-amount');wrap.ariaLabel=n+' כוכבים';wrap.append(art('star',size),node('b',typeof n==='number'?n.toLocaleString('he-IL'):String(n)));return wrap;}
