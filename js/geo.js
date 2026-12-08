/* Карта: подложка, точки по типу работ, номера остановок, склады, полигоны, маршруты, OSRM, рамка/лассо, геокодирование */
MS.geo=(function(){
const {S,U,D}=MS,{esc,fI,f1,fD,hav,pip,shade,deb,mt}=U,C=MS.calc;
const MAP_KEY='ZAE5X25k4wZIZxszpEMp';
const PT={delivery:'#E0904A',pickup:'#86ADD8'};
const BM={night:{n:'Ночная',d:'Тёмные дороги',s:'streets-v2-dark',e:'png',p:'linear-gradient(135deg,#0E1626,#1B2B4A 55%,#22D3EE)'},
 data:{n:'Схема',d:'Минимум деталей',s:'dataviz-dark',e:'png',p:'linear-gradient(135deg,#0B1020,#141E36 60%,#8B7CFF)'},
 day:{n:'Дневная',d:'Светлая подложка',s:'streets-v2-light',e:'png',p:'linear-gradient(135deg,#FFF6EC,#F6E2CC 60%,#FF7A1A)'},
 sat:{n:'Спутник',d:'Снимки + подписи',s:'satellite',e:'jpg',o:'hybrid',p:'linear-gradient(135deg,#12331F,#274A22 45%,#3E6B8A)'}};
const mtU=(s,e)=>`https://api.maptiler.com/maps/${s}/256/{z}/{x}/{y}{r}.${e}?key=${MAP_KEY}`;
const MTA='<a href="https://www.maptiler.com/copyright/">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright/">&copy; OpenStreetMap</a>';
let map=null,mL,rL,zL,wL,tB,tO,ok=0,er=0,fell=false,tmr=null,bmO=false,tool='cursor',draw=null,pick=null;
const mkM=new Map(),mkS=new Map();let whSig='',zSig='',zLs=[];
const osrm=new Map(),ctl=new Map(),got=new Map();
const mc=c=>S.set.theme==='day'?shade(c,.78):c;
const ready=()=>!!map;
function prov(s){const e=U.$('#prov');if(!e)return;
 e.innerHTML=s==='ok'?'<i class="pvd ok"></i> MapTiler · ключ активен':s==='res'?'<i class="pvd warn"></i> Резервная подложка':s==='off'?'<i class="pvd warn"></i> Карта недоступна':'<i class="pvd load"></i> MapTiler…'}
function applyBase(id){if(!map)return;if(!BM[id])id='night';const c=BM[id];S.set.base=id;
 if(tB)map.removeLayer(tB);if(tO){map.removeLayer(tO);tO=null}ok=0;er=0;fell=false;clearTimeout(tmr);prov('load');
 tB=L.tileLayer(mtU(c.s,c.e),{tileSize:256,zoomOffset:0,minZoom:2,maxZoom:20,crossOrigin:true,attribution:MTA});
 tB.on('tileload',()=>{ok++;if(!fell)prov('ok')});tB.on('tileerror',()=>{er++;fall()});tB.addTo(map);
 if(c.o){tO=L.tileLayer(mtU(c.o,'png'),{tileSize:256,zoomOffset:0,maxZoom:20,opacity:.9});tO.addTo(map)}
 tmr=setTimeout(()=>{if(!ok&&er)fall(true)},7000);buildBM();buildTB();MS.db.saveSet()}
function fall(f){if(fell||!map)return;if(!f&&!(er>=3&&!ok))return;fell=true;map.removeLayer(tB);if(tO){map.removeLayer(tO);tO=null}
 tB=L.tileLayer(`https://{s}.basemaps.cartocdn.com/${S.set.theme==='day'?'light_all':'dark_all'}/{z}/{x}/{y}{r}.png`,{subdomains:'abcd',maxZoom:19,attribution:'&copy; OSM &copy; CARTO'}).addTo(map);prov('res');buildBM()}
function buildBM(){const e=U.$('#bmpop');if(!e)return;e.innerHTML=`<div class="bmt">${MS.ic('map',13)} Подложка</div>`+
 Object.entries(BM).map(([k,b])=>`<button class="bmi ${S.set.base===k?'on':''}" data-action="base-set" data-id="${k}"><i style="background:${b.p}"></i><span><b>${b.n}</b><small>${b.d}</small></span>${S.set.base===k?MS.ic('check',14):''}</button>`).join('')}
function buildTB(){const e=U.$('#mtb');if(!e)return;
 e.innerHTML=`<button class="tb ${tool==='cursor'?'on':''}" data-action="tool" data-t="cursor" title="Курсор (V)">${MS.ic('cursor',18)}</button>
 <button class="tb ${tool==='rect'?'on':''}" data-action="tool" data-t="rect" title="Рамка (R)">${MS.ic('rect',18)}</button>
 <button class="tb ${tool==='lasso'?'on':''}" data-action="tool" data-t="lasso" title="Лассо (L)">${MS.ic('lasso',18)}</button><div class="tsep"></div>
 <button class="tb" data-action="fit-all" title="Показать всё">${MS.ic('fit',18)}</button>
 <button class="tb ${bmO?'tg':''}" data-action="base" title="Подложка">${MS.ic('map',18)}</button>
 <button class="tb ${S.set.wh?'tg':''}" data-action="tog-wh" title="Склады">${MS.ic('home',18)}</button>
 <button class="tb ${S.set.routes?'tg':''}" data-action="tog-routes" title="Маршруты">${MS.ic('route',18)}</button>
 <button class="tb ${S.set.zones?'tg':''}" data-action="tog-zones" title="Полигоны зон (управление во вкладке «Правила»)">${MS.ic('poly',18)}</button>
 <button class="tb ${C.groupOn()?'tg':''}" data-action="grp-toggle" title="Группировать работы в одной точке">${MS.ic('layers',18)}</button>`;
 if(!map)e.querySelectorAll('.tb').forEach(b=>{b.disabled=true})}
function init(){if(map)return;if(typeof L==='undefined'){const f=U.$('#mfall');if(f)f.style.display='flex';prov('off');buildTB();return}
 map=L.map('map',{center:[55.751244,37.618423],zoom:9,zoomControl:false,maxZoom:20,minZoom:2});
 L.control.zoom({position:'topright'}).addTo(map);L.control.scale({metric:true,imperial:false,position:'bottomleft'}).addTo(map);
 zL=L.layerGroup().addTo(map);rL=L.layerGroup().addTo(map);wL=L.layerGroup().addTo(map);mL=L.layerGroup().addTo(map);
 applyBase(S.set.base);
 map.on('mousemove',e=>{if(tool==='cursor'){const c=U.$('#coords');if(c)c.textContent=e.latlng.lat.toFixed(6)+', '+e.latlng.lng.toFixed(6)}});
 map.on('click',e=>{if(pick)finishPick(e.latlng)});initDraw();initDrop();
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(deb(()=>map&&map.invalidateSize({pan:false}),120)).observe(U.$('#mwrap'))}
const resize=()=>map&&map.invalidateSize({pan:false});
const closePopups=()=>map&&map.closePopup();
const invalidate=()=>{whSig='';zSig=''};
const refresh=()=>{invalidate();mkS.clear();sync()};
const mapHidden=j=>S.set.heavy==='hide'&&C.heavy(j);
const visibleJobs=()=>S.jobs.filter(j=>MS.hasC(j)&&!mapHidden(j)&&!(S.set.heavy==='only'&&!C.heavy(j)));

function mkHTML(g){
 const cls=['mk'];
 if(g.n>0&&g.sel===g.n)cls.push('sel');else if(g.sel>0)cls.push('part');
 if(g.heavy)cls.push('hv');
 if(g.mixed)cls.push('mixed');
 if(g.n>1)cls.push('multi');
 const style=g.mixed?'':`--c:${PT[g.type]||'#93A3C0'}`;
 const glyph=g.mixed?'⇅':D.TYPE[g.type].g;
 const veh=g.vehicles.length===1?MS.veh(g.vehicles[0]):null;
 const no=veh?C.stopNo(g.jobs[0]):0;
 let extra=`<i class="mk-c${g.n>1?' many':''}${veh?' veh':''}"${veh?` style="--bc:${mc(veh.color)}"`:''}>${g.n}</i>`;
 if(no)extra+=`<i class="mk-no"${veh?` style="--bc:${mc(veh.color)}"`:''}>${no}</i>`;
 if(g.vehicles.length>1)extra+=`<span class="mk-vs">${g.vehicles.slice(0,4).map(id=>{const v=MS.veh(id);return `<i style="--vc:${v?mc(v.color):'#888'}"></i>`}).join('')}</span>`;
 return `<div class="${cls.join(' ')}" style="${style}">${glyph}${extra}</div>`;
}
function mkTip(g){
 const dash='<span class="tipDash">—</span>';
 const cell=(l,val,full)=>`<div class="tipCell${full?' full':''}"><span class="tipLbl">${l}</span><span class="tipVal">${val}</span></div>`;
 const z=g.zone,zw=z&&z.warehouseId?MS.wh(z.warehouseId):null;
 const win=g.wFrom!=null?`<span class="mono">${mt(g.wFrom)}–${mt(g.wTo)}</span>`:dash;
 const types=g.mixed?`${g.del} дост. · ${g.pick} сбор.`:(g.type==='delivery'?`${g.del} доставка`:`${g.pick} сбор`);
 const veh=g.vehicles.length===1?MS.veh(g.vehicles[0]):null;
 const no=veh?C.stopNo(g.jobs[0]):0;
 const assign=g.assigned===0?'не назначены':(g.assigned===g.n?(veh?esc(veh.name):`${g.vehicles.length} машины`):`${g.assigned} из ${g.n}`);
 const clients=g.clients.length?esc(g.clients.slice(0,3).join(', '))+(g.clients.length>3?` +${g.clients.length-3}`:''):dash;
 const phones=g.phones.length?`<span class="mono">${esc(g.phones.slice(0,2).join(', '))}</span>${g.phones.length>2?` +${g.phones.length-2}`:''}`:dash;
 const docs=g.docs.slice(0,8).map(d=>`<span class="docchip">${esc(d)}</span>`).join(' ')+(g.docs.length>8?` <span class="docchip more">+${g.docs.length-8}</span>`:'');
 const head=g.n>1
  ? `<b>${esc(g.address)}</b><span class="tipCount">${g.n} работ</span>`
  : `<b>${esc(g.docs[0])}</b><span class="ttd ${g.type}">${D.TYPE[g.type].g} ${D.TYPE[g.type].s}</span>`;
 return `<div class="tipWrap">
  <div class="tipHead">${head}${g.heavy?'<span class="tipHeavy">тяжёлая</span>':''}
   ${no?`<span class="tipVeh" style="--vc:${mc(veh.color)}">Точка №${no} · ${esc(veh.name)}</span>`:''}</div>
  <div class="tipGrid">
   ${cell(g.n>1?'Работ в точке':'Клиент',g.n>1?`<span class="mono">${g.n}</span> · ${types}`:(esc(g.clients[0]||'')||dash))}
   ${cell('Телефон',phones)}
   ${cell('Временное окно',win)}
   ${cell('Назначение',assign)}
   ${cell('Мест · паллет',`<span class="mono">${fI(g.pieces)} · ${fI(g.pallets)}</span>`)}
   ${cell('Вес · объёмный',`<span class="mono">${fI(g.weight)} · ${fI(g.vw)} кг</span>`)}
   ${cell('Расчётный вес · объём',`<span class="mono">${fI(g.charge)} кг · ${f1(g.volume)} м³</span>`)}
   ${cell('Полигон и склад',z?esc(z.name)+(zw?` <span class="tipWh">← ${esc(zw.name)}</span>`:''):dash)}
   ${g.n>1?cell('Клиенты',clients,true):cell('Адрес',esc(g.address),true)}
   ${g.n>1?`<div class="tipCell full"><span class="tipLbl">Документы</span><span class="tipVal tipDocs">${docs}</span></div>`:''}
   <div class="tipCell full"><span class="tipLbl">Подсказка</span><span class="tipVal" style="font-size:10.5px;color:var(--ink3)">Двойной клик — карточка работы${g.n>1?' · в точке несколько работ, откроется первая со ссылкой на остальные':''}</span></div>
  </div></div>`;
}
function syncMk(){
 if(!map)return;
 const gs=C.groups(visibleJobs(),!C.groupOn());
 const alive=new Set();
 gs.forEach(g=>{
  alive.add(g.key);
  const veh=g.vehicles.length===1?MS.veh(g.vehicles[0]):null;
  const no=veh?C.stopNo(g.jobs[0]):0;
  const sg=[g.key,g.n,g.type,g.heavy?1:0,g.sel,g.vehicles.join(','),no,S.set.theme,
   g.docs.join('|'),g.clients.join('|'),g.phones.join('|'),g.wFrom,g.wTo,g.lat,g.lng,g.zone?g.zone.id:'-'].join('~');
  let m=mkM.get(g.key);
  if(!m){
   m=L.marker([g.lat,g.lng],{icon:L.divIcon({className:'',html:mkHTML(g),iconSize:[26,26],iconAnchor:[13,13]}),riseOnHover:true,keyboard:false});
   m.on('click',()=>{if(tool==='cursor'&&!pick)MS.tabs.plan.toggleGroup(g.key)});
   m.on('dblclick',()=>{if(tool==='cursor'&&!pick)MS.tabs.plan.openDrawer(g.jobs[0].id)});
   m.bindTooltip(mkTip(g),{className:'jtip',direction:'top',offset:[0,-15],opacity:1});
   mL.addLayer(m);mkM.set(g.key,m);mkS.set(g.key,sg);
  }else if(mkS.get(g.key)!==sg){
   m.setLatLng([g.lat,g.lng]);
   m.setIcon(L.divIcon({className:'',html:mkHTML(g),iconSize:[26,26],iconAnchor:[13,13]}));
   m.setTooltipContent(mkTip(g));mkS.set(g.key,sg);
  }
  m.setZIndexOffset(g.sel?1000:g.heavy?600:g.n>1?500:400);
 });
 [...mkM.keys()].forEach(k=>{if(!alive.has(k)){mL.removeLayer(mkM.get(k));mkM.delete(k);mkS.delete(k)}});
}
function ping(key){
 if(!map)return;
 const g=C.groups(S.jobs.filter(MS.hasC)).find(x=>x.key===key)||C.groups(S.jobs.filter(MS.hasC),true).find(x=>x.key===key);
 if(!g)return;
 const p=0.0035;
 try{map.fitBounds(L.latLngBounds([[g.lat-p,g.lng-p],[g.lat+p,g.lng+p]]),{padding:[70,70],maxZoom:16})}catch(_){}
 const m=mkM.get(key);
 if(m){
  m.setIcon(L.divIcon({className:'',html:mkHTML(g).replace('class="mk','class="mk pop'),iconSize:[26,26],iconAnchor:[13,13]}));
  setTimeout(()=>{const cur=mkM.get(key);if(cur){cur.setIcon(L.divIcon({className:'',html:mkHTML(g),iconSize:[26,26],iconAnchor:[13,13]}));mkS.delete(key);syncMk()}},620);
 }
}
function syncWh(){if(!map)return;const sg=S.set.wh+S.set.theme+S.warehouses.map(w=>[w.id,w.lat,w.lng,w.color,w.status].join(':')).join('|');
 if(sg===whSig)return;whSig=sg;wL.clearLayers();if(!S.set.wh)return;
 S.warehouses.forEach(w=>{if(!MS.hasC(w))return;const c=mc(w.color);
  const m=L.marker([w.lat,w.lng],{icon:L.divIcon({className:'',html:`<div class="whm ${w.status==='closed'?'closed':''}" style="--c:${c}">${MS.ic('home',16)}</div>`,iconSize:[30,30],iconAnchor:[15,15]}),zIndexOffset:800,keyboard:false});
  m.bindTooltip(`<div class="tipWrap"><div class="tipHead"><b>${esc(w.name)}</b><span class="ttd">СКЛАД</span></div>
   <div class="tipGrid"><div class="tipCell full"><span class="tipLbl">Адрес</span><span class="tipVal">${esc(w.address)}</span></div>
   <div class="tipCell"><span class="tipLbl">График</span><span class="tipVal">${esc(w.hours||'—')}</span></div>
   <div class="tipCell"><span class="tipLbl">Полигонов · машин</span><span class="tipVal mono">${C.whZones(w.id).length} · ${C.whVehs(w.id).length}</span></div></div></div>`,
   {className:'jtip',direction:'top',offset:[0,-17],opacity:1});
  m.bindPopup(()=>whPop(w),{maxWidth:300});wL.addLayer(m)})}
function whPop(w){const zs=C.whZones(w.id),vs=C.whVehs(w.id);
 return `<div class="zpt"><i style="background:${w.color};border-radius:4px"></i>${esc(w.name)}</div><div class="zpm">${esc(w.address)}<br>${esc(w.hours||'график не задан')}${w.phone?' · '+esc(w.phone):''}<br>Полигонов: <b>${zs.length}</b> · машин: <b>${vs.length}</b> · точек: <b>${C.whStops(w.id)}</b>${w.status==='closed'?'<br><span style="color:var(--danger)">Склад закрыт</span>':''}</div>
 <div class="zpb"><button class="btn btn-sm" data-action="wh-fit" data-id="${w.id}">${MS.ic('fit',13)} Показать</button>${MS.admin()?`<button class="btn btn-sm btn-primary" data-action="wh-edit" data-id="${w.id}">${MS.ic('pen',13)} Изменить</button>`:''}</div>`}
function syncRoutes(){if(!map)return;rL.clearLayers();
 S.vehicles.forEach(v=>{const{d,pts,a}=C.legs(v),sg=C.sig(v),c=osrm.get(sg);
  C.metrics.set(v.id,c?{km:c.km,min:c.min+C.R().serviceMin*v.route.length,src:'osrm'}:C.fbMet(v));
  if(!S.set.routes||!v.showRoute||a.length<2)return;const ll=c?c.ll:a.map(j=>[j.lat,j.lng]),col=mc(v.color);
  rL.addLayer(L.polyline(ll,{color:col,weight:9,opacity:S.set.theme==='day'?.24:.16,interactive:false}));
  rL.addLayer(L.polyline(ll,{color:col,weight:3.2,opacity:.95,interactive:false,className:'flow'}));
  if(d&&pts.length&&!c)rL.addLayer(L.polyline([[d.lat,d.lng],[pts[0].lat,pts[0].lng]],{color:mc(d.color),weight:2,opacity:.7,interactive:false,className:'supply'}))});
 schedOSRM()}
const schedOSRM=deb(fetchOSRM,500);
function fetchOSRM(){if(!S.set.routes)return;S.vehicles.forEach(v=>{if(!v.showRoute)return;const{a}=C.legs(v);if(a.length<2)return;
 const sg=C.sig(v);if(osrm.has(sg)||got.get(v.id)===sg)return;got.set(v.id,sg);
 const o=ctl.get(v.id);if(o)o.abort();const c=new AbortController();ctl.set(v.id,c);const t=setTimeout(()=>c.abort(),8000);
 fetch(`https://router.project-osrm.org/route/v1/driving/${a.map(j=>j.lng.toFixed(6)+','+j.lat.toFixed(6)).join(';')}?overview=full&geometries=geojson`,{signal:c.signal})
 .then(r=>r.ok?r.json():Promise.reject()).then(d=>{clearTimeout(t);if(d.code!=='Ok'||!d.routes||!d.routes[0])return;const r=d.routes[0];
  osrm.set(sg,{ll:r.geometry.coordinates.map(x=>[x[1],x[0]]),km:r.distance/1000,min:r.duration/60});
  if(C.sig(v)===sg){syncRoutes();MS.render()}}).catch(()=>{clearTimeout(t);got.delete(v.id)})})}
function syncZones(){if(!map)return;
 const sg=S.set.zones+S.set.theme+S.zones.map(z=>[z.id,z.visible,z.vehicleId,z.warehouseId,z.color,z.name].join(':')).join('|');
 if(sg===zSig)return;zSig=sg;zL.clearLayers();zLs=[];if(!S.set.zones)return;
 const f=S.set.theme==='day'?.04:.05,h=S.set.theme==='day'?.10:.12;
 S.zones.forEach(z=>{
  if(z.visible===false)return;
  const c=mc(z.color);
  const g=L.geoJSON(z.geojson,{style:{color:c,weight:1.8,dashArray:'6 5',fillColor:c,fillOpacity:f},onEachFeature:(x,l)=>{
   l.on('mouseover',()=>{if(!pick)l.setStyle({fillOpacity:h,weight:2.6})});
   l.on('mouseout',()=>l.setStyle({fillOpacity:f,weight:1.8}));
   l.bindPopup(()=>zPop(z),{maxWidth:310})}});
  zL.addLayer(g);zLs.push(g);
 })}
function zPop(z){const ins=C.jZone(z),fr=ins.filter(j=>!j.vehicleId),v=z.vehicleId?MS.veh(z.vehicleId):null,w=z.warehouseId?MS.wh(z.warehouseId):null;
 const pts=C.groups(ins).filter(g=>g.n>1).length;
 return `<div class="zpt"><i style="background:${z.color}"></i>${esc(z.name)}</div>
 <div class="zpm">${z.layerName?esc(z.layerName)+' · ':''}полигон ${(z.fIndex??0)+1} · ≈ ${fI(C.zArea(z))} км²<br>Работ: <b>${ins.length}</b> · свободно: <b>${fr.length}</b>${pts?` · общих точек: <b>${pts}</b>`:''}<br>Склад: <b>${w?esc(w.name):'не задан'}</b>${v?`<br>Курьер: ${esc(C.vDrv(v))}`:''}</div>
 <div class="zpb"><button class="btn btn-sm" data-action="zone-sel" data-id="${z.id}">${MS.ic('cursor',13)} Выделить работы</button>${MS.edit()&&(v||w)&&fr.length?`<button class="btn btn-sm btn-primary" data-action="zone-assign" data-id="${z.id}">${MS.ic('zap',13)} Назначить</button>`:''}<button class="btn btn-sm btn-ghost" data-action="tab" data-tab="rules">${MS.ic('rules',13)} Настроить</button></div>`}
function sync(){if(!map)return;syncMk();syncWh();syncRoutes();syncZones()}
function setTool(t){tool=t;const e=U.$('#mtb');if(e)e.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
 if(map){const c=U.$('#map');if(t==='cursor'){map.dragging.enable();map.doubleClickZoom.enable();c.classList.remove('draw')}else{map.dragging.disable();map.doubleClickZoom.disable();c.classList.add('draw');map.closePopup()}}}
function initDraw(){const c=U.$('#map'),ll=e=>map.mouseEventToLatLng(e);
 c.addEventListener('pointerdown',e=>{if(tool==='cursor'||draw)return;if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();e.stopPropagation();
  try{c.setPointerCapture(e.pointerId)}catch(_){}const p=ll(e);draw={pts:[p],add:e.shiftKey,sh:null,pid:e.pointerId};
  const st={color:'#FFB020',weight:1.6,dashArray:'5 4',fillColor:'#FFB020',fillOpacity:.1,interactive:false,className:'dsh'};
  draw.sh=tool==='rect'?L.rectangle(L.latLngBounds(p,p),st).addTo(map):L.polyline([p],st).addTo(map)},true);
 c.addEventListener('pointermove',e=>{if(!draw||e.pointerId!==draw.pid)return;e.preventDefault();e.stopPropagation();const p=ll(e);
  if(tool==='rect')draw.sh.setBounds(L.latLngBounds(draw.pts[0],p));else{const l=draw.pts[draw.pts.length-1],a=map.latLngToContainerPoint(l),b=map.latLngToContainerPoint(p);
   if(Math.hypot(a.x-b.x,a.y-b.y)>4){draw.pts.push(p);draw.sh.setLatLngs(draw.pts)}}},true);
 const fin=e=>{if(!draw||e.pointerId!==draw.pid)return;e.preventDefault();e.stopPropagation();const d=draw;draw=null;
  let ids=[];const pool=visibleJobs();
  if(tool==='rect'){const b=d.sh.getBounds();ids=pool.filter(j=>b.contains([j.lat,j.lng])).map(j=>j.id)}
  else if(d.pts.length>=4){const r=d.pts.map(p=>[p.lng,p.lat]);ids=pool.filter(j=>pip([j.lng,j.lat],r)).map(j=>j.id)}
  if(C.groupOn()){const set=new Set(ids);C.groups(pool).forEach(g=>{if(g.jobs.some(j=>set.has(j.id)))g.jobs.forEach(j=>set.add(j.id))});ids=[...set]}
  const el=d.sh.getElement&&d.sh.getElement();if(el)el.classList.add('fade');setTimeout(()=>{try{map.removeLayer(d.sh)}catch(_){}},380);setTool('cursor');
  MS.tabs.plan.setSel(ids,d.add);MS.toast(`Выделено: <b class="mono">${S.sel.size}</b>`,'info',{timeout:2200})};
 c.addEventListener('pointerup',fin,true);c.addEventListener('pointercancel',()=>{if(draw){try{map.removeLayer(draw.sh)}catch(_){}draw=null;setTool('cursor')}},true)}
function cancelDraw(){if(!draw)return false;try{map.removeLayer(draw.sh)}catch(_){}draw=null;setTool('cursor');return true}
function startPick(t,id){
 pick={t,id};
 const tx=U.$('#phintTx');
 if(tx)tx.textContent=t==='wh'?'Кликните по карте — координаты склада':'Кликните по карте — новые координаты точки. Полигоны не мешают.';
 U.$('#phint').classList.add('show');
 if(map){map.getContainer().classList.add('pick');map.closePopup();map.doubleClickZoom.disable()}
 if(t==='wh')U.$('#modal').classList.add('pick');else U.$('#drawer').classList.add('ph');
 document.body.classList.remove('jo2','fo');
}
function cancelPick(){
 pick=null;
 const p=U.$('#phint');if(p)p.classList.remove('show');
 if(map){map.getContainer().classList.remove('pick');if(tool==='cursor')map.doubleClickZoom.enable()}
 U.$('#modal').classList.remove('pick');U.$('#drawer').classList.remove('ph');
}
async function finishPick(ll){
 const p=pick;cancelPick();if(!p)return;
 const lat=+ll.lat.toFixed(6),lng=+ll.lng.toFixed(6);
 if(p.t==='wh'){const a=U.$('#whLat'),b=U.$('#whLng');if(a)a.value=lat;if(b)b.value=lng;MS.toast('Координаты склада заданы — сохраните','ok');return}
 const j=MS.job(p.id);if(!j)return;
 const bf=MS.snap(['jobs'],{jobs:[p.id]});
 j.lat=lat;j.lng=lng;C.stopsCache.clear();MS.render();MS.tabs.plan.openDrawer(p.id);
 try{await MS.db.saveJobs([j]);MS.pushU('координаты',bf);MS.toast('Координаты точки обновлены','ok',{action:{label:'Отменить',fn:MS.undo}});refresh();ping(C.gkey(j))}
 catch(e){MS.errT('Не сохранено',e)}}
function fitAll(){if(!map)return;const pts=visibleJobs().map(j=>[j.lat,j.lng]);
 S.warehouses.filter(MS.hasC).forEach(w=>pts.push([w.lat,w.lng]));
 zLs.forEach(g=>{try{const b=g.getBounds();if(b.isValid())pts.push([b.getSouth(),b.getWest()],[b.getNorth(),b.getEast()])}catch(_){}});
 if(!pts.length){map.setView([55.751244,37.618423],9);return}pts.length===1?map.setView(pts[0],13):map.fitBounds(L.latLngBounds(pts),{padding:[46,46]})}
function fitVeh(i){const v=MS.veh(i);if(!v||!map)return;const p=C.legs(v).a.map(j=>[j.lat,j.lng]);if(!p.length){MS.toast('Нет точек с координатами','warn');return}
 document.body.classList.remove('fo');p.length===1?map.setView(p[0],14):map.fitBounds(L.latLngBounds(p),{padding:[60,60]})}
function fitZone(i){const z=S.zones.find(x=>x.id===i);if(!z||!map)return;MS.go('plan');
 setTimeout(()=>{try{const b=L.geoJSON(z.geojson).getBounds();if(b.isValid())map.fitBounds(b,{padding:[60,60]})}catch(_){}},140)}
function fitWh(i){const w=MS.wh(i);if(!w||!map)return;const pts=MS.hasC(w)?[[w.lat,w.lng]]:[];
 C.whVehs(i).forEach(v=>C.rStops(v).forEach(j=>pts.push([j.lat,j.lng])));
 C.whZones(i).forEach(z=>{try{const b=L.geoJSON(z.geojson).getBounds();if(b.isValid())pts.push([b.getSouth(),b.getWest()],[b.getNorth(),b.getEast()])}catch(_){}});
 if(!pts.length){MS.toast('У склада нет координат','warn');return}MS.go('plan');
 setTimeout(()=>{pts.length===1?map.setView(pts[0],13):map.fitBounds(L.latLngBounds(pts),{padding:[60,60]});closePopups()},140)}
function fitFeatures(fs){if(!map)return;try{const b=L.geoJSON({type:'FeatureCollection',features:fs}).getBounds();if(b.isValid())map.fitBounds(b,{padding:[50,50]})}catch(_){}}
function initDrop(){const w=U.$('#mwrap');let d=0;
 w.addEventListener('dragenter',e=>{if([...e.dataTransfer.types].includes('Files')){d++;U.$('#mdrop').classList.add('show');e.preventDefault()}});
 w.addEventListener('dragleave',()=>{d=Math.max(0,d-1);if(!d)U.$('#mdrop').classList.remove('show')});
 w.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files'))e.preventDefault()});
 w.addEventListener('drop',e=>{d=0;U.$('#mdrop').classList.remove('show');if(e.dataTransfer.files&&e.dataTransfer.files.length){e.preventDefault();
  const f=e.dataTransfer.files[0];/\.geojson$|\.json$/i.test(f.name)?MS.tabs.rules.loadGeo(f):MS.tabs.plan.importFile(f)}})}
let geoRun=false,geoStop=false;
async function geoOne(a){const q=encodeURIComponent(a+', Россия');
 try{const r=await fetch(`https://api.maptiler.com/geocoding/${q}.json?key=${MAP_KEY}&language=ru&limit=1&proximity=37.618,55.751`);
  if(r.ok){const d=await r.json();if(d.features&&d.features[0]&&d.features[0].center){const c=d.features[0].center;return{lat:+c[1].toFixed(6),lng:+c[0].toFixed(6),via:'mt'}}}}catch(_){}
 try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+q);if(r.ok){const d=await r.json();if(d[0])return{lat:+parseFloat(d[0].lat).toFixed(6),lng:+parseFloat(d[0].lon).toFixed(6),via:'nom'}}}catch(_){}
 return null}
