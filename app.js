const K='ruta-dibujo-v4';
const BASE=U.slice(),NB=BASE.length;
const DEFSCHED=()=>({days:[0,1,2,3,4,5,6],per:1,start:'2026-12-14',past:{}});
const DEFCAL=()=>({time:'20:00',min:25,remind:10,target:'dedicated',auto:false});
const DEF=()=>({done:{},chk:{},hist:{},folders:{},seen:{},extra:{},skip:{},custom:[],notes:{},theme:'dark',acc:'#14b8a6',drv:null,free:false,sched:DEFSCHED(),cal:DEFCAL()});
let S=DEF(),EV={},persist=true,idbOK=true,sel=0,view='inicio',q='',err='',msg='',upMsg='',menu=false,confirmReset=false,draft=null,PL={},ORD=[],POS={},calMsg='',calKind='m',calBusy=false,openMods={},openCls=-1,modFilter=-1,addMsg='',addKind='m',pm=false;
try{const r=localStorage.getItem(K);if(r)S=Object.assign(DEF(),JSON.parse(r))}catch(e){persist=false}
const fixS=()=>{
  if(!S.sched||!S.sched.days||!S.sched.days.length)S.sched=DEFSCHED();
  if(!S.sched.past||Array.isArray(S.sched.past)&&false)S.sched.past={};
  ['seen','extra','skip','notes','done','chk','hist','folders'].forEach(k=>{if(!S[k]||typeof S[k]!=='object')S[k]={}});
  if(!Array.isArray(S.custom))S.custom=[];
  S.cal=Object.assign(DEFCAL(),S.cal||{});
};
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

/* ---------- clases propias y orden ---------- */
function rebuild(){
  U.length=0;BASE.forEach(u=>U.push(u));
  S.custom.forEach(c=>U.push({m:c.m,d:'Tu clase',t:c.t,l:c.l||[],c:null,w:false,cu:true}));
  const ord=BASE.map((u,i)=>i);
  S.custom.forEach((c,k)=>{
    if(c.del)return;const idx=NB+k;
    const a=(c.after==null||c.after<0)?-1:ord.indexOf(c.after);
    if(a<0)ord.push(idx);else ord.splice(a+1,0,idx);
  });
  ORD=ord.filter(i=>!S.skip[i]);
  POS={};ORD.forEach((i,p)=>{POS[i]=p});
}
const mats=i=>(U[i].l||[]).concat(S.extra[i]||[]);
const EXOK=typeof EJ!=='undefined'&&Array.isArray(EJ)&&EJ.length===NB;
const exOf=i=>{const u=U[i];if(u.cu)return 'Copia 3 veces lo que muestra el material (20 min) y haz 1 versión de memoria (5 min).';return (EXOK&&EJ[i])||(u.w?W[1]:G[1])};
const itemsOf=i=>{const u=U[i];if(u.c)return u.c;return [u.w?W[0]:G[0],exOf(i),u.w?W[2]:G[2]]};

/* ---------- calendario de estudio ---------- */
function planFor(sc,past){
  const days=sc.days&&sc.days.length?sc.days:[0,1,2,3,4,5,6];
  const per=Math.max(1,sc.per||1);
  const res={};
  const d=new Date((sc.start||'2026-12-14')+'T12:00:00');
  const ok=x=>days.indexOf(x.getDay())>=0;
  while(!ok(d))d.setDate(d.getDate()+1);
  let cap=per;
  ORD.forEach(i=>{
    if(past&&past[i]){res[i]=past[i];return}
    let mc=U[i].w?7:1;const a=ld(d);let b=a;
    while(mc>0){
      const use=Math.min(mc,cap);mc-=use;cap-=use;b=ld(d);
      if(cap===0){d.setDate(d.getDate()+1);while(!ok(d))d.setDate(d.getDate()+1);cap=per}
    }
    res[i]={a:a,b:b};
  });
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
  const past=sc.past||{};
  ORD.forEach(i=>{
    if(past[i]||POS[i]<POS[fromIdx])return;
    const tot=U[i].w?7:1;let left=tot;
    while(left>0){
      const use=Math.min(left,cap);left-=use;cap-=use;
      if(!cur){cur={date:ld(d),parts:[]};out.push(cur)}
      cur.parts.push({i:i,n:use,k:tot-left,tot:tot});
      if(cap===0)nextDay();
    }
  });
  return out;
}
const calc=()=>{rebuild();PL=planFor(S.sched,S.sched.past)};
const dl=i=>S.skip[i]?'omitida':(fmt(PL[i])||U[i].d);
const lastDate=pl=>{let m='';ORD.forEach(i=>{if(pl[i]&&pl[i].b>m)m=pl[i].b});return m};
const isOpen=i=>S.free||POS[i]===0||!!S.done[ORD[POS[i]-1]];
const first=()=>{const i=ORD.find(j=>!S.done[j]);return i==null?ORD[ORD.length-1]:i};
const doneN=()=>ORD.filter(i=>S.done[i]).length;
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

/* ---------- pasos de una clase (como los pasos numerados de la lección) ---------- */
function steps(i){
  const u=U[i],ms=mats(i),it=itemsOf(i),ch=S.chk[i]||[],sn=S.seen[i]||{};
  const out=[];
  ms.forEach((l,j)=>out.push({t:'mat',j:j,l:l,done:!!sn[j]}));
  it.forEach((x,j)=>out.push({t:'chk',j:j,txt:x,done:!!ch[j]}));
  out.push({t:'ev',done:!!(EV[i]&&EV[i].length)});
  return out;
}
const progOf=i=>{const s=steps(i);return{d:s.filter(x=>x.done).length,n:s.length}};

