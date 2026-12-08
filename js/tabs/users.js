/* Вкладка «Пользователи»: профили и роли */
(function(){
const {S,U,D}=MS,{esc,uid,ini,dtRu}=U,ic=MS.ic;
function mount(sec){sec.innerHTML=`
 <div class="thead"><span class="tt">Пользователи <span class="cpill" id="utN">0</span></span><div class="tstats" id="utS"></div>
  <div class="ttools"><div class="swrap">${ic('search',15)}<input type="search" data-tq="usr" placeholder="Поиск: имя, должность…"></div>
   <select data-tf="usr.role"><option value="all">Все роли</option>${Object.entries(D.ROLES).map(([k,r])=>`<option value="${k}">${r.l}</option>`).join('')}</select>
   <button class="btn btn-primary btn-sm" data-action="usr-new">+ Профиль</button>
   <button class="btn btn-sm btn-ghost" data-action="copy-link" data-tab="users">Ссылка</button></div></div>
 <div class="tscroll"><div class="hint2" id="uHint" style="margin-bottom:14px"></div><div class="tw"><table class="tbl" id="uTable"></table></div></div>`}
function render(){if(!MS.admin())return;const f=S.ui.usr,q=f.q.trim().toLowerCase();U.$('#utN').textContent=S.profiles.length;
 const c=r=>S.profiles.filter(p=>p.role===r).length;
 U.$('#utS').innerHTML=`<span class="stat">${ic('shield',13)} Админы <b>${c('admin')}</b></span>
  <span class="stat">${ic('route',13)} Диспетчеры <b>${c('dispatcher')}</b></span><span class="stat">${ic('eye',13)} Наблюдатели <b>${c('viewer')}</b></span>`;
 U.$('#uHint').innerHTML=MS.db.cloud()?`${ic('info',14)}<span>Учётные записи создаются в <b>Supabase → Authentication → Add user</b>. Затем добавьте профиль с ролью, указав UUID.</span>`
  :`${ic('info',14)}<span>Локальный режим: профили хранятся в этом браузере.</span>`;
 const a=S.profiles.filter(p=>(f.role==='all'||p.role===f.role)&&(!q||`${p.name} ${p.position}`.toLowerCase().includes(q)))
  .sort((x,y)=>x.role.localeCompare(y.role)||x.name.localeCompare(y.name,'ru'));
 const t=U.$('#uTable');
 if(!a.length){t.innerHTML=`<tbody><tr><td><div class="empty">${ic('users',36)}<b>Профилей нет</b></div></td></tr></tbody>`;return}
 t.innerHTML=`<thead><tr><th>Пользователь</th><th>Роль</th><th>Должность</th><th>Телефон</th><th>Статус</th><th>Вход</th><th style="text-align:right">Действия</th></tr></thead><tbody>${a.map(p=>{
  const r=D.ROLES[p.role],self=p.id===S.me.id;
  return `<tr><td><div class="who"><span class="avatar" style="--ac:${p.role==='admin'?'#FF6257':p.role==='dispatcher'?'#22D3EE':'#A8E63C'}">${esc(ini(p.name))}</span>
   <span><b>${esc(p.name)}${self?' <span class="pill info">вы</span>':''}</b><small class="mono">${esc(String(p.id).slice(0,8))}…</small></span></div></td>
   <td><span class="pill ${r.c}">${ic(r.i,11)} ${r.l}</span></td><td>${esc(p.position||'—')}</td><td class="mono">${esc(p.phone||'—')}</td>
   <td><span class="pill ${p.active?'ok':'danger'}">${p.active?'Активен':'Отключён'}</span></td><td class="mono">${dtRu(p.lastLogin)}</td>
   <td><div class="acts"><button class="btn btn-icon btn-sm btn-ghost" data-action="usr-edit" data-id="${p.id}">${ic('pen',13)}</button>
    <button class="btn btn-icon btn-sm btn-ghost" data-action="usr-delete" data-id="${p.id}" ${self?'disabled':''}>${ic('trash',13)}</button></div></td></tr>`}).join('')}</tbody>`}
function modal(id){if(!MS.admin())return;const p=id?MS.prf(id):{id:'',name:'',role:'dispatcher',position:'',phone:'',active:true};if(id&&!p)return;
 MS.openM('usr',`<div class="mh"><span class="ptitle">${id?'Профиль':'Новый профиль'}</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <form id="usrForm" data-id="${id||''}"><div class="mb" style="display:flex;flex-direction:column;gap:11px">
  ${!id&&MS.db.cloud()?`<div class="fg"><label>UUID из Supabase Auth *</label><input name="uuid" required placeholder="00000000-0000-0000-0000-000000000000"></div>`:''}
  <div class="g2"><div class="fg"><label>ФИО *</label><input name="name" required value="${esc(p.name)}"></div>
   <div class="fg"><label>Роль</label><select name="role">${Object.entries(D.ROLES).map(([k,r])=>`<option value="${k}" ${p.role===k?'selected':''}>${r.l}</option>`).join('')}</select></div></div>
  <div class="g2"><div class="fg"><label>Должность</label><input name="position" value="${esc(p.position||'')}"></div>
   <div class="fg"><label>Телефон</label><input name="phone" value="${esc(p.phone||'')}"></div></div>
  <label class="opt"><input type="checkbox" name="active" ${p.active?'checked':''}> Профиль активен</label></div>
  <div class="mf"><button type="button" class="btn btn-ghost" data-action="modal-close">Отмена</button><button class="btn btn-primary">${ic('check',14)} Сохранить</button></div></form>`,540)}
async function del(id){if(!MS.admin())return;const p=MS.prf(id);if(!p)return;
 if(p.id===S.me.id){MS.toast('Нельзя удалить себя','warn');return}
 if(p.role==='admin'&&S.profiles.filter(x=>x.role==='admin'&&x.active).length<=1){MS.toast('Нужен хотя бы один админ','warn');return}
 const bf=MS.snap(['profiles'],{profiles:[id]});S.profiles=S.profiles.filter(x=>x.id!==id);MS.render();
 try{await MS.db.delProf(id);MS.pushU('удаление профиля',bf);MS.db.log('users','Удалён профиль '+p.name);
  MS.toast('Профиль удалён','danger',{action:{label:'Отменить',fn:MS.undo}})}catch(e){MS.errT('Ошибка',e)}}
MS.onSubmit('usrForm',async(form,fd)=>{if(!MS.admin())return;const u=form.dataset.id;
 const d={name:String(fd.get('name')).trim(),role:fd.get('role'),position:String(fd.get('position')).trim(),
  phone:String(fd.get('phone')).trim(),active:fd.get('active')==='on'};
 if(!d.name){MS.toast('Укажите ФИО','warn');return}
 try{if(u){const p=MS.prf(u),bf=MS.snap(['profiles'],{profiles:[u]});Object.assign(p,d);await MS.db.saveProf(p);
   MS.pushU('правка профиля',bf);MS.db.log('users','Изменён '+p.name)}
  else{const pid=MS.db.cloud()?String(fd.get('uuid')).trim():uid();if(!pid){MS.toast('Укажите UUID','warn');return}
   if(MS.prf(pid)){MS.toast('Профиль уже есть','warn');return}
   const p={id:pid,...d,createdAt:Date.now()};S.profiles.push(p);await MS.db.saveProf(p);MS.pushU('новый профиль',{},{profiles:[pid]});MS.db.log('users','Создан '+p.name)}
  MS.closeM();MS.render();MS.toast('Сохранено','ok')}catch(e){MS.errT('Ошибка',e)}});
MS.act('usr-new',()=>modal());
MS.act('usr-edit',el=>modal(el.dataset.id));
MS.act('usr-delete',el=>del(el.dataset.id));
const debRender=U.deb(render,140);
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.tq==='usr'){S.ui.usr.q=e.target.value;debRender()}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.tf;if(k==='usr.role'){S.ui.usr.role=e.target.value;render()}});
MS.registerTab({id:'users',title:'Пользователи',icon:'shield',mount,render});
MS.tabs.users={render};
})();
