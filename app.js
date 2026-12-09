const K='ruta-dibujo-v4';
const DEFSCHED=()=>({days:[0,1,2,3,4,5,6],per:1,start:'2026-12-14',fromIdx:0,past:[]});
const DEFCAL=()=>({time:'20:00',min:25,remind:10,target:'dedicated',auto:false});
const DEF=()=>({done:{},chk:{},hist:{},folders:{},theme:'dark',acc:'#14b8a6',drv:null,free:false,sched:DEFSCHED(),cal:DEFCAL()});
let S=DEF(),EV={},persist=true,idbOK=true,sel=0,viewMod=0,view='panel',q='',err='',msg='',upMsg='',menu=false,confirmReset=false,draft=null,PL=[],calMsg='',calKind='m',calBusy=false;
try{const r=localStorage.getItem(K);if(r)S=Object.assign(DEF(),JSON.parse(r))}catch(e){persist=false}
const fixS=()=>{if(!S.sched||!S.sched.days||!S.sched.days.length)S.sched=DEFSCHED();S.cal=Object.assign(DEFCAL(),S.cal||{})};
fixS();
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S));return true}catch(e){persist=false;return false}};
let idb=null;
try{idb=new Promise((ok,no)=>{const r=indexedDB.open('ruta-dibujo',2);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('ev'))r.result.createObjectStore('ev')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch(e){idbOK=false}
const idbAll=async()=>{const db=await idb;return new Promise((ok,no)=>{const o={};const c=db.transaction('ev').objectStore('ev').openCursor();c.onsuccess=e=>{const x=e.target.result;if(x){o[x.key]=x.value;x.continue()}else ok(o)};c.onerror=()=>no(c.error)})};
const idbSet=async(k,v)=>{const db=await idb;return new Promise((ok,no)=>{const t=db.transaction('ev','readwrite');t.objectStore('ev').put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})};
const idbClear=async()=>{const db=await idb;return new Promise((ok,no)=>{const t=db.transaction('ev','readwrite');t.objectStore('ev').clear();t.oncomplete=ok;t.onerror=()=>no(t.error)})};
const saveEv=async i=>{if(!idbOK)return;try{await idbSet(i,EV[i])}catch(e){idbOK=false}};
const h=(t,a,...c)=>{const e=document.createElement(t);for(const k in (a||{})){if(k==='style')e.style.cssText=a[k];else if(k.slice(0,2)==='on')e.addEventListener(k.slice(2),a[k]);else if(k==='class')e.className=a[k];else e.setAttribute(k,a[k])}c.flat().forEach(x=>{if(x===false||x==null||x==='')return;e.append(x.nodeType?x:document.createTextNode(String(x)))});return e};
const ic=n=>h('i',{class:'ti ti-'+n,'aria-hidden':'true'});
const pad=n=>String(n).padStart(2,'0');
const clean=s=>String(s).replace(/[\\/:*?"<>|]/g,'-');
const ld=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const back=n=>{const d=new Date();d.setDate(d.getDate()-n);return ld(d)};
const DN=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MN=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const pd=s=>new Date(s+'T12:00:00');
function fmt(r){
if(!r)return '';
const a=pd(r.a),b=pd(r.b);
if(r.a===r.b)return DN[a.getDay()]+' '+a.getDate()+' '+MN[a.getMonth()];
if(a.getMonth()===b.getMonth()&&a.getFullYear()===b.getFullYear())return a.getDate()+'–'+b.getDate()+' '+MN[b.getMonth()];
return a.getDate()+' '+MN[a.getMonth()]+'–'+b.getDate()+' '+MN[b.getMonth()];
}
const fmtFull=s=>{const d=pd(s);return DN[d.getDay()]+' '+d.getDate()+' '+MN[d.getMonth()]+' '+d.getFullYear()};
function planFor(sc,fromIdx,past){
const days=sc.days&&sc.days.length?sc.days:[0,1,2,3,4,5,6];
const per=Math.max(1,sc.per||1);
const res=[];
for(let i=0;i<fromIdx;i++)res.push((past&&past[i])||null);
const d=new Date((sc.start||'2026-12-14')+'T12:00:00');
const ok=x=>days.indexOf(x.getDay())>=0;
while(!ok(d))d.setDate(d.getDate()+1);
let cap=per;
for(let i=fromIdx;i<U.length;i++){
let mc=U[i].w?7:1;const a=ld(d);let b=a;
while(mc>0){
const use=Math.min(mc,cap);mc-=use;cap-=use;b=ld(d);
if(cap===0){d.setDate(d.getDate()+1);while(!ok(d))d.setDate(d.getDate()+1);cap=per}
}
res.push({a:a,b:b});
}
return res;
}
function slotsFor(sc,fromIdx){
const days=sc.days&&sc.days.length?sc.days:[0,1,2,3,4,5,6];
const per=Math.max(1,sc.per||1);
const d=new Date((sc.start||'2026-12-14')+'T12:00:00');
const ok=x=>days.indexOf(x.getDay())>=0;
while(!ok(d))d.setDate(d.getDate()+1);
let cap=per,cur=null;const out=[];
const nextDay=()=>{d.setDate(d.getDate()+1);while(!ok(d))d.setDate(d.getDate()+1);cap=per;cur=null};
for(let i=fromIdx;i<U.length;i++){
const tot=U[i].w?7:1;let left=tot;
while(left>0){
const use=Math.min(left,cap);left-=use;cap-=use;
if(!cur){cur={date:ld(d),parts:[]};out.push(cur)}
cur.parts.push({i:i,n:use,k:tot-left,tot:tot});
if(cap===0)nextDay();
}
}
return out;
}
const calc=()=>{PL=planFor(S.sched,S.sched.fromIdx,S.sched.past)};
const dl=i=>fmt(PL[i])||U[i].d;
const isOpen=i=>S.free||i===0||!!S.done[i-1];
const items=u=>u.c||(u.w?W:G);
const first=()=>{const i=U.findIndex((u,j)=>!S.done[j]);return i<0?U.length-1:i};
const doneN=()=>U.filter((u,i)=>S.done[i]).length;
const hasDrive=()=>!!(S.drv&&S.drv.url&&S.drv.key);
const folderName=i=>clean(pad(i+1)+' — '+T(U[i]));
const fileName=(i,k)=>'clase-'+pad(i+1)+'_'+ld(new Date())+'_'+k+'.jpg';
const bar=(p,c)=>h('div',{class:'pb'},h('i',{style:'width:'+Math.round(p)+'%;background:'+c}));
const shrink=(file,max,qual)=>new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',qual))};im.src=r.result};r.readAsDataURL(file)});
async function drive(body){
const c=S.drv;
const r=await fetch(c.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({key:c.key},body))});
return await r.json();
}
function buildEvents(){
const cc=S.cal,f=first();
const slots=slotsFor(S.sched,f);
const t0=ld(new Date());
const hm=cc.time.split(':').map(Number);
const page=location.origin+location.pathname;
const evs=[];
slots.forEach(sl=>{
if(sl.date<t0)return;
const ymd=sl.date.split('-').map(Number);
const mcs=sl.parts.reduce((a,p)=>a+p.n,0);
const st=new Date(ymd[0],ymd[1]-1,ymd[2],hm[0],hm[1]);
const en=new Date(st.getTime()+mcs*cc.min*60000);
const p0=sl.parts[0],u0=U[p0.i];
const title='Dibujo: '+T(u0)+(p0.tot>1?' ('+p0.k+'/'+p0.tot+')':'')+(sl.parts.length>1?' + '+(sl.parts.length-1)+' más':'');
const lines=[];
sl.parts.forEach(p=>{const u=U[p.i];lines.push((p.tot>1?'Semana '+dl(p.i)+' ('+p.k+'/'+p.tot+'): ':'')+(u.c?'[Control] ':'')+T(u));u.l.forEach(l=>lines.push(' - '+l.l+': '+l.url))});
lines.push('');
lines.push('Marca el checklist y sube tu evidencia en: '+page);
evs.push({title:title,start:st.toISOString(),end:en.toISOString(),desc:lines.join('\n'),remind:cc.remind});
});
return evs;
}
async function calSend(clearOnly){
if(!hasDrive()){calMsg='Primero activa la conexión con Google en la sección Drive.';calKind='er';renderContent();return}
if(calBusy)return;
calBusy=true;calKind='m';calMsg='Preparando…';renderContent();
try{
const target=S.cal.target;
const r0=await drive({action:'cal_clear',target:target});
if(!r0.ok)throw new Error(r0.error||'No se pudo limpiar el calendario');
if(clearOnly){calMsg='Quité '+r0.deleted+' eventos del calendario.';calKind='ok'}
else{
const evs=buildEvents();
for(let a=0;a<evs.length;a+=15){
calMsg='Agendando '+Math.min(a+15,evs.length)+' de '+evs.length+'…';renderContent();
const r=await drive({action:'cal_add',target:target,events:evs.slice(a,a+15)});
if(!r.ok)throw new Error(r.error||'Falló al agendar');
}
calMsg='Listo: '+evs.length+' eventos agendados en tu Google Calendar.';calKind='ok';
}
}catch(e){calMsg='No se pudo agendar: '+(e.message||e);calKind='er'}
calBusy=false;renderContent();
}
const applyTheme=()=>{document.documentElement.setAttribute('data-theme',S.theme);document.documentElement.style.setProperty('--acc',S.acc)};
const root=document.getElementById('root');
const side=h('aside',{class:'side'}),head=h('div',{class:'hd'}),content=h('div'),right=h('aside',{class:'right'});
const search=h('input',{type:'search',placeholder:'Buscar clase','aria-label':'Buscar clase',oninput:e=>{q=e.target.value.trim();renderHead();renderContent()}});
root.append(h('div',{class:'app'},side,h('main',{class:'main'},search,head,content),right));
function renderSide(){
side.className='side'+(menu?' open':'');
const nav=[['panel','layout-dashboard','Panel'],['modulos','books','Módulos'],['horario','calendar-time','Horario'],['evidencias','photo','Evidencias'],['drive','brand-google-drive','Drive'],['copia','download','Copia de seguridad']];
const sw=['#14b8a6','#2f80ed','#7e57c2','#f97316','#22c55e','#06b6d4','#ec4899'];
side.replaceChildren(
h('div',{class:'brand'},h('div',{class:'logo'},ic('pencil')),h('div',{class:'bt'},'Ruta de dibujo'),h('button',{class:'burger','aria-label':'Menú',onclick:()=>{menu=!menu;renderSide()}},ic('menu-2'))),
h('div',{class:'menu'},
nav.map(n=>h('div',{class:'mi'+(view===n[0]&&q.length<2?' on':''),onclick:()=>{view=n[0];q='';search.value='';menu=false;msg='';draft=null;render()}},ic(n[1]),n[2])),
h('div',{class:'sep'},'Enlaces'),
h('a',{class:'mi',href:PLAN,target:'_blank',rel:'noopener'},ic('file-text'),'Plan completo'),
h('a',{class:'mi',href:DRIVE,target:'_blank',rel:'noopener'},ic('folder'),'Material en Drive'),
h('div',{class:'sep'},'Apariencia'),
h('div',{class:'sws'},sw.map(c=>h('button',{class:'sw','aria-label':'Color '+c,style:'background:'+c,onclick:()=>{S.acc=c;save();applyTheme()}}))),
h('div',{class:'mi',onclick:()=>{S.theme=S.theme==='dark'?'light':'dark';save();applyTheme();renderSide()}},ic('moon'),S.theme==='dark'?'Modo claro':'Modo oscuro')));
}
function renderHead(){
const t={panel:'Panel',modulos:'Módulos',horario:'Horario de estudio',evidencias:'Evidencias',drive:'Evidencias en Drive',copia:'Copia de seguridad'};
const name=q.length>1?'Resultados de la búsqueda':t[view];
head.replaceChildren(h('div',{class:'ht'},name),h('div',{class:'bc'},'Ruta / Dibujo / '+name));
}
function linkBlock(l){
if(l.k==='yt'){
return h('div',{class:'media'},h('div',{class:'media-t'},l.l),h('div',{class:'video'},h('iframe',{src:'https://www.youtube-nocookie.com/embed/'+l.id,title:l.l,loading:'lazy',allow:'accelerometer; encrypted-media; picture-in-picture; fullscreen',allowfullscreen:'allowfullscreen'})),h('a',{class:'lnk',href:l.url,target:'_blank',rel:'noopener'},'Abrir en YouTube ↗'));
}
if(l.k==='pdf'||l.k==='folder'){
const isPdf=l.k==='pdf';
const box=h('div',{class:'media'});
const src=isPdf?'https://drive.google.com/file/d/'+l.id+'/preview':'https://drive.google.com/embeddedfolderview?id='+l.id+'#list';
const lbl=isPdf?'Ver el libro aquí':'Ver la carpeta aquí';
let fr=null;
const lk=h('a',{class:'lnk',href:l.url,target:'_blank',rel:'noopener'},'Abrir en Drive ↗');
const btn=h('button',{class:'btn',onclick:()=>{if(fr){fr.remove();fr=null;btn.textContent=lbl;return}fr=h('iframe',{class:isPdf?'book':'fold',src:src,title:l.l,loading:'lazy'});box.insertBefore(fr,lk);btn.textContent='Ocultar'}},lbl);
box.append(h('div',{class:'media-t'},l.l),btn,lk);
return box;
}
return h('div',null,h('a',{class:'lnk',href:l.url,target:'_blank',rel:'noopener'},l.l+' ↗'));
}
function lessonCard(){
const u=U[sel],o=isOpen(sel),it=items(u),fin=!!S.done[sel];
S.chk[sel]=S.chk[sel]||it.map(()=>false);EV[sel]=EV[sel]||[];
const card=h('div',{class:'card'});
card.append(h('div',{class:'h'},'Clase '+(sel+1)+' de '+U.length),h('div',{class:'m'},'Módulo '+(u.m+1)+' · '+MODS[u.m]+' · '+dl(sel)+(fin?' · completada':'')),h('div',{class:'ttl'},T(u)));
u.l.forEach(l=>card.append(linkBlock(l)));
if(!o){
card.append(h('div',{class:'wn'},'Puedes ver todo el material de esta clase. Para registrar tu avance, completa primero: '+T(U[sel-1])+'.'),
h('div',{class:'tools'},
h('button',{class:'btn',onclick:()=>{sel=first();viewMod=U[sel].m;err='';render();window.scrollTo(0,0)}},'Ir a mi clase pendiente'),
h('button',{class:'btn',onclick:()=>{S.free=true;save();render()}},'Activar modo libre')));
return card;
}
card.append(h('div',{class:'lab'},u.c?'Checklist del control':'Checklist'));
it.forEach((t,j)=>{const cb=h('input',{type:'checkbox',onchange:e=>{S.chk[sel][j]=e.target.checked;save();err=''}});cb.checked=!!S.chk[sel][j];card.append(h('label',{class:'chk'},cb,h('span',null,t)))});
card.append(h('div',{class:'lab'},'Evidencia (foto de tu dibujo, hasta 3)'));
card.append(h('div',{class:'m'},hasDrive()?'Las fotos se guardan en tu Drive, en la carpeta de esta clase.':'Drive no está activado: las fotos solo quedan en este navegador. Actívalo en la sección Drive.'));
const th=h('div',{class:'thr'});
EV[sel].forEach((ev,k)=>{
const im=h('img',{alt:'Evidencia '+(k+1)});im.src=ev.t;
const pic=ev.url?h('a',{href:ev.url,target:'_blank',rel:'noopener'},im):im;
th.append(h('div',{class:'th'},pic,h('button',{'aria-label':'Quitar evidencia',onclick:async()=>{const x=EV[sel][k];EV[sel].splice(k,1);if(x.id&&hasDrive()){try{await drive({action:'trash',id:x.id})}catch(e){}}await saveEv(sel);err='';render()}},'×')));
});
card.append(th);
const fi=h('input',{type:'file',accept:'image/*',multiple:'multiple',class:'hide'});
fi.addEventListener('change',async()=>{
const files=Array.from(fi.files);fi.value='';err='';
const mine=sel;
for(const f of files){
if(EV[mine].length>=3)break;
upMsg='Subiendo evidencia…';renderContent();
try{
const thumb=await shrink(f,320,0.7);
if(hasDrive()){
const big=await shrink(f,1600,0.85);
const res=await drive({action:'upload',folder:folderName(mine),name:fileName(mine,EV[mine].length+1),mime:'image/jpeg',data:big.split(',')[1]});
if(!res.ok)throw new Error(res.error||'No se pudo subir');
EV[mine].push({t:thumb,id:res.id,url:res.url});
if(res.folder){S.folders[mine]=res.folder;save()}
}else{EV[mine].push({t:thumb,id:null,url:null})}
}catch(e){err='No se pudo subir: '+(e.message||e)}
}
upMsg='';await saveEv(mine);render();
});
card.append(fi,h('button',{onclick:()=>fi.click()},'Subir evidencia'));
if(upMsg)card.append(h('div',{class:'wn'},upMsg));
if(u.c)card.append(h('div',{class:'m',style:'margin-top:10px'},'Para una revisión real, manda esta foto a Claude en el chat.'));
card.append(h('div',{class:'er'},err));
if(fin){card.append(h('button',{onclick:()=>{delete S.done[sel];save();render()}},'Reabrir esta clase'))}
else card.append(h('button',{class:'acc',onclick:()=>{const a=S.chk[sel].every(Boolean),b=EV[sel].length>0;if(!a||!b){err=!a&&!b?'Marca todo el checklist y sube una evidencia.':!a?'Marca todos los puntos del checklist.':'Sube al menos una evidencia.';render();return}S.done[sel]=true;const d=ld(new Date());S.hist[d]=(S.hist[d]||0)+1;save();err='';if(sel<U.length-1){sel++;viewMod=U[sel].m}render();window.scrollTo(0,0)}},'Completar y abrir la siguiente'));
return card;
}
function chartCard(){
const days=[];for(let i=13;i>=0;i--)days.push(back(i));
const vals=days.map(d=>S.hist[d]||0);const mx=Math.max(3,...vals);
const n=doneN();let after=0;const cum=[];for(let i=13;i>=0;i--){cum[i]=n-after;after+=vals[i]}
const top=Math.max(1,n);
let s='<svg viewBox="0 0 340 150" width="100%" role="img" aria-label="Clases completadas por día y avance acumulado"><title>Avance diario</title>';
for(let g=0;g<=3;g++){const y=120-g*35;s+='<line x1="24" x2="334" y1="'+y+'" y2="'+y+'" stroke="currentColor" stroke-opacity="0.15"/><text x="20" y="'+(y+3)+'" text-anchor="end" font-size="10" fill="currentColor" fill-opacity="0.6">'+Math.round(mx*g/3)+'</text>'}
const pts=[];
vals.forEach((v,i)=>{const x=28+i*22,hh=v/mx*105;s+='<rect x="'+x+'" y="'+(120-hh)+'" width="14" height="'+hh+'" fill="#7e6fc0"/><text x="'+(x+7)+'" y="134" text-anchor="middle" font-size="9" fill="currentColor" fill-opacity="0.6">'+Number(days[i].slice(8))+'</text>';pts.push((x+7)+','+(120-cum[i]/top*105))});
s+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="#f2c14e" stroke-width="2"/></svg>';
const box=h('div');box.innerHTML=s;
return h('div',{class:'card'},h('div',{class:'h'},'Avance diario'),box,h('div',{class:'m',style:'text-align:center'},'Barras: clases completadas por día. Línea amarilla: avance acumulado.'));
}
function stats(){
const n=doneN();let g=0;for(let i=0;i<=GOAL;i++)if(S.done[i])g++;
const ctr=U.filter(u=>u.c).length,ctd=U.filter((u,i)=>u.c&&S.done[i]).length;
let act=0;for(let i=0;i<7;i++)if(S.hist[back(i)])act++;
let st=0,i=S.hist[back(0)]?0:1;while(S.hist[back(i)]){st++;i++}
const nc=U.findIndex((u,j)=>u.c&&!S.done[j]);
const nEv=Object.keys(EV).reduce((a,k)=>a+(EV[k]?EV[k].length:0),0);
return{n:n,g:g,ctr:ctr,ctd:ctd,act:act,st:st,nc:nc,nEv:nEv};
}
function progCard(){
const s=stats();
const row=(l,p,c,sub)=>h('div',null,h('div',{class:'pr'},h('span',null,l),h('span',{class:'m'},Math.round(p)+'%')),bar(p,c),h('div',{class:'m',style:'font-size:11px'},sub));
return h('div',{class:'card grid2'},
row('Clases',100*s.n/U.length,'#7e57c2',s.n+' de '+U.length),
row('Controles',100*s.ctd/s.ctr,'#f5b301',s.ctd+' de '+s.ctr),
row('Meta final',100*s.g/(GOAL+1),'#22c55e','Camino al proyecto A'),
row('Constancia',100*s.act/7,'#ec4899',s.act+' de 7 días'));
}
function calCard(){
const t=ld(new Date());
const today=[];let late=0;
U.forEach((u,i)=>{const r=PL[i];if(!r||S.done[i])return;if(r.b<t)late++;else if(r.a<=t&&t<=r.b)today.push(i)});
const study=S.sched.days.indexOf(new Date().getDay())>=0;
const f=first();
let txt;
if(today.length)txt='Hoy toca: '+today.slice(0,3).map(i=>T(U[i])).join(' · ')+' ('+S.cal.time+')';
else if(PL[f]&&PL[f].a>t)txt='Tu próxima clase es el '+fmt({a:PL[f].a,b:PL[f].a})+'.';
else txt=study?'Hoy no tienes clases pendientes en el calendario.':'Hoy no es día de estudio en tu horario.';
const card=h('div',{class:'card'});
card.append(h('div',{class:'h'},'Calendario'),h('div',null,txt),h('div',{class:late?'wn':'ok'},late?'Tienes '+late+(late===1?' clase atrasada.':' clases atrasadas.'):'Vas al día con el calendario.'));
card.append(h('div',{class:'tools'},
h('button',{class:'btn',onclick:()=>{draft={days:S.sched.days.slice(),per:S.sched.per,start:t};view='horario';render()}},'Recalcular desde hoy'),
h('button',{class:'btn',onclick:()=>{draft=null;view='horario';render()}},'Cambiar horario')));
return card;
}
function panelView(){
const d=h('div');const s=stats();
const tl=(i,t,fn,b,bc)=>h('div',{class:'tl',onclick:fn},b?h('span',{class:'fl',style:'background:'+bc},b):null,ic(i),h('div',null,t));
d.append(h('div',{class:'m'},META));
d.append(h('div',{class:'tiles'},
tl('list-check','Hoy',()=>{sel=first();viewMod=U[sel].m;err='';render()},1,'#22c55e'),
tl('calendar-time','Horario',()=>{draft=null;view='horario';render()}),
tl('photo','Evidencias',()=>{view='evidencias';render()},s.nEv||null,'#f97316'),
tl('brand-google-drive','Drive',()=>{view='drive';render()})));
d.append(calCard(),lessonCard(),chartCard(),progCard());
return d;
}
const WD=[[1,'Lun'],[2,'Mar'],[3,'Mié'],[4,'Jue'],[5,'Vie'],[6,'Sáb'],[0,'Dom']];
function calSection(){
const c=h('div',{class:'card'});
c.append(h('div',{class:'h'},'Google Calendar'),h('p',{class:'m'},'Agenda cada día de estudio en tu Google Calendar, con aviso y los enlaces de la clase. Usa la misma conexión que las evidencias (sección Drive) y las clases que te faltan según tu horario.'));
const tm=h('input',{type:'time',value:S.cal.time,onchange:e=>{if(e.target.value){S.cal.time=e.target.value;save()}}});
const mn=h('input',{type:'number',min:'5',max:'120',value:String(S.cal.min),onchange:e=>{S.cal.min=Math.max(5,Math.min(120,parseInt(e.target.value,10)||25));save()}});
const rm=h('input',{type:'number',min:'0',max:'120',value:String(S.cal.remind),onchange:e=>{S.cal.remind=Math.max(0,Math.min(120,parseInt(e.target.value,10)||0));save()}});
const tg=h('select',{'aria-label':'Dónde agendar',onchange:e=>{S.cal.target=e.target.value;save()}});
[['dedicated','Calendario nuevo "Ruta de dibujo"'],['main','Mi calendario principal']].forEach(o=>{const op=h('option',{value:o[0]},o[1]);if(S.cal.target===o[0])op.selected=true;tg.append(op)});
const au=h('input',{type:'checkbox',onchange:e=>{S.cal.auto=e.target.checked;save()}});au.checked=!!S.cal.auto;
c.append(h('div',{class:'lab'},'Hora de inicio de la clase'),tm,h('div',{class:'lab'},'Minutos por clase (el evento dura clases por día × minutos)'),mn,h('div',{class:'lab'},'Aviso, minutos antes (0 = sin aviso)'),rm,h('div',{class:'lab'},'Dónde agendar'),tg,h('label',{class:'chk'},au,h('span',null,'Reagendar automáticamente cuando aplique un horario nuevo')));
c.append(h('div',{class:'tools'},
h('button',{class:'acc',onclick:()=>calSend(false)},'Agendar en Google Calendar'),
h('button',{class:'btn',onclick:()=>calSend(true)},'Quitar del calendario')));
if(calMsg)c.append(h('div',{class:calKind==='ok'?'ok':calKind==='er'?'er':'m'},calMsg));
return c;
}
function freeCard(){
const c=h('div',{class:'card'});
const cb=h('input',{type:'checkbox',onchange:e=>{S.free=e.target.checked;save();render()}});cb.checked=!!S.free;
c.append(h('div',{class:'h'},'Orden de las clases'),h('p',{class:'m'},'Siempre puedes ver el material de todas las clases. Por defecto solo puedes registrar tu avance en orden. Con el modo libre puedes completar cualquier clase sin esperar a la anterior.'),h('label',{class:'chk'},cb,h('span',null,'Modo libre: completar las clases en cualquier orden')));
return c;
}
function scheduleView(){
if(!draft)draft={days:S.sched.days.slice(),per:S.sched.per,start:S.sched.start};
const card=h('div',{class:'card'});
card.append(h('div',{class:'h'},'Horario de estudio'),h('p',{class:'m'},'Elige cuándo estudias y la página recalcula las fechas de las clases que te faltan. Lo que ya completaste no cambia. Una clase dura 20–30 min. Cada semana de los módulos 2 al 8 equivale a 7 clases: 6 de estudio y el control.'));
card.append(h('div',{class:'lab'},'Atajos'),h('div',{class:'tools'},
h('button',{class:'btn',onclick:()=>{draft.days=[0,1,2,3,4,5,6];draft.per=1;renderContent()}},'Todos los días, 1 clase'),
h('button',{class:'btn',onclick:()=>{draft.days=[0];draft.per=7;renderContent()}},'Solo domingos, unas 3 h')));
card.append(h('div',{class:'lab'},'Días en que estudias'));
const dv=h('div',{class:'days'});
WD.forEach(w=>{const cb=h('input',{type:'checkbox',onchange:e=>{const s=new Set(draft.days);if(e.target.checked)s.add(w[0]);else s.delete(w[0]);draft.days=Array.from(s);renderContent()}});cb.checked=draft.days.indexOf(w[0])>=0;dv.append(h('label',null,cb,w[1]))});
card.append(dv);
const per=h('input',{type:'number',min:'1',max:'20',value:String(draft.per),onchange:e=>{draft.per=Math.max(1,Math.min(20,parseInt(e.target.value,10)||1));renderContent()}});
const st=h('input',{type:'date',value:draft.start,onchange:e=>{if(e.target.value){draft.start=e.target.value;renderContent()}}});
card.append(h('div',{class:'lab'},'Clases por día de estudio (20–30 min cada una)'),per,h('div',{class:'lab'},'Contar desde'),st);
if(draft.days.length){
const f=first();
const pv=planFor(draft,f,PL);
const lastR=pv[U.length-1];
const left=U.slice(f).reduce((a,u)=>a+(u.w?7:1),0);
const perWeek=draft.days.length*draft.per;
const hrs=Math.round(perWeek*25/6)/10;
card.append(h('div',{class:'ok'},'Con este horario terminarías el '+fmtFull(lastR.b)+'.'),h('div',{class:'m'},perWeek+' clases por semana, unas '+hrs+' h semanales a 25 min por clase. Te quedan '+left+' clases.'));
}else{card.append(h('div',{class:'er'},'Elige al menos un día.'))}
card.append(h('div',{class:'tools'},
h('button',{class:'acc',onclick:()=>{if(!draft.days.length||!draft.start){msg='Elige al menos un día y una fecha.';renderContent();return}const f=first();S.sched={days:draft.days.slice().sort(),per:draft.per,start:draft.start,fromIdx:f,past:PL.slice(0,f)};save();calc();draft=null;msg='Horario aplicado. Las fechas de las clases que te faltan se recalcularon.';render();if(S.cal.auto&&hasDrive())calSend(false)}},'Aplicar horario'),
h('button',{class:'btn',onclick:()=>{draft.start=ld(new Date());renderContent()}},'Contar desde hoy'),
h('button',{class:'btn',onclick:()=>{S.sched=DEFSCHED();save();calc();draft=null;msg='Horario por defecto restaurado: todos los días, 1 clase, desde el 14 de diciembre.';render()}},'Volver al horario por defecto')));
if(msg)card.append(h('div',{class:'wn'},msg));
const wrap=h('div');wrap.append(card,freeCard(),calSection());
return wrap;
}
function rowOf(i,withMod){
const x=U[i],ok=isOpen(i),dn=!!S.done[i];
return h('div',{class:'row'+(i===sel?' cur':''),onclick:()=>{sel=i;viewMod=x.m;err='';msg='';view='panel';q='';search.value='';render();window.scrollTo(0,0)}},
h('span',{style:'color:'+(dn?'#4caf50':ok?'var(--acc)':'var(--mu)')},ic(dn?'circle-check':ok?'player-play':'lock')),
h('div',{style:'flex:1;min-width:0'},h('div',{class:'m'},dl(i)+(withMod?' · '+MODS[x.m]:'')),h('div',null,T(x))));
}
function modView(){
const d=h('div'),card=h('div',{class:'card'});
const sl=h('select',{'aria-label':'Módulo',onchange:e=>{viewMod=+e.target.value;renderContent()}});
MODS.forEach((m,i)=>{const op=h('option',{value:i},(i+1)+'. '+m);if(i===viewMod)op.selected=true;sl.append(op)});
const mu=U.map((x,i)=>i).filter(i=>U[i].m===viewMod);
const md=mu.filter(i=>S.done[i]).length;
card.append(sl,bar(100*md/mu.length,'var(--acc)'),h('div',{class:'m',style:'margin-bottom:4px'},md+' de '+mu.length+' completadas en este módulo. Toca cualquier clase para ver su material.'));
mu.forEach(i=>card.append(rowOf(i,false)));
d.append(card);return d;
}
function resultsView(){
const t=q.toLowerCase(),card=h('div',{class:'card'});
const r=U.map((x,i)=>i).filter(i=>T(U[i]).toLowerCase().indexOf(t)>=0).slice(0,15);
if(!r.length)card.append(h('div',{class:'m'},'No hay clases con ese nombre.'));
r.forEach(i=>card.append(rowOf(i,true)));
return card;
}
function evView(){
const d=h('div');const idx=U.map((x,i)=>i).filter(i=>EV[i]&&EV[i].length);
if(!idx.length)return h('div',{class:'card'},h('div',{class:'m'},'Todavía no subiste evidencias. Aparecerán aquí, ordenadas por clase.'));
idx.forEach(i=>{
const th=h('div',{class:'thr'});
EV[i].forEach(ev=>{const im=h('img',{alt:'Evidencia'});im.src=ev.t;th.append(ev.url?h('a',{href:ev.url,target:'_blank',rel:'noopener'},im):im)});
d.append(h('div',{class:'card'},h('div',{class:'h'},T(U[i])),h('div',{class:'m'},dl(i)),th,S.folders[i]?h('a',{class:'lnk',href:S.folders[i],target:'_blank',rel:'noopener'},'Abrir la carpeta de esta clase en Drive ↗'):null));
});
return d;
}
function driveView(){
const card=h('div',{class:'card'});
card.append(h('div',{class:'h'},'Conexión con tu Google (Drive y Calendar)'),h('p',{class:'m'},'Las fotos se guardan en tu Google Drive, en la carpeta "Ruta de dibujo - Evidencias", con una subcarpeta por clase. La misma conexión agenda tus clases en Google Calendar. Para activarla sigue los pasos de abajo.'));
const u=h('input',{type:'text',placeholder:'URL de la aplicación web de Apps Script',value:(S.drv&&S.drv.url)||''});
const k=h('input',{type:'password',placeholder:'Clave',value:(S.drv&&S.drv.key)||''});
const st=h('div',{class:'m'},hasDrive()?'Conexión activada en este navegador.':'Conexión sin activar.');
card.append(u,k,h('div',{class:'tools'},
h('button',{class:'btn',onclick:()=>{S.drv={url:u.value.trim(),key:k.value.trim()};save();render()}},'Guardar'),
h('button',{class:'btn',onclick:async()=>{S.drv={url:u.value.trim(),key:k.value.trim()};save();st.className='m';st.textContent='Probando conexión…';try{const r=await drive({action:'ping'});if(r.ok){st.className='ok';st.textContent='Conexión correcta.'}else{st.className='er';st.textContent='Falló: '+(r.error||'sin detalle')}}catch(e){st.className='er';st.textContent='No se pudo conectar. Revisa la URL y que el acceso sea "Cualquier persona".'}}},'Probar conexión'),
h('button',{class:'btn',onclick:()=>{S.drv=null;save();render()}},'Desactivar')),st);
card.append(h('div',{class:'lab'},'Pasos'),h('ol',{class:'steps'},
h('li',null,'Abre script.google.com y crea un proyecto nuevo.'),
h('li',null,'Pega el código del archivo Code.gs y cambia CAMBIA-ESTA-CLAVE por una clave tuya.'),
h('li',null,'Pulsa Implementar, luego Nueva implementación, tipo Aplicación web. Ejecutar como: yo. Quién tiene acceso: cualquier persona.'),
h('li',null,'Autoriza los permisos (Drive y Calendario). Google avisará que la app no está verificada: elige Avanzado y luego Ir al proyecto.'),
h('li',null,'Copia la URL de la aplicación web, pégala aquí con la misma clave y pulsa Probar conexión.'),
h('li',null,'Si más adelante cambias el código: Implementar, Administrar implementaciones, lápiz, Versión: Nueva versión, Implementar.')));
return card;
}
function backupView(){
const card=h('div',{class:'card'});
card.append(h('div',{class:'h'},'Copia de seguridad'),h('div',{class:'m'},'Tu progreso, tu horario y las miniaturas se guardan solo en este navegador. Las fotos completas están en tu Drive si lo activaste. Descarga una copia para pasar tu progreso a otro dispositivo.'));
const imp=h('input',{type:'file',accept:'application/json',class:'hide'});
imp.addEventListener('change',async()=>{const f=imp.files[0];if(!f)return;try{const d=JSON.parse(await f.text());S=Object.assign(DEF(),d.S);fixS();EV=d.EV||{};save();for(const k in EV)await saveEv(k);calc();sel=first();viewMod=U[sel].m;applyTheme();msg='Copia cargada';render()}catch(e){msg='Ese archivo no es una copia válida';render()}});
card.append(h('div',{class:'tools'},
h('button',{class:'btn',onclick:()=>{const b=new Blob([JSON.stringify({v:4,S:S,EV:EV})],{type:'application/json'});const a=h('a',{href:URL.createObjectURL(b),download:'ruta-de-dibujo-copia.json'});document.body.append(a);a.click();a.remove()}},'Descargar copia'),
imp,h('button',{class:'btn',onclick:()=>imp.click()},'Cargar copia'),
h('button',{class:'btn',onclick:async()=>{if(!confirmReset){confirmReset=true;msg='Toca otra vez para borrar el progreso de este navegador. Las fotos de tu Drive no se borran.';render();return}S=DEF();EV={};save();if(idbOK){try{await idbClear()}catch(e){}}calc();sel=0;viewMod=0;confirmReset=false;msg='Progreso borrado';applyTheme();render()}},confirmReset?'Confirmar borrado':'Borrar todo')));
if(msg)card.append(h('div',{class:'wn'},msg));
return card;
}
function renderContent(){
content.replaceChildren();
if(q.length>1){content.append(resultsView());return}
if(view==='panel')content.append(panelView());
else if(view==='modulos')content.append(modView());
else if(view==='horario')content.append(scheduleView());
else if(view==='evidencias')content.append(evView());
else if(view==='drive')content.append(driveView());
else content.append(backupView());
if(!persist||!idbOK)content.append(h('div',{class:'wn'},'Este navegador no está guardando datos. Abre la página en una ventana normal, no privada.'));
}
function renderRight(){
const s=stats();
const t=(c,i,l,v)=>h('div',{class:'st'},h('div',{class:'sq',style:'background:'+c},ic(i)),h('div',null,h('div',{class:'m'},l),h('div',{class:'v'},v)));
right.replaceChildren(h('div',{class:'h',style:'font-size:15px'},'Estadísticas'),
t('#f5b301','checks','Clases hechas',s.n+' de '+U.length),
t('#343a40','photo','Evidencias',String(s.nEv)),
t('#2196f3','flame','Racha',s.st+(s.st===1?' día':' días')),
t('#e91e63','calendar-event','Próximo control',s.nc<0?'Ninguno':dl(s.nc)),
t('#28a745','target','Meta final',Math.round(100*s.g/(GOAL+1))+'%'),
t('var(--acc)','school','Módulo actual',(U[first()].m+1)+' de 8'));
}
function render(){calc();renderSide();renderHead();renderContent();renderRight()}
(async()=>{applyTheme();if(idbOK){try{EV=await idbAll()}catch(e){idbOK=false}}sel=first();viewMod=U[sel].m;render()})();

