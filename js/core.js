/* Ядро: пространство имён, состояние, утилиты, иконки, шина действий, тосты, undo, тема, роутер, модалки */
window.MS=(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const n=parseFloat(String(v??'').replace(/\s|\u00A0/g,'').replace(',','.'));return isFinite(n)?n:0};
const fI=n=>Math.round(n).toLocaleString('ru-RU'),f1=n=>(Math.round(n*10)/10).toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1});
const fD=m=>{m=Math.round(m);return m>=60?`${Math.floor(m/60)} ч ${m%60} мин`:`${m} мин`};
const deb=(f,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const ini=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const tm=s=>{if(!s)return null;const m=/^(\d{1,2}):(\d{2})$/.exec(String(s).trim());return m?cl(+m[1],0,23)*60+cl(+m[2],0,59):null};
const mt=m=>m==null?'':String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.round(m)%60).padStart(2,'0');
const hav=(a,b)=>{const R=6371,x=(b.lat-a.lat)*Math.PI/180,y=(b.lng-a.lng)*Math.PI/180,s=Math.sin(x/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(s))};
function pip(p,r){let o=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const xi=r[i][0],yi=r[i][1],xj=r[j][0],yj=r[j][1];if(((yi>p[1])!==(yj>p[1]))&&(p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi))o=!o}return o}
function inG(p,g){if(!g)return false;if(g.type==='Polygon'){const r=g.coordinates;return pip(p,r[0])&&!r.slice(1).some(h=>pip(p,h))}if(g.type==='MultiPolygon')return g.coordinates.some(r=>pip(p,r[0])&&!r.slice(1).some(h=>pip(p,h)));return false}
function rArea(r){if(!r||r.length<3)return 0;const l0=r.reduce((a,p)=>a+p[1],0)/r.length,kx=Math.cos(l0*Math.PI/180)*111.32;let s=0;
 for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j][0]*kx)*(r[i][1]*110.57)-(r[i][0]*kx)*(r[j][1]*110.57);return Math.abs(s/2)}
function feats(z){const g=z&&z.geojson;if(!g)return[];if(g.type==='FeatureCollection')return g.features||[];if(g.type==='Feature')return[g];return g.type?[{type:'Feature',properties:{},geometry:g}]:[]}
function decodeEnt(s){return String(s).replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&apos;/gi,"'").replace(/&mdash;/gi,'—').replace(/&ndash;/gi,'–').replace(/&laquo;/gi,'«').replace(/&raquo;/gi,'»').replace(/&#(\d+);/g,(m,d)=>String.fromCharCode(+d)).replace(/&#x([0-9a-f]+);/gi,(m,h)=>String.fromCharCode(parseInt(h,16)))}
function htmlToText(s){let t=String(s);
 const head=t.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i)||t.match(/<(?:b|strong)[^>]*>([\s\S]*?)<\/(?:b|strong)>/i);
 let pre='';if(head)pre=decodeEnt(head[1].replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
 t=t.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|tr|li|h[1-6]|td|th)>/gi,'\n').replace(/<[^>]*>/g,' ');
 t=decodeEnt(t).replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim();
 return{first:(t.split('\n').map(x=>x.trim()).filter(Boolean)[0]||''),pre}}
function cleanLabel(v){if(v==null)return '';let s=String(v).trim();if(!s)return '';
 if(/<[a-z!/]/i.test(s)){const r=htmlToText(s);s=r.pre||r.first}else s=decodeEnt(s).replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
 s=s.replace(/^[\s:•\-–—]+/,'').trim();
 if(!s||/^(null|undefined|none|-|—)$/i.test(s))return '';
 if(/^https?:\/\/\S+$/i.test(s))return '';
 return s.length>90?s.slice(0,88).trim()+'…':s}
const NAME_KEYS=['description','Description','DESCRIPTION','desc','name','Name','NAME','title','Title','zone','Название','label','id'];
function polyName(props,fallback){const p=props&&typeof props==='object'?props:{};
 for(const k of NAME_KEYS){const v=cleanLabel(p[k]);if(v)return{name:v,src:k}}
 const ext=p.ExtendedData;if(ext&&typeof ext==='object')for(const k of Object.keys(ext)){const v=cleanLabel(ext[k]);if(v)return{name:v,src:'ExtendedData.'+k}}
 return{name:fallback||'Полигон',src:''}}
