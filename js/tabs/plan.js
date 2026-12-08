/* Вкладка «Планирование»: работы и группы точек, фильтры, окна, тяжёлые, назначение, карточки, импорт, экспорт, печать */
(function(){
'use strict';
const {S,U,D}=MS;
const {$,$$,esc,num,fI,f1,fD,deb,cl,tm,mt,uid,dl,iso,dRu,tRu,shade}=U;
const C=MS.calc,ic=MS.ic;
let drId=null,drKey=null,drNew=false,drU=false,drT=null,pend=null,pSt={};

const outside=j=>MS.hasC(j)&&!C.zoneOf(j);
const problem=j=>!MS.hasC(j)||outside(j);
function visJobs(){
 const f=S.f,q=f.q.trim().toLowerCase();
 const arr=S.jobs.filter(j=>{
  if(f.type!=='all'&&j.type!==f.type)return false;
  if(f.status==='free'&&j.vehicleId)return false;
  if(f.status==='assigned'&&!j.vehicleId)return false;
  if(f.status==='nocoord'&&MS.hasC(j))return false;
  if(f.status==='outside'&&!outside(j))return false;
  if(f.status==='problem'&&!problem(j))return false;
  if(f.status==='pallet'&&num(j.pallets)<=0)return false;
  if(f.vehicle!=='all'&&j.vehicleId!==f.vehicle)return false;
  if(S.set.heavy==='only'&&!C.heavy(j))return false;
  if(f.twOn){
   const a=tm(j.windowFrom),b=tm(j.windowTo);
   if(a==null||b==null){if(!f.twNone)return false}
   else if(!(a<=f.twTo&&b>=f.twFrom))return false;
  }
  if(q&&!(`${j.doc} ${j.client} ${j.contact} ${j.phone} ${j.address} ${j.cargo}`.toLowerCase().includes(q)))return false;
  return true;
 });
 const cmp={
  doc:(a,b)=>a.doc.localeCompare(b.doc,'ru',{numeric:true}),
  client:(a,b)=>(a.client||'').localeCompare(b.client||'','ru'),
  address:(a,b)=>a.address.localeCompare(b.address,'ru'),
  weight:(a,b)=>C.chg(b)-C.chg(a),
  pallets:(a,b)=>num(b.pallets)-num(a.pallets),
  window:(a,b)=>(tm(a.windowFrom)??1e9)-(tm(b.windowFrom)??1e9)
 }[f.sort]||(()=>0);
 return arr.sort((a,b)=>cmp(a,b)*f.dir);
}
const visGroups=()=>C.groups(visJobs(),!C.groupOn());

/* ─────────── каркас вкладки ─────────── */
function mount(sec){
 sec.innerHTML=`
 <div id="ptb">
  <button class="btn btn-sm btn-ghost ptg" id="jtg" data-action="panel-jobs">${ic('box',15)}</button>
  <button class="btn btn-sm btn-ghost ptg" id="ftg" data-action="panel-fleet">${ic('truck',15)}</button>
  <div id="stats"></div>
  <div id="pact">
   <button class="btn btn-sm" data-action="open-import" data-edit id="btnImp">${ic('upload',14)}<span>Импорт</span></button>
   <button class="btn btn-sm btn-cyan" data-action="load-geojson" data-edit>${ic('poly',14)}<span>GeoJSON</span></button>
   <button class="btn btn-sm btn-violet" data-action="autoplan" data-edit id="btnAuto">${ic('wand',14)}<span>Автоплан</span></button>
   <button class="btn btn-sm btn-primary" data-action="open-print">${ic('printer',14)}<span>Печать</span></button>
   <button class="btn btn-sm btn-icon btn-ghost" data-action="menu">${ic('more',16)}</button>
  </div>
 </div>
 <div id="app">
  <aside class="panel" id="jobs">
   <div class="phead"><span class="ptitle">Работы</span><span class="cpill" id="jcount">0</span>
    <button class="btn btn-icon btn-sm" data-action="add-job" data-edit title="Добавить работу">${ic('plus',15)}</button></div>
   <div class="filters">
    <div class="swrap">${ic('search',15)}<input type="search" id="q" data-input="q" placeholder="Поиск: документ, клиент, адрес, товар…"><button id="sclear" data-action="search-clear" title="Очистить">${ic('x',13)}</button></div>
    <div class="heavy"><span class="hv-t">${ic('weight',12)} Тяжёлые <b id="hvN">0</b></span>
     <span class="hv-b">
      <button class="hvb" data-action="heavy-mode" data-m="hide" title="Скрыть тяжёлые точки с карты">Скрыть</button>
      <button class="hvb" data-action="heavy-mode" data-m="only" title="Показать только тяжёлые">Показать</button>
      <button class="hvb on" data-action="heavy-mode" data-m="all" title="Показать все работы">Все</button>
     </span></div>
    <div class="prob" id="probBox"><span class="pb-t">${ic('alert',12)} Вне зон <b id="pbOut">0</b> <span class="sep">·</span> Без координат <b id="pbNo">0</b></span>
     <span class="pb-b"><button class="hvb" data-action="prob-toggle" id="pbBtn" title="Показать списком точки вне полигонов и без координат">Показать списком</button></span></div>
    <div class="grpbar" id="grpBar"><span class="gb-t">${ic('layers',12)} Группировать точки <b id="grpN">0</b></span>
     <span class="gb-h" id="grpHint">точек с несколькими работами</span>
     <div class="sw" data-action="grp-toggle" id="grpSw" title="Объединять работы с одинаковыми координатами"></div></div>
    <div class="frow">
     <select data-filter="type" id="fType"><option value="all">Все типы</option><option value="delivery">↓ Накладные</option><option value="pickup">↑ Сборы</option></select>
     <select data-filter="status" id="fStatus"><option value="all">Все статусы</option><option value="free">Не назначенные</option><option value="assigned">Назначенные</option><option value="outside">Вне полигонов</option><option value="nocoord">Без координат</option><option value="problem">Проблемные точки</option><option value="pallet">С паллетами</option><option value="multi">Точки с несколькими работами</option></select>
    </div>
    <div class="frow3">
     <select data-filter="sort" id="fSort"><option value="doc">По документу</option><option value="client">По клиенту</option><option value="address">По адресу</option><option value="weight">По весу</option><option value="window">По окну</option><option value="pallets">По паллетам</option></select>
     <select data-filter="vehicle" id="fVeh"></select>
     <button class="btn btn-sm" id="sdir" data-action="sort-dir" title="Направление сортировки"></button>
    </div>
    <div class="twin"><span class="tw-t">${ic('clock',12)} Окно</span>
     <input type="time" id="twFrom" value="00:00" step="900"><span style="color:var(--ink4)">—</span><input type="time" id="twTo" value="23:59" step="900">
     <label><input type="checkbox" id="twNone" checked> без окна</label>
     <button class="btn btn-xs btn-primary" data-action="time-apply">ОК</button>
     <button class="btn btn-xs btn-ghost" data-action="time-reset">Сброс</button></div>
    <div id="views"><button class="btn btn-sm btn-ghost" data-action="view-save-open">${ic('bookmark',12)} Вид</button></div>
    <div id="vpop"><input type="text" id="vname" maxlength="24" placeholder="Название вида…"><button class="btn btn-sm btn-primary" data-action="view-save-confirm">ОК</button></div>
   </div>
   <div class="ltools"><input type="checkbox" id="selAll" data-change="sel-all"><span>Выбрать все видимые</span><span style="margin-left:auto" id="vcount" class="mono"></span></div>
   <div id="bulk"><span class="bn2" id="bcount"></span><select id="asgP"></select>
    <button class="btn btn-sm btn-primary" data-action="bulk-assign" data-src="p" data-edit title="Назначить">→</button>
    <button class="btn btn-sm btn-ghost" data-action="bulk-unassign" data-edit>Снять</button>
    <button class="btn btn-sm btn-ghost" data-action="sel-clear" title="Сбросить выбор">✕</button></div>
   <div id="jlist"></div>
   <div id="jfoot"><span id="saveState">—</span><button class="btn btn-sm" id="gchip" data-action="geocode-all" data-edit></button></div>
  </aside>
  <section id="mwrap">
   <div id="map"></div>
   <div id="mfall"><div style="font-size:34px">🗺</div><b style="color:var(--ink2)">Карта недоступна</b><p style="max-width:300px;font-size:11.5px">Leaflet не загрузился. Список, назначение и печать работают.</p></div>
   <div id="mtb" class="mov"></div><div id="bmpop" class="mov"></div>
   <div id="hint" class="mov">${ic('info',14)}<span>Наведение — данные · клик — выбрать · <kbd>R</kbd> рамка · <kbd>L</kbd> лассо</span><button class="btn btn-icon btn-sm btn-ghost" data-action="hint-close">✕</button></div>
   <div id="phint" class="mov"><span id="phintTx">Кликните по карте</span><button class="btn btn-sm" data-action="pick-cancel">Отмена</button></div>
   <div id="sbar" class="mov"><span class="sn" id="scount"></span><span class="sm" id="smeta"></span><select id="asgM"></select>
    <button class="btn btn-sm btn-primary" data-action="bulk-assign" data-src="m" data-edit>Назначить</button>
    <button class="btn btn-sm btn-ghost" data-action="bulk-unassign" data-edit>Снять</button>
    <button class="btn btn-sm btn-danger btn-icon" data-action="bulk-delete" data-edit title="Удалить выбранные">${ic('trash',15)}</button>
    <button class="btn btn-sm btn-ghost btn-icon" data-action="sel-clear" title="Сбросить выбор">✕</button></div>
   <div id="legend" class="mov">
    <div class="lgr"><span class="lgw"></span> Склад · начало рейса</div>
    <div class="lgr"><span class="lgd d">↓</span> Доставка · накладная</div>
    <div class="lgr"><span class="lgd p">↑</span> Сбор · заказ</div>
    <div class="lgr"><span class="lgd mx">⇅</span> Сбор и доставка в точке</div>
    <div class="lgr"><span class="lgh"></span> Тяжёлая работа</div>
    <div class="lgr"><span class="lgc">4</span> Работ в точке · цвет бейджа = машина</div>
    <div class="lgr"><svg width="17" height="8"><line x1="1" y1="4" x2="16" y2="4" stroke="var(--accent)" stroke-width="2.5" class="flow"/></svg> Маршрут</div>
    <div class="lgr"><span class="lgz"></span> Полигон зоны</div>
    <div class="lgr lgp" id="prov"><i class="pvd load"></i> MapTiler…</div></div>
   <div id="coords" class="mov mono">55.751244, 37.618423</div>
   <div id="mdrop"><span>Отпустите файл — загрузим полигоны GeoJSON</span></div>
  </section>
  <aside class="panel" id="fleet">
   <div class="phead"><span class="ptitle">Машины и курьеры</span><span class="cpill" id="fcount">0</span>
    <button class="btn btn-icon btn-sm" data-action="veh-new" data-edit title="Добавить машину">${ic('plus',15)}</button></div>
   <div id="fscroll">
    <div id="vlist" style="display:flex;flex-direction:column;gap:10px"></div>
    <div class="zhead"><span class="ptitle">Полигоны зон</span><button class="btn btn-xs btn-ghost" data-action="tab" data-tab="rules" style="margin-left:auto">Правила</button></div>
    <div id="zlist" style="display:flex;flex-direction:column;gap:7px"></div>
   </div>
  </aside>
 </div>`;

 MS.geo.init();
 if(S.set.hint)$('#hint').classList.add('hide');
 $('#fJobs').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)importFile(f)});
 $('#fProj').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  const r=new FileReader();r.onload=()=>{try{loadProj(JSON.parse(String(r.result)))}catch(_){MS.toast('Некорректный файл проекта','danger')}};r.readAsText(f)});
 $('#fGeo').addEventListener('change',e=>{
  if(MS.defs.rules&&MS.defs.rules.built)return;
  const f=e.target.files[0];e.target.value='';if(f)MS.tabs.rules.loadGeo(f)});
 initDnd();
}

