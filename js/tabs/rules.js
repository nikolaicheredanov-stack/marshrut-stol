/* Вкладка «Правила»: параметры расчёта, склады, полигоны зон (имя из description) */
(function(){
const {S,U,D}=MS,{esc,num,fI,f1,uid,polyName,rawDesc,cleanLabel}=U,C=MS.calc,ic=MS.ic;
const RDEF=[{k:'heavyKg',l:'Порог тяжёлой работы',u:'кг',i:'weight',min:50,max:1500,step:10,d:'Расчётный вес, от которого работа считается тяжёлой'},
 {k:'heavyPallets',l:'Порог по паллетам',u:'пал',i:'pallet',min:1,max:12,step:1,d:'Тяжёлая работа, если паллет не меньше'},
 {k:'serviceMin',l:'Время на точку',u:'мин',i:'clock',min:2,max:40,step:1,d:'Стоянка, оформление, разгрузка'},
 {k:'speedKmh',l:'Средняя скорость',u:'км/ч',i:'speed',min:10,max:70,step:1,d:'Оценка времени без данных дорог'},
 {k:'roadFactor',l:'Коэффициент дорог',u:'×',i:'route',min:1,max:1.8,step:.05,d:'Прямая × коэффициент = пробег по дорогам'},
 {k:'maxStops',l:'Максимум точек в рейсе',u:'тчк',i:'pin',min:0,max:40,step:1,d:'0 — без ограничения'},
 {k:'maxHours',l:'Максимум часов рейса',u:'ч',i:'clock',min:0,max:16,step:.5,d:'0 — без ограничения'},
 {k:'dayStart',l:'Начало рабочего дня',u:'',i:'clock',time:true,d:'Для шаблонов смен'},
 {k:'dayEnd',l:'Конец рабочего дня',u:'',i:'clock',time:true,d:'Для шаблонов 5/2 и 2/2'}];
const RSW=[{k:'returnWh',l:'Возврат на склад',i:'ret',d:'Рейс заканчивается на складе отправления'},
 {k:'mixTypes',l:'Смешивать доставки и сборы',i:'layers',d:'Если выключено — автоплан не смешивает типы'},
 {k:'preferWindows',l:'Приоритет ранних окон',i:'clock',d:'Автоплан назначает ранние окна первыми'}];
const whOpts=(sel,e)=>`<option value="">${e}</option>`+S.warehouses.map(w=>`<option value="${w.id}" ${sel===w.id?'selected':''}>${esc(w.name)}${w.status==='closed'?' (закрыт)':''}</option>`).join('');
function mount(sec){sec.innerHTML=`
 <div class="thead"><span class="tt">Правила планирования</span><div class="tstats" id="rlS"></div>
  <div class="ttools"><button class="btn btn-sm" data-action="mig-sql">${ic('db',14)} SQL</button>
   <button class="btn btn-sm btn-ghost" data-action="rules-reset" data-edit>Сбросить</button>
   <button class="btn btn-sm btn-primary" data-action="rules-save" data-edit>Сохранить правила</button>
   <button class="btn btn-sm btn-ghost" data-action="copy-link" data-tab="rules">Ссылка</button></div></div>
 <div class="tscroll"><div id="migBox"></div>
  <div class="chain"><svg viewBox="0 0 620 78" fill="none"><defs><linearGradient id="cg2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22D3EE"/><stop offset=".5" stop-color="#A8E63C"/><stop offset="1" stop-color="#FFB020"/></linearGradient></defs>
   <path class="rcf" d="M78 39h84M226 39h84M374 39h84" stroke="url(#cg2)" stroke-width="2.4" stroke-linecap="round"/>
   <rect x="24" y="24" width="30" height="30" rx="8" fill="var(--bg1)" stroke="#22D3EE" stroke-width="2.4"/><path d="M31 46V36l8-5 8 5v10" stroke="#22D3EE" stroke-width="1.8" fill="none"/>
   <path d="M172 24h44v32h-44z" fill="none" stroke="#A8E63C" stroke-width="2.2" stroke-dasharray="5 4"/>
   <circle cx="330" cy="39" r="15" fill="var(--bg1)" stroke="#8B7CFF" stroke-width="2.4"/><path d="M323 39h14M330 32v14" stroke="#8B7CFF" stroke-width="1.8"/>
   <circle cx="474" cy="30" r="8" fill="var(--bg1)" stroke="#FFB020" stroke-width="2.4"/><circle cx="492" cy="48" r="8" fill="var(--bg1)" stroke="#FF6257" stroke-width="2.4"/><circle cx="510" cy="30" r="8" fill="var(--bg1)" stroke="#F45BD8" stroke-width="2.4"/>
   <text x="39" y="70" text-anchor="middle" font-family="Manrope" font-size="9" font-weight="800" fill="var(--ink3)">СКЛАД</text>
   <text x="194" y="70" text-anchor="middle" font-family="Manrope" font-size="9" font-weight="800" fill="var(--ink3)">ПОЛИГОН</text>
   <text x="330" y="70" text-anchor="middle" font-family="Manrope" font-size="9" font-weight="800" fill="var(--ink3)">МАШИНА</text>
   <text x="492" y="70" text-anchor="middle" font-family="Manrope" font-size="9" font-weight="800" fill="var(--ink3)">ТОЧКИ</text>
   <text x="556" y="43" font-family="JetBrains Mono" font-size="10" font-weight="700" fill="var(--ink2)">→ лист</text></svg>
   <div class="cx"><b>Название полигона берётся из <span class="mono">description</span>.</b> Если поле пустое — используется name / title. HTML и KML-таблицы очищаются автоматически. У каждого полигона свой склад и курьер.</div></div>
  <div class="sech"><span class="ptitle">Параметры расчёта</span><span class="cpill">Применяются сразу</span></div>
  <div class="rgrid" id="rgrid"></div>
  <div class="sech"><span class="ptitle">Склады</span><span class="cpill" id="whN">0</span>
   <div class="st"><div class="swrap">${ic('search',15)}<input type="search" data-tq="wh" placeholder="Поиск: название, адрес, контакт…"></div>
    <select data-tf="wh.status"><option value="all">Все статусы</option><option value="active">Работают</option><option value="closed">Закрыты</option></select>
    <select data-tf="wh.sort"><option value="name">По названию</option><option value="zones">По полигонам</option><option value="vehicles">По машинам</option><option value="stops">По точкам</option></select>
    <button class="btn btn-sm btn-primary" data-action="wh-new" data-edit>+ Склад</button></div></div>
  <div class="grid" id="whgrid"></div>
  <div class="sech" style="margin-top:24px"><span class="ptitle">Зоны обслуживания · полигоны</span><span class="cpill" id="znN">0</span>
   <div class="st"><div class="swrap">${ic('search',15)}<input type="search" data-tq="zn" placeholder="Поиск полигона или слоя…"></div>
    <select data-tf="zn.wh" id="znWh"><option value="all">Все склады</option><option value="none">Без склада</option></select>
    <button class="btn btn-sm" data-action="rename-all" data-edit>${ic('tag',13)} Имена из description</button>
    <button class="btn btn-sm btn-cyan" data-action="load-geojson" data-edit>${ic('upload',13)} Загрузить GeoJSON</button></div></div>
  <div id="zngrid"></div></div>`;
 U.$('#rgrid').innerHTML=RDEF.map(r=>`<div class="rc"><div class="rc-h">${ic(r.i,15)}<b>${r.l}</b><span class="val" data-rv="${r.k}"></span></div>
  <div class="rc-row">${r.time?`<input type="time" data-rule="${r.k}" step="900">`:`<input type="range" data-rule="${r.k}" min="${r.min}" max="${r.max}" step="${r.step}"><input type="number" data-rule="${r.k}" min="${r.min}" max="${r.max}" step="${r.step}">`}<span class="mono" style="font:600 10px var(--mono);color:var(--ink3)">${r.u}</span></div>
  <small>${r.d}</small></div>`).join('')+RSW.map(r=>`<div class="rc sw2">${ic(r.i,17)}<div class="tx"><b>${r.l}</b><small>${r.d}</small></div><div class="sw" data-action="rule-sw" data-k="${r.k}"></div></div>`).join('');
 U.$('#fGeo').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)loadGeo(f)});
 syncInputs()}