async function geocode(list){if(!MS.guard())return;if(geoRun){MS.toast('Уже идёт геокодирование','info');return}
 const t=list.filter(j=>!MS.hasC(j)&&j.address);if(!t.length){MS.toast('Нет работ без координат','info');return}
 geoRun=true;geoStop=false;const h=MS.toast(`Геокодирование 0/${t.length}`,'info',{timeout:0,action:{label:'Стоп',fn:()=>{geoStop=true}}});
 let okc=0,fail=0;const bf=MS.snap(['jobs'],{jobs:t.map(j=>j.id)});
 for(let i=0;i<t.length&&!geoStop;i++){const j=t[i];h.update(`Геокодирование ${i+1}/${t.length}<small>${esc(j.address)}</small>`);
  const r=await geoOne(j.address);if(r){j.lat=r.lat;j.lng=r.lng;okc++;C.stopsCache.clear();syncMk();MS.render();try{await MS.db.saveJobs([j])}catch(_){}}else fail++;
  if(i<t.length-1&&!geoStop)await new Promise(s=>setTimeout(s,r&&r.via==='nom'?1150:260))}
 geoRun=false;h.close();refresh();MS.render();if(okc){fitAll();MS.pushU('геокодирование',bf);MS.db.log('data','Геокодировано: '+okc)}
 MS.toast(`Геокодировано: ${okc}${fail?`, не найдено ${fail}`:''}`,okc?'ok':'warn')}