/* ─────────── рендер ─────────── */
function renderStats(){
 const t=S.jobs.length,a=S.jobs.filter(j=>j.vehicleId).length,
  pa=S.jobs.reduce((s,j)=>s+num(j.pallets),0),w=S.jobs.reduce((s,j)=>s+num(j.weight),0),
  km=S.vehicles.reduce((s,v)=>s+(C.met(v).km||0),0),hv=S.jobs.filter(C.heavy).length;
 const it=[
  {k:'t',c:'',i:'box',h:`Всего <b>${t}</b>`},
  {k:'a',c:'d',i:'route',h:`Назначено <b>${a}/${t}</b>`},
  {k:'f',c:'f',i:'zap',h:`Свободно <b>${t-a}</b>`},
  {k:'h',c:'h',i:'weight',h:`Тяжёлые <b>${hv}</b>`},
  {k:'w',c:'w',i:'poly',h:`Полигоны <b>${S.zones.length}</b>`},
  {k:'p',c:'p',i:'pallet',h:`Паллеты <b>${fI(pa)}</b>`},
  {k:'m',c:'m',i:'truck',h:`Вес <b>${f1(w/1000)} т</b>`},
  {k:'k',c:'k',i:'clock',h:`План <b>${fI(km)} км</b>`}];
 $('#stats').innerHTML=it.map(x=>`<span class="stat ${x.c} ${pSt[x.k]!==undefined&&pSt[x.k]!==x.h?'bump':''}">${ic(x.i,13)} ${x.h}</span>`).join('');
 it.forEach(x=>{pSt[x.k]=x.h});
 $('#hvN').textContent=hv;
 $$('.heavy .hvb').forEach(b=>b.classList.toggle('on',b.dataset.m===S.set.heavy));
 const out=S.jobs.filter(outside).length,noc=S.jobs.filter(j=>!MS.hasC(j)).length;
 $('#pbOut').textContent=out;$('#pbNo').textContent=noc;
 const pActive=S.f.status==='problem';
 $('#probBox').classList.toggle('on',pActive||S.f.status==='outside');
 const pb=$('#pbBtn');pb.classList.toggle('on',pActive);pb.textContent=pActive?'Показать все':'Показать списком';
 const multi=C.multiCount();
 $('#grpN').textContent=multi;
 $('#grpSw').classList.toggle('on',C.groupOn());
 $('#grpBar').classList.toggle('on',C.groupOn());
 $('#grpHint').textContent=C.groupOn()?'точек с несколькими работами':'группировка выключена';
 $('#jtg').innerHTML=`${ic('box',15)} <span class="bn">${S.jobs.filter(j=>!j.vehicleId).length}</span>`;
 $('#ftg').innerHTML=`${ic('truck',15)} <span class="bn">${S.vehicles.length}</span>`;
}

function jobRow(j){
 const v=C.vOf(j),s=S.sel.has(j.id),nc=!MS.hasC(j),ou=outside(j);
 return `<div class="job ${s?'sel':''} ${C.heavy(j)?'hv':''}" data-id="${j.id}" data-ids="${j.id}" data-action="row-sel" draggable="${MS.edit()}" title="Клик — выбрать · двойной — карточка">
  <input type="checkbox" data-change="sel-check" data-ids="${j.id}" ${s?'checked':''}>
  <span class="jt ${j.type}" title="${D.TYPE[j.type].l}">${D.TYPE[j.type].g}</span>
  <div class="jm">
   <div class="jl1"><span class="jd">${esc(j.doc)}</span>
    ${v?`<span class="jv" style="--vc:${v.color}" title="${esc(v.name)}"><i></i>№${C.ord(j)}</span>`:''}
    ${j.windowFrom?`<span class="jw">${esc(j.windowFrom)}–${esc(j.windowTo)}</span>`:''}
    ${nc?'<span class="jnc">нет коорд.</span>':''}${ou?'<span class="jout">вне зон</span>':''}</div>
   <div class="jcl">${esc(j.client||j.contact||'—')}</div>
   <div class="ja">${esc(j.address)}</div>
   <div class="jmt">${fI(j.pieces)} мест · ${fI(j.pallets)} пал · ${fI(j.weight)} кг${C.vol(j)?` · ${f1(C.vol(j))} м³`:''}</div>
  </div>
  <button class="btn btn-icon btn-sm btn-ghost jo" data-action="open-job" data-id="${j.id}" title="Карточка">${ic('pen',13)}</button>
 </div>`;
}
function groupRow(g){
 const ids=g.jobs.map(j=>j.id).join(',');
 const all=g.sel===g.n,some=g.sel>0&&!all;
 const veh=g.vehicles.length===1?MS.veh(g.vehicles[0]):null;
 const docs=g.docs.slice(0,2).map(esc).join(', ')+(g.docs.length>2?` +${g.docs.length-2}`:'');
 const ou=g.hasC&&!g.zone;
 return `<div class="job grp ${all?'sel':''} ${some?'part':''} ${g.heavy?'hv':''}" data-key="${esc(g.key)}" data-ids="${ids}" data-action="row-sel" draggable="${MS.edit()}" title="Клик — выбрать все ${g.n} · двойной — общая карточка">
  <input type="checkbox" data-change="sel-check" data-ids="${ids}" ${all?'checked':''} ${some?'data-part="1"':''}>
  <span class="jt ${g.type}" title="${g.mixed?'Сбор и доставка':D.TYPE[g.type].l}">${g.mixed?'⇅':D.TYPE[g.type].g}</span>
  <div class="jm">
   <div class="jl1"><span class="jcnt">${g.n}</span><span class="jd">${docs}</span>
    ${veh?`<span class="jv" style="--vc:${veh.color}" title="${esc(veh.name)}"><i></i>${esc(C.vDrv(veh).split(' ')[0])}</span>`:(g.assigned?`<span class="jv"><i></i>${g.assigned}/${g.n}</span>`:'')}
    ${g.wFrom!=null?`<span class="jw">${mt(g.wFrom)}–${mt(g.wTo)}</span>`:''}
    ${ou?'<span class="jout">вне зон</span>':''}</div>
   <div class="jcl">${esc(g.clients.slice(0,2).join(' · ')||'—')}${g.clients.length>2?` +${g.clients.length-2}`:''}</div>
   <div class="ja">${esc(g.address)}</div>
   <div class="jmt">${fI(g.pieces)} мест · ${fI(g.pallets)} пал · ${fI(g.weight)} кг · расч. ${fI(g.charge)} кг${g.volume?` · ${f1(g.volume)} м³`:''}</div>
  </div>
  <button class="btn btn-icon btn-sm btn-ghost jo" data-action="open-group" data-key="${esc(g.key)}" title="Общая карточка точки">${ic('layers',13)}</button>
 </div>`;
}
function renderList(){
 const arr=visJobs(),gs=visGroups();
 $('#jcount').textContent=S.jobs.length;
 $('#vcount').textContent=C.groupOn()?`${gs.length} точек · ${arr.length} работ`:(arr.length===S.jobs.length?'':arr.length+' из '+S.jobs.length);
 const b=$('#jlist');
 if(!S.jobs.length){
  b.innerHTML=`<div class="empty">${ic('box',44)}<b>Работ нет</b><p>Загрузите файл с накладными и заказами — точки появятся на карте.</p>${MS.edit()?`<button class="btn btn-primary" data-action="open-import">${ic('upload',15)} Импорт работ</button><button class="btn btn-ghost btn-sm" data-action="exp-tpl">${ic('file',13)} Шаблон CSV</button>`:''}</div>`;
  return;
 }
 if(!arr.length){
  b.innerHTML=`<div class="empty">${ic('search',36)}<b>Ничего не найдено</b><p>Измените поиск или фильтры.</p><button class="btn btn-ghost btn-sm" data-action="filters-reset">Сбросить фильтры</button></div>`;
  return;
 }
 b.innerHTML=gs.map(g=>g.n>1?groupRow(g):jobRow(g.jobs[0])).join('');
 $$('#jlist input[data-part]').forEach(c=>{c.indeterminate=true});
}

