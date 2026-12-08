/* Вкладка «Машины»: справочник, карточка, склад отправления, лимиты */
(function(){
const {S,U,D}=MS,{esc,num,fI,f1,fD,uid}=U,C=MS.calc,ic=MS.ic;
const whOpts=(sel,e)=>`<option value="">${e}</option>`+S.warehouses.map(w=>`<option value="${w.id}" ${sel===w.id?'selected':''}>${esc(w.name)}${w.status==='closed'?' (закрыт)':''}</option>`).join('');
function mount(sec){sec.innerHTML=`
 <div class="thead"><span class="tt">Машины <span class="cpill" id="vtN">0</span></span><div class="tstats" id="vtS"></div>
  <div class="ttools"><div class="swrap">${ic('search',15)}<input type="search" data-tq="veh" placeholder="Поиск: название, номер, водитель…"></div>
   <select data-tf="veh.type"><option value="all">Все типы</option>${Object.entries(D.VT).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select>
   <select data-tf="veh.status"><option value="all">Все статусы</option>${Object.entries(D.VST).map(([k,s])=>`<option value="${k}">${s.l}</option>`).join('')}</select>
   <select data-tf="veh.wh" id="vtWh"><option value="all">Все склады</option><option value="none">Без склада</option></select>
   <select data-tf="veh.sort"><option value="name">По названию</option><option value="load">По загрузке</option><option value="stops">По точкам</option><option value="cap">По вместимости</option></select>
   <button class="btn btn-primary btn-sm" data-action="veh-new" data-edit>+ Машина</button>
   <button class="btn btn-sm btn-ghost" data-action="copy-link" data-tab="vehicles">Ссылка</button></div></div>
 <div class="tscroll"><div class="grid" id="vgrid"></div></div>`}
function render(){const f=S.ui.veh,q=f.q.trim().toLowerCase();U.$('#vtN').textContent=S.vehicles.length;
 const ws=U.$('#vtWh'),c=ws.value;ws.innerHTML='<option value="all">Все склады</option><option value="none">Без склада</option>'+S.warehouses.map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('');ws.value=c||'all';
 const nw=S.vehicles.filter(v=>!C.depot(v)).length;
 U.$('#vtS').innerHTML=`<span class="stat d">${ic('check',13)} В строю <b>${S.vehicles.filter(v=>v.status==='active').length}</b></span>
  <span class="stat p">${ic('pallet',13)} Паллетомест <b>${S.vehicles.reduce((s,v)=>s+num(v.capPallets),0)}</b></span>
  <span class="stat w">${ic('home',13)} Со складом <b>${S.vehicles.length-nw}/${S.vehicles.length}</b></span>
  ${nw?`<span class="stat f">${ic('alert',13)} Без склада <b>${nw}</b></span>`:''}`;
 let a=S.vehicles.filter(v=>(f.type==='all'||v.type===f.type)&&(f.status==='all'||v.status===f.status)&&
  (f.wh==='all'||(f.wh==='none'?!v.warehouseId:v.warehouseId===f.wh))&&(!q||`${v.name} ${v.plate} ${C.vDrv(v)}`.toLowerCase().includes(q)));
 a.sort({name:(x,y)=>x.name.localeCompare(y.name,'ru'),load:(x,y)=>C.vLoad(y).charge/(y.capWeight||1)-C.vLoad(x).charge/(x.capWeight||1),
  stops:(x,y)=>y.route.length-x.route.length,cap:(x,y)=>(y.capPallets*1000+y.capWeight)-(x.capPallets*1000+x.capWeight)}[f.sort]);
 const g=U.$('#vgrid');
 if(!a.length){g.innerHTML=`<div class="empty" style="grid-column:1/-1">${ic('truck',40)}<b>Машин не найдено</b>${MS.edit()?`<button class="btn btn-primary btn-sm" data-action="veh-new">${ic('plus',13)} Машина</button>`:''}</div>`;return}
 g.innerHTML=a.map(v=>{const L=C.vLoad(v),w=C.vW(v),d=C.depot(v),st=v.route.map(MS.job).filter(Boolean).slice(0,3),m=C.met(v);
 return `<article class="card" style="--vc:${v.color}"><div class="ch"><span class="avatar lg" style="--ac:${v.color}">${ic(v.type==='courier'?'box':'truck',20)}</span>
  <div class="ct"><b>${esc(v.name)}</b><small>${esc(v.plate)} · ${D.VT[v.type]}</small>
   <div class="cb"><span class="pill ${D.VST[v.status].c}">${D.VST[v.status].l}</span><span class="pill info">${v.route.length} точек</span>
   ${d?`<span class="pill cyan">${ic('home',11)} ${esc(d.name.split('·')[0].trim())}</span>`:'<span class="pill warn">без склада</span>'}
   ${C.over(v).length?'<span class="pill danger">лимит</span>':''}</div></div></div>
  <div class="cr">${ic('user',14)} ${w?esc(w.name)+' <span class="pill">'+D.POS[w.position].l+'</span>':'<span style="color:var(--warn)">Водитель не закреплён</span>'}</div>
  <div class="cr">${ic('home',14)} ${d?esc(d.name):'<span style="color:var(--warn)">Склад не задан</span>'}</div>
  <div class="caps2">${C.capRow('Места',L.pieces,v.capPieces,'',v.capPieces>0&&L.pieces>v.capPieces).replace('class="lr','class="cap')}
   ${C.capRow('Паллеты',L.pallets,v.capPallets,'',v.capPallets>0&&L.pallets>v.capPallets).replace('class="lr','class="cap')}
   ${C.capRow('Вес расч.',L.charge,v.capWeight,' кг',v.capWeight>0&&L.charge>v.capWeight).replace('class="lr','class="cap')}
   ${v.capVolume>0?C.capRow('Объём',L.volume,v.capVolume,' м³',L.volume>v.capVolume).replace('class="lr','class="cap'):''}</div>
  ${st.length?`<div class="cstops">${st.map((j,i)=>`<span><i>${i+1}</i>${esc(j.address)}</span>`).join('')}${v.route.length>3?`<span style="color:var(--ink4)">…ещё ${v.route.length-3}</span>`:''}</div>`:'<div class="cstops" style="color:var(--ink4)">Рейс не сформирован</div>'}
  <div class="cr mono" style="font-size:10.5px">${ic('route',13)} ${m.src!=='osrm'?'≈ ':''}${f1(m.km)} км · ${fD(m.min)}</div>
  <div class="cf"><button class="btn btn-sm" data-action="veh-plan" data-id="${v.id}">${ic('map',13)} В план</button>
   <button class="btn btn-sm" data-action="veh-edit" data-id="${v.id}" data-edit>${ic('pen',13)} Изменить</button>
   <button class="btn btn-sm btn-danger" data-action="veh-delete" data-id="${v.id}" data-edit>${ic('trash',13)}</button></div></article>`}).join('')}
function modal(id){if(!MS.guard())return;
 const v=id?MS.veh(id):{name:'',type:'van',workerId:'',warehouseId:'',plate:'',capPieces:80,capPallets:4,capWeight:1000,capVolume:12,color:D.PAL[S.vehicles.length%8],status:'active',note:''};
 if(id&&!v)return;const ws=S.workers.filter(w=>w.status!=='fired');
 MS.openM('veh',`<div class="mh"><span class="ptitle">${id?'Машина':'Новая машина'}</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <form id="vehForm" data-id="${id||''}"><div class="mb" style="display:flex;flex-direction:column;gap:11px">
  <div class="g2"><div class="fg"><label>Название *</label><input name="name" required value="${esc(v.name)}"></div>
   <div class="fg"><label>Кузов</label><select name="type">${Object.entries(D.VT).map(([k,l])=>`<option value="${k}" ${v.type===k?'selected':''}>${l}</option>`).join('')}</select></div></div>
  <div class="g2"><div class="fg"><label>Водитель</label><select name="workerId"><option value="">— не закреплён —</option>${ws.map(w=>`<option value="${w.id}" ${v.workerId===w.id?'selected':''}>${esc(w.name)} · ${D.POS[w.position].l}</option>`).join('')}</select></div>
   <div class="fg"><label>Склад отправления</label><select name="warehouseId" ${S.cap.vehWh?'':'disabled'}>${whOpts(v.warehouseId,'— не задан —')}</select></div></div>
  <div class="g2"><div class="fg"><label>Госномер</label><input name="plate" value="${esc(v.plate)}"></div>
   <div class="fg"><label>Статус</label><select name="status">${Object.entries(D.VST).map(([k,s])=>`<option value="${k}" ${v.status===k?'selected':''}>${s.l}</option>`).join('')}</select></div></div>
  <div class="g4"><div class="fg"><label>Мест</label><input type="number" name="capPieces" min="0" value="${num(v.capPieces)}"></div>
   <div class="fg"><label>Паллет</label><input type="number" name="capPallets" min="0" value="${num(v.capPallets)}"></div>
   <div class="fg"><label>Вес, кг</label><input type="number" name="capWeight" min="0" step="10" value="${num(v.capWeight)}"></div>
   <div class="fg"><label>Объём, м³</label><input type="number" name="capVolume" min="0" step="0.5" value="${num(v.capVolume)}" ${S.cap.vol?'':'disabled'}></div></div>
  <div class="fg"><label>Цвет</label>${MS.sws(v.color)}</div>
  <div class="fg"><label>Примечание</label><textarea name="note">${esc(v.note||'')}</textarea></div>
  <div class="hint2">${ic('info',14)}<span>0 — без ограничения. Вес расчётный: max(вес, объёмный). Рейс начинается со склада отправления.</span></div></div>
  <div class="mf"><button type="button" class="btn btn-ghost" data-action="modal-close">Отмена</button><button class="btn btn-primary">${ic('check',14)} Сохранить</button></div></form>`,590)}
async function del(id){if(!MS.guard())return;const v=MS.veh(id);if(!v)return;
 const js=[...v.route],bf=MS.snap(['vehicles','jobs'],{vehicles:[id],jobs:js});
 js.forEach(x=>{const j=MS.job(x);if(j){j.vehicleId=null;j.routeOrder=null}});
 S.zones.forEach(z=>{if(z.vehicleId===id)z.vehicleId=null});S.vehicles=S.vehicles.filter(x=>x.id!==id);C.recompute();MS.render();
 try{await MS.db.delVeh(id);MS.pushU('удаление машины',bf);MS.db.log('fleet','Удалена машина '+v.name);
  MS.toast(`«${esc(v.name)}» удалена`,'danger',{action:{label:'Отменить',fn:MS.undo}})}catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}}
MS.onSubmit('vehForm',async(form,fd)=>{if(!MS.guard())return;const vid=form.dataset.id;
 const d={name:String(fd.get('name')).trim(),type:fd.get('type'),workerId:fd.get('workerId')||null,plate:String(fd.get('plate')).trim()||'—',
  status:fd.get('status'),capPieces:num(fd.get('capPieces')),capPallets:num(fd.get('capPallets')),capWeight:num(fd.get('capWeight')),
  capVolume:num(fd.get('capVolume')),color:fd.get('color')||D.PAL[0],note:String(fd.get('note')||'')};
 if(S.cap.vehWh)d.warehouseId=fd.get('warehouseId')||null;
 if(!d.name){MS.toast('Укажите название','warn');return}
 try{if(vid){const v=MS.veh(vid),bf=MS.snap(['vehicles'],{vehicles:[vid]});Object.assign(v,d);await MS.db.saveVeh(v);
   MS.pushU('правка машины',bf);MS.db.log('fleet','Изменена машина '+v.name)}
  else{const v={id:uid(),...d,warehouseId:d.warehouseId||null,showRoute:true,expanded:true,route:[]};S.vehicles.push(v);
   await MS.db.saveVeh(v);MS.pushU('новая машина',{},{vehicles:[v.id]});MS.db.log('fleet','Добавлена машина '+v.name)}
  MS.geo.invalidate();MS.closeM();MS.render();MS.toast('Сохранено','ok')}catch(e){MS.errT('Ошибка',e)}});
MS.act('veh-new',()=>modal());
MS.act('veh-edit',el=>modal(el.dataset.id));
MS.act('veh-delete',el=>del(el.dataset.id));
MS.act('veh-expand',el=>{const v=MS.veh(el.dataset.id);if(v){v.expanded=!v.expanded;MS.render();MS.db.saveVeh(v).catch(()=>{})}});
MS.act('veh-eye',el=>{const v=MS.veh(el.dataset.id);if(v){v.showRoute=!v.showRoute;MS.render();MS.db.saveVeh(v).catch(()=>{})}});
MS.onInput('tq-veh',()=>{});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.tq;if(k==='veh'){S.ui.veh.q=e.target.value;debRender()}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.tf;if(k&&k.startsWith('veh.')){S.ui.veh[k.split('.')[1]]=e.target.value;render()}});
const debRender=U.deb(render,140);
MS.registerTab({id:'vehicles',title:'Машины',icon:'truck',mount,render});
MS.tabs.vehicles={render,modal};
})();