MS.act('tool',el=>setTool(el.dataset.t));
MS.act('base',()=>{bmO=!bmO;U.$('#bmpop').classList.toggle('open',bmO);buildTB()});
MS.act('base-set',el=>{applyBase(el.dataset.id);bmO=false;U.$('#bmpop').classList.remove('open');buildTB()});
MS.act('fit-all',fitAll);
MS.act('tog-routes',()=>{S.set.routes=!S.set.routes;buildTB();syncRoutes();MS.db.saveSet()});
MS.act('tog-zones',()=>{S.set.zones=!S.set.zones;buildTB();zSig='';syncZones();MS.db.saveSet()});
MS.act('tog-wh',()=>{S.set.wh=!S.set.wh;buildTB();whSig='';syncWh();MS.db.saveSet()});
MS.act('hint-close',()=>{S.set.hint=true;U.$('#hint').classList.add('hide');MS.db.saveSet()});
MS.act('pick-cancel',cancelPick);
MS.act('geocode-all',()=>geocode(S.jobs));
MS.act('veh-fit',el=>fitVeh(el.dataset.id));
MS.act('zone-fit',el=>fitZone(el.dataset.id));
MS.act('wh-fit',el=>fitWh(el.dataset.id));
return{init,ready,resize,sync,refresh,invalidate,applyBase,buildTB,setTool,cancelDraw,startPick,cancelPick,picking:()=>pick&&pick.t,
 closeBase:()=>{bmO=false;const e=U.$('#bmpop');if(e)e.classList.remove('open');buildTB()},closePopups,fitAll,fitVeh,fitZone,fitWh,fitFeatures,ping,geocode,geoOne,osrm,got,tool:()=>tool,visibleJobs};
})();