function depRow(v){
 const d=C.depot(v);
 if(d)return `<li class="stop dep"><span class="grip">${ic('home',13)}</span><span class="sn2">С</span>
  <div class="sm2" data-action="wh-edit" data-id="${d.id}"><b>СКЛАД · СТАРТ${d.status==='closed'?' <span class="pill danger">закрыт</span>':''}</b><small>${esc(d.name)} · ${esc(d.hours||'график не задан')}</small></div></li>`;
 return `<li class="stop nowh"><span class="grip">${ic('alert',13)}</span><span class="sn2">!</span>
  <div class="sm2"><b>СКЛАД НЕ ЗАДАН</b><small>Рейс начнётся с первой точки</small></div>
  ${MS.edit()?`<button class="btn btn-xs" data-action="veh-edit" data-id="${v.id}">Задать</button>`:''}</li>`;
}
function mText(v){
 const st=C.rStops(v),d=C.depot(v),m=C.met(v);
 if(!v.route.length)return '<span class="est">нет точек</span>';
 const a=m.src!=='osrm';
 return `${d?ic('home',13):''}${ic('route',13)} ${a?'≈ ':''}${f1(m.km)} км ${ic('clock',13)} ${a?'~ ':''}${fD(m.min)} <span class="est">· ${v.route.length} тчк${C.R().returnWh&&d?' · возврат':''}</span>`;
}
function renderFleet(){
 $('#fcount').textContent=S.vehicles.length;
 const b=$('#vlist');
 if(!S.vehicles.length){
  b.innerHTML=`<div class="empty">${ic('truck',40)}<b>Нет машин</b><p>Добавьте машину или курьера.</p>${MS.edit()?`<button class="btn btn-primary btn-sm" data-action="veh-new">${ic('plus',13)} Добавить</button>`:''}</div>`;
  return;
 }
 b.innerHTML=S.vehicles.map(v=>{
  const L=C.vLoad(v),ov=C.over(v),st=v.route.map(MS.job).filter(Boolean),d=C.depot(v);
  const pts=C.groups(st.filter(MS.hasC)).length;
  return `<section class="veh ${v.expanded?'':'closed'}" style="--vc:${v.color}" data-id="${v.id}">
   <header class="vhead" data-action="veh-expand" data-id="${v.id}" title="Развернуть · сюда можно бросить работы">
    <span class="vdot"></span>
    <div class="vn"><b>${esc(v.name)} ${ov.length?'<span class="ovp">лимит</span>':''}${v.status!=='active'?` <span class="pill ${D.VST[v.status].c}">${D.VST[v.status].l}</span>`:''}</b>
     <small>${esc(C.vDrv(v))}${d?' · '+esc(d.name.split('·')[0].trim()):' · склад не задан'}${st.length!==pts?` · ${pts} точек / ${st.length} работ`:''}</small></div>
    <div class="va">
     <button class="btn btn-icon btn-sm" data-action="veh-eye" data-id="${v.id}" title="${v.showRoute?'Скрыть':'Показать'} маршрут">${ic(v.showRoute?'eye':'eyeoff',14)}</button>
     <button class="btn btn-icon btn-sm" data-action="veh-edit" data-id="${v.id}" data-edit title="Изменить">${ic('pen',14)}</button>
     <button class="btn btn-icon btn-sm" data-action="veh-delete" data-id="${v.id}" data-edit title="Удалить">${ic('trash',14)}</button>
     <button class="btn btn-icon btn-sm chev" data-action="veh-expand" data-id="${v.id}">${ic('chevd',14)}</button>
    </div></header>
   <div class="vbody">
    <div class="vload">
     ${C.capRow('Места',L.pieces,v.capPieces,'',v.capPieces>0&&L.pieces>v.capPieces)}
     ${C.capRow('Паллеты',L.pallets,v.capPallets,'',v.capPallets>0&&L.pallets>v.capPallets)}
     ${C.capRow('Вес расч.',L.charge,v.capWeight,' кг',v.capWeight>0&&L.charge>v.capWeight)}
     ${v.capVolume>0?C.capRow('Объём',L.volume,v.capVolume,' м³',L.volume>v.capVolume):''}
    </div>
    <div class="vmet">${mText(v)}</div>
    <ol class="vr" data-veh="${v.id}">${depRow(v)}${st.map((j,i)=>`
     <li class="stop" draggable="${MS.edit()}" data-job="${j.id}" data-veh="${v.id}">
      <span class="grip">${ic('grip',13)}</span><span class="sn2">${i+1}</span>
      <div class="sm2" data-action="open-job" data-id="${j.id}">
       <b><span class="jt ${j.type}" style="width:16px;height:16px;font-size:10px">${D.TYPE[j.type].g}</span>${esc(j.doc)}${C.heavy(j)?` <span class="pill danger">${fI(j.weight)}кг</span>`:''}${j.windowFrom?` <span class="jw">${esc(j.windowFrom)}</span>`:''}</b>
       <small>${esc(j.client||j.address)}</small></div>
      <span class="snav"><button data-action="stop-up" data-veh="${v.id}" data-job="${j.id}" data-edit title="Выше">▲</button><button data-action="stop-down" data-veh="${v.id}" data-job="${j.id}" data-edit title="Ниже">▼</button></span>
      <button class="btn btn-icon btn-sm btn-ghost sx" data-action="stop-remove" data-veh="${v.id}" data-job="${j.id}" data-edit title="Снять">${ic('x',12)}</button>
     </li>`).join('')}
     ${!st.length?'<li class="vre">Перетащите работы сюда<br>или выделите точки на карте</li>':''}</ol>
    <div class="vfoot">
     <button class="btn btn-sm btn-violet" data-action="veh-opt" data-id="${v.id}" data-edit>${ic('wand',13)} Оптимизировать</button>
     <button class="btn btn-sm" data-action="veh-fit" data-id="${v.id}">${ic('fit',13)} На карте</button>
     <button class="btn btn-sm" data-action="veh-print" data-id="${v.id}">${ic('printer',13)} Лист</button>
    </div>
   </div></section>`;
 }).join('');
}
function renderZones(){
 const b=$('#zlist');
 if(!S.zones.length){
  b.innerHTML=`<div class="ze">${ic('poly',26)}<span>Полигоны не загружены.</span><button class="btn btn-sm btn-cyan" data-action="tab" data-tab="rules">${ic('rules',13)} Правила и зоны</button></div>`;
  return;
 }
 b.innerHTML=S.zones.map(z=>{
  const ins=C.jZone(z),fr=ins.filter(j=>!j.vehicleId).length,w=z.warehouseId?MS.wh(z.warehouseId):null;
  return `<div class="zrow ${z.visible===false?'off':''}" style="--zc:${z.color}">
   <button class="btn btn-icon btn-sm btn-ghost" data-action="zone-eye" data-id="${z.id}" title="Видимость">${ic(z.visible===false?'eyeoff':'eye',14)}</button>
   <div class="zn" data-action="zone-fit" data-id="${z.id}" title="${esc(z.name)}"><b>${esc(z.name)}</b>
    <small><b>${ins.length}</b> работ · ${fr} своб.${w?' · '+esc(w.name.split('·')[0].trim()):' · склад не задан'}</small></div>
   <div class="zc">
    <select data-zwh="${z.id}" ${MS.edit()&&S.cap.zoneWh?'':'disabled'} title="Склад полигона"><option value="">Склад…</option>${S.warehouses.map(x=>`<option value="${x.id}" ${z.warehouseId===x.id?'selected':''}>${esc(x.name.split('·')[0].trim())}</option>`).join('')}</select>
    <select data-zv="${z.id}" ${MS.edit()?'':'disabled'} title="Курьер"><option value="">Курьер…</option>${S.vehicles.map(v=>`<option value="${v.id}" ${z.vehicleId===v.id?'selected':''}>${esc(C.vDrv(v))}</option>`).join('')}</select>
   </div></div>`;
 }).join('');
}
function renderViews(){
 const r=$('#views');
 r.querySelectorAll('.vchip').forEach(c=>c.remove());
 const btn=r.querySelector('button');
 S.views.forEach(v=>{
  const c=document.createElement('span');
  c.className='vchip'+(JSON.stringify(v.f)===JSON.stringify(S.f)?' on':'');
  c.innerHTML=`<span data-action="view-apply" data-id="${v.id}">${ic('bookmark',11)} ${esc(v.name)}</span><span class="vx" data-action="view-del" data-id="${v.id}" title="Удалить вид">✕</span>`;
  r.insertBefore(c,btn);
 });
}
function renderSel(){
 const n=S.sel.size;
 $$('#jlist .job').forEach(e=>{
  const ids=(e.dataset.ids||e.dataset.id||'').split(',').filter(Boolean);
  const on=ids.filter(i=>S.sel.has(i)).length;
  e.classList.toggle('sel',on>0&&on===ids.length);
  e.classList.toggle('part',on>0&&on<ids.length);
  const c=e.querySelector('input');
  if(c){c.checked=on===ids.length&&on>0;c.indeterminate=on>0&&on<ids.length}
 });
 const vis=visJobs(),sv=vis.filter(j=>S.sel.has(j.id)).length,a=$('#selAll');
 a.checked=vis.length>0&&sv===vis.length;a.indeterminate=sv>0&&sv<vis.length;
 const sel=[...S.sel].map(MS.job).filter(Boolean);
 $('#sbar').classList.toggle('show',n>0);
 $('#bulk').classList.toggle('show',n>0);
 $('#mwrap').classList.toggle('hassel',n>0);
 const pts=C.groups(sel.filter(MS.hasC)).length;
 $('#scount').textContent=n+' работ'+(pts&&pts!==n?` · ${pts} точек`:'');
 $('#bcount').textContent=n+' выбрано';
 $('#smeta').textContent=`${fI(sel.reduce((s,j)=>s+num(j.pieces),0))} мест · ${fI(sel.reduce((s,j)=>s+num(j.pallets),0))} пал · ${fI(sel.reduce((s,j)=>s+C.chg(j),0))} кг`;
 const o='<option value="">Машина / курьер…</option>'+S.vehicles.map(v=>{
  const L=C.vLoad(v),d=C.depot(v);
  return `<option value="${v.id}">${esc(v.name)}${d?' ← '+esc(d.name.split('·')[0].trim()):''} · ${L.pallets}/${v.capPallets||'∞'} п</option>`;
 }).join('');
 ['asgM','asgP'].forEach(i=>{const s=$('#'+i),c=s.value;s.innerHTML=o;if(c&&MS.veh(c))s.value=c});
}
function renderFilters(){
 const f=S.f,q=$('#q');
 if(q.value!==f.q)q.value=f.q;
 $('#sclear').style.display=f.q?'block':'none';
 $('#fType').value=f.type;$('#fStatus').value=f.status;$('#fSort').value=f.sort;
 const v=$('#fVeh');
 v.innerHTML='<option value="all">Все машины</option>'+S.vehicles.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');
 v.value=MS.veh(f.vehicle)?f.vehicle:'all';
 if(v.value==='all')S.f.vehicle='all';
 $('#sdir').innerHTML=ic(f.dir===1?'arrd':'arru',14);
 $('#twFrom').value=mt(f.twFrom);$('#twTo').value=mt(f.twTo);$('#twNone').checked=f.twNone;
 const n=S.jobs.filter(j=>!MS.hasC(j)).length,g=$('#gchip');
 g.classList.toggle('show',n>0);
 g.innerHTML=`${ic('pin',12)} ${n} без координат · геокодировать`;
}
function render(){
 if(!$('#jlist'))return;
 renderFilters();renderStats();renderList();renderFleet();renderZones();renderViews();renderSel();
 MS.geo.sync();
}

/* ─────────── выделение ─────────── */
function toggle(i,f){const on=f===undefined?!S.sel.has(i):f;on?S.sel.add(i):S.sel.delete(i);renderSel();MS.geo.sync()}
function toggleMany(ids,f){
 const on=f===undefined?!ids.every(i=>S.sel.has(i)):f;
 ids.forEach(i=>{on?S.sel.add(i):S.sel.delete(i)});
 renderSel();MS.geo.sync();
}
function toggleGroup(key,f){const ids=C.atPoint(key).map(j=>j.id);if(ids.length)toggleMany(ids,f)}
function setSel(ids,add){if(!add)S.sel.clear();ids.forEach(i=>S.sel.add(i));renderSel();MS.geo.sync()}

