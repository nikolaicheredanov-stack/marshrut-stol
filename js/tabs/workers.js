/* Вкладка «Работники»: справочник, карточка, смены */
(function(){
const {S,U,D}=MS,{esc,fI,f1,uid}=U,C=MS.calc,ic=MS.ic;
function mount(sec){sec.innerHTML=`
 <div class="thead"><span class="tt">Работники <span class="cpill" id="wtN">0</span></span><div class="tstats" id="wtS"></div>
  <div class="ttools"><div class="swrap">${ic('search',15)}<input type="search" data-tq="wrk" placeholder="Поиск: ФИО, телефон, табельный…"></div>
   <select data-tf="wrk.pos"><option value="all">Все должности</option>${Object.entries(D.POS).map(([k,p])=>`<option value="${k}">${p.l}</option>`).join('')}</select>
   <select data-tf="wrk.status"><option value="all">Все статусы</option>${Object.entries(D.WST).map(([k,s])=>`<option value="${k}">${s.l}</option>`).join('')}</select>
   <select data-tf="wrk.sort"><option value="name">По ФИО</option><option value="pos">По должности</option><option value="stops">По точкам</option><option value="hours">По часам</option></select>
   <button class="btn btn-primary btn-sm" data-action="wrk-new" data-edit>+ Работник</button>
   <button class="btn btn-sm btn-ghost" data-action="copy-link" data-tab="workers">Ссылка</button></div></div>
 <div class="tscroll"><div class="grid" id="wgrid"></div></div>`}
function render(){const f=S.ui.wrk,q=f.q.trim().toLowerCase();U.$('#wtN').textContent=S.workers.length;
 U.$('#wtS').innerHTML=`<span class="stat">${ic('truck',13)} Водители <b>${S.workers.filter(w=>w.position==='driver').length}</b></span>
  <span class="stat">${ic('box',13)} Курьеры <b>${S.workers.filter(w=>w.position==='courier').length}</b></span>
  <span class="stat d">${ic('check',13)} Работают <b>${S.workers.filter(w=>w.status==='active').length}</b></span>
  <span class="stat k">${ic('clock',13)} Часов/нед <b>${fI(S.workers.reduce((s,w)=>s+C.hours(w),0))}</b></span>`;
 let a=S.workers.filter(w=>(f.pos==='all'||w.position===f.pos)&&(f.status==='all'||w.status===f.status)&&
  (!q||`${w.name} ${w.phone} ${w.tabNo}`.toLowerCase().includes(q)));
 a.sort({name:(x,y)=>x.name.localeCompare(y.name,'ru'),pos:(x,y)=>x.position.localeCompare(y.position),
  stops:(x,y)=>C.wStops(y)-C.wStops(x),hours:(x,y)=>C.hours(y)-C.hours(x)}[f.sort]);
 const g=U.$('#wgrid');
 if(!a.length){g.innerHTML=`<div class="empty" style="grid-column:1/-1">${ic('users',40)}<b>Работников не найдено</b>${MS.edit()?`<button class="btn btn-primary btn-sm" data-action="wrk-new">${ic('plus',13)} Работник</button>`:''}</div>`;return}
 g.innerHTML=a.map(w=>{const vs=S.vehicles.filter(v=>v.workerId===w.id),st=C.wStops(w),h=C.hours(w);
 return `<article class="card" style="--vc:${w.color}"><div class="ch"><span class="avatar lg" style="--ac:${w.color}">${esc(U.ini(w.name))}</span>
  <div class="ct"><b>${esc(w.name)}</b><small>${esc(w.tabNo||'—')} · ${w.employment==='contract'?'Подряд':'Штат'}</small>
  <div class="cb"><span class="pill info">${ic(D.POS[w.position].i,11)} ${D.POS[w.position].l}</span>
   <span class="pill ${D.WST[w.status].c}">${D.WST[w.status].l}</span>${st?`<span class="pill violet">${st} точек</span>`:''}</div></div></div>
  <div class="cr">${ic('phone',14)} <a href="tel:${esc(w.phone.replace(/[^+\d]/g,''))}">${esc(w.phone||'—')}</a></div>
  <div class="cr">${ic('calendar',14)} ${h?f1(h)+' ч/нед · '+D.DAYS.filter((_,i)=>C.worksOn(w,i)).join(', '):'Смены не заданы'}</div>
  <div class="chips">${vs.length?vs.map(v=>`<span class="mchip" style="--vc:${v.color}"><i></i>${esc(v.name)}</span>`).join(''):'<span style="font:500 10.5px var(--body);color:var(--ink4)">Транспорт не закреплён</span>'}</div>
  ${w.note?`<div class="cr" style="font-size:10.5px;color:var(--ink3)">${ic('info',13)} ${esc(w.note)}</div>`:''}
  <div class="cf"><button class="btn btn-sm" data-action="wrk-edit" data-id="${w.id}" data-edit>${ic('pen',13)} Изменить</button>
   <button class="btn btn-sm" data-action="wrk-sched">${ic('calendar',13)} График</button>
   <button class="btn btn-sm btn-danger" data-action="wrk-delete" data-id="${w.id}" data-edit>${ic('trash',13)}</button></div></article>`}).join('')}
function modal(id){if(!MS.guard())return;
 const w=id?MS.wrk(id):{name:'',position:'driver',phone:'',tabNo:'',employment:'staff',status:'active',color:D.PAL[S.workers.length%8],note:'',shifts:{}};
 if(id&&!w)return;
 MS.openM('wrk',`<div class="mh"><span class="ptitle">${id?'Работник':'Новый работник'}</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <form id="wrkForm" data-id="${id||''}"><div class="mb" style="display:flex;flex-direction:column;gap:11px">
  <div class="g2"><div class="fg"><label>ФИО *</label><input name="name" required value="${esc(w.name)}"></div>
   <div class="fg"><label>Должность</label><select name="position">${Object.entries(D.POS).map(([k,p])=>`<option value="${k}" ${w.position===k?'selected':''}>${p.l}</option>`).join('')}</select></div></div>
  <div class="g2"><div class="fg"><label>Телефон</label><input name="phone" value="${esc(w.phone)}"></div>
   <div class="fg"><label>Табельный №</label><input name="tabNo" value="${esc(w.tabNo)}"></div></div>
  <div class="g2"><div class="fg"><label>Занятость</label><select name="employment"><option value="staff" ${w.employment==='staff'?'selected':''}>Штат</option><option value="contract" ${w.employment==='contract'?'selected':''}>Подряд</option></select></div>
   <div class="fg"><label>Статус</label><select name="status">${Object.entries(D.WST).map(([k,s])=>`<option value="${k}" ${w.status===k?'selected':''}>${s.l}</option>`).join('')}</select></div></div>
  <div class="fg"><label>Цвет</label>${MS.sws(w.color)}</div>
  <div class="fg"><label>Примечание</label><textarea name="note">${esc(w.note||'')}</textarea></div>
  <div class="hint2">${ic('calendar',14)}<span>Смены задаются во вкладке «Графики» — недельная сетка и шаблоны.</span></div></div>
  <div class="mf"><button type="button" class="btn btn-ghost" data-action="modal-close">Отмена</button><button class="btn btn-primary">${ic('check',14)} Сохранить</button></div></form>`,560)}
async function del(id){if(!MS.guard())return;const w=MS.wrk(id);if(!w)return;
 const vs=S.vehicles.filter(v=>v.workerId===id),bf=MS.snap(['workers','vehicles'],{workers:[id],vehicles:vs.map(v=>v.id)});
 vs.forEach(v=>v.workerId=null);S.workers=S.workers.filter(x=>x.id!==id);MS.render();
 try{await MS.db.delWrk(id);for(const v of vs)await MS.db.saveVeh(v);MS.pushU('удаление работника',bf);
  MS.db.log('staff','Удалён '+w.name);MS.toast(`${esc(w.name)} удалён`,'danger',{action:{label:'Отменить',fn:MS.undo}})}
 catch(e){MS.errT('Ошибка',e)}}
MS.onSubmit('wrkForm',async(form,fd)=>{if(!MS.guard())return;const wid=form.dataset.id;
 const d={name:String(fd.get('name')).trim(),position:fd.get('position'),phone:String(fd.get('phone')).trim(),tabNo:String(fd.get('tabNo')).trim(),
  employment:fd.get('employment'),status:fd.get('status'),color:fd.get('color')||D.PAL[0],note:String(fd.get('note')||'')};
 if(!d.name){MS.toast('Укажите ФИО','warn');return}
 try{if(wid){const w=MS.wrk(wid),bf=MS.snap(['workers'],{workers:[wid]});Object.assign(w,d);await MS.db.saveWrk(w);
   MS.pushU('правка работника',bf);MS.db.log('staff','Изменён '+w.name)}
  else{const w={id:uid(),...d,shifts:{}};S.workers.push(w);await MS.db.saveWrk(w);MS.pushU('новый работник',{},{workers:[w.id]});MS.db.log('staff','Добавлен '+w.name)}
  MS.closeM();MS.render();MS.toast('Сохранено','ok')}catch(e){MS.errT('Ошибка',e)}});
MS.act('wrk-new',()=>modal());
MS.act('wrk-edit',el=>modal(el.dataset.id));
MS.act('wrk-delete',el=>del(el.dataset.id));
MS.act('wrk-sched',()=>MS.go('sched'));
const debRender=U.deb(render,140);
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.tq==='wrk'){S.ui.wrk.q=e.target.value;debRender()}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.tf;if(k&&k.startsWith('wrk.')){S.ui.wrk[k.split('.')[1]]=e.target.value;render()}});
MS.registerTab({id:'workers',title:'Работники',icon:'users',mount,render});
MS.tabs.workers={render,modal};
})();