/* ---------- enlaces: reconocer TikTok, Reels, YouTube, Drive, etc. ---------- */
function parseLink(raw,title){
  let s=String(raw||'').trim();
  if(!s)return null;
  if(!/^https?:\/\//i.test(s))s='https://'+s;
  let u;try{u=new URL(s)}catch(e){return null}
  if(u.protocol!=='https:'&&u.protocol!=='http:')return null;
  const url=u.href,host=u.hostname.replace(/^www\./,'');
  let m,L=(title||'').trim();
  if((m=url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/))){return{k:'yt',l:L||'Video de YouTube',id:m[1],url:'https://www.youtube.com/watch?v='+m[1]}}
  if(/tiktok\.com$/.test(host)){
    if((m=url.match(/\/video\/(\d+)/)))return{k:'tt',l:L||'Video de TikTok',id:m[1],url:url};
    return{k:'web',l:L||'Enlace de TikTok',url:url,note:'Este enlace corto de TikTok no se puede incrustar. Abre el video en TikTok, copia la dirección completa (la que tiene /video/ y números) y pégala otra vez para verlo aquí.'};
  }
  if(/instagram\.com$/.test(host)&&(m=url.match(/\/(reel|reels|p|tv)\/([\w-]+)/)))return{k:'ig',l:L||'Reel de Instagram',id:m[2],url:url};
  if(/facebook\.com$|fb\.watch$|fb\.com$/.test(host))return{k:'fb',l:L||'Video de Facebook',url:url};
  if(host==='drive.google.com'){
    if((m=url.match(/\/file\/d\/([\w-]+)/)))return{k:'pdf',l:L||'Archivo de Drive',id:m[1],url:'https://drive.google.com/file/d/'+m[1]+'/view'};
    if((m=url.match(/\/folders\/([\w-]+)/)))return{k:'folder',l:L||'Carpeta de Drive',id:m[1],url:'https://drive.google.com/drive/folders/'+m[1]};
    if((m=url.match(/[?&]id=([\w-]+)/)))return{k:'pdf',l:L||'Archivo de Drive',id:m[1],url:'https://drive.google.com/file/d/'+m[1]+'/view'};
  }
  if(host==='docs.google.com'&&(m=url.match(/\/(document|presentation|spreadsheets)\/d\/([\w-]+)/)))return{k:'gdoc',l:L||'Documento de Google',id:m[2],kind:m[1],url:url};
  if(/\.pdf($|\?)/i.test(u.pathname+u.search))return{k:'pdfurl',l:L||'PDF',url:url};
  return{k:'web',l:L||host,url:url};
}
const KIND={yt:['movie','Vídeo'],tt:['brand-tiktok','TikTok'],ig:['brand-instagram','Reel'],fb:['brand-facebook','Facebook'],pdf:['book','Libro o archivo'],pdfurl:['file-type-pdf','PDF'],gdoc:['file-text','Documento'],folder:['folder','Carpeta'],web:['external-link','Enlace']};
const kindOf=l=>KIND[l.k]||KIND.web;
const safeHref=u=>/^https?:\/\//i.test(u)?u:'#';

function embedSrc(l){
  if(l.k==='yt')return'https://www.youtube-nocookie.com/embed/'+l.id;
  if(l.k==='tt')return'https://www.tiktok.com/embed/v2/'+l.id;
  if(l.k==='ig')return'https://www.instagram.com/reel/'+l.id+'/embed';
  if(l.k==='fb')return'https://www.facebook.com/plugins/video.php?show_text=false&href='+encodeURIComponent(l.url);
  if(l.k==='pdf')return'https://drive.google.com/file/d/'+l.id+'/preview';
  if(l.k==='folder')return'https://drive.google.com/embeddedfolderview?id='+l.id+'#list';
  if(l.k==='gdoc')return'https://docs.google.com/'+l.kind+'/d/'+l.id+'/preview';
  if(l.k==='pdfurl')return l.url;
  return null;
}
function linkBody(l){
  const src=embedSrc(l),box=h('div',{class:'media'});
  if(l.note)box.append(h('div',{class:'wn'},l.note));
  if(src){
    const tall=l.k==='tt'||l.k==='ig';
    const cls=l.k==='yt'?'video':(l.k==='folder'?'fold':(tall?'tallf':'book'));
    const fr=h('iframe',{class:cls==='video'?'':cls,src:src,title:l.l,loading:'lazy',allow:'accelerometer; encrypted-media; picture-in-picture; fullscreen',allowfullscreen:'allowfullscreen',referrerpolicy:'strict-origin-when-cross-origin'});
    box.append(cls==='video'?h('div',{class:'video'},fr):h('div',{class:tall?'tallw':''},fr));
    if(l.k==='fb'||l.k==='ig'||l.k==='tt')box.append(h('div',{class:'m'},'Si ves el recuadro en blanco, el video es privado o la red social no permite incrustarlo. Usa el botón de abajo.'));
  }else box.append(h('div',{class:'m'},'Este sitio no permite verse dentro de la página.'));
  box.append(h('a',{class:'lnk',href:safeHref(l.url),target:'_blank',rel:'noopener'},'Abrir enlace original ↗'));
  return box;
}

/* ---------- Google Calendar ---------- */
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
    sl.parts.forEach(p=>{const u=U[p.i];lines.push((p.tot>1?'Semana '+dl(p.i)+' ('+p.k+'/'+p.tot+'): ':'')+(u.c?'[Control] ':'')+T(u));mats(p.i).forEach(l=>lines.push(' - '+l.l+': '+l.url))});
    lines.push('');lines.push('Marca el checklist y sube tu evidencia en: '+page);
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