/* ─────────── карточка работы ─────────── */
function sugDoc(t){
 const p=t==='pickup'?'ЗК-':'НК-';
 let m=t==='pickup'?20870:104570;
 S.jobs.forEach(j=>{const x=j.doc.match(new RegExp('^'+p+'(\\d+)$'));if(x)m=Math.max(m,+x[1])});
 return p+(m+1);
}
function winStrip(j){
 const a=tm(j.windowFrom),b=tm(j.windowTo);
 const ticks=[0,6,12,18,24].map(h=>`<span class="tick" style="left:${h/24*100}%"></span>`).join('');
 return `<div class="wstrip"><div class="wt"><span>ОКНО ДОСТАВКИ</span><span>${a!=null?esc(j.windowFrom)+'–'+esc(j.windowTo):'не задано'}</span></div>
  <div class="wbar">${ticks}${a!=null&&b!=null?`<span class="seg2" style="left:${a/1440*100}%;width:${Math.max(1.5,(b-a)/1440*100)}%"></span>`:''}</div>
  <div class="wl"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div></div>`;
}
function openDrawer(id){
 drNew=!id;drKey=null;
 const j=id?MS.job(id):{id:null,doc:sugDoc('delivery'),type:'delivery',client:'',contact:'',phone:'',address:'',
  lat:null,lng:null,pieces:1,pallets:0,weight:0,volWeight:0,len:0,wid:0,hei:0,windowFrom:'',windowTo:'',cargo:'',note:'',vehicleId:null};
 if(id&&!j)return;
 drId=id||null;drU=false;
 const v=C.vOf(j),ro=!MS.edit(),z=C.zoneOf(j),zw=z&&z.warehouseId?MS.wh(z.warehouseId):null;
 const siblings=id?C.atPoint(C.gkey(j)).filter(x=>x.id!==id):[];
 MS.drawer(`<div class="dh"><span class="ptitle">${drNew?'Новая работа':'Карточка работы'}</span>
  ${!drNew&&MS.hasC(j)?`<button class="btn btn-sm btn-ghost" data-action="job-show" data-id="${j.id}">${ic('target',13)} На карте</button>`:''}
  <button class="btn btn-icon btn-sm btn-ghost" data-action="drawer-close" title="Закрыть (Esc)">${ic('x',15)}</button></div>
 <div class="db">
  ${ro?'<div class="hint2">'+ic('eye',14)+'<span>Режим просмотра: поля только для чтения.</span></div>':''}
  ${siblings.length?`<div class="hint2" style="border-color:color-mix(in srgb,var(--cyan) 45%,transparent)">${ic('layers',14)}<span>В этой точке ещё <b>${siblings.length}</b> работ. <button class="btn btn-xs btn-cyan" data-action="open-group" data-key="${esc(C.gkey(j))}" style="margin-left:6px">Открыть общую карточку</button></span></div>`:''}
  ${C.heavy(j)?`<div class="hint2" style="border-color:color-mix(in srgb,var(--pt-h) 45%,transparent)">${ic('weight',14)}<span>Тяжёлая работа: расч. вес ${fI(C.chg(j))} кг, паллет ${fI(j.pallets)}</span></div>`:''}
  ${!drNew&&!MS.hasC(j)?`<div class="hint2" style="border-color:color-mix(in srgb,var(--warn) 45%,transparent)">${ic('alert',14)}<span>Координаты не определены — работа не попадает ни в один полигон.</span></div>`:''}
  ${!drNew&&outside(j)?`<div class="hint2" style="border-color:color-mix(in srgb,var(--violet) 45%,transparent)">${ic('poly',14)}<span>Точка вне всех полигонов — склад обслуживания по географии не определяется.</span></div>`:''}
  <div class="seg">
   <button data-action="type-seg" data-t="delivery" class="${j.type==='delivery'?'od':''}" ${ro?'disabled':''}>↓ Накладная</button>
   <button data-action="type-seg" data-t="pickup" class="${j.type==='pickup'?'op':''}" ${ro?'disabled':''}>↑ Заказ</button></div>
  <div class="g2">
   <div class="fg"><label>Номер документа</label><input data-change="df" data-df="doc" value="${esc(j.doc)}" ${ro?'disabled':''}></div>
   <div class="fg"><label>Машина</label><select data-change="df" data-df="vehicleId" ${ro?'disabled':''}><option value="">— не назначена —</option>${S.vehicles.map(x=>`<option value="${x.id}" ${j.vehicleId===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div></div>
  <div class="fg"><label>Клиент</label><input data-change="df" data-df="client" value="${esc(j.client)}" placeholder="ООО «Ромашка»" ${ro?'disabled':''}></div>
  <div class="fg"><label>Адрес</label><input data-change="df" data-df="address" value="${esc(j.address)}" ${ro?'disabled':''}></div>
  ${z?`<div class="hint2">${ic('poly',14)}<span>Полигон: <b>${esc(z.name)}</b>${zw?` · склад: <b>${esc(zw.name)}</b>`:' · склад полигона не задан'}</span></div>`:''}
  <div class="g2">
   <div class="fg"><label>Контакт</label><input data-change="df" data-df="contact" value="${esc(j.contact)}" ${ro?'disabled':''}></div>
   <div class="fg"><label>Телефон</label><input data-change="df" data-df="phone" value="${esc(j.phone)}" ${ro?'disabled':''}></div></div>
  <div class="g2">
   <div class="fg"><label>Окно с</label><input type="time" data-change="df" data-df="windowFrom" value="${esc(j.windowFrom)}" step="900" ${ro?'disabled':''}></div>
   <div class="fg"><label>Окно до</label><input type="time" data-change="df" data-df="windowTo" value="${esc(j.windowTo)}" step="900" ${ro?'disabled':''}></div></div>
  ${winStrip(j)}
  <div class="dco">
   <div class="fg"><label>Широта</label><input type="number" step="0.000001" data-change="df" data-df="lat" value="${j.lat??''}" ${ro?'disabled':''}></div>
   <div class="fg"><label>Долгота</label><input type="number" step="0.000001" data-change="df" data-df="lng" value="${j.lng??''}" ${ro?'disabled':''}></div>
   ${ro?'':`<button class="btn btn-sm" data-action="job-pick" title="Указать на карте" style="margin-bottom:1px">${ic('cross',14)}</button>`}</div>
  <div class="dlinks">
   ${!drNew&&!MS.hasC(j)&&!ro?`<button class="btn btn-sm" data-action="job-geo" data-id="${j.id}">${ic('pin',13)} Геокодировать</button>`:''}
   ${j.phone?`<a class="btn btn-sm btn-ghost" href="tel:${esc(j.phone.replace(/[^+\d]/g,''))}">${ic('phone',13)} Позвонить</a>`:''}</div>
  <div class="g4">
   <div class="fg"><label>Мест</label><input type="number" min="0" data-change="df" data-df="pieces" value="${num(j.pieces)}" ${ro?'disabled':''}></div>
   <div class="fg"><label>Паллет</label><input type="number" min="0" data-change="df" data-df="pallets" value="${num(j.pallets)}" ${ro?'disabled':''}></div>
   <div class="fg"><label>Вес, кг</label><input type="number" min="0" step="0.1" data-change="df" data-df="weight" value="${num(j.weight)}" ${ro?'disabled':''}></div>
   <div class="fg"><label>Объёмный</label><input type="number" min="0" step="0.1" data-change="df" data-df="volWeight" value="${num(j.volWeight)}" ${ro?'disabled':''}></div></div>
  <div class="g3">
   <div class="fg"><label>Длина, см</label><input type="number" min="0" data-change="df" data-df="len" value="${num(j.len)}" ${ro?'disabled':''}></div>
   <div class="fg"><label>Ширина, см</label><input type="number" min="0" data-change="df" data-df="wid" value="${num(j.wid)}" ${ro?'disabled':''}></div>
   <div class="fg"><label>Высота, см</label><input type="number" min="0" data-change="df" data-df="hei" value="${num(j.hei)}" ${ro?'disabled':''}></div></div>
  <div class="fg"><label>Товар</label><input data-change="df" data-df="cargo" value="${esc(j.cargo)}" ${ro?'disabled':''}></div>
  <div class="fg"><label>Примечание</label><textarea data-change="df" data-df="note" ${ro?'disabled':''}>${esc(j.note)}</textarea></div>
  ${!drNew?`<div class="dmeta">Расч. вес ${fI(C.chg(j))} кг · объём ${f1(C.vol(j))} м³${v?` · №${C.ord(j)} в «${esc(v.name)}»`:''}</div>`:''}
 </div>
 <div class="df">
  ${!drNew&&!ro?`<button class="btn btn-danger" data-action="job-delete" data-id="${j.id}">${ic('trash',14)} Удалить</button>`:''}
  <button class="btn btn-primary" data-action="job-save">${ic('check',14)} ${drNew?'Создать':'Готово'}</button></div>`);
 if(drNew)setTimeout(()=>{const i=$('#drawer [data-df="doc"]');if(i)i.focus()},260);
}

/* ─────────── общая карточка точки ─────────── */
function openGroup(key){
 const jobs=C.atPoint(key);
 if(!jobs.length){MS.toast('В этой точке больше нет работ','info');return}
 if(jobs.length===1){openDrawer(jobs[0].id);return}
 drId=null;drNew=false;drKey=key;
 const g=C.gStats({key,jobs});
 const z=g.zone,zw=z&&z.warehouseId?MS.wh(z.warehouseId):null;
 const ro=!MS.edit();
 const veh=g.vehicles.length===1?MS.veh(g.vehicles[0]):null;
 const kv=(l,v,c)=>`<div class="gs-cell${c?' '+c:''}"><small>${l}</small><b>${v}</b></div>`;
 MS.drawer(`<div class="dh"><span class="ptitle">Точка · ${g.n} работ</span>
  ${g.hasC?`<button class="btn btn-sm btn-ghost" data-action="grp-show" data-key="${esc(key)}">${ic('target',13)} На карте</button>`:''}
  <button class="btn btn-icon btn-sm btn-ghost" data-action="drawer-close" title="Закрыть (Esc)">${ic('x',15)}</button></div>
 <div class="db">
  <div class="gs-head">
   <span class="jt ${g.type}" style="width:32px;height:32px;font-size:16px">${g.mixed?'⇅':D.TYPE[g.type].g}</span>
   <div style="min-width:0;flex:1">
    <b>${esc(g.address)}</b>
    <small>${g.hasC?g.lat.toFixed(5)+', '+g.lng.toFixed(5):'координаты не определены'}</small>
    <div class="cb"><span class="pill cyan">${ic('layers',11)} ${g.n} работ</span>
     <span class="pill">${g.del} дост. · ${g.pick} сбор.</span>
     ${g.heavy?'<span class="pill danger">есть тяжёлые</span>':''}
     ${g.assigned===g.n?'<span class="pill ok">все назначены</span>':(g.assigned?`<span class="pill warn">${g.assigned} из ${g.n}</span>`:'<span class="pill warn">не назначены</span>')}</div>
   </div>
  </div>
  <div class="gs-grid">
   ${kv('Мест',fI(g.pieces))}${kv('Паллет',fI(g.pallets))}${kv('Вес, кг',fI(g.weight))}
   ${kv('Объёмный, кг',fI(g.vw))}${kv('Расч. вес, кг',fI(g.charge),'hi')}${kv('Объём, м³',f1(g.volume))}
  </div>
  <div class="hint2">${ic('clock',14)}<span>Общее окно: <b>${g.wFrom!=null?mt(g.wFrom)+'–'+mt(g.wTo):'не задано'}</b>${g.wFrom!=null?' <span style="color:var(--ink4)">(самое раннее начало и самое позднее окончание)</span>':''}</span></div>
  ${z?`<div class="hint2">${ic('poly',14)}<span>Полигон: <b>${esc(z.name)}</b>${zw?` · склад: <b>${esc(zw.name)}</b>`:' · склад полигона не задан'}</span></div>`
    :`<div class="hint2" style="border-color:color-mix(in srgb,var(--violet) 45%,transparent)">${ic('poly',14)}<span>Точка вне всех полигонов.</span></div>`}
  ${g.clients.length?`<div class="fg"><label>Клиенты</label><div class="chips">${g.clients.map(c=>`<span class="mchip">${esc(c)}</span>`).join('')}</div></div>`:''}
  ${g.phones.length?`<div class="fg"><label>Телефоны</label><div class="chips">${g.phones.map(p=>`<a class="mchip" href="tel:${esc(p.replace(/[^+\d]/g,''))}">${ic('phone',11)} ${esc(p)}</a>`).join('')}</div></div>`:''}
  ${veh?`<div class="hint2">${ic('truck',14)}<span>Все работы на машине <b>${esc(veh.name)}</b> · ${esc(C.vDrv(veh))}</span></div>`:''}
  ${!ro?`<div class="gs-act">
   <div class="fg"><label>Назначить все ${g.n} работ на машину</label>
    <select id="gsVeh"><option value="">Машина / курьер…</option>${S.vehicles.map(v=>{const L=C.vLoad(v),d=C.depot(v);
     return `<option value="${v.id}">${esc(v.name)}${d?' ← '+esc(d.name.split('·')[0].trim()):''} · ${L.pallets}/${v.capPallets||'∞'} п</option>`}).join('')}</select></div>
   <div class="gs-btns">
    <button class="btn btn-sm btn-primary" data-action="grp-assign" data-key="${esc(key)}">${ic('zap',13)} Назначить все</button>
    <button class="btn btn-sm" data-action="grp-unassign" data-key="${esc(key)}" ${g.assigned?'':'disabled'}>Снять все</button>
    <button class="btn btn-sm btn-ghost" data-action="grp-select" data-key="${esc(key)}">${ic('cursor',13)} Выделить</button>
   </div></div>`:''}
  <div class="fg"><label>Работы в точке</label>
   <div class="gs-list">${g.jobs.map(j=>{
    const v=C.vOf(j);
    return `<div class="gs-row ${S.sel.has(j.id)?'on':''}" data-action="open-job" data-id="${j.id}" title="Открыть карточку работы">
     <span class="jt ${j.type}">${D.TYPE[j.type].g}</span>
     <div class="gsr-main">
      <b>${esc(j.doc)}${C.heavy(j)?' <span class="pill danger">тяж.</span>':''}</b>
      <small>${esc(j.client||j.contact||'—')}${j.windowFrom?` · ${esc(j.windowFrom)}–${esc(j.windowTo)}`:''}</small>
     </div>
     <div class="gsr-num">${fI(j.pieces)} м · ${fI(j.pallets)} п<br>${fI(j.weight)} кг</div>
     ${v?`<span class="jv" style="--vc:${v.color}"><i></i>№${C.ord(j)}</span>`:'<span class="jnc">своб.</span>'}
    </div>`}).join('')}</div></div>
 </div>
 <div class="df">
  <button class="btn btn-ghost" data-action="grp-ungroup">${ic('box',14)} Показать по отдельности</button>
  <button class="btn btn-primary" data-action="drawer-close">${ic('check',14)} Готово</button></div>`);
}
function closeDrawer(){
 if(MS.geo.picking()==='job')MS.geo.cancelPick();
 MS.drawer(null);drId=null;drKey=null;drNew=false;
}
function closeIfAffected(ids){
 const set=new Set(ids);
 if(drId&&set.has(drId)){closeDrawer();return}
 if(drKey&&C.atPoint(drKey).some(j=>set.has(j.id)))closeDrawer();
}
function drawerField(el){
 const f=el.dataset.df;
 if(drNew||!MS.edit())return;
 const j=MS.job(drId);if(!j)return;
 if(f==='vehicleId'){
  const v=el.value||null;
  if(v===j.vehicleId)return;
  if(v)C.assign([j.id],v);else C.unassign([j.id]);
  openDrawer(j.id);return;
 }
 if(!drU){MS.pushU('правка карточки',MS.snap(['jobs'],{jobs:[j.id]}));drU=true}
 if(f==='lat'||f==='lng'){
  const r=el.value.trim();
  j[f]=r===''?null:cl(parseFloat(r)||0,f==='lat'?-90:-180,f==='lat'?90:180);
 }else if(['pieces','pallets','weight','volWeight','len','wid','hei'].includes(f)){
  j[f]=Math.max(0,num(el.value));
 }else{
  j[f]=el.value;
 }
 MS.render();
 if(f==='windowFrom'||f==='windowTo')openDrawer(j.id);
 clearTimeout(drT);
 drT=setTimeout(()=>{MS.db.saveJobs([j]).catch(e=>MS.errT('Не сохранено',e))},400);
}
async function saveDrawer(){
 if(!drNew){closeDrawer();return}
 if(!MS.guard())return;
 const g=f=>{const e=$(`#drawer [data-df="${f}"]`);return e?e.value:''};
 const type=$('#drawer .seg .op')?'pickup':'delivery';
 const doc=g('doc').trim(),address=g('address').trim();
 if(!doc||!address){MS.toast('Заполните номер документа и адрес','warn');return}
 const j={id:uid(),doc,type,client:g('client').trim(),address,contact:g('contact').trim(),phone:g('phone').trim(),
  lat:g('lat')===''?null:num(g('lat')),lng:g('lng')===''?null:num(g('lng')),
  pieces:num(g('pieces')),pallets:num(g('pallets')),weight:num(g('weight')),volWeight:num(g('volWeight')),
  len:num(g('len')),wid:num(g('wid')),hei:num(g('hei')),
  windowFrom:g('windowFrom'),windowTo:g('windowTo'),cargo:g('cargo').trim(),note:g('note'),
  vehicleId:g('vehicleId')||null,routeOrder:null};
 if(j.vehicleId){const v=MS.veh(j.vehicleId);if(v)j.routeOrder=v.route.length+1}
 S.jobs.unshift(j);C.recompute();closeDrawer();MS.render();setSel([j.id]);
 try{
  await MS.db.insJobs([j]);
  MS.pushU('новая работа',{},{jobs:[j.id]});
  MS.db.log('plan','Создана работа '+j.doc,j.client);
  const same=C.atPoint(C.gkey(j)).length;
  MS.toast(`Работа ${esc(j.doc)} создана${same>1?`<small>В этой точке теперь ${same} работ — они объединены</small>`:''}`,'ok',{action:{label:'Отменить',fn:MS.undo}});
 }catch(e){MS.errT('Не сохранено',e);await MS.db.load();MS.render()}
}

/* ─────────── импорт ─────────── */
const SYN={
 type:['тип','тип документа','вид','операция'],
 doc:['номер документа','документа','номер','документ','номер накладной','номер заказа','id','код'],
 client:['клиент','контрагент','заказчик','компания','организация','customer','client'],
 contact:['контактное лицо','контакт','фио','имя','получатель'],
 phone:['телефон','номер телефона','тел','phone'],
 address:['адрес','адрес сбора доставки','адрес доставки','адрес сбора','адрес точки','address'],
 lat:['широта','lat','latitude'],lng:['долгота','lng','lon','longitude'],
 coords:['координаты','гео координаты','геокоординаты','gps'],
 pallets:['паллеты','количество паллет','кол во паллет','паллет','паллетоместа','pallets','пал'],
 pieces:['места','количество мест','кол во мест','мест','грузовые места'],
 vol:['объемный вес','объемный вес кг','обьемный вес','объемный','volweight'],
 weight:['вес','вес кг','масса','вес брутто','weight'],
 len:['длина','длина см','length'],wid:['ширина','ширина см','width'],hei:['высота','высота см','height'],
 wf:['окно с','окно начало','время с','window from'],wt:['окно до','окно конец','время до','window to'],
 win:['окно','временное окно','интервал','window'],
 cargo:['товар','наименование товара','наименование','груз','номенклатура','cargo'],
 note:['примечание','комментарий','note']};
const ORDER=['type','doc','client','contact','phone','address','lat','lng','coords','pallets','pieces','vol','weight','len','wid','hei','wf','wt','win','cargo','note'];
const nk=s=>String(s??'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
function mfld(raw){
 const n=nk(raw);if(!n)return null;
 if(['№','no','n'].includes(String(raw).trim().toLowerCase()))return 'doc';
 for(const f of ORDER)if(SYN[f].includes(n))return f;
 if(n.includes('паллет'))return 'pallets';
 if(n.includes('объемн')||n.includes('обьемн'))return 'vol';
 if(n.includes('клиент')||n.includes('контрагент')||n.includes('заказчик'))return 'client';
 if(n.includes('телефон'))return 'phone';
 if(n.includes('адрес'))return 'address';
 if(n.includes('контакт')||n.includes('фио'))return 'contact';
 if(n.includes('широт'))return 'lat';
 if(n.includes('долгот'))return 'lng';
 if(n.includes('координат'))return 'coords';
 if(n.includes('длин'))return 'len';
 if(n.includes('ширин'))return 'wid';
 if(n.includes('высот'))return 'hei';
 if(n.includes('окн')||n.includes('интервал'))return 'win';
 if(n.includes('мест'))return 'pieces';
 if(n.includes('вес')||n.includes('масса'))return 'weight';
 if(n.includes('товар')||n.includes('наименован'))return 'cargo';
 if(n.includes('документ')||n==='номер')return 'doc';
 if(n.includes('примечан'))return 'note';
 return null;
}
function colMap(h){const m={},u=new Set();h.forEach((x,i)=>{const f=mfld(x);if(f&&!u.has(f)){m[i]=f;u.add(f)}});return m}
function inferT(r,d){
 const s=nk(r);
 if(s.includes('наклад')||s.includes('дост'))return 'delivery';
 if(s.includes('заказ')||s.includes('сбор')||s.includes('забор'))return 'pickup';
 return /^зк/i.test(String(d||''))?'pickup':'delivery';
}
let dseq=104600;
function rowJob(get){
 const dr=String(get('doc')??'').trim(),ad=String(get('address')??'').trim();
 let lat=null,lng=null;
 const la=get('lat'),lo=get('lng');
 if(la!==''&&la!=null&&lo!==''&&lo!=null){
  const a=num(la),b=num(lo);
  if(Math.abs(a)<=90&&Math.abs(b)<=180&&(a||b)){lat=a;lng=b}
 }
 if(lat==null){
  const c=String(get('coords')??'').trim();
  if(c){const m=c.split(/[,;\s]+/).filter(Boolean).map(num);
   if(m.length>=2&&Math.abs(m[0])<=90&&Math.abs(m[1])<=180&&(m[0]||m[1])){lat=m[0];lng=m[1]}}
 }
 if(!ad&&lat==null)return null;
 const type=inferT(get('type'),dr);
 let wf=String(get('wf')??'').trim(),wt=String(get('wt')??'').trim();
 if(!wf||!wt){
  const w=String(get('win')??'').trim();
  const m=w.match(/(\d{1,2}[:.]\d{2})\s*[-–—до]+\s*(\d{1,2}[:.]\d{2})/);
  if(m){wf=m[1].replace('.',':');wt=m[2].replace('.',':')}
 }
 wf=tm(wf)!=null?mt(tm(wf)):'';
 wt=tm(wt)!=null?mt(tm(wt)):'';
 return {id:uid(),doc:dr||(type==='pickup'?'ЗК-':'НК-')+(dseq++),type,
  client:String(get('client')??'').trim(),contact:String(get('contact')??'').trim(),phone:String(get('phone')??'').trim(),
  address:ad||`(${lat.toFixed(5)}, ${lng.toFixed(5)})`,lat,lng,
  pieces:num(get('pieces')),pallets:num(get('pallets')),weight:num(get('weight')),volWeight:num(get('vol')),
  len:num(get('len')),wid:num(get('wid')),hei:num(get('hei')),windowFrom:wf,windowTo:wt,
  cargo:String(get('cargo')??'').trim(),note:String(get('note')??'').trim(),vehicleId:null,routeOrder:null};
}
function parseCSV(t){
 t=t.replace(/^\uFEFF/,'');
 const nl=t.indexOf('\n'),f=t.slice(0,nl<0?t.length:nl);
 const cnt=d=>(f.match(new RegExp('\\'+d,'g'))||[]).length;
 const delim=[';',',','\t'].sort((a,b)=>cnt(b)-cnt(a))[0];
 const rows=[];let r=[],c='',q=false;
 for(let i=0;i<t.length;i++){
  const ch=t[i];
  if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
  else if(ch==='"')q=true;
  else if(ch===delim){r.push(c);c=''}
  else if(ch==='\n'){r.push(c);rows.push(r);r=[];c=''}
  else if(ch!=='\r')c+=ch;
 }
 if(c!==''||r.length){r.push(c);rows.push(r)}
 return rows.filter(r=>r.some(x=>String(x).trim()));
}
function rowsImp(rows){
 if(!rows.length)return {error:'Файл пуст'};
 let hi=0,best=-1,bm=null;
 for(let i=0;i<Math.min(rows.length,6);i++){
  const m=colMap(rows[i]),n=Object.keys(m).length;
  if(n>best){best=n;hi=i;bm=m}
 }
 const vals=bm?Object.values(bm):[];
 if(!bm||best<2||(!vals.includes('address')&&!vals.includes('lat')))
  return {error:'Не распознаны колонки. Нужны «Адрес» и «Номер документа». Скачайте шаблон CSV.'};
 const jobs=[];let inv=0;
 for(let i=hi+1;i<rows.length;i++){
  const r=rows[i];
  const j=rowJob(f=>{for(const k in bm)if(bm[k]===f)return r[k]??'';return ''});
  if(j)jobs.push(j);else inv++;
 }
 return {jobs,invalid:inv};
}
function impModal(keep){
 if(!MS.guard())return;
 if(!keep)pend=null;
 MS.openM('imp',`<div class="mh"><span class="ptitle">Импорт работ</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <div class="mb" id="impB">
  <div class="dz" id="dz" data-action="file-pick">${ic('upload',34)}<b>Перетащите файл или нажмите</b><small>XLSX · CSV · JSON</small></div>
  <div class="icols"><b>Колонки:</b> Тип · Номер документа · <b>Клиент</b> · Контакт · Телефон · Адрес · Широта/Долгота · Мест · <b>Паллет</b> · Вес · Объёмный вес · <b>Длина/Ширина/Высота</b> · <b>Окно с / до</b> · Товар.<br>Работы с одинаковыми координатами объединяются в одну точку автоматически.</div></div>
 <div class="mf"><button class="btn btn-ghost btn-sm" data-action="exp-tpl">${ic('file',13)} Шаблон CSV</button><button class="btn btn-ghost" data-action="modal-close" style="margin-left:auto">Закрыть</button></div>`,650);
 const z=$('#dz');
 z.addEventListener('dragover',e=>{e.preventDefault();z.classList.add('over')});
 z.addEventListener('dragleave',()=>z.classList.remove('over'));
 z.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('over');if(e.dataTransfer.files.length)importFile(e.dataTransfer.files[0])});
}
function importFile(f){
 if(!f||!MS.guard())return;
 const ext=f.name.split('.').pop().toLowerCase();
 const done=res=>{
  if(res.error){MS.toast('Импорт: '+esc(res.error),'danger',{timeout:7000});return}
  const seen=new Set(S.jobs.map(j=>j.type+'|'+j.doc.toLowerCase())),fr=[],du=[];
  res.jobs.forEach(j=>{const k=j.type+'|'+j.doc.toLowerCase();if(seen.has(k))du.push(j);else{seen.add(k);fr.push(j)}});
  const merged=C.groups(fr.filter(MS.hasC)).filter(g=>g.n>1).length;
  pend={jobs:fr,dups:du.length,invalid:res.invalid||0,nc:fr.filter(j=>!MS.hasC(j)).length,merged,
   pal:fr.reduce((s,j)=>s+num(j.pallets),0),win:fr.filter(j=>j.windowFrom).length,name:f.name};
  preview();
 };
 if(ext==='csv'){
  const r=new FileReader();r.onload=()=>done(rowsImp(parseCSV(String(r.result))));
  r.onerror=()=>MS.toast('Не удалось прочитать файл','danger');r.readAsText(f,'utf-8');
 }else if(ext==='xlsx'||ext==='xls'){
  if(typeof XLSX==='undefined'){MS.toast('Библиотека XLSX не загрузилась — используйте CSV','danger',{timeout:6000});return}
  const r=new FileReader();
  r.onload=()=>{try{
   const wb=XLSX.read(r.result,{type:'array'});
   done(rowsImp(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''})));
  }catch(e){MS.errT('Excel',e)}};
  r.readAsArrayBuffer(f);
 }else if(ext==='json'){
  const r=new FileReader();
  r.onload=()=>{try{
   const d=JSON.parse(String(r.result));
   if(d&&d.kind==='marshrut'){loadProj(d);return}
   const arr=Array.isArray(d)?d:d.jobs;
   if(!Array.isArray(arr))throw new Error('ожидается массив работ');
   const jobs=[];let inv=0;
   arr.forEach(o=>{
    if(!o||typeof o!=='object')return;
    const dd={};Object.keys(o).forEach(k=>{const f2=mfld(k);if(f2&&dd[f2]===undefined)dd[f2]=o[k]});
    const j=rowJob(f2=>dd[f2]??'');if(j)jobs.push(j);else inv++;
   });
   done({jobs,invalid:inv});
  }catch(e){MS.errT('JSON',e)}};
  r.readAsText(f,'utf-8');
 }else MS.toast('Поддерживаются XLSX, CSV и JSON','warn');
}
function preview(){
 const p=pend;if(!p)return;
 if(MS.modalOpen()!=='imp')impModal(true);
 const pv=p.jobs.slice(0,6);
 $('#impB').innerHTML=`<div style="font:600 11px var(--mono);color:var(--ink3);margin-bottom:10px">${ic('file',13)} ${esc(p.name)}</div>
 <div class="ist">
  <div class="is ok"><b>${p.jobs.length}</b>к импорту</div>
  <div class="is"><b>${fI(p.pal)}</b>паллет</div>
  <div class="is"><b>${p.win}</b>с окном</div>
  ${p.merged?`<div class="is ok"><b>${p.merged}</b>общих точек</div>`:''}
  <div class="is warn"><b>${p.nc}</b>без координат</div>
  <div class="is"><b>${p.dups}</b>дубликатов</div>
  ${p.invalid?`<div class="is"><b>${p.invalid}</b>строк пропущено</div>`:''}</div>
 ${pv.length?`<div style="overflow-x:auto"><table class="pvt"><thead><tr><th>Тип</th><th>Документ</th><th>Клиент</th><th>Адрес</th><th>Пал.</th><th>Окно</th></tr></thead><tbody>${pv.map(j=>`<tr>
  <td><span class="jt ${j.type}" style="width:18px;height:18px;font-size:11px">${D.TYPE[j.type].g}</span></td>
  <td class="mono">${esc(j.doc)}</td><td>${esc(j.client||'—')}</td><td>${esc(j.address)}</td>
  <td class="mono">${j.pallets}</td><td class="mono">${j.windowFrom?esc(j.windowFrom)+'–'+esc(j.windowTo):'—'}</td></tr>`).join('')}</tbody></table></div>
  ${p.jobs.length>6?`<div style="font:500 10px var(--mono);color:var(--ink3);margin-top:6px">…и ещё ${p.jobs.length-6}</div>`:''}`
  :'<p style="color:var(--ink3);font-size:12px">Новых работ не найдено — все документы уже загружены.</p>'}
 ${p.nc?`<p style="margin-top:10px;font-size:11px;color:var(--warn)">${ic('alert',13)} ${p.nc} работ без координат: геокодируйте после импорта.</p>`:''}`;
 $('#modal .mf').innerHTML=`<button class="btn btn-ghost" data-action="imp-back">${ic('undo',13)} Другой файл</button>
  <button class="btn btn-primary" data-action="imp-ok" ${p.jobs.length?'':'disabled'} style="margin-left:auto">${ic('check',14)} Импортировать ${p.jobs.length}</button>`;
}
async function impOK(){
 if(!MS.guard()||!pend||!pend.jobs.length)return;
 const p=pend,empty=!S.jobs.length;
 S.jobs.push(...p.jobs);pend=null;MS.closeM();MS.render();
 if(empty)MS.geo.fitAll();
 try{
  await MS.db.insJobs(p.jobs);
  MS.pushU('импорт',{},{jobs:p.jobs.map(j=>j.id)});
  MS.db.log('data','Импорт: '+p.jobs.length+' работ',fI(p.pal)+' паллет');
  MS.toast(`Импортировано: <b class="mono">${p.jobs.length}</b>${p.merged?`<small>${p.merged} точек с несколькими работами</small>`:''}`,'ok',{action:{label:'Отменить',fn:MS.undo},timeout:8000});
 }catch(e){MS.errT('Ошибка импорта',e);await MS.db.load();MS.render()}
}

