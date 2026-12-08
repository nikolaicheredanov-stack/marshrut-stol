/* Расчёты: груз, лимиты, геометрия зон, точки маршрута, метрики, 2-opt, автоплан */
MS.calc=(function(){
const {S,U}=MS,{num,fI,f1,hav,inG,rArea,feats,tm,cl}=U;
const R=()=>S.rules;
const chg=j=>Math.max(num(j.weight),num(j.volWeight));
const vol=j=>{const v=num(j.len)*num(j.wid)*num(j.hei)/1e6;return v>0?v*Math.max(1,num(j.pieces)):0};
const dims=j=>(num(j.len)&&num(j.wid)&&num(j.hei))?`${num(j.len)}×${num(j.wid)}×${num(j.hei)}`:'';
const heavy=j=>(R().heavyKg>0&&chg(j)>=R().heavyKg)||(R().heavyPallets>0&&num(j.pallets)>=R().heavyPallets);
const metrics=new Map(),areaCache=new Map(),stopsCache=new Map();
const vOf=j=>j.vehicleId?MS.veh(j.vehicleId):null;
const vW=v=>v.workerId?MS.wrk(v.workerId):null;
const vDrv=v=>{const w=vW(v);return w?w.name:'—'},vPh=v=>{const w=vW(v);return w?w.phone:'—'};
function inZone(z,j){return MS.hasC(j)&&feats(z).some(f=>inG([j.lng,j.lat],f.geometry))}
function zArea(z){if(areaCache.has(z.id))return areaCache.get(z.id);let a=0;
 feats(z).forEach(f=>{const g=f.geometry;if(!g)return;(g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]).forEach(p=>{a+=rArea(p[0]);p.slice(1).forEach(h=>a-=rArea(h))})});
 areaCache.set(z.id,a);return a}
function zCen(z){const p=[];feats(z).forEach(f=>{const g=f.geometry;if(!g)return;(g.type==='Polygon'?[g.coordinates[0]]:g.type==='MultiPolygon'?g.coordinates.map(c=>c[0]):[]).forEach(r=>r.forEach(x=>p.push(x)))});
 return p.length?{lat:p.reduce((s,x)=>s+x[1],0)/p.length,lng:p.reduce((s,x)=>s+x[0],0)/p.length}:null}
const jZone=z=>S.jobs.filter(j=>inZone(z,j));
function zoneOf(j){if(!MS.hasC(j))return null;const c=S.zones.filter(z=>z.visible!==false&&inZone(z,j));if(!c.length)return null;return c.length===1?c[0]:c.sort((a,b)=>zArea(a)-zArea(b))[0]}
function whInFeat(f){return S.warehouses.find(w=>MS.hasC(w)&&inG([w.lng,w.lat],f.geometry))||null}
function layers(){const m=new Map();S.zones.forEach(z=>{const k=z.layerId||'solo';if(!m.has(k))m.set(k,{id:k,name:z.layerName||'Отдельные полигоны',zones:[]});m.get(k).zones.push(z)});
 const a=[...m.values()];a.forEach(l=>l.zones.sort((x,y)=>(x.fIndex??0)-(y.fIndex??0)||x.name.localeCompare(y.name,'ru')));return a.sort((x,y)=>x.name.localeCompare(y.name,'ru'))}
const layerZones=id=>id==='solo'?S.zones.filter(z=>!z.layerId):S.zones.filter(z=>z.layerId===id);

/* ── точки: несколько работ с одинаковыми координатами = одна остановка ── */
const groupOn=()=>S.set.group!==false;
const gkey=j=>MS.hasC(j)?(Math.round(j.lat*1e5)/1e5).toFixed(5)+','+(Math.round(j.lng*1e5)/1e5).toFixed(5):'solo:'+j.id;
const atPoint=key=>S.jobs.filter(j=>gkey(j)===key);
function gStats(g){
 const js=g.jobs,n=js.length;
 let pieces=0,pallets=0,weight=0,vw=0,charge=0,volume=0,del=0,pick=0,hv=false,sel=0,assigned=0,wFrom=null,wTo=null;
 const clients=new Set(),vehicles=new Set(),docs=[],phones=new Set();
 js.forEach(j=>{
  pieces+=num(j.pieces);pallets+=num(j.pallets);weight+=num(j.weight);vw+=num(j.volWeight);charge+=chg(j);volume+=vol(j);
  if(j.type==='delivery')del++;else pick++;
  if(heavy(j))hv=true;
  const c=j.client||j.contact;if(c)clients.add(c);
  if(j.phone)phones.add(j.phone);
  if(j.vehicleId){vehicles.add(j.vehicleId);assigned++}
  docs.push(j.doc);
  const a=tm(j.windowFrom),b=tm(j.windowTo);
  if(a!=null)wFrom=wFrom==null?a:Math.min(wFrom,a);
  if(b!=null)wTo=wTo==null?b:Math.max(wTo,b);
  if(S.sel.has(j.id))sel++;
 });
 const mixed=del>0&&pick>0;
 Object.assign(g,{n,pieces,pallets,weight,vw,charge,volume,del,pick,mixed,
  type:mixed?'mixed':(del>0?'delivery':'pickup'),heavy:hv,
  clients:[...clients],phones:[...phones],vehicles:[...vehicles],docs,
  address:js[0].address,lat:js[0].lat,lng:js[0].lng,
  wFrom,wTo,sel,assigned,free:n-assigned,hasC:MS.hasC(js[0])});
 g.zone=g.hasC?zoneOf(js[0]):null;
 return g;
}
function groups(list,solo){
 const m=new Map();
 (list||S.jobs).forEach(j=>{
  const k=solo?'solo:'+j.id:gkey(j);
  let g=m.get(k);if(!g){g={key:k,jobs:[]};m.set(k,g)}
  g.jobs.push(j);
 });
 return [...m.values()].map(gStats);
}
const multiCount=()=>groups(S.jobs.filter(MS.hasC)).filter(g=>g.n>1).length;

/* остановки маршрута: порядок точек, а не отдельных работ */
function routeStops(v){
 if(!v)return [];
 const sig=v.id+'|'+v.route.join(',');
 const hit=stopsCache.get(sig);if(hit)return hit;
 const m=new Map(),out=[];
 v.route.forEach(id=>{
  const j=MS.job(id);if(!j)return;
  const k=gkey(j);
  let g=m.get(k);
  if(!g){g={key:k,jobs:[],lat:j.lat,lng:j.lng,no:out.length+1};m.set(k,g);out.push(g)}
  g.jobs.push(j);
 });
 out.forEach(gStats);
 if(stopsCache.size>60)stopsCache.clear();
 stopsCache.set(sig,out);
 return out;
}
function stopNo(j){
 const v=vOf(j);if(!v)return 0;
 const k=gkey(j),s=routeStops(v).find(g=>g.key===k);
 return s?s.no:0;
}
const ord=stopNo;
const pointOf=(v,key)=>routeStops(v).find(g=>g.key===key)||null;

function depot(v){let w=v.warehouseId?MS.wh(v.warehouseId):null;if(!w){const z=S.zones.find(z=>z.vehicleId===v.id&&z.warehouseId);if(z)w=MS.wh(z.warehouseId)}return MS.hasC(w)?w:null}
const whZones=i=>S.zones.filter(z=>z.warehouseId===i),whVehs=i=>S.vehicles.filter(v=>v.warehouseId===i);
const whStops=i=>whVehs(i).reduce((s,v)=>s+routeStops(v).length,0);
const rStops=v=>v.route.map(MS.job).filter(j=>j&&MS.hasC(j));
function vLoad(v){let p=0,pa=0,w=0,c=0,vo=0;v.route.forEach(i=>{const j=MS.job(i);if(j){p+=num(j.pieces);pa+=num(j.pallets);w+=num(j.weight);c+=chg(j);vo+=vol(j)}});return{pieces:p,pallets:pa,weight:w,charge:c,volume:vo,stops:routeStops(v).length,jobs:v.route.length}}
function fitsJobs(v,list){
 const L=vLoad(v);let p=0,pa=0,c=0,vo=0;
 list.forEach(j=>{p+=num(j.pieces);pa+=num(j.pallets);c+=chg(j);vo+=vol(j)});
 const newKeys=new Set(list.map(gkey));
 const addPoints=[...newKeys].filter(k=>!routeStops(v).some(g=>g.key===k)).length;
 return(v.capPieces<=0||L.pieces+p<=v.capPieces)&&(v.capPallets<=0||L.pallets+pa<=v.capPallets)&&
  (v.capWeight<=0||L.charge+c<=v.capWeight)&&(v.capVolume<=0||L.volume+vo<=v.capVolume)&&
  (R().maxStops<=0||L.stops+addPoints<=R().maxStops);
}
const fits=(v,j)=>fitsJobs(v,[j]);
function over(v){const L=vLoad(v),o=[];if(v.capPieces>0&&L.pieces>v.capPieces)o.push('+'+fI(L.pieces-v.capPieces)+' мест');
 if(v.capPallets>0&&L.pallets>v.capPallets)o.push('+'+fI(L.pallets-v.capPallets)+' пал.');
 if(v.capWeight>0&&L.charge>v.capWeight)o.push('+'+fI(L.charge-v.capWeight)+' кг');
 if(v.capVolume>0&&L.volume>v.capVolume)o.push('+'+f1(L.volume-v.capVolume)+' м³');
 if(R().maxStops>0&&L.stops>R().maxStops)o.push('+'+(L.stops-R().maxStops)+' точек');
 const h=met(v).min/60;if(R().maxHours>0&&h>R().maxHours)o.push('+'+f1(h-R().maxHours)+' ч');return o}
function legs(v){
 const d=depot(v),pts=routeStops(v).filter(g=>MS.hasC(g.jobs[0]));
 const a=(d?[d]:[]).concat(pts);
 if(R().returnWh&&d&&pts.length)a.push(d);
 return{d,st:rStops(v),pts,a};
}
function fbMet(v){const{st,a}=legs(v);let km=0;for(let i=1;i<a.length;i++)km+=hav(a[i-1],a[i]);km*=R().roadFactor;
 return{km,min:st.length?km/Math.max(8,R().speedKmh)*60+R().serviceMin*st.length:0,src:'est'}}
const met=v=>metrics.get(v.id)||fbMet(v);
const sig=v=>legs(v).a.map(j=>j.lat.toFixed(6)+','+j.lng.toFixed(6)).join(';');
function recompute(){
 stopsCache.clear();
 S.vehicles.forEach(v=>{const a=S.jobs.filter(j=>j.vehicleId===v.id).sort((x,y)=>(x.routeOrder??1e9)-(y.routeOrder??1e9));v.route=a.map(j=>j.id);a.forEach((j,i)=>j.routeOrder=i+1)});
 S.jobs.forEach(j=>{if(!j.vehicleId)j.routeOrder=null});
}
function anchor(v){const d=depot(v);if(d)return d;const st=rStops(v);if(st.length)return{lat:st.reduce((s,j)=>s+j.lat,0)/st.length,lng:st.reduce((s,j)=>s+j.lng,0)/st.length};
 const z=S.zones.find(z=>z.vehicleId===v.id);if(z){const c=zCen(z);if(c)return c}return{lat:55.751244,lng:37.618423}}
const mixOk=(v,list)=>{if(R().mixTypes)return true;const t=v.route.map(MS.job).filter(Boolean);const types=new Set(t.map(x=>x.type).concat(list.map(x=>x.type)));return types.size<=1};
function locAssign(ids,vid,at){const v=MS.veh(vid),set=new Set(ids),t=v.route.filter(i=>!set.has(i));
 const p=at==null?t.length:cl(at,0,t.length);t.splice(p,0,...ids);
 ids.forEach(i=>{const j=MS.job(i);if(j)j.vehicleId=vid});t.forEach((i,k)=>{const j=MS.job(i);if(j)j.routeOrder=k+1});
 S.vehicles.forEach(x=>{if(x.id!==vid){const a=x.route.filter(i=>!set.has(i));a.forEach((i,k)=>{const j=MS.job(i);if(j)j.routeOrder=k+1});x.route=a}});
 v.route=t;v.expanded=true;stopsCache.clear()}
async function assign(ids,vid,at){if(!MS.guard())return;const v=MS.veh(vid);if(!v)return;const list=ids.map(MS.job).filter(Boolean);if(!list.length)return;
 const aff=[...new Set(S.jobs.filter(j=>j.vehicleId===vid||ids.includes(j.id)).map(j=>j.id).concat(ids))],bf=MS.snap(['jobs'],{jobs:aff});
 locAssign(ids,vid,at);S.sel.clear();MS.render();
 try{await MS.db.assign(ids,vid,at);MS.pushU('назначение на '+v.name,bf);recompute();MS.render();
  const d=depot(v),pts=routeStops(v).length;
  MS.db.log('plan',`Назначено ${list.length} работ → ${v.name}`,d?'старт: '+d.name:'склад не задан');const ov=over(v);
  if(!d)MS.toast(`Назначено ${list.length} → ${U.esc(v.name)}<small>⚠ Нет склада отправления · ${pts} точек</small>`,'warn',{action:{label:'Отменить',fn:MS.undo},timeout:7000});
  else if(ov.length)MS.toast(`Назначено ${list.length} → ${U.esc(v.name)}<small>⚠ Превышение: ${ov.join(', ')}</small>`,'warn',{action:{label:'Отменить',fn:MS.undo}});
  else MS.toast(`Назначено ${list.length} работ → ${U.esc(v.name)}<small>${pts} точек · старт: ${U.esc(d.name)}</small>`,'ok',{action:{label:'Отменить',fn:MS.undo}})}
 catch(e){MS.errT('Не сохранено',e);await MS.db.load();MS.render()}}
async function unassign(ids){if(!MS.guard())return;const list=ids.map(MS.job).filter(j=>j&&j.vehicleId);if(!list.length){MS.toast('Нет назначенных работ','info');return}
 const bf=MS.snap(['jobs'],{jobs:list.map(j=>j.id)});
 list.forEach(j=>{const v=MS.veh(j.vehicleId);if(v)v.route=v.route.filter(x=>x!==j.id);j.vehicleId=null;j.routeOrder=null});recompute();S.sel.clear();MS.render();
 try{await MS.db.unassign(list.map(j=>j.id));MS.pushU('снятие с машин',bf);MS.db.log('plan',`Снято с машин: ${list.length}`);MS.toast(`Снято: ${list.length}`,'ok',{action:{label:'Отменить',fn:MS.undo}})}catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
async function disband(vid){
 if(!MS.guard())return;const v=MS.veh(vid);if(!v)return;
 const ids=[...v.route];
 if(!ids.length){MS.toast('Маршрут и так пуст','info',{timeout:2500});return}
 const pts=routeStops(v).length,bf=MS.snap(['jobs'],{jobs:ids});
 ids.forEach(i=>{const j=MS.job(i);if(j){j.vehicleId=null;j.routeOrder=null}});
 v.route=[];recompute();MS.render();
 try{await MS.db.unassign(ids);MS.pushU('расформирование маршрута',bf);
  MS.db.log('plan',`Расформирован маршрут ${v.name}`,`${pts} точек · ${ids.length} работ`);
  MS.toast(`Маршрут «${U.esc(v.name)}» расформирован<small>${ids.length} работ снова свободны</small>`,'warn',{action:{label:'Отменить',fn:MS.undo},timeout:8000})}
 catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
async function delJobs(ids){
 if(!MS.guard())return;
 if(!MS.admin()){MS.toast('Удалять работы может только администратор','warn',{timeout:4000});return}
 const set=new Set(ids),n=S.jobs.filter(j=>set.has(j.id)).length;if(!n)return;
 const bf=MS.snap(['jobs'],{jobs:ids});S.vehicles.forEach(v=>v.route=v.route.filter(i=>!set.has(i)));S.jobs=S.jobs.filter(j=>!set.has(j.id));ids.forEach(i=>S.sel.delete(i));
 if(MS.tabs.plan&&MS.tabs.plan.closeIfAffected)MS.tabs.plan.closeIfAffected(ids);
 recompute();MS.render();
 try{await MS.db.delJobs(ids);MS.pushU('удаление работ',bf);MS.db.log('plan',`Удалено работ: ${n}`);MS.toast(`Удалено: ${n}`,'danger',{action:{label:'Отменить',fn:MS.undo}})}catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
async function reorderIds(vid,ids,label){
 const v=MS.veh(vid);if(!v)return;
 const bf=MS.snap(['jobs'],{jobs:v.route});
 v.route=ids.slice();v.route.forEach((x,i)=>{const j=MS.job(x);if(j)j.routeOrder=i+1});
 stopsCache.clear();MS.render();
 try{await MS.db.reorder(vid,v.route);MS.pushU(label||'порядок точек',bf)}
 catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
async function movePoint(vid,key,dir){
 if(!MS.guard())return;const v=MS.veh(vid);if(!v)return;
 const blocks=routeStops(v),i=blocks.findIndex(g=>g.key===key),k=i+dir;
 if(i<0||k<0||k>=blocks.length)return;
 const arr=blocks.slice();[arr[i],arr[k]]=[arr[k],arr[i]];
 await reorderIds(vid,arr.flatMap(g=>g.jobs.map(j=>j.id)));
}
async function moveStop(vid,jid,dir){return movePoint(vid,gkey(MS.job(jid)||{id:jid}),dir)}
async function optimize(vid){
 if(!MS.guard())return;const v=MS.veh(vid);if(!v)return;
 const blocks=routeStops(v).filter(g=>MS.hasC(g.jobs[0]));
 if(blocks.length<3){MS.toast('Нужно ≥3 точек с координатами','info');return}
 const d=depot(v),pts=(d?[d]:[]).concat(blocks).concat(R().returnWh&&d?[d]:[]),n=pts.length,off=d?1:0,tail=R().returnWh&&d?1:0,D=[];
 for(let i=0;i<n;i++){D[i]=[];for(let k=0;k<n;k++)D[i][k]=hav(pts[i],pts[k])}
 const len=o=>{let s=0;for(let i=1;i<o.length;i++)s+=D[o[i-1]][o[i]];return s};
 let ordA=[...Array(n).keys()],best=len(ordA),imp=true,g=0;const hi=n-tail;
 while(imp&&g++<80){imp=false;for(let i=1;i<hi-1;i++)for(let k=i+1;k<hi;k++){const c=[...ordA.slice(0,i),...ordA.slice(i,k+1).reverse(),...ordA.slice(k+1)],l=len(c);if(l<best-1e-9){ordA=c;best=l;imp=true}}}
 const gain=(len([...Array(n).keys()])-best)*R().roadFactor;
 if(gain<0.05){MS.toast('Маршрут уже оптимален','info');return}
 const order=ordA.slice(off,hi).map(i=>blocks[i-off]);
 const rest=routeStops(v).filter(g=>!blocks.includes(g));
 await reorderIds(vid,[...order,...rest].flatMap(g=>g.jobs.map(j=>j.id)),'оптимизация');
 MS.db.log('plan',`Оптимизирован ${v.name}`,`−${f1(gain)} км`);
 MS.toast(`Сокращено ≈ на ${f1(gain)} км`,'ok',{action:{label:'Отменить',fn:MS.undo}});
}
async function autoPlan(){
 if(!MS.guard())return;
 const free=S.jobs.filter(j=>!j.vehicleId),wc=free.filter(MS.hasC),nc=free.length-wc.length;
 if(!wc.length){MS.toast(free.length?'Нет координат — геокодируйте':'Свободных работ нет','info');return}
 let pts=groups(wc);
 if(R().preferWindows)pts=pts.slice().sort((a,b)=>(a.wFrom??1e9)-(b.wFrom??1e9));
 const pool=S.vehicles.filter(v=>v.status==='active');
 if(!pool.length){MS.toast('Нет машин «В строю»','warn');return}
 const bf=MS.snap(['jobs'],{jobs:wc.map(j=>j.id)});
 let done=0,skip=0,byPoly=0;
 pts.forEach(g=>{
  const z=g.zone;
  let t=pool.find(v=>fitsJobs(v,g.jobs)&&z&&z.vehicleId===v.id&&mixOk(v,g.jobs));
  if(!t&&z&&z.warehouseId){t=pool.find(v=>fitsJobs(v,g.jobs)&&v.warehouseId===z.warehouseId&&mixOk(v,g.jobs));if(t)byPoly++}
  if(!t){let bd=Infinity;pool.forEach(v=>{if(!fitsJobs(v,g.jobs)||!mixOk(v,g.jobs))return;const dd=hav(g,anchor(v))+routeStops(v).length*1.2;if(dd<bd){bd=dd;t=v}})}
  if(t){g.jobs.forEach(j=>{j.vehicleId=t.id;t.route.push(j.id);j.routeOrder=t.route.length});done+=g.n}
  else skip+=g.n;
 });
 recompute();MS.render();
 try{await MS.db.saveJobs(wc);MS.pushU('автоплан',bf);MS.db.log('plan',`Автоплан: ${done} работ`,`${byPoly} по складу полигона`);
  MS.toast(`Автоплан: назначено <b class="mono">${done}</b> работ в ${pts.length} точках${byPoly?`<small>${byPoly} точек — по складу полигона</small>`:''}${skip?`<small>не поместились: ${skip}</small>`:''}${nc?`<small>${nc} без координат</small>`:''}`,'ok',{action:{label:'Отменить',fn:MS.undo},timeout:8000})}
 catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
async function zoneAssign(i){if(!MS.guard())return;const z=S.zones.find(x=>x.id===i);if(!z)return;
 let v=z.vehicleId?MS.veh(z.vehicleId):null;if(!v&&z.warehouseId)v=whVehs(z.warehouseId).find(x=>x.status==='active');
 if(!v){MS.toast('У полигона нет курьера и машин на складе','warn');return}
 const fr=jZone(z).filter(j=>!j.vehicleId),okj=fr.filter(j=>fits(v,j));
 if(!okj.length){MS.toast('Работы полигона не помещаются','warn');return}MS.geo.closePopups();await assign(okj.map(j=>j.id),v.id)}
const shiftH=s=>{if(!s)return 0;const a=tm(s.s),b=tm(s.e);if(a==null||b==null)return 0;return((b-a+1440)%1440||720)/60};
const hours=w=>[0,1,2,3,4,5,6].reduce((s,i)=>s+shiftH((w.shifts||{})[i]),0);
const worksOn=(w,d)=>!!(w.shifts||{})[d];
const wStops=w=>S.vehicles.filter(v=>v.workerId===w.id).reduce((s,v)=>s+routeStops(v).length,0);
function capRow(l,v,c,u,o){return `<div class="lr ${o?'over':''}"><span>${l}</span><div class="lt"><div class="lf" style="width:${c>0?cl(v/c*100,0,100):(v?100:0)}%"></div></div><span class="lv">${u===' м³'?f1(v):fI(v)} / ${c>0?(u===' м³'?f1(c):fI(c)):'∞'}${u||''}</span></div>`}
return{R,chg,vol,dims,heavy,metrics,areaCache,stopsCache,vOf,ord,stopNo,vW,vDrv,vPh,inZone,zArea,zCen,jZone,zoneOf,whInFeat,layers,layerZones,
 groupOn,gkey,atPoint,gStats,groups,multiCount,routeStops,pointOf,
 depot,whZones,whVehs,whStops,rStops,vLoad,fits,fitsJobs,over,legs,fbMet,met,sig,recompute,anchor,mixOk,locAssign,assign,unassign,disband,delJobs,
 reorderIds,movePoint,moveStop,optimize,autoPlan,zoneAssign,shiftH,hours,worksOn,wStops,capRow};
})();