/* ---------- estructura general ---------- */
function toHsl(hex){const m=/^#?([0-9a-f]{6})$/i.exec(hex||'');const n=parseInt(m?m[1]:'14b8a6',16);let r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let hh=0,ss=0;if(mx!==mn){const d=mx-mn;ss=l>.5?d/(2-mx-mn):d/(mx+mn);hh=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hh*=60}return[hh,ss*100,l*100]}
function toHex(hh,ss,l){ss/=100;l/=100;const k=n=>(n+hh/30)%12,a=ss*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));const x=v=>Math.round(v*255).toString(16).padStart(2,'0');return '#'+x(f(0))+x(f(8))+x(f(4))}
function lum(hex){const n=parseInt(hex.slice(1),16);const c=[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
const onCol=hex=>lum(hex)>.32?'#10151d':'#ffffff';
const applyTheme=()=>{
  const r=document.documentElement,dark=S.theme==='dark';
  r.setAttribute('data-theme',S.theme);
  const hs=toHsl(S.acc);
  const acct=toHex(hs[0],Math.min(hs[1],80),dark?Math.max(hs[2],66):Math.min(hs[2],30));
  const cta=toHex((hs[0]+180)%360,82,dark?66:40);
  r.style.setProperty('--acc',S.acc);r.style.setProperty('--onacc',onCol(S.acc));
  r.style.setProperty('--acct',acct);
  r.style.setProperty('--cta',cta);r.style.setProperty('--oncta',onCol(cta));
};
const root=document.getElementById('root');
const topbar=h('header',{class:'top'}),main=h('main',{class:'wrap'}),content=h('div');
root.append(topbar,main);
main.append(content);
const go=(v,extra)=>{view=v;q='';msg='';draft=null;menu=false;pm=false;if(extra)extra();render();window.scrollTo(0,0)};
const openLesson=i=>{sel=i;err='';msg='';view='leccion';q='';menu=false;pm=false;render();window.scrollTo(0,0)};

function renderTop(){
  const nav=[['inicio','Inicio'],['todo','Todo el contenido'],['agregar','Agregar clases']];
  const pmenu=[['progreso','chart-bar','Progreso'],['horario','calendar-time','Horario y calendario'],['evidencias','photo','Evidencias'],['drive','brand-google-drive','Drive y Google'],['copia','download','Copia de seguridad']];
  const sw=['#14b8a6','#3b82f6','#8b5cf6','#f59e0b','#22c55e','#06b6d4','#ec4899'];
  const search=h('input',{type:'search',placeholder:'Buscar clase','aria-label':'Buscar clase',value:q,oninput:e=>{q=e.target.value.trim();renderContent()}});
  topbar.replaceChildren(
    h('div',{class:'logo',onclick:()=>go('inicio')},ic('pencil'),h('span',null,'Ruta de dibujo')),
    h('button',{class:'burger','aria-label':'Menú',onclick:()=>{menu=!menu;renderTop()}},ic('menu-2')),
    h('nav',{class:'nav'+(menu?' open':'')},nav.map(n=>h('a',{class:view===n[0]&&q.length<2?'on':'',onclick:()=>go(n[0])},n[1])),search,
      h('div',{class:'pwrap'},h('button',{class:'prof','aria-label':'Mi cuenta',onclick:()=>{pm=!pm;renderTop()}},ic('user-circle')),
        pm?h('div',{class:'pmenu'},pmenu.map(n=>h('a',{onclick:()=>go(n[0])},ic(n[1]),n[2])),
          h('a',{href:PLAN,target:'_blank',rel:'noopener'},ic('file-text'),'Plan completo'),
          h('a',{href:DRIVE,target:'_blank',rel:'noopener'},ic('folder'),'Material en Drive'),
          h('div',{class:'sws'},sw.map(c=>h('button',{class:'sw','aria-label':'Color '+c,style:'background:'+c,onclick:()=>{S.acc=c;save();applyTheme()}}))),
          h('a',{onclick:()=>{S.theme=S.theme==='dark'?'light':'dark';save();applyTheme();renderTop()}},ic('moon'),S.theme==='dark'?'Modo claro':'Modo oscuro')):null)));
}

/* ---------- vista Inicio: ruta con línea vertical ---------- */
function stats(){
  const n=doneN();
  const gl=ORD.filter(i=>i<=GOAL);let g=gl.filter(i=>S.done[i]).length;
  const ctrs=ORD.filter(i=>U[i].c),ctd=ctrs.filter(i=>S.done[i]).length;
  let act=0;for(let i=0;i<7;i++)if(S.hist[back(i)])act++;
  let st=0,i=S.hist[back(0)]?0:1;while(S.hist[back(i)]){st++;i++}
  const nc=ORD.find(j=>U[j].c&&!S.done[j]);
  const nEv=Object.keys(EV).reduce((a,k)=>a+(EV[k]?EV[k].length:0),0);
  return{n:n,tot:ORD.length,g:g,gt:Math.max(1,gl.length),ctr:ctrs.length,ctd:ctd,act:act,st:st,nc:nc,nEv:nEv};
}
function modPct(m){const l=ORD.filter(i=>U[i].m===m);return l.length?Math.round(100*l.filter(i=>S.done[i]).length/l.length):0}
function statusIcon(i,num){
  const dn=!!S.done[i];
  return h('div',{class:'dot '+(dn?'ok':(isOpen(i)?'cur':'lk'))},dn?ic('check'):(isOpen(i)?String(num):ic('lock')));
}
function thumb(i,cls){
  const u=U[i],ms=mats(i),y=ms.find(l=>l.k==='yt');
  const el=h('div',{class:'thumb '+(cls||'')+' g'+(u.m%8)});
  if(y){const im=h('img',{alt:'',loading:'lazy',src:'https://i.ytimg.com/vi/'+y.id+'/hqdefault.jpg',onerror:()=>im.remove()});el.append(im)}
  else el.append(ic(u.c?'target':(u.cu?'sparkles':'book-2')));
  el.append(h('span',{class:'tag'},u.cu?'Mía':(u.w?'Sem':'Día')));
  return el;
}
function pathRow(i,num){
  const u=U[i],p=progOf(i),isOp=openCls===i;
  const row=h('div',{class:'prow'+(isOp?' open':'')});
  row.append(statusIcon(i,num),
    h('div',{class:'pbody'},
      h('div',{class:'phead',onclick:()=>{openCls=isOp?-1:i;renderContent()}},
        h('div',{style:'flex:1;min-width:0'},h('div',{class:'pt'+(sel===i||first()===i?' hl':'')},T(u)),h('div',{class:'ps'},p.d+'/'+p.n+' · '+dl(i))),
        h('span',{class:'chev'},ic(isOp?'chevron-up':'chevron-down'))),
      isOp?h('div',{class:'cards'},
        h('div',{class:'cd'},thumb(i),h('div',{class:'cdt'},T(u)),h('div',{class:'cds'},u.cu?'Clase agregada por ti':MODS[u.m])),
        mats(i).slice(0,2).map(l=>h('div',{class:'cd',onclick:()=>openLesson(i)},h('div',{class:'thumb mat'},ic(kindOf(l)[0]),h('span',{class:'tag'},kindOf(l)[1])),h('div',{class:'cdt'},l.l))),
        h('div',{class:'cd go'},h('div',{class:'cdt'},isOpen(i)?(S.done[i]?'Repasar esta clase':'Continuar donde te quedaste'):'Termina la clase anterior para registrar tu avance'),
          h('button',{class:'acc',onclick:()=>openLesson(i)},S.done[i]?'Ver':'Continuar'))):null));
  return row;
}
function moduleBlock(m){
  const idx=ORD.filter(i=>U[i].m===m);if(!idx.length)return null;
  const fi=first(),isCur=U[fi].m===m,isOp=openMods[m]!==undefined?openMods[m]:isCur;
  const pc=modPct(m);
  const box=h('div',{class:'mod'});
  box.append(h('div',{class:'mh',onclick:()=>{openMods[m]=!isOp;renderContent()}},h('span',{class:'lv'},'M'+(m+1)),h('span',{class:'mp'},pc+'%'),h('span',{class:'mn'},MODS[m]),h('span',{class:'chev'},ic(isOp?'chevron-up':'chevron-down'))));
  if(isOp){const list=h('div',{class:'path'});idx.forEach((i,k)=>list.append(pathRow(i,k+1)));box.append(list)}
  return box;
}
function widgets(){
  const s=stats(),f=first(),mf=U[f].m;
  const w=h('aside',{class:'wd'});
  const sc=S.sched,dn=sc.days.slice().sort((a,b)=>((a+6)%7)-((b+6)%7)).map(d=>DN[d]).join(' ');
  w.append(
    h('div',{class:'wc'},h('div',{class:'wl'},'Mi objetivo'),h('div',{class:'wv'},META)),
    h('div',{class:'wc'},h('div',{class:'wl'},'Mi horario'),h('div',{class:'wv'},dn+' · '+sc.per+(sc.per===1?' clase':' clases')+' al día'),h('a',{class:'ed',onclick:()=>go('horario')},'Editar')),
    h('div',{class:'wc'},h('div',{class:'wl'},'Mi clase actual'),h('div',{class:'wrow'},h('div',{class:'wv'},T(U[f])),h('a',{class:'ed',onclick:()=>openLesson(f)},'Ver'))),
    h('div',{class:'wc pill'},h('div',{class:'pl'},h('span',{class:'lv'},'M'+(mf+1)),h('span',{class:'mp'},modPct(mf)+'%')),bar(modPct(mf),'var(--acc)'),h('div',{class:'cds'},MODS[mf])),
    h('div',{class:'wc center'},h('div',{class:'wl'},'Mi desafío diario'),h('button',{class:'play',onclick:()=>openLesson(f)},ic('player-play'),'Empezar'),h('div',{class:'cds'},'Racha: '+s.st+(s.st===1?' día':' días')+' · '+s.n+' de '+s.tot+' clases')),
    calCard());
  return w;
}
function calCard(){
  const t=ld(new Date());
  const today=[];let late=0;
  ORD.forEach(i=>{const r=PL[i];if(!r||S.done[i])return;if(r.b<t)late++;else if(r.a<=t&&t<=r.b)today.push(i)});
  const study=S.sched.days.indexOf(new Date().getDay())>=0;
  const f=first();
  let txt;
  if(today.length)txt='Hoy toca: '+today.slice(0,2).map(i=>T(U[i])).join(' · ')+' ('+S.cal.time+')';
  else if(PL[f]&&PL[f].a>t)txt='Tu próxima clase es el '+fmt({a:PL[f].a,b:PL[f].a})+'.';
  else txt=study?'Hoy no tienes clases pendientes en el calendario.':'Hoy no es día de estudio en tu horario.';
  return h('div',{class:'wc'},h('div',{class:'wl'},'Calendario'),h('div',{class:'wv'},txt),h('div',{class:late?'wn':'ok'},late?'Tienes '+late+(late===1?' clase atrasada.':' clases atrasadas.'):'Vas al día con el calendario.'),
    h('div',{class:'tools'},h('button',{class:'btn',onclick:()=>{draft={days:S.sched.days.slice(),per:S.sched.per,start:t};go('horario',()=>{draft={days:S.sched.days.slice(),per:S.sched.per,start:t}})}},'Recalcular desde hoy')));
}
function inicioView(){
  const d=h('div',{class:'two'});
  const left=h('div',{class:'lft'});
  left.append(h('h1',{class:'ptitle'},'Ruta de dibujo'));
  MODS.forEach((x,m)=>{const b=moduleBlock(m);if(b)left.append(b)});
  d.append(left,widgets());
  return d;
}

/* ---------- Todo el contenido ---------- */
function todoView(){
  const d=h('div');
  const sl=h('select',{'aria-label':'Módulo',onchange:e=>{modFilter=+e.target.value;renderContent()}});
  const o0=h('option',{value:-1},'Todos los módulos');if(modFilter===-1)o0.selected=true;sl.append(o0);
  MODS.forEach((m,i)=>{const op=h('option',{value:i},(i+1)+'. '+m);if(modFilter===i)op.selected=true;sl.append(op)});
  d.append(h('h1',{class:'ptitle'},'Todo el contenido'),sl,h('div',{class:'m',style:'margin:6px 0 12px'},'Toca cualquier clase para ver su material. Las que agregues tú también aparecen aquí.'));
  const g=h('div',{class:'grid'});
  ORD.filter(i=>modFilter<0||U[i].m===modFilter).forEach(i=>{
    const t=thumb(i);if(S.done[i])t.append(h('span',{class:'ck'},ic('check')));
    g.append(h('div',{class:'tile',onclick:()=>openLesson(i)},t,h('div',{class:'tt'},T(U[i])),h('div',{class:'cds'},dl(i))));
  });
  d.append(g);return d;
}
function resultsView(){
  const t=q.toLowerCase(),card=h('div',{class:'card'});
  const r=ORD.filter(i=>T(U[i]).toLowerCase().indexOf(t)>=0).slice(0,20);
  card.append(h('div',{class:'h'},'Resultados de la búsqueda'));
  if(!r.length)card.append(h('div',{class:'m'},'No hay clases con ese nombre.'));
  r.forEach(i=>card.append(h('div',{class:'row',onclick:()=>openLesson(i)},h('span',{style:'color:'+(S.done[i]?'var(--okc)':'var(--acct)')},ic(S.done[i]?'circle-check':'player-play')),h('div',{style:'flex:1;min-width:0'},h('div',{class:'m'},dl(i)+' · '+MODS[U[i].m]),h('div',null,T(U[i]))))));
  return card;
}

/* ---------- Lección: pasos numerados ---------- */
function stepRow(n,icon,label,sub,done,fn,body){
  const r=h('div',{class:'step'+(done?' done':'')+(body?' hasb':'')});
  r.append(h('div',{class:'srow',onclick:fn},h('span',{class:'sn'},pad(n)),h('span',{class:'si'},ic(icon)),h('div',{class:'stx'},h('div',{class:'sl'},label),sub?h('div',{class:'ss'},sub):null),h('span',{class:'sck'},done?ic('check'):null)));
  if(body)r.append(body);
  return r;
}
let openStep=-1;
function lessonView(){
  const i=sel,u=U[i];
  if(!u)return h('div',{class:'card'},'Clase no encontrada.');
  const o=isOpen(i),fin=!!S.done[i];
  S.chk[i]=S.chk[i]||itemsOf(i).map(()=>false);EV[i]=EV[i]||[];
  const p=progOf(i);
  const d=h('div',{class:'lesson'}),wrapL=h('div');
  wrapL.append(h('div',{class:'crumb'},h('a',{onclick:()=>go('inicio')},'Inicio'),' › Lección'),d);
  const left=h('div',{class:'lleft'});
  const t=thumb(i,'big');if(fin)t.append(h('span',{class:'ck'},ic('check')));
  left.append(h('div',{class:'lc'},t,h('div',{class:'ltt'},T(u)),h('div',{class:'lpr'},bar(100*p.d/p.n,'var(--acc)'),h('span',null,p.d+' / '+p.n)),
    h('div',{class:'cds'},(u.cu?'Clase agregada por ti':'Módulo '+(u.m+1)+' · '+MODS[u.m])+' · '+dl(i)+' · clase '+(POS[i]+1)+' de '+ORD.length)));
  const nav=h('div',{class:'tools'});
  if(POS[i]>0)nav.append(h('button',{class:'btn',onclick:()=>openLesson(ORD[POS[i]-1])},'← Anterior'));
  if(POS[i]<ORD.length-1)nav.append(h('button',{class:'btn',onclick:()=>openLesson(ORD[POS[i]+1])},'Siguiente →'));
  left.append(nav);
  left.append(extraForm(i));
  const right=h('div',{class:'lright'});
  if(!o)right.append(h('div',{class:'wn'},'Puedes ver todo el material. Para registrar tu avance completa primero: '+T(U[ORD[POS[i]-1]])+'.'),
    h('div',{class:'tools'},h('button',{class:'btn',onclick:()=>openLesson(first())},'Ir a mi clase pendiente'),h('button',{class:'btn',onclick:()=>{S.free=true;save();render()}},'Activar modo libre')));
  let n=0;
  steps(i).forEach((s,k)=>{
    n++;
    if(s.t==='mat'){
      const kd=kindOf(s.l),isO=openStep===k;
      right.append(stepRow(n,kd[0],kd[1],s.l.l,s.done,()=>{openStep=isO?-1:k;if(!isO){S.seen[i]=S.seen[i]||{};S.seen[i][s.j]=true;save()}renderContent()},isO?linkBody(s.l):null));
    }else if(s.t==='chk'){
      right.append(stepRow(n,s.j===1&&!u.c?'pencil':'checkbox',u.c?'Control':(s.j===0?'Antes de empezar':s.j===1?'Ejercicio':'Al terminar'),s.txt,s.done,()=>{S.chk[i][s.j]=!S.chk[i][s.j];save();err='';renderContent()},null));
    }else{
      right.append(stepRow(n,'photo','Evidencia','Sube una foto de tu dibujo (hasta 3)',s.done,()=>{openStep=openStep===k?-1:k;renderContent()},openStep===k?evBox(i):null));
    }
  });
  right.append(h('div',{class:'er'},err));
  if(o){
    if(fin)right.append(h('button',{onclick:()=>{delete S.done[i];save();render()}},'Reabrir esta clase'));
    else right.append(h('button',{class:'acc',onclick:()=>{const a=S.chk[i].every(Boolean),b=EV[i].length>0;if(!a||!b){err=!a&&!b?'Marca todos los ejercicios y sube una evidencia.':!a?'Marca todos los ejercicios.':'Sube al menos una evidencia.';renderContent();return}S.done[i]=true;const dd=ld(new Date());S.hist[dd]=(S.hist[dd]||0)+1;save();err='';openStep=-1;const nx=ORD[POS[i]+1];if(nx!=null)sel=nx;render();window.scrollTo(0,0)}},'Completar y abrir la siguiente'));
  }
  if(u.c)right.append(h('div',{class:'m',style:'margin-top:10px'},'Para una revisión real, manda tu foto a Claude en el chat.'));
  const nt=h('textarea',{placeholder:'Tus notas de esta clase (se guardan en este navegador)',rows:'3',oninput:e=>{S.notes[i]=e.target.value;save()}});nt.value=S.notes[i]||'';
  right.append(h('div',{class:'lab'},'Mis notas'),nt);
  right.append(manage(i));
  d.append(left,right);
  return wrapL;
}
function evBox(i){
  const box=h('div',{class:'evb'});
  box.append(h('div',{class:'m'},hasDrive()?'Las fotos se guardan en tu Drive, en la carpeta de esta clase.':'Drive no está activado: las fotos solo quedan en este navegador. Actívalo en Drive y Google.'));
  const th=h('div',{class:'thr'});
  EV[i].forEach((ev,k)=>{
    const im=h('img',{alt:'Evidencia '+(k+1)});im.src=ev.t;
    const pic=ev.url?h('a',{href:safeHref(ev.url),target:'_blank',rel:'noopener'},im):im;
    th.append(h('div',{class:'th'},pic,h('button',{'aria-label':'Quitar evidencia',onclick:async()=>{const x=EV[i][k];EV[i].splice(k,1);if(x.id&&hasDrive()){try{await drive({action:'trash',id:x.id})}catch(e){}}await saveEv(i);err='';render()}},'×')));
  });
  box.append(th);
  const fi=h('input',{type:'file',accept:'image/*',multiple:'multiple',class:'hide'});
  fi.addEventListener('change',async()=>{
    const files=Array.from(fi.files);fi.value='';err='';const mine=i;
    for(const f of files){
      if(EV[mine].length>=3)break;
      upMsg='Subiendo evidencia…';renderContent();
      try{
        const thumbU=await shrink(f,320,0.7);
        if(hasDrive()){
          const big=await shrink(f,1600,0.85);
          const res=await drive({action:'upload',folder:folderName(mine),name:fileName(mine,EV[mine].length+1),mime:'image/jpeg',data:big.split(',')[1]});
          if(!res.ok)throw new Error(res.error||'No se pudo subir');
          EV[mine].push({t:thumbU,id:res.id,url:res.url});
          if(res.folder){S.folders[mine]=res.folder;save()}
        }else EV[mine].push({t:thumbU,id:null,url:null});
      }catch(e){err='No se pudo subir: '+(e.message||e)}
    }
    upMsg='';await saveEv(mine);render();
  });
  box.append(fi,h('button',{class:'btn',onclick:()=>fi.click()},'Subir evidencia'));
  if(upMsg)box.append(h('div',{class:'wn'},upMsg));
  return box;
}
/* material extra en una clase existente */
function extraForm(i){
  const c=h('div',{class:'lc'});
  c.append(h('div',{class:'h'},'Agregar material a esta clase'));
  const u=h('input',{type:'text',placeholder:'Pega un enlace: YouTube, TikTok, Reel, PDF, Drive…'});
  const t=h('input',{type:'text',placeholder:'Título (opcional)'});
  const m=h('div',{class:'m'});
  c.append(u,t,h('button',{class:'btn',onclick:()=>{
    const l=parseLink(u.value,t.value);
    if(!l){m.className='er';m.textContent='Ese enlace no es válido.';return}
    S.extra[i]=(S.extra[i]||[]).concat([l]);save();renderContent();
  }},'Agregar'),m);
  const ex=S.extra[i]||[];
  if(ex.length){
    c.append(h('div',{class:'lab'},'Material que agregaste'));
    ex.forEach((l,k)=>c.append(h('div',{class:'xrow'},h('span',null,l.l),h('button',{'aria-label':'Quitar',onclick:()=>{S.extra[i].splice(k,1);if(S.seen[i])S.seen[i]={};save();renderContent()}},'×'))));
  }
  return c;
}
function manage(i){
  const u=U[i],box=h('div',{class:'lc',style:'margin-top:14px'});
  if(u.cu){
    box.append(h('div',{class:'m'},'Esta clase la agregaste tú.'),h('button',{class:'btn',onclick:()=>{const k=i-NB;S.custom[k].del=true;delete S.done[i];save();calc();sel=first();msg='';view='inicio';render();recal('Quitaste una clase.')}},'Eliminar esta clase'));
  }else{
    box.append(h('div',{class:'m'},'Si ya dominas este tema puedes omitir la clase. Las fechas de las demás se recalculan.'),h('button',{class:'btn',onclick:()=>{S.skip[i]=true;save();calc();sel=first();view='inicio';render();recal('Omitiste una clase.')}},'Omitir esta clase'));
  }
  return box;
}

/* ---------- Agregar clases propias ---------- */
async function recal(txt){
  const e=lastDate(PL);
  addMsg=(txt||'')+' Fechas recalculadas: ahora terminas el '+(e?fmtFull(e):'—')+'.';addKind='ok';
  if(S.cal.auto&&hasDrive())await calSend(false);
  else if(hasDrive())addMsg+=' Agenda de nuevo en Horario y calendario para actualizar Google Calendar.';
  renderContent();
}
function addView(){
  const d=h('div');
  const card=h('div',{class:'card'});
  card.append(h('h1',{class:'ptitle'},'Agregar clases y materiales'),
    h('p',{class:'m'},'Pega el enlace de un video de TikTok, Reels, YouTube, Facebook, un PDF o un archivo o carpeta de tu Drive. Se agrega como una clase nueva en el punto que elijas y la página recalcula todas las fechas. Para TikTok usa la dirección completa del video (la que tiene /video/ y números), no el enlace corto. Los videos privados no se pueden ver dentro de la página, pero el botón para abrirlos funciona siempre.'));
  const url=h('input',{type:'text',placeholder:'Enlace del video, PDF o carpeta'});
  const ttl=h('input',{type:'text',placeholder:'Título de la clase (por ejemplo: Mano en escorzo)'});
  const url2=h('input',{type:'text',placeholder:'Segundo enlace (opcional)'});
  const mod=h('select',{'aria-label':'Módulo'});
  const f=first();
  MODS.forEach((m,k)=>{const op=h('option',{value:k},(k+1)+'. '+m);if(k===U[f].m)op.selected=true;mod.append(op)});
  const aft=h('select',{'aria-label':'Después de la clase'});
  const fo=h('option',{value:'-1'},'Al final de la ruta');aft.append(fo);
  ORD.forEach(i=>{const op=h('option',{value:i},'Después de: '+T(U[i]).slice(0,60));if(i===f)op.selected=true;aft.append(op)});
  const nt=h('textarea',{rows:'2',placeholder:'Notas (opcional): qué quieres practicar de este video'});
  const det=h('div',{class:'m'});
  const upd=()=>{const l=parseLink(url.value);det.textContent=l?'Detectado: '+kindOf(l)[1]+(embedSrc(l)?' (se verá dentro de la página)':' (se abrirá en una pestaña nueva)'):(url.value.trim()?'Ese enlace no parece válido.':'')};
  url.addEventListener('input',upd);
  const out=h('div');
  card.append(h('div',{class:'lab'},'Enlace'),url,det,h('div',{class:'lab'},'Título'),ttl,h('div',{class:'lab'},'Segundo enlace'),url2,h('div',{class:'lab'},'Módulo'),mod,h('div',{class:'lab'},'Dónde va'),aft,h('div',{class:'lab'},'Notas'),nt,
    h('button',{class:'acc',onclick:()=>{
      const l1=parseLink(url.value,ttl.value);
      if(!l1){addMsg='Pega un enlace válido.';addKind='er';renderContent();return}
      const title=(ttl.value.trim()||l1.l);
      const ls=[Object.assign({},l1,{l:l1.l})];
      const l2=url2.value.trim()?parseLink(url2.value):null;if(l2)ls.push(l2);
      S.custom.push({t:title,m:+mod.value,after:+aft.value,l:ls,notes:nt.value.trim()});
      if(nt.value.trim())S.notes[NB+S.custom.length-1]=nt.value.trim();
      save();calc();
      recal('Agregaste «'+title+'».');
      sel=NB+S.custom.length-1;
    }},'Agregar a mi ruta'));
  if(addMsg)card.append(h('div',{class:addKind==='ok'?'ok':addKind==='er'?'er':'m'},addMsg));
  d.append(card);
  const mine=S.custom.map((c,k)=>[c,NB+k]).filter(x=>!x[0].del);
  const c2=h('div',{class:'card'});
  c2.append(h('div',{class:'h'},'Mis clases agregadas ('+mine.length+')'));
  if(!mine.length)c2.append(h('div',{class:'m'},'Todavía no agregaste ninguna.'));
  mine.forEach(x=>c2.append(h('div',{class:'row',onclick:()=>openLesson(x[1])},h('span',{style:'color:var(--acct)'},ic('sparkles')),h('div',{style:'flex:1;min-width:0'},h('div',{class:'m'},dl(x[1])+' · '+MODS[x[0].m]),h('div',null,x[0].t)),h('button',{class:'btn',onclick:e=>{e.stopPropagation();x[0].del=true;save();calc();render();recal('Quitaste «'+x[0].t+'».')}},'Quitar'))));
  d.append(c2);
  const sk=Object.keys(S.skip).filter(k=>S.skip[k]).map(Number);
  if(sk.length){
    const c3=h('div',{class:'card'});c3.append(h('div',{class:'h'},'Clases omitidas ('+sk.length+')'));
    sk.forEach(i=>c3.append(h('div',{class:'row'},h('div',{style:'flex:1;min-width:0'},T(U[i])),h('button',{class:'btn',onclick:()=>{delete S.skip[i];save();calc();render();recal('Restauraste «'+T(U[i])+'».')}},'Restaurar'))));
    d.append(c3);
  }
  return d;
}

/* ---------- progreso ---------- */
function chartCard(){
  const days=[];for(let i=13;i>=0;i--)days.push(back(i));
  const vals=days.map(d=>S.hist[d]||0);const mx=Math.max(3,...vals);
  const n=doneN();let after=0;const cum=[];for(let i=13;i>=0;i--){cum[i]=n-after;after+=vals[i]}
  const topv=Math.max(1,n);
  let s='<svg viewBox="0 0 340 150" width="100%" role="img" aria-label="Clases completadas por día y avance acumulado"><title>Avance diario</title>';
  for(let g=0;g<=3;g++){const y=120-g*35;s+='<line x1="24" x2="334" y1="'+y+'" y2="'+y+'" stroke="currentColor" stroke-opacity="0.15"/><text x="20" y="'+(y+3)+'" text-anchor="end" font-size="10" fill="currentColor" fill-opacity="0.6">'+Math.round(mx*g/3)+'</text>'}
  const pts=[];
  vals.forEach((v,i)=>{const x=28+i*22,hh=v/mx*105;s+='<rect x="'+x+'" y="'+(120-hh)+'" width="14" height="'+hh+'" fill="#7e6fc0"/><text x="'+(x+7)+'" y="134" text-anchor="middle" font-size="9" fill="currentColor" fill-opacity="0.6">'+Number(days[i].slice(8))+'</text>';pts.push((x+7)+','+(120-cum[i]/topv*105))});
  s+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="#f2c14e" stroke-width="2"/></svg>';
  const box=h('div');box.innerHTML=s;
  return h('div',{class:'card'},h('div',{class:'h'},'Avance diario'),box,h('div',{class:'m',style:'text-align:center'},'Barras: clases completadas por día. Línea amarilla: avance acumulado.'));
}
function progView(){
  const s=stats();
  const row=(l,p,c,sub)=>h('div',null,h('div',{class:'pr'},h('span',null,l),h('span',{class:'m'},Math.round(p)+'%')),bar(p,c),h('div',{class:'m',style:'font-size:11px'},sub));
  const d=h('div');
  d.append(h('h1',{class:'ptitle'},'Progreso'),
    h('div',{class:'card grid2'},row('Clases',100*s.n/Math.max(1,s.tot),'#7e57c2',s.n+' de '+s.tot),row('Controles',100*s.ctd/Math.max(1,s.ctr),'#f5b301',s.ctd+' de '+s.ctr),row('Meta final',100*s.g/s.gt,'#22c55e','Camino al proyecto A'),row('Constancia',100*s.act/7,'#ec4899',s.act+' de 7 días')),
    chartCard(),
    h('div',{class:'card'},h('div',{class:'h'},'Por módulo'),MODS.map((m,k)=>row((k+1)+'. '+m,modPct(k),'var(--acc)',''))));
  return d;
}

/* ---------- horario y calendario ---------- */
const WD=[[1,'Lun'],[2,'Mar'],[3,'Mié'],[4,'Jue'],[5,'Vie'],[6,'Sáb'],[0,'Dom']];
function calSection(){
  const c=h('div',{class:'card'});
  c.append(h('div',{class:'h'},'Google Calendar'),h('p',{class:'m'},'Agenda cada día de estudio en tu Google Calendar, con aviso y los enlaces de la clase. Usa la misma conexión que las evidencias (sección Drive y Google).'));
  const tm=h('input',{type:'time',value:S.cal.time,onchange:e=>{if(e.target.value){S.cal.time=e.target.value;save()}}});
  const mn=h('input',{type:'number',min:'5',max:'120',value:String(S.cal.min),onchange:e=>{S.cal.min=Math.max(5,Math.min(120,parseInt(e.target.value,10)||25));save()}});
  const rm=h('input',{type:'number',min:'0',max:'120',value:String(S.cal.remind),onchange:e=>{S.cal.remind=Math.max(0,Math.min(120,parseInt(e.target.value,10)||0));save()}});
  const tg=h('select',{'aria-label':'Dónde agendar',onchange:e=>{S.cal.target=e.target.value;save()}});
  [['dedicated','Calendario nuevo "Ruta de dibujo"'],['main','Mi calendario principal']].forEach(o=>{const op=h('option',{value:o[0]},o[1]);if(S.cal.target===o[0])op.selected=true;tg.append(op)});
  const au=h('input',{type:'checkbox',onchange:e=>{S.cal.auto=e.target.checked;save()}});au.checked=!!S.cal.auto;
  c.append(h('div',{class:'lab'},'Hora de inicio de la clase'),tm,h('div',{class:'lab'},'Minutos por clase'),mn,h('div',{class:'lab'},'Aviso, minutos antes (0 = sin aviso)'),rm,h('div',{class:'lab'},'Dónde agendar'),tg,h('label',{class:'chk'},au,h('span',null,'Reagendar automáticamente cuando cambie el horario o agregues clases')));
  c.append(h('div',{class:'tools'},h('button',{class:'acc',onclick:()=>calSend(false)},'Agendar en Google Calendar'),h('button',{class:'btn',onclick:()=>calSend(true)},'Quitar del calendario')));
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
  card.append(h('h1',{class:'ptitle'},'Horario de estudio'),h('p',{class:'m'},'Elige cuándo estudias y la página recalcula las fechas de las clases que te faltan. Lo que ya completaste no cambia. Cada semana de los módulos 2 al 8 equivale a 7 clases.'));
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
  const f=first();
  const pastOf=()=>{const p={};ORD.forEach(i=>{if(POS[i]<POS[f]&&PL[i])p[i]=PL[i]});return p};
  if(draft.days.length){
    const pv=planFor(draft,pastOf());
    const left=ORD.filter(i=>POS[i]>=POS[f]).reduce((a,i)=>a+(U[i].w?7:1),0);
    const perWeek=draft.days.length*draft.per;
    const hrs=Math.round(perWeek*25/6)/10;
    card.append(h('div',{class:'ok'},'Con este horario terminarías el '+fmtFull(lastDate(pv))+'.'),h('div',{class:'m'},perWeek+' clases por semana, unas '+hrs+' h semanales a 25 min por clase. Te quedan '+left+' clases.'));
  }else card.append(h('div',{class:'er'},'Elige al menos un día.'));
  card.append(h('div',{class:'tools'},
    h('button',{class:'acc',onclick:()=>{if(!draft.days.length||!draft.start){msg='Elige al menos un día y una fecha.';renderContent();return}S.sched={days:draft.days.slice().sort(),per:draft.per,start:draft.start,past:pastOf()};save();calc();draft=null;msg='Horario aplicado. Las fechas de las clases que te faltan se recalcularon.';render();if(S.cal.auto&&hasDrive())calSend(false)}},'Aplicar horario'),
    h('button',{class:'btn',onclick:()=>{draft.start=ld(new Date());renderContent()}},'Contar desde hoy'),
    h('button',{class:'btn',onclick:()=>{S.sched=DEFSCHED();save();calc();draft=null;msg='Horario por defecto restaurado: todos los días, 1 clase, desde el 14 de diciembre.';render()}},'Volver al horario por defecto')));
  if(msg)card.append(h('div',{class:'wn'},msg));
  const wrap=h('div');wrap.append(card,freeCard(),calSection());
  return wrap;
}

/* ---------- evidencias, drive, copia ---------- */
function evView(){
  const d=h('div');d.append(h('h1',{class:'ptitle'},'Evidencias'));
  const idx=ORD.filter(i=>EV[i]&&EV[i].length);
  if(!idx.length)return h('div',null,d,h('div',{class:'card'},h('div',{class:'m'},'Todavía no subiste evidencias. Aparecerán aquí, ordenadas por clase.')));
  idx.forEach(i=>{
    const th=h('div',{class:'thr'});
    EV[i].forEach(ev=>{const im=h('img',{alt:'Evidencia'});im.src=ev.t;th.append(ev.url?h('a',{href:safeHref(ev.url),target:'_blank',rel:'noopener'},im):im)});
    d.append(h('div',{class:'card'},h('div',{class:'h'},T(U[i])),h('div',{class:'m'},dl(i)),th,S.folders[i]?h('a',{class:'lnk',href:safeHref(S.folders[i]),target:'_blank',rel:'noopener'},'Abrir la carpeta de esta clase en Drive ↗'):null));
  });
  return d;
}
function driveView(){
  const card=h('div',{class:'card'});
  card.append(h('h1',{class:'ptitle'},'Drive y Google'),h('p',{class:'m'},'Las fotos se guardan en tu Google Drive, en la carpeta "Ruta de dibujo - Evidencias", con una subcarpeta por clase. La misma conexión agenda tus clases en Google Calendar.'));
  const u=h('input',{type:'text',placeholder:'URL de la aplicación web de Apps Script',value:(S.drv&&S.drv.url)||''});
  const k=h('input',{type:'password',placeholder:'Clave',value:(S.drv&&S.drv.key)||''});
  const st=h('div',{class:'m'},hasDrive()?'Conexión activada en este navegador.':'Conexión sin activar.');
  card.append(u,k,h('div',{class:'tools'},
    h('button',{class:'btn',onclick:()=>{S.drv={url:u.value.trim(),key:k.value.trim()};save();render()}},'Guardar'),
    h('button',{class:'btn',onclick:async()=>{S.drv={url:u.value.trim(),key:k.value.trim()};save();st.className='m';st.textContent='Probando conexión…';try{const r=await drive({action:'ping'});if(r.ok){st.className='ok';st.textContent='Conexión correcta.'}else{st.className='er';st.textContent='Falló: '+(r.error||'sin detalle')}}catch(e){st.className='er';st.textContent='No se pudo conectar. Revisa la URL y que el acceso sea "Cualquier persona".'}}},'Probar conexión'),
    h('button',{class:'btn',onclick:()=>{S.drv=null;save();render()}},'Desactivar')),st);
  card.append(h('div',{class:'lab'},'Pasos'),h('ol',{class:'steps2'},
    h('li',null,'Abre script.google.com y crea un proyecto nuevo.'),
    h('li',null,'Pega el código del archivo Code.gs y cambia CAMBIA-ESTA-CLAVE por una clave tuya.'),
    h('li',null,'Pulsa Implementar, luego Nueva implementación, tipo Aplicación web. Ejecutar como: yo. Quién tiene acceso: cualquier persona.'),
    h('li',null,'Autoriza los permisos (Drive y Calendario). Google avisará que la app no está verificada: elige Avanzado y luego Ir al proyecto.'),
    h('li',null,'Copia la URL de la aplicación web, pégala aquí con la misma clave y pulsa Probar conexión.')));
  return card;
}
function backupView(){
  const card=h('div',{class:'card'});
  card.append(h('h1',{class:'ptitle'},'Copia de seguridad'),h('div',{class:'m'},'Tu progreso, tus clases agregadas, tu horario y las miniaturas se guardan solo en este navegador. Descarga una copia para pasarlos a otro dispositivo.'));
  const imp=h('input',{type:'file',accept:'application/json',class:'hide'});
  imp.addEventListener('change',async()=>{const f=imp.files[0];if(!f)return;try{const d=JSON.parse(await f.text());S=Object.assign(DEF(),d.S);fixS();EV=d.EV||{};save();for(const k in EV)await saveEv(k);calc();sel=first();applyTheme();msg='Copia cargada';render()}catch(e){msg='Ese archivo no es una copia válida';render()}});
  card.append(h('div',{class:'tools'},
    h('button',{class:'btn',onclick:()=>{const b=new Blob([JSON.stringify({v:5,S:S,EV:EV})],{type:'application/json'});const a=h('a',{href:URL.createObjectURL(b),download:'ruta-de-dibujo-copia.json'});document.body.append(a);a.click();a.remove()}},'Descargar copia'),
    imp,h('button',{class:'btn',onclick:()=>imp.click()},'Cargar copia'),
    h('button',{class:'btn',onclick:async()=>{if(!confirmReset){confirmReset=true;msg='Toca otra vez para borrar el progreso de este navegador. Las fotos de tu Drive no se borran.';render();return}S=DEF();EV={};save();if(idbOK){try{await idbClear()}catch(e){}}calc();sel=0;confirmReset=false;msg='Progreso borrado';applyTheme();render()}},confirmReset?'Confirmar borrado':'Borrar todo')));
  if(msg)card.append(h('div',{class:'wn'},msg));
  return card;
}

function renderContent(){
  content.replaceChildren();
  if(q.length>1){content.append(resultsView());return}
  const v={inicio:inicioView,todo:todoView,leccion:lessonView,agregar:addView,progreso:progView,horario:scheduleView,evidencias:evView,drive:driveView,copia:backupView}[view]||inicioView;
  content.append(v());
  if(!persist||!idbOK)content.append(h('div',{class:'wn'},'Este navegador no está guardando datos. Abre la página en una ventana normal, no privada.'));
}
function render(){calc();renderTop();renderContent()}
(async()=>{applyTheme();if(idbOK){try{EV=await idbAll()}catch(e){idbOK=false}}calc();sel=first();render()})();