/* ─────────── экспорт и проект ─────────── */
function expCSV(){
 const h=['Тип','Документ','Клиент','Контакт','Телефон','Адрес','Широта','Долгота','Мест','Паллет','Вес','Объёмный вес','Длина','Ширина','Высота','Окно с','Окно до','Товар','Машина','Водитель','Склад','Полигон','Склад полигона','Статус точки','Работ в точке','№'];
 const L=[h.join(';')];
 const counts=new Map();
 S.jobs.forEach(j=>{const k=C.gkey(j);counts.set(k,(counts.get(k)||0)+1)});
 const ordered=[...S.jobs].sort((a,b)=>{
  const va=a.vehicleId?S.vehicles.findIndex(v=>v.id===a.vehicleId):999;
  const vb=b.vehicleId?S.vehicles.findIndex(v=>v.id===b.vehicleId):999;
  return va-vb||C.ord(a)-C.ord(b)||a.doc.localeCompare(b.doc,'ru',{numeric:true});
 });
 ordered.forEach(j=>{
  const v=C.vOf(j),d=v?C.depot(v):null,z=C.zoneOf(j),zw=z&&z.warehouseId?MS.wh(z.warehouseId):null;
  const st=!MS.hasC(j)?'без координат':(outside(j)?'вне полигонов':'в полигоне');
  L.push([D.TYPE[j.type].s,j.doc,j.client,j.contact,j.phone,j.address,j.lat??'',j.lng??'',j.pieces,j.pallets,
   j.weight,j.volWeight,j.len,j.wid,j.hei,j.windowFrom,j.windowTo,j.cargo,
   v?v.name:'',v?C.vDrv(v):'',d?d.name:'',z?z.name:'',zw?zw.name:'',st,counts.get(C.gkey(j))||1,v?C.ord(j):'']
   .map(c=>{const s=String(c??'');return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(';'));
 });
 dl(`plan-${iso()}.csv`,'\uFEFF'+L.join('\r\n'),'text/csv;charset=utf-8');
 MS.db.log('data','Экспорт плана CSV',S.jobs.length+' работ');
 MS.toast('План выгружен в CSV','ok',{timeout:3000});
}
function expJSON(){
 dl(`proekt-${iso()}.json`,JSON.stringify({kind:'marshrut',v:10,savedAt:new Date().toISOString(),
  jobs:S.jobs,vehicles:S.vehicles,workers:S.workers,warehouses:S.warehouses,zones:S.zones,rules:S.rules},null,1),'application/json');
 MS.db.log('data','Сохранён проект JSON');
 MS.toast('Проект сохранён','ok',{timeout:3000});
}
async function loadProj(d){
 if(!MS.guard())return;
 if(!d||d.kind!=='marshrut'){MS.toast('Это не файл проекта «Маршрутного стола»','danger');return}
 try{
  if(d.rules)S.rules={...D.DEF_RULES,...d.rules};
  (d.warehouses||[]).forEach(w=>{if(!MS.wh(w.id))S.warehouses.push(w)});
  (d.workers||[]).forEach(w=>{if(!MS.wrk(w.id))S.workers.push(w)});
  (d.vehicles||[]).forEach(v=>{if(!MS.veh(v.id))S.vehicles.push({...v,route:[]})});
  const nj=(d.jobs||[]).filter(j=>!MS.job(j.id));S.jobs.push(...nj);
  const nz=[];
  (d.zones||[]).forEach(z=>{
   if(S.zones.find(x=>x.id===z.id))return;
   if(z.geojson&&z.geojson.type!=='Feature'){
    U.feats(z).forEach((f,i)=>{
     const props=f.properties||{},pn=U.polyName(props,`${z.name} · полигон ${i+1}`);
     nz.push({...z,id:uid(),geojson:f,fIndex:i,layerId:z.layerId||z.id,layerName:z.layerName||z.name,name:pn.name,props});
    });
   }else{
    const props=z.props||(U.feats(z)[0]||{}).properties||{},pn=U.polyName(props,z.name);
    nz.push({...z,props,name:pn.name||z.name});
   }
  });
  S.zones.push(...nz);
  C.areaCache.clear();C.recompute();MS.closeM();MS.geo.refresh();MS.render();MS.geo.fitAll();
  if(MS.db.cloud()){
   for(const w of S.warehouses)await MS.db.saveWh(w);
   for(const w of S.workers)await MS.db.saveWrk(w);
   for(const v of S.vehicles)await MS.db.saveVeh(v);
   await MS.db.insJobs(nj);await MS.db.insZones(nz);await MS.db.saveRules();
  }else MS.db.lSave();
  MS.db.log('data','Загружен проект',nj.length+' новых работ');
  MS.toast('Проект загружен','ok');
 }catch(e){MS.errT('Ошибка загрузки проекта',e);await MS.db.load();MS.render()}
}
function expTpl(){
 const r=[
  ['Тип','Номер документа','Клиент','Контактное лицо','Телефон','Адрес','Широта','Долгота','Количество мест','Количество паллет','Вес','Объёмный вес','Длина','Ширина','Высота','Окно с','Окно до','Товар'].join(';'),
  ['Накладная','НК-104601','ООО «Ромашка»','Иван Петров','+7 (916) 000-00-01','Москва, ул. Тверская, 1','55,757','37,615','4','0','60','110','60','40','45','09:00','14:00','Образцы'].join(';'),
  ['Накладная','НК-104602','ООО «Ромашка»','Иван Петров','+7 (916) 000-00-01','Москва, ул. Тверская, 1','55,757','37,615','2','1','180','240','120','80','90','09:00','14:00','Витрина'].join(';'),
  ['Заказ','ЗК-20901','Склад «Восток»','Приёмка','+7 (495) 000-00-02','Балашиха, ш. Энтузиастов, 5','','','24','3','480','620','120','100','150','08:00','13:00','Паллеты'].join(';')];
 dl('shablon-rabot.csv','\uFEFF'+r.join('\r\n'),'text/csv;charset=utf-8');
 MS.toast('Шаблон CSV скачан — две работы в одной точке для примера','ok',{timeout:4000});
}

/* ─────────── печать ─────────── */
const FALLBACK_CSS=`
.pp{page-break-after:always;padding:2mm 0;font-family:Arial,sans-serif;color:#14181F}
.pp:last-child{page-break-after:auto}
.pa{height:4px;border-radius:2px;margin-bottom:9px}
.pt{display:flex;justify-content:space-between;margin-bottom:7px}
.pb{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#5A6474;font-weight:800}
.pb b{display:block;font-size:13px;color:#14181F;margin-top:2px}
.pd{font-size:9.5px;color:#5A6474;text-align:right}
.pp h1{font-size:16px;margin:2px 0 7px}
.pwh{border:1px solid #0E7490;border-left:4px solid #0E7490;border-radius:8px;padding:6px 11px;margin-bottom:8px;font-size:9.5px}
.pwh b{font-size:11px}.pwh small{display:block;color:#5A6474;margin-top:2px}
.pm{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;border:1px solid #C9D2E0;border-radius:8px;padding:7px 11px;margin-bottom:8px;font-size:9.5px}
.pm div{display:flex;gap:6px}.pm span{color:#5A6474;min-width:92px}
.psc{border:1px solid #C9D2E0;border-radius:8px;padding:5px;margin-bottom:8px}
.psc figcaption{font-size:8px;color:#8A93A3;text-align:right}
.ptab{width:100%;border-collapse:collapse;font-size:8.6px}
.ptab th{background:#EEF2F7;border:1px solid #C9D2E0;padding:3px 4px;font-size:7.2px;text-transform:uppercase;color:#3A4354;text-align:left}
.ptab td{border:1px solid #C9D2E0;padding:3px 4px;vertical-align:top}
.ptab tr.dep td{background:#E6F4F8;font-weight:700}
.ptab tr.hv td{background:#FFF4EC}
.ptab tr.grp td{background:#F3F0FF}
.ptab .n{font-family:monospace;font-weight:600;white-space:nowrap}
.ptab tfoot td{background:#EEF2F7;font-weight:800}
.td2{color:#B26A00;font-weight:800}.tp2{color:#0E7490;font-weight:800}
.pwarn{color:#C22B45;font-weight:800;font-size:9px;margin:4px 0}
.pn{font-size:7.6px;color:#8A93A3;margin-bottom:10px}
.psg{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;margin-top:14px;font-size:9px;color:#3A4354}
.psg .line{border-bottom:1px solid #3A4354;height:20px;margin-bottom:3px}
.pf{margin-top:10px;font-size:7.5px;color:#8A93A3;display:flex;justify-content:space-between}`;
function printCSS(){
 let c='';
 for(const s of document.styleSheets){
  try{
   for(const r of s.cssRules)
    if(r.type===CSSRule.MEDIA_RULE&&r.conditionText==='print')
     for(const x of r.cssRules)c+=x.cssText+'\n';
  }catch(_){}
 }
 return c.trim()?c:FALLBACK_CSS;
}
function printModal(pre){
 const ws=S.vehicles.filter(v=>v.route.length);
 MS.openM('print',`<div class="mh"><span class="ptitle">Маршрутные листы</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <div class="mb">${S.vehicles.length?`
  <label class="opt"><input type="checkbox" id="pAll" data-change="pall" ${pre?'':'checked'}> Все машины с точками (${ws.length})</label>
  <div class="plist">${S.vehicles.map(v=>{
   const L=C.vLoad(v),dis=!v.route.length,w=C.depot(v);
   const pts=C.groups(v.route.map(MS.job).filter(j=>j&&MS.hasC(j))).length;
   return `<label class="pi2 ${dis?'dis':''}" style="--vc:${v.color}">
    <input type="checkbox" name="pv" value="${v.id}" ${pre?(v.id===pre?'checked':''):(dis?'':'checked')} ${dis?'disabled':''}><i></i>
    <b>${esc(v.name)} · ${esc(C.vDrv(v))}</b>
    <small>${dis?'нет точек':`${pts} тчк / ${v.route.length} раб · ${L.pallets} пал`}</small></label>`;
  }).join('')}</div>
  <label class="opt"><input type="checkbox" id="pSc" checked> Схема маршрута со складом</label>
  <label class="opt"><input type="checkbox" id="pGrp" checked> Объединять работы одной точки в общую строку</label>
  <p style="font-size:10.5px;color:var(--ink3);margin-top:9px">Каждый маршрут — отдельная страница А4: склад отправления, водитель, таблица точек с окнами и паллетами, итоги и подписи.</p>`
  :`<div class="empty">${ic('printer',38)}<b>Печатать пока нечего</b><p>Назначьте работы на машины.</p></div>`}</div>
 <div class="mf"><button class="btn btn-ghost" data-action="print-dl" ${ws.length?'':'disabled'}>${ic('download',14)} Скачать HTML</button>
  <button class="btn btn-primary" data-action="print-run" ${ws.length?'':'disabled'}>${ic('printer',14)} Печать</button></div>`,600);
}
const pSel=()=>$$('#modal input[name="pv"]:checked').map(i=>i.value);
function routeSVG(v,merged){
 const lg=C.legs(v),d=lg.d,st=lg.st,a=lg.a;
 if(!a.length)return '';
 const nodes=merged?C.groups(st):st.map(j=>({key:j.id,jobs:[j],lat:j.lat,lng:j.lng,n:1,type:j.type,mixed:false,heavy:C.heavy(j)}));
 const pts=(d?[d]:[]).concat(nodes);
 const W=660,H=220,Pd=32;
 let la=Infinity,lb=-Infinity,lo=Infinity,lob=-Infinity;
 pts.forEach(j=>{la=Math.min(la,j.lat);lb=Math.max(lb,j.lat);lo=Math.min(lo,j.lng);lob=Math.max(lob,j.lng)});
 const sLa=Math.max(lb-la,.005),sLo=Math.max(lob-lo,.005);
 const X=j=>pts.length===1?W/2:Pd+(j.lng-lo)/sLo*(W-2*Pd);
 const Y=j=>pts.length===1?H/2:H-Pd-(j.lat-la)/sLa*(H-2*Pd);
 const col=shade(v.color,.8);
 const path=pts.map((j,i)=>(i?'L':'M')+X(j).toFixed(1)+' '+Y(j).toFixed(1)).join(' ');
 let n='';
 if(d){const x=X(d),y=Y(d);
  n+=`<rect x="${x-11}" y="${y-11}" width="22" height="22" rx="5" fill="#E6F4F8" stroke="#0E7490" stroke-width="2.4"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="10" font-weight="800" fill="#0E7490">С</text><text x="${x}" y="${y-15}" text-anchor="middle" font-size="8" font-weight="800" fill="#0E7490">СКЛАД</text>`}
 n+=nodes.map((g,i)=>{
  const x=X(g),y=Y(g),fill=g.mixed?'#B49BD8':(g.type==='pickup'?'#86ADD8':'#E0904A');
  const ring=g.heavy?'#C22B45':'#fff';
  return `<circle cx="${x}" cy="${y}" r="10" fill="${fill}" stroke="${ring}" stroke-width="${g.heavy?3:1.6}"/><text x="${x}" y="${y+3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#12181F">${i+1}</text>${g.n>1?`<rect x="${x-24}" y="${y-17}" width="16" height="12" rx="6" fill="#14181F"/><text x="${x-16}" y="${y-8}" text-anchor="middle" font-size="8" font-weight="800" fill="#fff">${g.n}</text>`:''}`;
 }).join('');
 return `<figure class="psc"><svg viewBox="0 0 ${W} ${H}" width="100%"><path d="${path}" fill="none" stroke="${col}" stroke-width="2.4"/>${n}</svg><figcaption>Схема условная. С — склад, цвет точки — тип работы, число слева — количество работ в точке, красная обводка — тяжёлая.</figcaption></figure>`;
}
function sheets(ids,sc,merged){
 const date=dRu(),u=S.me;
 return ids.map((vid,idx)=>{
  const v=MS.veh(vid);if(!v)return '';
  const st=v.route.map(MS.job).filter(Boolean),L=C.vLoad(v),d=C.depot(v),m=C.met(v),ap=m.src!=='osrm',ov=C.over(v);
  const gs=merged?C.groups(st):st.map(j=>C.gStats({key:j.id,jobs:[j]}));
  const dr=d?`<tr class="dep"><td class="n">С</td><td><span class="n">СКЛАД</span></td><td>${esc(d.address)}</td>
   <td>${esc(d.contact||'—')}<br><span class="n">${esc(d.phone||'')}</span></td><td class="n">${esc(d.hours||'—')}</td>
   <td class="n">—</td><td class="n">—</td><td class="n">—</td><td>Начало маршрута</td><td></td></tr>`:'';
  const rows=gs.map((g,i)=>{
   const z=g.zone,zw=z&&z.warehouseId?MS.wh(z.warehouseId):null;
   const docs=g.docs.map(esc).join('<br>');
   const clients=g.clients.length?esc(g.clients.join(', ')):'—';
   const phones=g.phones.length?`<span class="n">${esc(g.phones.join(', '))}</span>`:'';
   const win=g.wFrom!=null?mt(g.wFrom)+'–'+mt(g.wTo):'—';
   const dm=g.jobs.map(j=>C.dims(j)).filter(Boolean).join(', ')||'—';
   const cargo=[...new Set(g.jobs.map(j=>j.cargo).filter(Boolean))].join(', ')||'—';
   const glyph=g.mixed?'⇅':D.TYPE[g.type].g;
   return `<tr class="${g.heavy?'hv':''} ${g.n>1?'grp':''}"><td class="n">${i+1}${g.n>1?`<br>(${g.n})`:''}</td>
    <td><span class="n">${docs}</span> <span class="${g.type==='pickup'?'tp2':'td2'}">${glyph}</span><br>${clients}</td>
    <td>${esc(g.address)}</td><td>${phones||'—'}</td>
    <td class="n">${win}</td>
    <td class="n">${fI(g.pieces)}/${fI(g.pallets)}</td><td class="n">${fI(g.weight)}/${fI(g.vw)}</td>
    <td class="n">${dm}</td>
    <td>${esc(cargo)}${z?`<br><i style="color:#5A6474">${esc(z.name)}${zw?' ← '+esc(zw.name):''}</i>`:'<br><i style="color:#C22B45">вне полигонов</i>'}</td><td></td></tr>`;
  }).join('');
  return `<div class="pp"><div class="pa" style="background:linear-gradient(90deg,${v.color},transparent)"></div>
   <div class="pt"><div class="pb">Транспортный отдел · Маршрутный стол<b>МАРШРУТНЫЙ ЛИСТ № ${idx+1}</b></div><div class="pd">${date}<br>${tRu()}</div></div>
   <h1>${esc(v.name)}</h1>
   ${d?`<div class="pwh"><b>Склад отправления: ${esc(d.name)}</b><small>${esc(d.address)} · ${esc(d.hours||'график не задан')}${MS.hasC(d)?' · '+d.lat.toFixed(5)+', '+d.lng.toFixed(5):''}</small></div>`
    :'<div class="pwarn">⚠ Склад отправления не задан — рейс начинается с первой точки.</div>'}
   <div class="pm">
    <div><span>Водитель:</span><b>${esc(C.vDrv(v))}</b></div><div><span>Телефон:</span><b class="n">${esc(C.vPh(v))}</b></div>
    <div><span>Госномер:</span><b class="n">${esc(v.plate)}</b></div><div><span>Кузов:</span><b>${D.VT[v.type]}</b></div>
    <div><span>Лимиты:</span><b>${v.capPieces||'∞'} мест · ${v.capPallets||'∞'} пал · ${v.capWeight||'∞'} кг</b></div><div><span>Точек / работ:</span><b>${gs.length} / ${st.length}</b></div>
    <div><span>Пробег/время:</span><b>${ap?'≈ ':''}${f1(m.km)} км · ${fD(m.min)}</b></div><div><span>Диспетчер:</span><b>${esc(u?u.name:'—')}</b></div></div>
   ${sc?routeSVG(v,merged):''}
   <table class="ptab"><thead><tr><th style="width:7mm">№</th><th style="width:27mm">Документы / клиенты</th><th style="width:33mm">Адрес</th><th style="width:21mm">Телефоны</th><th style="width:14mm">Окно</th><th style="width:10mm">М/П</th><th style="width:14mm">Вес/Об.</th><th style="width:15mm">Габариты</th><th>Товар / полигон</th><th style="width:11mm">Отметка</th></tr></thead>
   <tbody>${dr}${rows}</tbody>
   <tfoot><tr><td colspan="5">ИТОГО · ${gs.length} точек / ${st.length} работ</td><td class="n">${L.pieces}/${L.pallets}</td><td class="n">${fI(L.weight)}</td>
    <td class="n">${f1(L.volume)} м³</td><td colspan="2">Расч. вес: ${fI(L.charge)} кг</td></tr></tfoot></table>
   ${ov.length?`<div class="pwarn">⚠ Превышение лимита: ${ov.join(', ')}. Требуется согласование диспетчера.</div>`:''}
   <div class="pn">Расчётный вес = max(вес, объёмный). Пробег включает подачу от склада${C.R().returnWh?' и возврат':''}. Время на точку: ${C.R().serviceMin} мин. Число в скобках — количество работ в одной точке.</div>
   <div class="psg"><div><div class="line"></div>Диспетчер (подпись / ФИО)</div><div><div class="line"></div>Маршрут принял: ${esc(C.vDrv(v))}</div><div><div class="line"></div>Рейс сдал / отметка</div></div>
   <div class="pf"><span>Маршрутный стол${MS.db.cloud()?' · Supabase':' · локально'}</span><span>${date} · лист ${idx+1} из ${ids.length}</span></div></div>`;
 }).join('');
}
function runPrint(){
 const ids=pSel();
 if(!ids.length){MS.toast('Выберите хотя бы одну машину с точками','warn');return}
 const sc=$('#pSc'),gr=$('#pGrp');
 $('#print').innerHTML=sheets(ids,!sc||sc.checked,!gr||gr.checked);
 MS.db.log('plan','Печать маршрутных листов: '+ids.length);
 MS.closeM();
 setTimeout(()=>{try{window.print()}catch(_){MS.toast('Печать заблокирована — используйте «Скачать HTML»','warn',{timeout:6000})}},140);
}
function dlPrint(){
 const ids=pSel();
 if(!ids.length){MS.toast('Выберите хотя бы одну машину с точками','warn');return}
 const sc=$('#pSc'),gr=$('#pGrp');
 const html=`<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Маршрутные листы · ${dRu()}</title>
<style>body{margin:0;background:#fff;font-family:Arial,sans-serif}#print{max-width:190mm;margin:0 auto;padding:8mm}${printCSS()}
@media screen{.pp{border-bottom:2px dashed #C9D2E0;margin-bottom:8mm;padding-bottom:8mm}}</style></head>
<body><div id="print">${sheets(ids,!sc||sc.checked,!gr||gr.checked)}</div><script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>`;
 dl(`marshrutnye-listy-${iso()}.html`,html,'text/html;charset=utf-8');
 MS.toast('Листы скачаны — откройте файл, печать запустится сама','ok',{timeout:5000});
}

/* ─────────── drag & drop ─────────── */
function initDnd(){
 let drag=null,drop=null;
 const clr=()=>{
  $$('.stop.db').forEach(e=>e.classList.remove('db'));
  $$('.vr.de').forEach(e=>e.classList.remove('de'));
  $$('.veh.dtgt').forEach(e=>e.classList.remove('dtgt'));
  const j=$('#jobs');if(j)j.classList.remove('dun');
 };
 document.addEventListener('dragstart',e=>{
  if(!MS.edit())return;
  const j=e.target.closest&&e.target.closest('.job');
  const s=e.target.closest&&e.target.closest('.stop:not(.dep):not(.nowh)');
  if(j){
   const ids=(j.dataset.ids||j.dataset.id||'').split(',').filter(Boolean);
   const first=ids[0];
   drag={ids:S.sel.has(first)&&S.sel.size>1?[...S.sel]:ids,from:'pool'};
   j.classList.add('dsrc');
  }
  else if(s){drag={ids:[s.dataset.job],from:s.dataset.veh};s.classList.add('dsrc')}
  else return;
  e.dataTransfer.effectAllowed='move';
  try{e.dataTransfer.setData('text/plain','ms-drag')}catch(_){}
 });
 document.addEventListener('dragend',()=>{drag=null;drop=null;clr();$$('.dsrc').forEach(e=>e.classList.remove('dsrc'))});
 document.addEventListener('dragover',e=>{
  if(!drag)return;
  clr();drop=null;
  const ve=e.target.closest&&e.target.closest('.veh');
  const pe=e.target.closest&&e.target.closest('#jobs');
  if(ve){
   e.preventDefault();e.dataTransfer.dropEffect='move';ve.classList.add('dtgt');
   const v=MS.veh(ve.dataset.id);if(!v)return;
   const ol=ve.querySelector('.vr');let idx=v.route.length;
   if(ol&&v.expanded){
    const li=[...ol.querySelectorAll('.stop:not(.dep):not(.nowh)')];
    const i=li.findIndex(l=>e.clientY<l.getBoundingClientRect().top+l.offsetHeight/2);
    idx=i<0?li.length:i;
    if(i<0)ol.classList.add('de');else li[i].classList.add('db');
   }
   drop={vid:v.id,idx};
  }else if(pe&&drag.from!=='pool'){
   e.preventDefault();e.dataTransfer.dropEffect='move';pe.classList.add('dun');drop={un:true};
  }
 });
 document.addEventListener('drop',async e=>{
  if(!drag)return;
  e.preventDefault();
  const p=drag,t=drop;drag=null;drop=null;clr();
  $$('.dsrc').forEach(x=>x.classList.remove('dsrc'));
  if(!t)return;
  if(t.un){C.unassign(p.ids);return}
  const v=MS.veh(t.vid);if(!v)return;
  if(p.from===t.vid){
   const rb=v.route.slice(0,t.idx).filter(i=>p.ids.includes(i)).length;
   const rest=v.route.filter(i=>!p.ids.includes(i));
   const at=cl(t.idx-rb,0,rest.length);
   const next=[...rest.slice(0,at),...p.ids,...rest.slice(at)];
   if(next.join('|')===v.route.join('|'))return;
   const bf=MS.snap(['jobs'],{jobs:v.route});
   v.route=next;v.route.forEach((x,i)=>{const j=MS.job(x);if(j)j.routeOrder=i+1});
   MS.render();
   try{await MS.db.reorder(v.id,v.route);MS.pushU('порядок точек',bf)}
   catch(er){MS.errT('Ошибка',er);await MS.db.load();MS.render()}
  }else C.assign(p.ids,t.vid,t.idx);
 });
 const p=$('#jobs');let d=0;
 p.addEventListener('dragenter',e=>{if([...e.dataTransfer.types].includes('Files')){d++;p.classList.add('dfile');e.preventDefault()}});
 p.addEventListener('dragleave',()=>{d=Math.max(0,d-1);if(!d)p.classList.remove('dfile')});
 p.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files'))e.preventDefault()});
 p.addEventListener('drop',e=>{
  d=0;p.classList.remove('dfile');
  if(e.dataTransfer.files&&e.dataTransfer.files.length){e.preventDefault();importFile(e.dataTransfer.files[0])}
 });
 document.addEventListener('dblclick',e=>{
  const r=e.target.closest&&e.target.closest('.job');
  if(!r||e.target.closest('input,button'))return;
  if(r.dataset.key)openGroup(r.dataset.key);else openDrawer(r.dataset.id);
 });
}

/* ─────────── действия ─────────── */
MS.act('row-sel',(el,e)=>{
 if(e.target.closest('input,button'))return;
 const ids=(el.dataset.ids||el.dataset.id||'').split(',').filter(Boolean);
 if(ids.length>1)toggleMany(ids);else toggle(ids[0]);
});
MS.act('open-job',el=>openDrawer(el.dataset.id));
MS.act('open-group',el=>{MS.geo.closePopups();openGroup(el.dataset.key)});
MS.act('add-job',()=>{if(MS.guard())openDrawer(null)});
MS.act('drawer-close',closeDrawer);
MS.act('job-save',saveDrawer);
MS.act('job-delete',el=>C.delJobs([el.dataset.id]));
MS.act('job-show',el=>{
 const j=MS.job(el.dataset.id);
 if(!j||!MS.hasC(j)||!MS.geo.ready())return;
 if(innerWidth<=1120)closeDrawer();
 const p=0.004;
 MS.geo.fitFeatures([{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[
  [j.lng-p,j.lat-p],[j.lng+p,j.lat-p],[j.lng+p,j.lat+p],[j.lng-p,j.lat+p],[j.lng-p,j.lat-p]]]}}]);
});
MS.act('grp-show',el=>{
 const js=C.atPoint(el.dataset.key).filter(MS.hasC);
 if(!js.length||!MS.geo.ready())return;
 if(innerWidth<=1120)closeDrawer();
 const j=js[0],p=0.004;
 MS.geo.fitFeatures([{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[
  [j.lng-p,j.lat-p],[j.lng+p,j.lat-p],[j.lng+p,j.lat+p],[j.lng-p,j.lat+p],[j.lng-p,j.lat-p]]]}}]);
});
MS.act('grp-select',el=>{
 const ids=C.atPoint(el.dataset.key).map(j=>j.id);
 setSel(ids,true);MS.toast(`Выделено работ в точке: ${ids.length}`,'info',{timeout:2400});
});
MS.act('grp-assign',el=>{
 if(!MS.guard())return;
 const s=$('#gsVeh');
 if(!s||!s.value){MS.toast('Выберите машину','warn',{timeout:2600});if(s)s.focus();return}
 const ids=C.atPoint(el.dataset.key).map(j=>j.id);
 closeDrawer();C.assign(ids,s.value);
});
MS.act('grp-unassign',el=>{
 const ids=C.atPoint(el.dataset.key).map(j=>j.id);
 closeDrawer();C.unassign(ids);
});
MS.act('grp-ungroup',()=>{
 S.set.group=false;closeDrawer();MS.geo.buildTB();MS.geo.refresh();MS.render();MS.db.saveSet();
 MS.toast('Группировка выключена — работы показаны по отдельности','info',{timeout:3500});
});
MS.act('grp-toggle',()=>{
 S.set.group=!C.groupOn();
 if(drKey)closeDrawer();
 MS.geo.buildTB();MS.geo.refresh();MS.render();MS.db.saveSet();
 MS.toast(C.groupOn()?`Работы в одной точке объединены<small>${C.multiCount()} таких точек</small>`:'Группировка выключена — каждая работа отдельно','info',{timeout:3000});
});
MS.act('job-pick',()=>{if(MS.geo.ready()&&MS.guard()&&!drNew)MS.geo.startPick('job',drId);else if(!MS.geo.ready())MS.toast('Карта недоступна','warn')});
MS.act('job-geo',el=>{const j=MS.job(el.dataset.id);if(j)MS.geo.geocode([j])});
MS.act('type-seg',el=>{
 if(!MS.edit())return;
 const t=el.dataset.t;
 $$('#drawer .seg button').forEach(b=>{b.className=''});
 el.className=t==='delivery'?'od':'op';
 if(drNew){
  const di=$('#drawer [data-df="doc"]');
  if(di&&/^(НК|ЗК)-\d+$/.test(di.value))di.value=sugDoc(t);
  return;
 }
 if(!drId)return;
 const j=MS.job(drId);
 if(j&&j.type!==t){
  if(!drU){MS.pushU('правка карточки',MS.snap(['jobs'],{jobs:[j.id]}));drU=true}
  j.type=t;MS.render();
  MS.db.saveJobs([j]).catch(e=>MS.errT('Не сохранено',e));
 }
});
MS.act('sel-clear',()=>{S.sel.clear();renderSel();MS.geo.sync()});
MS.act('bulk-assign',el=>{
 if(!MS.guard())return;
 const s=$(el.dataset.src==='m'?'#asgM':'#asgP');
 if(!s.value){MS.toast('Выберите машину в списке рядом с кнопкой','warn',{timeout:2800});s.focus();return}
 C.assign([...S.sel],s.value);
});
MS.act('bulk-unassign',()=>C.unassign([...S.sel]));
MS.act('bulk-delete',()=>C.delJobs([...S.sel]));
MS.act('sort-dir',()=>{S.f.dir*=-1;renderFilters();renderList();renderSel()});
MS.act('search-clear',()=>{S.f.q='';renderFilters();renderList();renderSel();$('#q').focus()});
MS.act('filters-reset',()=>{
 S.f={q:'',type:'all',status:'all',vehicle:'all',sort:'doc',dir:1,twFrom:0,twTo:1439,twNone:true,twOn:false};
 S.set.heavy='all';MS.render();MS.db.saveSet();
});
MS.act('heavy-mode',el=>{S.set.heavy=el.dataset.m;renderStats();renderList();renderSel();MS.geo.refresh();MS.db.saveSet()});
MS.act('prob-toggle',()=>{
 S.f.status=S.f.status==='problem'?'all':'problem';
 renderFilters();renderStats();renderList();renderSel();
 MS.toast(S.f.status==='problem'?`Проблемные точки: <b class="mono">${visJobs().length}</b><small>вне полигонов и без координат</small>`:'Показаны все работы','info',{timeout:3200});
});
MS.act('time-apply',()=>{
 S.f.twFrom=tm($('#twFrom').value)??0;
 S.f.twTo=tm($('#twTo').value)??1439;
 S.f.twNone=$('#twNone').checked;
 S.f.twOn=S.f.twFrom>0||S.f.twTo<1439;
 renderList();renderSel();
 MS.toast(S.f.twOn?`Окно ${mt(S.f.twFrom)}–${mt(S.f.twTo)}`:'Фильтр окна сброшен','info',{timeout:2400});
});
MS.act('time-reset',()=>{S.f.twFrom=0;S.f.twTo=1439;S.f.twNone=true;S.f.twOn=false;renderFilters();renderList();renderSel()});
MS.act('view-save-open',()=>{$('#vpop').classList.add('open');$('#vname').value='';setTimeout(()=>$('#vname').focus(),50)});
MS.act('view-save-confirm',async()=>{
 const n=$('#vname').value.trim();
 if(!n){MS.toast('Введите название вида','warn');return}
 const v={id:uid(),name:n,f:{...S.f}};
 S.views.push(v);if(S.views.length>10)S.views.shift();
 $('#vpop').classList.remove('open');renderViews();
 try{await MS.db.saveView(v);MS.toast(`Вид «${esc(n)}» сохранён`,'ok',{timeout:2400})}catch(e){MS.errT('Ошибка',e)}
});
MS.act('view-apply',el=>{
 const v=S.views.find(x=>x.id===el.dataset.id);
 if(v){S.f={...v.f};renderFilters();renderStats();renderList();renderSel();renderViews()}
});
MS.act('view-del',async el=>{
 S.views=S.views.filter(x=>x.id!==el.dataset.id);renderViews();
 try{await MS.db.delView(el.dataset.id)}catch(_){}
});
MS.act('open-import',()=>impModal());
MS.act('file-pick',()=>$('#fJobs').click());
MS.act('imp-back',()=>impModal());
MS.act('imp-ok',impOK);
MS.act('exp-tpl',expTpl);
MS.act('exp-csv',()=>{MS.pop('mpop',false);expCSV()});
MS.act('exp-json',()=>{MS.pop('mpop',false);expJSON()});
MS.act('load-proj',()=>{MS.pop('mpop',false);if(MS.guard())$('#fProj').click()});
MS.act('autoplan',()=>C.autoPlan());
MS.act('open-print',()=>printModal());
MS.act('print-run',runPrint);
MS.act('print-dl',dlPrint);
MS.act('panel-jobs',()=>{document.body.classList.toggle('jo2');document.body.classList.remove('fo')});
MS.act('panel-fleet',()=>{document.body.classList.toggle('fo');document.body.classList.remove('jo2')});
MS.act('zone-sel',el=>{
 const z=S.zones.find(x=>x.id===el.dataset.id);if(!z)return;
 MS.geo.closePopups();setSel(C.jZone(z).map(j=>j.id));
 MS.toast(`Выделено работ полигона: ${S.sel.size}`,'info',{timeout:2400});
 if(S.ui.tab==='rules')MS.go('plan');
});
MS.act('zone-assign',el=>C.zoneAssign(el.dataset.id));
MS.act('stop-up',el=>C.moveStop(el.dataset.veh,el.dataset.job,-1));
MS.act('stop-down',el=>C.moveStop(el.dataset.veh,el.dataset.job,1));
MS.act('stop-remove',el=>C.unassign([el.dataset.job]));
MS.act('veh-opt',el=>C.optimize(el.dataset.id));
MS.act('veh-print',el=>printModal(el.dataset.id));
MS.act('veh-plan',el=>{MS.go('plan');setTimeout(()=>MS.geo.fitVeh(el.dataset.id),170)});