function syncInputs(){RDEF.forEach(r=>{const v=S.rules[r.k];U.$$(`[data-rule="${r.k}"]`).forEach(el=>{if(el.value!==String(v))el.value=v});
 const o=U.$(`[data-rv="${r.k}"]`);if(o)o.textContent=r.time?v:(r.k==='roadFactor'?f1(v)+'×':fI(v)+(r.u?' '+r.u:''))});
 RSW.forEach(r=>{const el=U.$(`[data-k="${r.k}"]`);if(el)el.classList.toggle('on',!!S.rules[r.k])})}
function render(){const noWh=S.zones.filter(z=>!z.warehouseId).length;
 U.$('#rlS').innerHTML=`<span class="stat w">${ic('home',13)} Склады <b>${S.warehouses.filter(w=>w.status==='active').length}/${S.warehouses.length}</b></span>
  <span class="stat d">${ic('poly',13)} Полигоны <b>${S.zones.length}</b></span>
  <span class="stat h">${ic('weight',13)} Тяжёлых <b>${S.jobs.filter(C.heavy).length}</b></span>
  ${noWh?`<span class="stat f">${ic('alert',13)} Без склада <b>${noWh}</b></span>`:''}`;
 const miss=[];const cap=S.cap;
 if(!cap.wh)miss.push('таблица warehouses');if(!cap.vehWh)miss.push('vehicles.warehouse_id');if(!cap.zoneWh)miss.push('zones.warehouse_id');
 if(!cap.zoneLayer)miss.push('zones.props / layer_*');if(!cap.client)miss.push('jobs.client');if(!cap.win)miss.push('jobs.window_*');
 if(!cap.dim)miss.push('jobs.габариты');if(!cap.shifts)miss.push('workers.shifts');if(!cap.rules)miss.push('таблица rules');if(!cap.vol)miss.push('vehicles.cap_volume');
 U.$('#migBox').innerHTML=MS.db.cloud()&&miss.length?`<div class="mig">${ic('alert',18)}<div><b>В базе нет новых полей</b>
  <p>${miss.map(esc).join(', ')}. Приложение работает, но эти данные не сохраняются на сервер.</p>
  <div class="mb"><button class="btn btn-sm btn-primary" data-action="mig-copy">${ic('save',13)} Скопировать SQL</button>
  <button class="btn btn-sm" data-action="mig-download">${ic('download',13)} Скачать .sql</button>
  <button class="btn btn-sm" data-action="mig-recheck">${ic('undo',13)} Проверить снова</button></div></div></div>`:'';
 syncInputs();renderWh();renderZn()}
