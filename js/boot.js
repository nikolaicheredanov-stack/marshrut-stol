/* Загрузка приложения: экран входа, демо-режим, облачный вход, меню, инициализация */
(function(){
const {S,U,D}=MS,{esc,$,$$,uid}=U,ic=MS.ic;

function aErr(html){const e=$('#aerr');e.innerHTML=ic('alert',15)+'<span>'+html+'</span>';
 e.classList.remove('show');void e.offsetWidth;e.classList.add('show');$('#aok').classList.remove('show')}
function aOk(m){const e=$('#aok');e.innerHTML=ic('check',15)+'<span>'+esc(m)+'</span>';e.classList.add('show');$('#aerr').classList.remove('show')}
function aClear(){$('#aerr').classList.remove('show');$('#aok').classList.remove('show');$('#profHelp').innerHTML=''}
function busy(on){const b=$('#lbtn');if(!b)return;b.disabled=on;
 b.innerHTML=on?'<span class="spinner dark"></span> Проверяем…':(ic('logout',15)+'Войти в рабочую базу')}

function profileHelp(user){
 const sql=`insert into public.profiles (id, name, role, position, active)\nvalues ('${user.id}', '${(user.email||'Пользователь').split('@')[0]}', 'admin', 'Диспетчер', true)\non conflict (id) do nothing;`;
 $('#profHelp').innerHTML=`<div class="help"><b>Вход выполнен, но профиля нет.</b> Пользователь есть в Supabase Auth, но для него не создана запись в таблице <span class="mono">profiles</span>. Выполните в SQL Editor:
  <span class="uuid">${esc(user.id)}</span>
  <button class="btn btn-sm btn-primary" data-action="copy-profsql" data-sql="${esc(sql)}">${ic('save',13)} Скопировать SQL профиля</button>
  <div style="margin-top:6px">После выполнения нажмите «Войти» ещё раз.</div></div>`;
 aErr('Профиль пользователя не найден в базе')}

async function cloudLogin(email,pass){
 aClear();
 if(!email||!pass){aErr('Введите email и пароль');return}
 let sb=MS.db.client();
 if(!sb){MS.db.mkClient();sb=MS.db.client()}
 if(!sb){aErr('Клиент базы не инициализирован. Проверьте URL и ключ ниже.');$('#conn').classList.add('open');return}
 busy(true);
 try{
  const {data,error}=await sb.auth.signInWithPassword({email,password:pass});
  if(error){const m=error.message||String(error);
   if(/invalid login credentials/i.test(m))aErr('Неверный email или пароль. Проверьте раскладку и Caps Lock.');
   else if(/email not confirmed/i.test(m))aErr('Email не подтверждён. Supabase → Authentication → Users → Confirm email.');
   else if(/invalid api key|apikey|api key/i.test(m)){aErr('Ключ базы не принят. Вставьте полный publishable key ниже.');
    MS.db.setConn('bad','Ключ не принят','вставьте полный publishable key');$('#conn').classList.add('open')}
   else if(/failed to fetch|network|load failed/i.test(m)){aErr('Нет соединения с базой. Проверьте сеть или войдите в демо-режиме.');MS.db.setConn('warn','Нет соединения')}
   else aErr(esc(m));
   busy(false);return}
  const {data:p,error:pe}=await sb.from('profiles').select('*').eq('id',data.user.id).maybeSingle();
  if(pe){aErr('Ошибка чтения профиля: '+esc(pe.message)+'<br>Возможно, не выполнены GRANT или RLS — откройте «Подключение» → SQL.');busy(false);return}
  if(!p){profileHelp(data.user);busy(false);return}
  if(!p.active){aErr('Профиль отключён администратором');await sb.auth.signOut();busy(false);return}
  MS.db.setCloud(true);S.me=MS.db.M.prof.f(p);
  try{localStorage.setItem('ms.lastEmail',email)}catch(_){}
  try{await sb.from('profiles').update({last_login:new Date().toISOString()}).eq('id',p.id)}catch(_){}
  MS.db.setConn('ok','База подключена',p.name);
  await enter(true);
 }catch(e){aErr(esc(e&&e.message||String(e)))}finally{busy(false)}}

async function demoLogin(role){
 aClear();MS.db.setCloud(false);
 const d=MS.db.lLoad();
 S.jobs=d.jobs;S.vehicles=d.vehicles;S.workers=d.workers;S.warehouses=d.warehouses;S.zones=d.zones;
 S.profiles=d.profiles||[];S.log=d.log||[];S.views=d.views||[];S.rules={...D.DEF_RULES,...(d.rules||{})};
 S.me={...(S.profiles.find(x=>x.role===role)||S.profiles[0])};
 await enter(true)}

async function enter(fresh){
 document.body.classList.add('in');document.body.classList.remove('admin','viewer');
 if(MS.admin())document.body.classList.add('admin');
 if(S.me.role==='viewer')document.body.classList.add('viewer');
 MS.pop('upop',false);MS.pop('mpop',false);
 try{await MS.db.load()}
 catch(e){aErr('Ошибка загрузки данных: '+esc(e&&e.message||e));document.body.classList.remove('in');
  const sb=MS.db.client();if(MS.db.cloud()&&sb){try{await sb.auth.signOut()}catch(_){}}
  MS.db.setCloud(false);return}
 const h=(location.hash||'').replace('#/','');
 MS.go(MS.defs[h]?h:'plan',true);
 MS.render();MS.db.sub();
 setTimeout(()=>{if(MS.geo.ready()){MS.geo.resize();MS.geo.fitAll()}},200);
 if(fresh){
  MS.db.log('auth','Вход в систему',D.ROLES[S.me.role].l);
  MS.toast(`Добро пожаловать, ${esc(S.me.name.split(' ')[0])}!<small>${MS.db.cloud()?'Supabase · общая база':'Локальный режим'} · ${D.ROLES[S.me.role].l}</small>`,'ok',{timeout:6000});
  if(MS.db.needMig())setTimeout(()=>MS.toast('В базе нет новых полей<small>Правила → SQL-миграция</small>','warn',
   {timeout:9000,action:{label:'Открыть',fn:()=>{MS.go('setup');MS.tabs.setup.migModal()}}}),1600)}}

async function logout(){
 if(S.me)MS.db.log('auth','Выход');
 const sb=MS.db.client();
 if(MS.db.cloud()&&sb){try{await sb.auth.signOut()}catch(_){}}
 S.me=null;S.sel.clear();MS.db.setCloud(false);
 document.body.classList.remove('in','admin','viewer');
 MS.tabs.plan.closeDrawer();MS.closeM();aClear();
 $('#lpass').value='';
 setTimeout(()=>$('#lemail').focus(),120)}
MS.tabs.setup.logout=logout;

function buildMenu(){
 $('#mpop').innerHTML=`
  <button class="mit" data-action="exp-csv">${ic('download',15)} Экспорт плана CSV</button>
  <button class="mit" data-action="exp-json">${ic('save',15)} Сохранить проект</button>
  <button class="mit" data-action="load-proj" data-edit>${ic('upload',15)} Загрузить проект</button>
  <div class="msep"></div>
  <button class="mit" data-action="exp-tpl">${ic('file',15)} Шаблон CSV</button>
  <button class="mit" data-action="rename-all" data-edit>${ic('tag',15)} Имена полигонов из description</button>
  <button class="mit" data-action="mig-sql">${ic('db',15)} SQL-миграция</button>
  <button class="mit" data-action="go-setup">${ic('cloud',15)} Подключение и диагностика</button>
  <div class="msep"></div>
  <button class="mit" data-action="shortcuts">${ic('kbd',15)} Горячие клавиши <small>?</small></button>
  ${!MS.db.cloud()?`<button class="mit" data-action="demo-reset" data-edit>${ic('zap',15)} Сбросить локальные данные</button>`:''}
  <button class="mit danger" data-action="clear-jobs" data-edit>${ic('trash',15)} Удалить все работы</button>`}

function passModal(){
 MS.openM('pass',`<div class="mh"><span class="ptitle">Смена пароля</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <form id="passForm"><div class="mb" style="display:flex;flex-direction:column;gap:11px">
  <div class="fg"><label>Новый пароль *</label><input type="password" name="p1" required minlength="8" autocomplete="new-password"></div>
  <div class="fg"><label>Повтор *</label><input type="password" name="p2" required minlength="8" autocomplete="new-password"></div>
  <div class="hint2">${ic('key',14)}<span>Пароль меняется в Supabase Auth. Минимум 8 символов.</span></div></div>
  <div class="mf"><button type="button" class="btn btn-ghost" data-action="modal-close">Отмена</button><button class="btn btn-primary">${ic('check',14)} Сменить</button></div></form>`,440)}

function shortcuts(){
 MS.openM('sc',`<div class="mh"><span class="ptitle">Горячие клавиши</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <div class="mb"><table class="sct">
  <tr><td><kbd>1</kbd>…<kbd>7</kbd></td><td>Планирование · Машины · Работники · Графики · Правила · Пользователи · Журнал</td></tr>
  <tr><td><kbd>T</kbd></td><td>Ночная / дневная тема</td></tr>
  <tr><td><kbd>V</kbd> / <kbd>R</kbd> / <kbd>L</kbd></td><td>Курсор / рамка / лассо</td></tr>
  <tr><td><kbd>Shift</kbd> + выделение</td><td>Добавить к текущему выбору</td></tr>
  <tr><td>Двойной клик</td><td>Карточка работы</td></tr>
  <tr><td><kbd>/</kbd></td><td>Поиск по работам</td></tr>
  <tr><td><kbd>Ctrl</kbd>+<kbd>Z</kbd></td><td>Отменить последнее действие</td></tr>
  <tr><td><kbd>Del</kbd></td><td>Удалить выбранные работы</td></tr>
  <tr><td><kbd>Esc</kbd></td><td>Закрыть окно, снять выделение, отменить инструмент</td></tr>
  <tr><td><kbd>?</kbd></td><td>Эта справка</td></tr></table>
  <p style="margin-top:12px;font-size:11px;color:var(--ink3)">Зона — полигон на карте со своим складом. Работа относится к наименьшему полигону, внутри которого лежит её точка. Имя полигона берётся из <span class="mono">description</span>.</p></div>
 <div class="mf"><button class="btn btn-primary" data-action="modal-close" style="margin-left:auto">Понятно</button></div>`,560)}

MS.onSubmit('lform',()=>cloudLogin($('#lemail').value.trim(),$('#lpass').value));
MS.onSubmit('passForm',async(form,fd)=>{
 const a=String(fd.get('p1')),b=String(fd.get('p2'));
 if(a!==b){MS.toast('Пароли не совпадают','warn');return}
 const sb=MS.db.client();if(!sb){MS.toast('Нет подключения к базе','warn');return}
 const {error}=await sb.auth.updateUser({password:a});
 if(error)MS.errT('Ошибка',error);else{MS.closeM();MS.toast('Пароль изменён','ok')}});

MS.act('auth-demo',el=>demoLogin(el.dataset.role));
MS.act('logout',logout);
MS.act('pass',()=>{MS.pop('upop',false);passModal()});
MS.act('shortcuts',()=>{MS.pop('mpop',false);MS.pop('upop',false);shortcuts()});
MS.act('go-setup',()=>{MS.pop('upop',false);MS.pop('mpop',false);
 if(S.me)MS.go('setup');else{$('#conn').classList.add('open');$('#kUrl').focus()}});
MS.act('copy-profsql',async el=>{
 try{await navigator.clipboard.writeText(el.dataset.sql);MS.toast('SQL профиля скопирован','ok')}
 catch(_){U.dl('profile.sql',el.dataset.sql,'text/plain;charset=utf-8');MS.toast('SQL профиля скачан','ok')}});

MS.act('conn-toggle',()=>$('#conn').classList.toggle('open'));
MS.act('key-save',async()=>{
 const u=$('#kUrl').value.trim().replace(/\/$/,''),k=$('#kKey').value.trim();
 if(!/^https:\/\/.+/.test(u)){aErr('URL вида https://xxxx.supabase.co');return}
 if(k.length<20){aErr('Ключ слишком короткий — вставьте полный publishable key');return}
 MS.db.cfg.url=u;MS.db.cfg.key=k;
 try{localStorage.setItem(MS.db.CK,JSON.stringify({url:u,key:k}))}catch(_){}
 aClear();MS.db.mkClient();
 const ok=await MS.db.probeConn();
 if(ok){aOk('Ключ сохранён и принят. Теперь войдите по email и паролю.');$('#conn').classList.remove('open');$('#lemail').focus()}
 else aErr('Ключ сохранён, но база его не подтвердила. Проверьте значение целиком.')});
MS.act('key-test',async()=>{
 MS.db.cfg.url=$('#kUrl').value.trim().replace(/\/$/,'')||MS.db.cfg.url;
 MS.db.cfg.key=$('#kKey').value.trim()||MS.db.cfg.key;
 const ok=await MS.db.probeConn();
 ok?aOk('Соединение с базой установлено'):aErr('База не подтвердила ключ или недоступна. Демо-режим работает без базы.')});
MS.act('key-reset',()=>{try{localStorage.removeItem(MS.db.CK)}catch(_){}location.reload()});

MS.act('demo-reset',()=>{
 MS.pop('mpop',false);if(!MS.guard())return;
 try{localStorage.removeItem(MS.db.DK)}catch(_){}
 const d=MS.db.seed();
 Object.assign(S,{jobs:d.jobs,vehicles:d.vehicles,workers:d.workers,warehouses:d.warehouses,zones:d.zones,log:[],views:[],rules:{...D.DEF_RULES}});
 S.sel.clear();MS.calc.areaCache.clear();MS.calc.recompute();MS.db.lSave();
 MS.geo.refresh();MS.render();MS.geo.fitAll();MS.toast('Локальные данные сброшены к демо-набору','ok')});

MS.act('clear-jobs',async()=>{
 MS.pop('mpop',false);if(!MS.guard())return;
 if(!S.jobs.length){MS.toast('Работ и так нет','info');return}
 const bf=MS.snap(['jobs']),ids=S.jobs.map(j=>j.id);
 S.jobs=[];S.vehicles.forEach(v=>v.route=[]);S.sel.clear();
 MS.tabs.plan.closeDrawer();MS.calc.recompute();MS.render();
 try{await MS.db.delJobs(ids);MS.pushU('удаление всех работ',bf);MS.db.log('plan','Удалены все работы',ids.length+' шт.');
  MS.toast('Все работы удалены','danger',{action:{label:'Отменить',fn:MS.undo},timeout:8000})}
 catch(e){MS.errT('Ошибка',e);await MS.db.load();MS.render()}});

window.addEventListener('storage',e=>{
 if(MS.db.cloud()||!S.me||e.key!==MS.db.DK)return;
 const d=MS.db.lLoad();
 Object.assign(S,{jobs:d.jobs,vehicles:d.vehicles,workers:d.workers,warehouses:d.warehouses,zones:d.zones});
 MS.calc.areaCache.clear();MS.calc.recompute();MS.geo.refresh();MS.render()});

async function init(){
 $$('.afeat').forEach(f=>f.insertAdjacentHTML('afterbegin',ic(f.dataset.i,15)));
 $('#peye').innerHTML=ic('eye',15);
 $('#cchev').innerHTML=ic('chevd',14);
 $('#ubtn').innerHTML=ic('undo',16);
 $('#lbtn').innerHTML=ic('logout',15)+'Войти в рабочую базу';
 $('#kUrl').value=MS.db.cfg.url;$('#kKey').value=MS.db.cfg.key;

 let st={};try{st=(JSON.parse(localStorage.getItem(MS.db.DK)||'{}').set)||{}}catch(e){}
 S.set.theme=st.theme||'night';document.documentElement.dataset.theme=S.set.theme;
 MS.renderTheme();buildMenu();

 try{const le=localStorage.getItem('ms.lastEmail');if(le)$('#lemail').value=le}catch(_){}
 $('#peye').onclick=()=>{const i=$('#lpass'),s=i.type==='password';i.type=s?'text':'password';
  $('#peye').innerHTML=ic(s?'eyeoff':'eye',15);i.focus()};
 const caps=e=>$('#caps').classList.toggle('show',!!(e.getModifierState&&e.getModifierState('CapsLock')));
 $('#lpass').addEventListener('keydown',caps);
 $('#lpass').addEventListener('keyup',caps);
 $('#lpass').addEventListener('blur',()=>$('#caps').classList.remove('show'));

 document.body.classList.remove('in');
 setTimeout(()=>$('#lemail').focus(),200);

 MS.db.mkClient();
 const sb=MS.db.client();
 if(sb){try{
   const {data}=await sb.auth.getSession();
   if(data&&data.session){
    const {data:p}=await sb.from('profiles').select('*').eq('id',data.session.user.id).maybeSingle();
    if(p&&p.active){MS.db.setCloud(true);S.me=MS.db.M.prof.f(p);MS.db.setConn('ok','База подключена',p.name);await enter(false);return}}
  }catch(_){}}
 MS.db.probeConn();
}
init().catch(e=>{const b=$('#aerr');
 if(b){b.innerHTML=ic('alert',15)+'<span>Ошибка инициализации: '+esc(e&&e.message||e)+'</span>';b.classList.add('show')}
 document.body.classList.remove('in')});
})();