MS.onChange('sel-check',el=>{
 const ids=(el.dataset.ids||'').split(',').filter(Boolean);
 if(ids.length>1)toggleMany(ids,el.checked);else toggle(ids[0],el.checked);
});
MS.onChange('sel-all',el=>{
 const v=visJobs().map(j=>j.id);
 if(el.checked)setSel(v,true);
 else{v.forEach(i=>S.sel.delete(i));renderSel();MS.geo.sync()}
});
MS.onChange('pall',el=>$$('#modal input[name="pv"]:not(:disabled)').forEach(c=>{c.checked=el.checked}));
MS.onChange('df',drawerField);
MS.onInput('q',deb(()=>{
 S.f.q=$('#q').value;
 $('#sclear').style.display=S.f.q?'block':'none';
 renderList();renderSel();renderViews();
},130));

/* фильтр «точки с несколькими работами» */
const baseVis=visJobs;
function visJobsWrapped(){
 const arr=baseVis();
 if(S.f.status!=='multi')return arr;
 const keys=new Set(C.groups(arr.filter(MS.hasC)).filter(g=>g.n>1).map(g=>g.key));
 return arr.filter(j=>keys.has(C.gkey(j)));
}
MS.registerTab({id:'plan',title:'Планирование',icon:'map',mount,render});
MS.tabs.plan={render,renderList,renderSel,toggle,toggleMany,toggleGroup,setSel,openDrawer,openGroup,closeDrawer,closeIfAffected,
 drawerId:()=>drId,drawerKey:()=>drKey,importFile,printModal,expCSV,expJSON,expTpl,loadProj,
 visJobs:()=>S.f.status==='multi'?visJobsWrapped():visJobs()};
})();