function rawDesc(p){p=p||{};const v=p.description??p.Description??p.DESCRIPTION??p.desc;return v==null?'':String(v)}
function dl(n,c,m){const b=c instanceof Blob?c:new Blob([c],{type:m||'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),400)}
const iso=()=>new Date().toISOString().slice(0,10),dRu=()=>new Date().toLocaleDateString('ru-RU',{day:'2-digit',month:'long',year:'numeric'});
const tRu=()=>new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
const dtRu=t=>t?new Date(t).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
function shade(h,f){const m=/^#?([0-9a-f]{6})$/i.exec(String(h));if(!m)return h;const n=parseInt(m[1],16);
 const r=cl(Math.round(((n>>16)&255)*f),0,255),g=cl(Math.round(((n>>8)&255)*f),0,255),b=cl(Math.round((n&255)*f),0,255);
 return'#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
const U={$,$$,esc,uid,num,fI,f1,fD,deb,cl,ini,tm,mt,hav,pip,inG,rArea,feats,cleanLabel,polyName,rawDesc,decodeEnt,dl,iso,dRu,tRu,dtRu,shade};

const P={truck:'<path d="M14 17V6H2v11h2"/><path d="M14 9h4l3 3.5V17h-2"/><circle cx="7" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/>',
box:'<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
home:'<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8"/><path d="M7 17h10"/>',
pallet:'<path d="M3 15h18v3H3z"/><path d="M6 18v2M12 18v2M18 18v2"/><path d="M7 6h10v7H7z"/>',
upload:'<path d="M12 15V4"/><path d="M7 8l5-5 5 5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
download:'<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
layers:'<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="M2 12l10 5 10-5"/><path d="M2 17l10 5 10-5"/>',
map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
poly:'<path d="M4 7l7-4 9 5-2 11-9 2z"/><circle cx="4" cy="7" r="1.4"/><circle cx="11" cy="3" r="1.4"/><circle cx="20" cy="8" r="1.4"/><circle cx="18" cy="19" r="1.4"/><circle cx="9" cy="21" r="1.4"/>',
printer:'<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',check:'<path d="M4 12.5l5 5L20 6.5"/>',chevd:'<path d="M6 9l6 6 6-6"/>',
grip:'<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.4 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.9 2.2z"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',users:'<circle cx="9" cy="8" r="3.6"/><path d="M2 21c0-3.8 3.2-5.8 7-5.8s7 2 7 5.8"/><path d="M16 4.6a3.6 3.6 0 0 1 0 6.9"/>',
shield:'<path d="M12 2 4 5.5v6c0 5 3.4 8.6 8 10.5 4.6-1.9 8-5.5 8-10.5v-6L12 2z"/><path d="M9 12l2.2 2.2L15.5 10"/>',key:'<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9"/><path d="M17 5l2.5 2.5"/>',
logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
pin:'<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
cross:'<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
lasso:'<ellipse cx="12" cy="9.5" rx="9" ry="5.8"/><path d="M4.5 13.5c-1.4 2-1.3 4.2.6 5.3"/><circle cx="7" cy="20.5" r="1.7"/>',
rect:'<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="4 3"/>',cursor:'<path d="M4 3l7.5 17 2.3-6.7L20.5 11 4 3z"/>',
route:'<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h7a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h7"/>',
wand:'<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3z"/><path d="M19 15l.8 2.1 2.2.8-2.2.8-.8 2.1-.8-2.1-2.2-.8 2.2-.8.8-2.1z"/>',
undo:'<path d="M3 7v6h6"/><path d="M3 13a9 9 0 1 0 3-7.7L3 7"/>',
eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.5 17.5 0 0 1-3 3.9M6.6 6.6A16.7 16.7 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.4-1"/>',
trash:'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
pen:'<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
more:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
bookmark:'<path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
alert:'<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.8v.1"/>',
zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',arru:'<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',arrd:'<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>',
fit:'<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/><path d="M14 2v6h6"/>',
save:'<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/>',
target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
kbd:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.1M10 10h.1M14 10h.1M9 14h6"/>',
act:'<path d="M3 12h4l3 8 4-16 3 8h4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
cloud:'<path d="M18 18H7a4 4 0 0 1-.6-8A6 6 0 0 1 18 9.5a4.2 4.2 0 0 1 0 8.5z"/>',
db:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
rules:'<path d="M4 5h16M4 12h10M4 19h7"/><circle cx="18" cy="12" r="2"/><circle cx="15" cy="19" r="2"/>',
weight:'<path d="M12 3a3 3 0 0 0-3 3h6a3 3 0 0 0-3-3z"/><path d="M5 6h14l2 15H3z"/>',
speed:'<path d="M12 20a8 8 0 1 1 8-8"/><path d="M12 12l5-3"/>',ret:'<path d="M3 12a9 9 0 1 0 9-9"/><path d="M3 3v6h6"/>',
tag:'<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.4"/>'};
const ic=(n,s=16)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${P[n]||''}</svg>`;

const PAL=['#FFB020','#22D3EE','#A8E63C','#F45BD8','#8B7CFF','#FF6257','#2FE6A8','#3E9BFF'];
const TYPE={delivery:{l:'Накладная · доставка',s:'Доставка',g:'↓'},pickup:{l:'Заказ · сбор',s:'Сбор',g:'↑'}};
const ROLES={admin:{l:'Администратор',c:'danger',i:'shield'},dispatcher:{l:'Диспетчер',c:'info',i:'route'},viewer:{l:'Наблюдатель',c:'',i:'eye'}};
const POS={driver:{l:'Водитель',i:'truck'},courier:{l:'Курьер',i:'box'},forwarder:{l:'Экспедитор',i:'user'},dispatcher:{l:'Диспетчер',i:'route'}};
const WST={active:{l:'Работает',c:'ok'},vacation:{l:'Отпуск',c:'warn'},fired:{l:'Уволен',c:'danger'}};
const VT={van:'Фургон',isotherm:'Изотерм',tent:'Тент',truck:'Грузовик',courier:'Курьер'};
const VST={active:{l:'В строю',c:'ok'},repair:{l:'Ремонт',c:'danger'},idle:{l:'Простой',c:'warn'}};
const HST={active:{l:'Работает',c:'ok'},closed:{l:'Закрыт',c:'danger'}};
const DAYS=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const DEF_RULES={heavyKg:250,heavyPallets:2,serviceMin:7,speedKmh:32,roadFactor:1.25,maxStops:14,maxHours:9,dayStart:'08:00',dayEnd:'20:00',returnWh:false,mixTypes:true,preferWindows:true};
const D={PAL,TYPE,ROLES,POS,WST,VT,VST,HST,DAYS,DEF_RULES};

const S={me:null,jobs:[],vehicles:[],workers:[],warehouses:[],zones:[],profiles:[],log:[],views:[],sel:new Set(),
 rules:{...DEF_RULES},cap:{wh:false,vehWh:false,zoneWh:false,zoneLayer:false,client:false,win:false,dim:false,shifts:false,rules:false,vol:false},
 set:{theme:'night',base:'night',routes:true,zones:true,wh:true,zlab:true,hint:false,heavy:'all'},
 f:{q:'',type:'all',status:'all',vehicle:'all',sort:'doc',dir:1,twFrom:0,twTo:1439,twNone:true,twOn:false},
 ui:{tab:'plan',veh:{q:'',type:'all',status:'all',wh:'all',sort:'name'},wrk:{q:'',pos:'all',status:'all',sort:'name'},wh:{q:'',status:'all',sort:'name'},zn:{q:'',wh:'all'},sch:{scope:'all'},usr:{q:'',role:'all'},log:{q:'',user:'all',kind:'all'}}};
const job=i=>S.jobs.find(j=>j.id===i),veh=i=>S.vehicles.find(v=>v.id===i),wrk=i=>S.workers.find(w=>w.id===i),wh=i=>S.warehouses.find(w=>w.id===i),prf=i=>S.profiles.find(p=>p.id===i);
const hasC=j=>j&&j.lat!=null&&j.lng!=null&&isFinite(j.lat)&&isFinite(j.lng);
const edit=()=>S.me&&S.me.role!=='viewer',admin=()=>S.me&&S.me.role==='admin';
function guard(){if(!edit()){toast('Режим просмотра: изменения недоступны','warn');return false}return true}

/* шина действий */
const A={},C={},I={},F={};
const act=(n,f)=>{A[n]=f},onChange=(n,f)=>{C[n]=f},onInput=(n,f)=>{I[n]=f},onSubmit=(n,f)=>{F[n]=f};

/* тосты */
const TI={ok:'check',info:'info',warn:'alert',danger:'trash'};
function toast(msg,type='info',o={}){const box=$('#toasts');while(box.children.length>=4)box.firstChild.remove();
 const el=document.createElement('div');el.className='toast '+type;const to=o.timeout===undefined?5200:o.timeout;
 el.innerHTML=`${ic(TI[type]||'info',17)}<div class="tmsg">${msg}</div>${o.action?`<button class="tact">${esc(o.action.label)}</button>`:''}<button class="tx">${ic('x',13)}</button>${to>0?`<div class="tp" style="animation-duration:${to}ms"></div>`:''}`;
 const close=()=>{el.classList.add('out');setTimeout(()=>el.remove(),260)};
 el.querySelector('.tx').onclick=close;if(o.action)el.querySelector('.tact').onclick=()=>{o.action.fn();close()};
 const p=el.querySelector('.tp');if(p)p.addEventListener('animationend',close);box.appendChild(el);
 return{close,update:m=>el.querySelector('.tmsg').innerHTML=m}}
const errT=(p,e)=>toast(p+': '+esc(e&&e.message||e),'danger',{timeout:7000});

/* undo */
const undoS=[];
function snap(ts,ids){const b={};ts.forEach(t=>{const a=S[t]||[];b[t]=(ids?ids[t]||[]:a.map(x=>x.id)).map(i=>a.find(x=>x.id===i)).filter(Boolean).map(x=>JSON.parse(JSON.stringify(x)))});return b}
function pushU(l,b,c){undoS.push({l,before:b||{},created:c||{}});if(undoS.length>20)undoS.shift();updU()}
async function undo(){const u=undoS.pop();updU();if(!u){toast('Нечего отменять','info');return}
 try{await MS.db.restore(u);await MS.db.load();render();toast('Отменено: '+u.l,'ok',{timeout:2500})}catch(e){errT('Ошибка отмены',e)}}
function updU(){const b=$('#ubtn');if(!b)return;b.disabled=!undoS.length;b.title=undoS.length?'Отменить: '+undoS[undoS.length-1].l:'Отменить (Ctrl+Z)'}

/* тема */
const thHTML=()=>`<button data-action="theme" data-t="night" class="${S.set.theme==='night'?'on':''}">${ic('moon',13)}<span>Ночь</span></button><button data-action="theme" data-t="day" class="${S.set.theme==='day'?'on':''}">${ic('sun',13)}<span>День</span></button>`;
function renderTheme(){const a=$('#htheme'),b=$('#atheme');if(a)a.innerHTML=thHTML();if(b)b.innerHTML=thHTML()}
function setTheme(t){S.set.theme=t;document.documentElement.dataset.theme=t;const b=S.set.base;
 if(t==='day'&&(b==='night'||b==='data'))S.set.base='day';if(t==='night'&&b==='day')S.set.base='night';
 renderTheme();if(MS.geo.ready()){MS.geo.applyBase(S.set.base);MS.geo.refresh()}render();MS.db.saveSet()}

/* модалки и drawer */
let modalName=null;
function openM(n,h,w){modalName=n;$('#modal').innerHTML=`<div class="mo" style="width:${w||600}px">${h}</div>`;$('#modal').classList.add('open')}
function closeM(){if(MS.geo.picking()==='wh')MS.geo.cancelPick();modalName=null;$('#modal').classList.remove('open','pick');$('#modal').innerHTML=''}
const modalOpen=()=>modalName;
function drawer(html){const d=$('#drawer');if(html==null){d.classList.remove('open');d.innerHTML='';return}d.innerHTML=html;d.classList.add('open')}
const sws=c=>`<div class="sws">${PAL.map(x=>`<label class="swt" style="--sc:${x}"><input type="radio" name="color" value="${x}" ${c===x?'checked':''}><i></i></label>`).join('')}</div>`;

/* вкладки и роутер */
const TABS={},ORDER=[];
function registerTab(def){TABS[def.id]=def;ORDER.push(def.id);def.built=false}
function go(id,silent){if(id==='users'&&!admin())id='plan';if(!TABS[id])id='plan';
 S.ui.tab=id;const t=TABS[id];const sec=$('#tab-'+id);
 if(!t.built){t.built=true;t.mount(sec)}
 $$('.tab').forEach(s=>s.classList.toggle('on',s.id==='tab-'+id));
 document.body.classList.remove('jo2','fo');
 renderNav();t.render();
 if(!silent&&location.hash!=='#/'+id)history.replaceState(null,'','#/'+id);
 document.title='Маршрутный стол · '+t.title;
 if(id==='plan'&&MS.geo.ready())setTimeout(()=>MS.geo.resize(),60)}
function renderNav(){const counts={plan:S.jobs.filter(j=>!j.vehicleId).length,vehicles:S.vehicles.length,workers:S.workers.filter(w=>w.status==='active').length,sched:S.workers.length,rules:S.warehouses.length+S.zones.length,users:S.profiles.length,log:S.log.length,setup:''};
 $('#nav').innerHTML=ORDER.map(id=>{const t=TABS[id];return `<button class="nbtn ${S.ui.tab===id?'on':''}" data-action="tab" data-tab="${id}" data-nav="${id}">${ic(t.icon,15)}<span class="nl">${t.title}</span>${counts[id]!==''?`<span class="bn">${counts[id]}</span>`:''}</button>`}).join('')}
function render(){renderTheme();renderNav();renderUser();updU();
 const t=TABS[S.ui.tab];if(t&&t.built)t.render();
 MS.geo.sync()}
function renderUser(){const u=S.me;if(!u)return;const r=ROLES[u.role],c=u.role==='admin'?'#FF6257':u.role==='dispatcher'?'#22D3EE':'#A8E63C';
 $('#uchip').innerHTML=`<span class="avatar" style="--ac:${c}">${esc(ini(u.name))}</span><span style="min-width:0"><span class="un">${esc(u.name)}</span><span class="ur">${r.l}</span></span>${ic('chevd',13)}`;
 $('#upop').innerHTML=`<div class="uhead"><span class="avatar lg" style="--ac:${c}">${esc(ini(u.name))}</span><div><b>${esc(u.name)}</b><small>${esc(u.position||r.l)}</small></div></div>
  <div style="padding:4px 11px 8px"><span class="pill ${r.c}">${ic(r.i,11)} ${r.l}</span> <span class="pill ${MS.db.cloud()?'ok':'warn'}">${MS.db.cloud()?'Supabase':'Локально'}</span></div>
  ${MS.db.cloud()?`<button class="mit" data-action="pass">${ic('key',15)} Сменить пароль</button>`:''}
  <button class="mit" data-action="go-setup">${ic('db',15)} Подключение</button>
  <button class="mit" data-action="shortcuts">${ic('kbd',15)} Горячие клавиши <small>?</small></button>
  <div class="msep"></div><button class="mit danger" data-action="logout">${ic('logout',15)} Выйти</button>`;
 const m=$('#mode');m.className='pill '+(MS.db.cloud()?(MS.db.needMig()?'warn':'ok'):'warn');
 m.innerHTML=`${ic(MS.db.cloud()?'cloud':'db',11)} ${MS.db.cloud()?(MS.db.needMig()?'Нужна миграция':'Supabase'):'Локально'}`}
function pop(id,f){const e=$('#'+id);if(!e)return;e.classList.toggle('open',f===undefined?!e.classList.contains('open'):f)}
function closePops(except){$$('[data-pop]').forEach(p=>{if(p.id!==except)p.classList.remove('open')})}

/* делегирование */
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]');
 if(!e.target.closest('[data-pop]')&&!(el&&el.dataset.pop))closePops(el&&el.dataset.pop);
 const vp=$('#vpop');if(vp&&!e.target.closest('#vpop')&&!(el&&['view-save-open','view-save-confirm'].includes(el.dataset.action)))vp.classList.remove('open');
 const bm=$('#bmpop');if(bm&&bm.classList.contains('open')&&!e.target.closest('#bmpop')&&!(el&&el.dataset.action==='base'))MS.geo.closeBase();
 if(!el)return;const f=A[el.dataset.action];if(f)f(el,e)});
document.addEventListener('change',e=>{const el=e.target,k=el.dataset&&el.dataset.change;if(k&&C[k])C[k](el,e);
 const g=el.dataset&&el.dataset.filter;if(g){S.f[g]=el.value;MS.tabs.plan.render()}});
document.addEventListener('input',e=>{const el=e.target,k=el.dataset&&el.dataset.input;if(k&&I[k])I[k](el,e)});
document.addEventListener('submit',e=>{const f=F[e.target.id];if(f){e.preventDefault();f(e.target,new FormData(e.target),e)}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(MS.geo.cancelDraw())return;if(MS.geo.picking()){MS.geo.cancelPick();return}
  if(modalName){closeM();return}if($('#mpop').classList.contains('open')){pop('mpop',false);return}
  if($('#upop').classList.contains('open')){pop('upop',false);return}
  if($('#bmpop')&&$('#bmpop').classList.contains('open')){MS.geo.closeBase();return}
  if($('#drawer').classList.contains('open')){MS.tabs.plan.closeDrawer();return}
  if(S.sel.size){S.sel.clear();render();return}return}
 const typ=/^(input|textarea|select)$/i.test(e.target.tagName);
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!typ&&S.me){e.preventDefault();undo();return}
 if(typ||!S.me)return;
 if(e.key==='/'){e.preventDefault();go('plan');document.body.classList.add('jo2');$('#q').focus();return}
 if(e.key==='?'){A.shortcuts&&A.shortcuts();return}
 if((e.key==='Delete'||e.key==='Backspace')&&S.sel.size&&S.ui.tab==='plan'){e.preventDefault();A['bulk-delete']&&A['bulk-delete']();return}
 const n=+e.key;if(n>=1&&n<=ORDER.length&&ORDER[n-1]!=='setup'){go(ORDER[n-1]);return}
 const k=e.key.toLowerCase();if(k==='t'){setTheme(S.set.theme==='night'?'day':'night');return}
 if(S.ui.tab!=='plan')return;if(k==='v')MS.geo.setTool('cursor');else if(k==='r')MS.geo.setTool('rect');else if(k==='l')MS.geo.setTool('lasso')});
window.addEventListener('hashchange',()=>{const h=(location.hash||'').replace('#/','');if(TABS[h]&&S.me)go(h,true)});

act('theme',el=>setTheme(el.dataset.t));
act('tab',el=>go(el.dataset.tab));
act('undo',()=>undo());
act('user-menu',()=>pop('upop'));
act('menu',()=>pop('mpop'));
act('panels-close',()=>document.body.classList.remove('jo2','fo'));
act('modal-close',()=>closeM());
act('copy-link',async el=>{const u=location.origin+location.pathname+'#/'+el.dataset.tab;
 try{await navigator.clipboard.writeText(u);toast('Ссылка на раздел скопирована','ok',{timeout:2400})}catch(_){dl('link.txt',u);toast('Ссылка сохранена','ok')}});

return{U,D,S,ic,job,veh,wrk,wh,prf,hasC,edit,admin,guard,act,onChange,onInput,onSubmit,toast,errT,snap,pushU,undo,
 setTheme,renderTheme,openM,closeM,modalOpen,drawer,sws,registerTab,go,render,renderNav,renderUser,pop,closePops,tabs:{},defs:TABS,order:ORDER};
})();