function renderWh(){const f=S.ui.wh,q=f.q.trim().toLowerCase();
 let ws=S.warehouses.filter(w=>(f.status==='all'||w.status===f.status)&&(!q||`${w.name} ${w.address} ${w.contact} ${w.phone}`.toLowerCase().includes(q)));
 ws.sort({name:(a,b)=>a.name.localeCompare(b.name,'ru'),zones:(a,b)=>C.whZones(b.id).length-C.whZones(a.id).length,
  vehicles:(a,b)=>C.whVehs(b.id).length-C.whVehs(a.id).length,stops:(a,b)=>C.whStops(b.id)-C.whStops(a.id)}[f.sort]);
 U.$('#whN').textContent=S.warehouses.length;const g=U.$('#whgrid');
 if(!ws.length){g.innerHTML=`<div class="empty" style="grid-column:1/-1">${ic('home',40)}<b>Складов нет</b><p>Склад — точка старта маршрута и обслуживания полигонов.</p>${MS.edit()?`<button class="btn btn-primary btn-sm" data-action="wh-new">${ic('plus',13)} Склад</button>`:''}</div>`;return}
 g.innerHTML=ws.map(w=>{const zs=C.whZones(w.id),vs=C.whVehs(w.id),pal=vs.reduce((s,v)=>s+C.vLoad(v).pallets,0);
 return `<article class="card" style="--vc:${w.color}"><div class="ch"><span class="avatar lg sq" style="--ac:${w.color}">${ic('home',20)}</span>
  <div class="ct"><b>${esc(w.name)}</b><small>${MS.hasC(w)?w.lat.toFixed(5)+', '+w.lng.toFixed(5):'координаты не заданы'}</small>
  <div class="cb"><span class="pill ${D.HST[w.status].c}">${D.HST[w.status].l}</span><span class="pill cyan">${ic('poly',11)} ${zs.length} полиг.</span><span class="pill info">${ic('truck',11)} ${vs.length} машин</span></div></div></div>
  <div class="cr">${ic('pin',14)} ${esc(w.address)}</div>
  <div class="cr">${ic('clock',14)} ${esc(w.hours||'график не задан')}${w.phone?` · <a href="tel:${esc(w.phone.replace(/[^+\d]/g,''))}">${esc(w.phone)}</a>`:''}</div>
  <div class="kv"><div><b>${C.whStops(w.id)}</b><small>точек</small></div><div><b>${fI(pal)}</b><small>паллет</small></div><div><b>${fI(zs.reduce((s,z)=>s+C.zArea(z),0))}</b><small>км² зон</small></div></div>
  <div class="chips">${zs.length?zs.slice(0,8).map(z=>`<span class="mchip" style="--vc:${z.color}"><i></i>${esc(z.name)}</span>`).join('')+(zs.length>8?`<span class="mchip">…${zs.length-8}</span>`:''):'<span style="font:500 10.5px var(--body);color:var(--ink4)">Полигоны не привязаны</span>'}</div>
  <div class="cf"><button class="btn btn-sm" data-action="wh-fit" data-id="${w.id}">${ic('map',13)} На карте</button>
   <button class="btn btn-sm" data-action="wh-edit" data-id="${w.id}" data-edit>${ic('pen',13)} Изменить</button>
   <button class="btn btn-sm btn-danger" data-action="wh-delete" data-id="${w.id}" data-edit>${ic('trash',13)}</button></div></article>`}).join('')}
function renderZn(){const zf=S.ui.zn,zq=zf.q.trim().toLowerCase(),zws=U.$('#znWh'),zc=zws.value;
 zws.innerHTML='<option value="all">Все склады</option><option value="none">Без склада</option>'+S.warehouses.map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('');zws.value=zc||'all';
 U.$('#znN').textContent=S.zones.length;
 const match=z=>(zf.wh==='all'||(zf.wh==='none'?!z.warehouseId:z.warehouseId===zf.wh))&&(!zq||`${z.name} ${z.layerName||''} ${rawDesc(z.props)}`.toLowerCase().includes(zq));
 const ls=C.layers().map(l=>({...l,zones:l.zones.filter(match)})).filter(l=>l.zones.length),zg=U.$('#zngrid');
 if(!ls.length){zg.innerHTML=`<div class="empty">${ic('poly',40)}<b>Полигонов нет</b><p>Загрузите GeoJSON: каждый полигон станет зоной, имя возьмётся из description.</p>${MS.edit()?`<button class="btn btn-cyan btn-sm" data-action="load-geojson">${ic('upload',13)} Загрузить GeoJSON</button>`:''}</div>`;return}
 zg.innerHTML=ls.map(l=>{const ins=l.zones.reduce((s,z)=>s+C.jZone(z).length,0),area=l.zones.reduce((s,z)=>s+C.zArea(z),0),nw=l.zones.filter(z=>!z.warehouseId).length;
  const allVis=l.zones.every(z=>z.visible!==false),uniq=[...new Set(l.zones.map(z=>z.warehouseId||''))],common=uniq.length===1?uniq[0]:'';
  const withDesc=l.zones.filter(z=>cleanLabel(rawDesc(z.props))).length;
  return `<section class="zlayer"><div class="zlh"><div class="zlt">${ic('layers',16)}<b>${esc(l.name)}</b><span class="cpill">${l.zones.length} полиг.</span>
   ${nw?`<span class="pill warn">${nw} без склада</span>`:'<span class="pill ok">склады заданы</span>'}</div>
   <div class="zlact">${MS.edit()&&S.cap.zoneWh?`<select data-layer-wh="${l.id}"><option value="">Склад для всех полигонов…</option>${S.warehouses.map(w=>`<option value="${w.id}" ${common===w.id?'selected':''}>${esc(w.name)}</option>`).join('')}</select>`:''}
    ${MS.edit()?`<button class="btn btn-sm btn-ghost" data-action="layer-rename" data-id="${l.id}">${ic('tag',13)} Имена</button>`:''}
    <button class="btn btn-sm btn-ghost" data-action="layer-eye" data-id="${l.id}" data-edit>${ic(allVis?'eyeoff':'eye',13)}</button>
    <button class="btn btn-sm btn-danger" data-action="layer-delete" data-id="${l.id}" data-edit>${ic('trash',13)}</button></div>
   <div class="zlmeta">≈ ${fI(area)} км² · работ внутри: ${ins} · description заполнен у ${withDesc} из ${l.zones.length}</div></div>
   <div class="grid">${l.zones.map(z=>{const zi=C.jZone(z),fr=zi.filter(j=>!j.vehicleId),w=z.warehouseId?MS.wh(z.warehouseId):null,v=z.vehicleId?MS.veh(z.vehicleId):null;
    const pn=polyName(z.props,null),rd=rawDesc(z.props);
    return `<article class="card" style="--vc:${z.color}"><div class="ch"><span class="poly-n">${(z.fIndex??0)+1}</span>
     <div class="ct"><b title="${esc(z.name)}">${esc(z.name)}</b><small>≈ ${fI(C.zArea(z))} км² · полигон ${(z.fIndex??0)+1}</small>
     <div class="cb"><span class="pill ${z.visible===false?'':'ok'}">${z.visible===false?'Скрыт':'На карте'}</span><span class="pill info">${zi.length} работ</span>
      ${fr.length?`<span class="pill warn">${fr.length} своб.</span>`:''}
      ${w?`<span class="pill cyan">${ic('home',11)} ${esc(w.name.split('·')[0].trim())}</span>`:'<span class="pill danger">склад не задан</span>'}</div></div></div>
     ${pn.src?`<div class="src">${ic('tag',12)} имя из <b>${esc(pn.src)}</b>${rd&&rd!==z.name?`: «${esc(cleanLabel(rd)||rd.slice(0,60))}»`:''}</div>`:`<div class="src">${ic('alert',12)} description пуст — имя задано вручную</div>`}
     <div class="bind"><div class="fg"><label>Склад полигона</label><select data-zwh="${z.id}" ${MS.edit()&&S.cap.zoneWh?'':'disabled'}><option value="">— не задан —</option>${S.warehouses.map(x=>`<option value="${x.id}" ${z.warehouseId===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
      <div class="fg"><label>Курьер / машина</label><select data-zv="${z.id}" ${MS.edit()?'':'disabled'}><option value="">— не привязан —</option>${S.vehicles.map(x=>`<option value="${x.id}" ${z.vehicleId===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div></div>
     <div class="kv"><div><b>${zi.length}</b><small>работ</small></div><div><b>${fI(zi.reduce((s,j)=>s+num(j.pallets),0))}</b><small>паллет</small></div><div><b>${fI(zi.reduce((s,j)=>s+C.chg(j),0))}</b><small>кг расч.</small></div></div>
     ${v?`<div class="cr">${ic('truck',14)} ${esc(v.name)} · ${esc(C.vDrv(v))}</div>`:`<div class="cr" style="color:var(--ink4)">${ic('truck',14)} Курьер не привязан</div>`}
     <div class="cf"><button class="btn btn-sm" data-action="zone-fit" data-id="${z.id}">${ic('fit',13)} На карте</button>
      <button class="btn btn-sm" data-action="zone-sel" data-id="${z.id}">${ic('cursor',13)} Выделить</button>
      ${MS.edit()&&fr.length&&(v||w)?`<button class="btn btn-sm btn-violet" data-action="zone-assign" data-id="${z.id}">${ic('zap',13)} Назначить</button>`:''}
      <button class="btn btn-sm" data-action="zone-edit" data-id="${z.id}" data-edit>${ic('pen',13)}</button>
      <button class="btn btn-sm btn-danger" data-action="zone-delete" data-id="${z.id}" data-edit>${ic('trash',13)}</button></div></article>`}).join('')}</div></section>`}).join('')}
function whModal(id){if(!MS.guard())return;
 if(MS.db.cloud()&&!S.cap.wh){MS.toast('Сначала выполните миграцию 002','warn',{timeout:6000});MS.tabs.setup.migModal();return}
 const w=id?MS.wh(id):{name:'',address:'',lat:null,lng:null,contact:'',phone:'',hours:C.R().dayStart+'–'+C.R().dayEnd,color:D.PAL[(S.warehouses.length+1)%8],status:'active',note:''};
 if(id&&!w)return;const zs=id?C.whZones(id):[],vs=id?C.whVehs(id):[];
 MS.openM('wh',`<div class="mh"><span class="ptitle">${id?'Склад':'Новый склад'}</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <form id="whForm" data-id="${id||''}"><div class="mb" style="display:flex;flex-direction:column;gap:11px">
  <div class="hint2">${ic('home',14)}<span>Склад — точка старта маршрутов машин и склад обслуживания полигонов.</span></div>
  <div class="g2"><div class="fg"><label>Название *</label><input name="name" required value="${esc(w.name)}"></div>
   <div class="fg"><label>Статус</label><select name="status">${Object.entries(D.HST).map(([k,s])=>`<option value="${k}" ${w.status===k?'selected':''}>${s.l}</option>`).join('')}</select></div></div>
  <div class="fg"><label>Адрес *</label><input name="address" required value="${esc(w.address)}"></div>
  <div class="dco"><div class="fg"><label>Широта</label><input type="number" step="0.000001" name="lat" id="whLat" value="${w.lat??''}"></div>
   <div class="fg"><label>Долгота</label><input type="number" step="0.000001" name="lng" id="whLng" value="${w.lng??''}"></div>
   <button type="button" class="btn btn-sm btn-cyan" data-action="wh-pick" style="margin-bottom:1px">${ic('cross',14)}</button>
   <button type="button" class="btn btn-sm" data-action="wh-geo" style="margin-bottom:1px">${ic('pin',14)}</button></div>
  <div class="g3"><div class="fg"><label>Контакт</label><input name="contact" value="${esc(w.contact||'')}"></div>
   <div class="fg"><label>Телефон</label><input name="phone" value="${esc(w.phone||'')}"></div>
   <div class="fg"><label>График</label><input name="hours" value="${esc(w.hours||'')}"></div></div>
  <div class="fg"><label>Цвет</label>${MS.sws(w.color)}</div>
  <div class="fg"><label>Примечание</label><textarea name="note">${esc(w.note||'')}</textarea></div>
  ${id?`<div class="hint2">${ic('poly',14)}<span>Обслуживает полигонов: <b>${zs.length}</b> · машин: <b>${vs.length}</b></span></div>`:''}</div>
  <div class="mf"><button type="button" class="btn btn-ghost" data-action="modal-close">Отмена</button><button class="btn btn-primary">${ic('check',14)} Сохранить</button></div></form>`,580)}
function zoneModal(id){if(!MS.guard())return;const z=S.zones.find(x=>x.id===id);if(!z)return;const ins=C.jZone(z),rd=rawDesc(z.props),pn=polyName(z.props,null);
 MS.openM('zone',`<div class="mh"><span class="ptitle">Полигон зоны</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <form id="zoneForm" data-id="${id}"><div class="mb" style="display:flex;flex-direction:column;gap:11px">
  <div class="fg"><label>Название полигона *</label><input name="name" required value="${esc(z.name)}"></div>
  ${rd?`<div class="src">${ic('tag',12)} <b>description</b>: «${esc(rd.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,180))}»${pn.name?`<br>Распознано: <b>${esc(pn.name)}</b>`:''}</div>
   <button type="button" class="btn btn-sm btn-cyan" data-action="zone-from-desc" data-id="${z.id}">${ic('tag',13)} Взять имя из description</button>`
   :`<div class="src">${ic('alert',12)} В свойствах нет description — имя задаётся вручную.</div>`}
  <div class="g2"><div class="fg"><label>Склад обслуживания</label><select name="warehouseId" ${S.cap.zoneWh?'':'disabled'}>${whOpts(z.warehouseId,'— не задан —')}</select></div>
   <div class="fg"><label>Курьер / машина</label><select name="vehicleId"><option value="">— не привязан —</option>${S.vehicles.map(v=>`<option value="${v.id}" ${z.vehicleId===v.id?'selected':''}>${esc(v.name)} · ${esc(C.vDrv(v))}</option>`).join('')}</select></div></div>
  <div class="fg"><label>Цвет полигона</label>${MS.sws(z.color)}</div>
  <label class="opt"><input type="checkbox" name="visible" ${z.visible!==false?'checked':''}> Показывать на карте</label>
  <div class="hint2">${ic('poly',14)}<span>Слой: <b>${esc(z.layerName||'—')}</b> · полигон №${(z.fIndex??0)+1} · ≈ <b>${fI(C.zArea(z))} км²</b> · работ: <b>${ins.length}</b></span></div></div>
  <div class="mf"><button type="button" class="btn btn-ghost" data-action="modal-close">Отмена</button><button class="btn btn-primary">${ic('check',14)} Сохранить</button></div></form>`,570)}
function loadGeo(f){if(!MS.guard())return;const r=new FileReader();
 r.onload=async()=>{try{const d=JSON.parse(String(r.result));let fs=[];
  if(d.type==='FeatureCollection')fs=d.features||[];else if(d.type==='Feature')fs=[d];
  else if(d.type==='Polygon'||d.type==='MultiPolygon')fs=[{type:'Feature',properties:{},geometry:d}];
  else if(Array.isArray(d))fs=d.flatMap(x=>x&&x.type==='FeatureCollection'?(x.features||[]):[x]);
  else throw new Error('ожидается FeatureCollection / Polygon');
  fs=fs.filter(x=>x&&x.geometry&&/Polygon/.test(x.geometry.type)).map(x=>x.type==='Feature'?x:{type:'Feature',properties:{},geometry:x});
  if(!fs.length)throw new Error('в файле нет полигонов');
  const layerId=uid(),layerName=String(d.name||f.name.replace(/\.\w+$/,''));let fromDesc=0;
  const news=fs.map((feat,i)=>{const props=feat.properties||{},pn=polyName(props,`${layerName} · полигон ${i+1}`),gw=C.whInFeat(feat);
   if(pn.src&&/desc/i.test(pn.src))fromDesc++;
   return{id:uid(),name:pn.name,color:D.PAL[(S.zones.length+i)%8],vehicleId:null,warehouseId:gw?gw.id:null,visible:true,geojson:feat,layerId,layerName,fIndex:i,props}});
  S.zones.push(...news);S.set.zones=true;C.areaCache.clear();MS.geo.refresh();MS.render();
  await MS.db.insZones(news);MS.pushU('загрузка полигонов',{},{zones:news.map(z=>z.id)});
  const found=news.filter(z=>z.warehouseId).length;
  MS.db.log('rules',`Слой «${layerName}»`,`${news.length} полигонов · из description: ${fromDesc}`);
  MS.toast(`Загружено полигонов: <b class="mono">${news.length}</b><small>Имя из description у ${fromDesc}; склад определён у ${found}.</small>`,'ok',{action:{label:'Отменить',fn:MS.undo},timeout:9000});
  if(S.ui.tab!=='rules')MS.go('rules');MS.geo.fitFeatures(fs)}catch(e){MS.errT('GeoJSON',e)}};
 r.readAsText(f,'utf-8')}
async function renameByProps(list,label){if(!MS.guard())return;const ch=[],bf=MS.snap(['zones'],{zones:list.map(z=>z.id)});
 list.forEach(z=>{const props=z.props&&Object.keys(z.props).length?z.props:((U.feats(z)[0]||{}).properties||{});
  const pn=polyName(props,null);if(pn.name&&pn.name!==z.name){z.props=props;z.name=pn.name;ch.push(z)}});
 if(!ch.length){MS.toast('Названия уже соответствуют description','info',{timeout:3000});return}
 MS.geo.invalidate();MS.render();
 try{for(const z of ch)await MS.db.saveZone(z);MS.pushU('имена из description',bf);
  MS.db.log('rules','Имена полигонов из description',ch.length+' · '+(label||''));
  MS.toast(`Переименовано полигонов: <b class="mono">${ch.length}</b><small>Источник — description</small>`,'ok',{action:{label:'Отменить',fn:MS.undo},timeout:6000})}
 catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
async function layerWh(id,wid){if(!MS.guard())return;const zs=C.layerZones(id);if(!zs.length)return;
 const bf=MS.snap(['zones'],{zones:zs.map(z=>z.id)});zs.forEach(z=>z.warehouseId=wid||null);MS.geo.invalidate();MS.render();
 try{for(const z of zs)await MS.db.saveZone(z);MS.pushU('склад слоя',bf);const w=wid?MS.wh(wid):null;
  MS.db.log('rules',w?'Слой → '+w.name:'Снят склад у слоя',zs.length+' полигонов');
  MS.toast(w?`Склад «${esc(w.name)}» назначен ${zs.length} полигонам`:'Склад снят со слоя','ok',{action:{label:'Отменить',fn:MS.undo},timeout:5000})}
 catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
async function layerEye(id){if(!MS.guard())return;const zs=C.layerZones(id);if(!zs.length)return;
 const to=!zs.every(z=>z.visible!==false),bf=MS.snap(['zones'],{zones:zs.map(z=>z.id)});
 zs.forEach(z=>z.visible=to);MS.geo.invalidate();MS.render();
 try{for(const z of zs)await MS.db.saveZone(z);MS.pushU('видимость слоя',bf)}catch(e){MS.errT('Ошибка',e)}}
async function delLayer(id){if(!MS.guard())return;const zs=C.layerZones(id);if(!zs.length)return;
 const bf=MS.snap(['zones'],{zones:zs.map(z=>z.id)}),ids=zs.map(z=>z.id),nm=zs[0].layerName||'слой';
 S.zones=S.zones.filter(z=>!ids.includes(z.id));ids.forEach(i=>C.areaCache.delete(i));MS.geo.invalidate();MS.render();
 try{await MS.db.delZones(ids);MS.pushU('удаление слоя',bf);MS.db.log('rules','Удалён слой «'+nm+'»',ids.length+' полигонов');
  MS.toast(`Слой удалён: ${ids.length} полигонов`,'danger',{action:{label:'Отменить',fn:MS.undo},timeout:7000})}
 catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
async function delZone(i){if(!MS.guard())return;const z=S.zones.find(x=>x.id===i);if(!z)return;
 const bf=MS.snap(['zones'],{zones:[i]});S.zones=S.zones.filter(x=>x.id!==i);C.areaCache.delete(i);MS.geo.invalidate();MS.render();
 try{await MS.db.delZone(i);MS.pushU('удаление полигона',bf);MS.db.log('rules','Удалён полигон '+z.name);
  MS.toast('Полигон удалён','danger',{action:{label:'Отменить',fn:MS.undo}})}catch(e){MS.errT('Ошибка',e)}}
async function delWh(i){if(!MS.guard())return;const w=MS.wh(i);if(!w)return;
 const vs=C.whVehs(i),zs=C.whZones(i),bf=MS.snap(['warehouses','vehicles','zones'],{warehouses:[i],vehicles:vs.map(v=>v.id),zones:zs.map(z=>z.id)});
 vs.forEach(v=>v.warehouseId=null);zs.forEach(z=>z.warehouseId=null);S.warehouses=S.warehouses.filter(x=>x.id!==i);MS.geo.refresh();MS.render();
 try{await MS.db.delWh(i);for(const v of vs)await MS.db.saveVeh(v);for(const z of zs)await MS.db.saveZone(z);MS.pushU('удаление склада',bf);
  MS.db.log('rules','Удалён склад '+w.name,`машин: ${vs.length}, полигонов: ${zs.length}`);
  MS.toast(`Склад «${esc(w.name)}» удалён<small>Откреплено машин: ${vs.length}, полигонов: ${zs.length}</small>`,'danger',{action:{label:'Отменить',fn:MS.undo},timeout:7000})}
 catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
MS.onSubmit('whForm',async(form,fd)=>{if(!MS.guard())return;const wid=form.dataset.id;
 const d={name:String(fd.get('name')).trim(),address:String(fd.get('address')).trim(),lat:fd.get('lat')===''?null:num(fd.get('lat')),
  lng:fd.get('lng')===''?null:num(fd.get('lng')),contact:String(fd.get('contact')).trim(),phone:String(fd.get('phone')).trim(),
  hours:String(fd.get('hours')).trim(),color:fd.get('color')||D.PAL[1],status:fd.get('status'),note:String(fd.get('note')||'')};
 if(!d.name||!d.address){MS.toast('Заполните название и адрес','warn');return}
 try{if(wid){const w=MS.wh(wid),bf=MS.snap(['warehouses'],{warehouses:[wid]});Object.assign(w,d);await MS.db.saveWh(w);
   MS.pushU('правка склада',bf);MS.db.log('rules','Изменён склад '+w.name)}
  else{const w={id:uid(),...d};S.warehouses.push(w);await MS.db.saveWh(w);MS.pushU('новый склад',{},{warehouses:[w.id]});MS.db.log('rules','Добавлен склад '+w.name)}
  MS.geo.refresh();MS.closeM();MS.render();MS.toast('Склад сохранён','ok')}catch(e){MS.errT('Ошибка',e)}});
MS.onSubmit('zoneForm',async(form,fd)=>{if(!MS.guard())return;const z=S.zones.find(x=>x.id===form.dataset.id);if(!z)return;
 const bf=MS.snap(['zones'],{zones:[z.id]});z.name=String(fd.get('name')).trim()||z.name;z.color=fd.get('color')||z.color;
 z.vehicleId=fd.get('vehicleId')||null;z.visible=fd.get('visible')==='on';if(S.cap.zoneWh)z.warehouseId=fd.get('warehouseId')||null;
 MS.geo.invalidate();MS.render();
 try{await MS.db.saveZone(z);MS.pushU('правка полигона',bf);MS.db.log('rules','Полигон «'+z.name+'»');MS.closeM();MS.toast('Полигон сохранён','ok')}catch(e){MS.errT('Ошибка',e)}});
MS.act('wh-new',()=>whModal());
MS.act('wh-edit',el=>{MS.geo.closePopups();whModal(el.dataset.id)});
MS.act('wh-delete',el=>delWh(el.dataset.id));
MS.act('wh-pick',()=>{if(MS.geo.ready())MS.geo.startPick('wh');else MS.toast('Карта недоступна','warn')});
MS.act('wh-geo',async()=>{const i=U.$('#whForm [name="address"]'),ad=i?i.value.trim():'';
 if(!ad){MS.toast('Укажите адрес','warn');return}const t=MS.toast('Геокодирование…','info',{timeout:0});
 const r=await MS.geo.geoOne(ad);t.close();
 if(r){U.$('#whLat').value=r.lat;U.$('#whLng').value=r.lng;MS.toast('Координаты найдены','ok')}else MS.toast('Адрес не найден','warn')});
MS.act('zone-edit',el=>{MS.geo.closePopups();zoneModal(el.dataset.id)});
MS.act('zone-delete',el=>delZone(el.dataset.id));
MS.act('zone-from-desc',el=>{const z=S.zones.find(x=>x.id===el.dataset.id);if(!z)return;const pn=polyName(z.props,null);
 if(!pn.name){MS.toast('В свойствах нет пригодного названия','warn');return}
 const inp=U.$('#zoneForm [name="name"]');if(inp){inp.value=pn.name;inp.focus()}MS.toast('Имя подставлено из '+pn.src,'ok',{timeout:2500})});
MS.act('zone-eye',async el=>{const z=S.zones.find(x=>x.id===el.dataset.id);if(!z||!MS.guard())return;
 z.visible=z.visible===false;MS.geo.invalidate();MS.render();try{await MS.db.saveZone(z)}catch(_){}});
MS.act('layer-eye',el=>layerEye(el.dataset.id));
MS.act('layer-delete',el=>delLayer(el.dataset.id));
MS.act('layer-rename',el=>renameByProps(C.layerZones(el.dataset.id),'слой'));
MS.act('rename-all',()=>{MS.pop('mpop',false);renameByProps(S.zones,'все полигоны')});
MS.act('load-geojson',()=>{if(MS.guard())U.$('#fGeo').click()});
MS.act('rule-sw',el=>{if(!MS.guard())return;const k=el.dataset.k;S.rules[k]=!S.rules[k];syncInputs();
 MS.geo.osrm.clear();MS.geo.got.clear();MS.render()});
MS.act('rules-save',async()=>{if(!MS.guard())return;try{await MS.db.saveRules();MS.db.log('rules','Правила сохранены');MS.toast('Правила сохранены','ok')}catch(e){MS.errT('Не сохранено',e)}});
MS.act('rules-reset',()=>{if(!MS.guard())return;S.rules={...D.DEF_RULES};syncInputs();MS.geo.osrm.clear();MS.geo.got.clear();MS.render();MS.toast('Правила сброшены','info')});
document.addEventListener('change',async e=>{const el=e.target;
 if(el.dataset&&el.dataset.zwh){if(!MS.guard())return;const z=S.zones.find(x=>x.id===el.dataset.zwh);if(!z)return;
  const bf=MS.snap(['zones'],{zones:[z.id]});z.warehouseId=el.value||null;MS.geo.invalidate();MS.render();
  try{await MS.db.saveZone(z);MS.pushU('склад полигона',bf);const w=z.warehouseId?MS.wh(z.warehouseId):null;
   MS.db.log('rules',w?`Полигон «${z.name}» → ${w.name}`:'Снят склад полигона');
   MS.toast(w?`Полигон «${esc(z.name)}» обслуживает «${esc(w.name)}»`:'Склад полигона снят','ok',{action:{label:'Отменить',fn:MS.undo},timeout:4000})}
  catch(er){MS.errT('Ошибка',er);await MS.db.load();MS.render()}return}
 if(el.dataset&&el.dataset.zv){if(!MS.guard())return;const z=S.zones.find(x=>x.id===el.dataset.zv);if(!z)return;
  const bf=MS.snap(['zones'],{zones:[z.id]});z.vehicleId=el.value||null;MS.geo.invalidate();MS.render();
  try{await MS.db.saveZone(z);MS.pushU('курьер полигона',bf);MS.toast('Курьер обновлён','ok',{timeout:2200})}catch(er){MS.errT('Ошибка',er)}return}
 if(el.dataset&&el.dataset.layerWh){await layerWh(el.dataset.layerWh,el.value||null);return}
 const tf=el.dataset&&el.dataset.tf;
 if(tf&&(tf.startsWith('wh.')||tf.startsWith('zn.'))){const[k,f]=tf.split('.');S.ui[k][f]=el.value;render();return}
 if(el.dataset&&el.dataset.rule){if(!MS.guard())return;const k=el.dataset.rule,r=RDEF.find(x=>x.k===k);
  let v=r.time?el.value:num(el.value);if(!r.time)v=U.cl(v,r.min,r.max);S.rules[k]=v;syncInputs();
  if(['speedKmh','roadFactor','serviceMin'].includes(k)){MS.geo.osrm.clear();MS.geo.got.clear()}MS.render()}});
document.addEventListener('input',e=>{const el=e.target;
 if(el.dataset&&el.dataset.rule&&el.type==='range'){const k=el.dataset.rule,r=RDEF.find(x=>x.k===k);
  S.rules[k]=U.cl(num(el.value),r.min,r.max);syncInputs();MS.render();return}
 const tq=el.dataset&&el.dataset.tq;if(tq==='wh'||tq==='zn'){S.ui[tq].q=el.value;debRender()}});
const debRender=U.deb(render,140);
MS.registerTab({id:'rules',title:'Правила',icon:'rules',mount,render});
MS.tabs.rules={render,loadGeo,whModal,zoneModal,renameByProps};
})();
