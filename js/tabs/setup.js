/* Вкладка «Подключение»: служебный раздел, реквизиты базы, SQL-схема и миграции, диагностика сборки */
(function(){
const {S,U}=MS,{esc,fI}=U,ic=MS.ic;
let sqlView='schema';

function mount(sec){sec.innerHTML=`
 <div class="thead"><span class="tt">Подключение</span><span class="pill warn">Служебный раздел</span>
  <div class="ttools"><a class="btn btn-sm btn-ghost" href="#/plan">← В планирование</a>
   <button class="btn btn-sm btn-ghost" data-action="copy-link" data-tab="setup">Ссылка</button></div></div>
 <div class="tscroll" style="max-width:900px">
  <div class="hint2" style="margin-bottom:14px">Раздел доступен по прямой ссылке <span class="mono">#/setup</span>. Значения по умолчанию зашиты в приложение; введённые вручную хранятся только в этом браузере.</div>

  <div class="card" style="--vc:var(--cyan)">
   <div class="cr" id="setupState"></div>
   <div class="fg"><label>Project URL</label><input id="cfgUrl" placeholder="https://xxxx.supabase.co"></div>
   <div class="fg"><label>Publishable / anon key</label><input id="cfgKey" placeholder="sb_publishable_…"></div>
   <div class="cf">
    <button class="btn btn-primary btn-sm" data-action="conn-save">${ic('save',13)} Сохранить и перезагрузить</button>
    <button class="btn btn-sm" data-action="conn-reset">Вернуть зашитые</button>
    <button class="btn btn-sm btn-cyan" data-action="conn-test">${ic('cloud',13)} Проверить соединение</button>
    <button class="btn btn-sm btn-ghost" data-action="relogin">${ic('logout',13)} Выйти к экрану входа</button></div>
   <div class="hint2">${ic('shield',14)}<span>Публичный <b>publishable</b> ключ можно держать в коде — данные защищает RLS. <b>Secret</b> ключ во фронтенд класть нельзя.</span></div>
  </div>

  <div class="sech" style="margin-top:22px"><span class="ptitle">SQL</span><span class="cpill" id="sqlCount"></span>
   <div class="st">
    <select id="sqlPick"><option value="schema">Полная схема (новый проект)</option><option value="all">Все миграции</option></select>
    <button class="btn btn-sm" data-action="copy-sql">${ic('save',13)} Скопировать</button>
    <button class="btn btn-sm" data-action="download-sql">${ic('download',13)} Скачать .sql</button></div></div>
  <div class="card" style="--vc:var(--violet)">
   <div class="cr">Схема создаёт таблицы, роли, RLS, гранты, функции назначения и realtime. Миграции добавляют недостающие поля в существующую базу — данные не удаляются.</div>
   <div class="cf">
    <button class="btn btn-sm btn-primary" data-action="mig-copy">${ic('save',13)} Скопировать миграцию</button>
    <button class="btn btn-sm" data-action="mig-download">${ic('download',13)} Скачать миграцию</button>
    <button class="btn btn-sm btn-cyan" data-action="mig-recheck">${ic('undo',13)} Проверить поля</button></div>
   <pre class="sqlpre" id="sqlPre"></pre>
  </div>

  <div class="sech" style="margin-top:22px"><span class="ptitle">Диагностика сборки</span><span class="cpill" id="diagSum"></span>
   <div class="st"><button class="btn btn-sm btn-cyan" data-action="diag-run">${ic('act',13)} Проверить снова</button></div></div>
  <div class="tw"><table class="tbl" id="diagTable" style="min-width:620px"></table></div>
  <p style="font:500 10px var(--body);color:var(--ink3);margin-top:10px">Проверка показывает, какие модули загружены, какие вкладки собраны и какие поля есть в базе. Красное — то, что нужно починить до публикации.</p>
 </div>`;
 const pick=U.$('#sqlPick');
 MS.sql.migrations.forEach(m=>{const o=document.createElement('option');o.value=m.id;o.textContent='Миграция '+m.id+' · '+m.name;pick.appendChild(o)});
 pick.addEventListener('change',()=>{sqlView=pick.value;renderSql()});
}

function currentSql(){
 if(sqlView==='schema')return MS.sql.schema;
 if(sqlView==='all')return MS.sql.all;
 const m=MS.sql.migrations.find(x=>x.id===sqlView);
 return m?m.sql:MS.sql.all;
}
function renderSql(){const p=U.$('#sqlPre');if(p)p.textContent=currentSql();
 const c=MS.sql.migrations.length;const e=U.$('#sqlCount');if(e)e.textContent='миграций: '+c}

function checks(){
 const out=[];
 const mods=[['core','MS',!!window.MS],['calc','MS.calc',!!MS.calc],['db','MS.db',!!MS.db],['geo','MS.geo',!!MS.geo],['sql','MS.sql',!!MS.sql]];
 mods.forEach(([n,p,ok])=>out.push({g:'Модули',n:n+' · '+p,s:ok?'ok':'bad',v:ok?'загружен':'ОТСУТСТВУЕТ'}));
 MS.order.forEach(id=>{const t=MS.defs[id];
  out.push({g:'Вкладки',n:t.title+' · '+id,s:t.built?'ok':'warn',v:t.built?'собрана':'не открывалась'})});
 ['plan','vehicles','workers','sched','rules','users','log','setup'].forEach(k=>{
  if(!MS.tabs[k])out.push({g:'Вкладки',n:'API вкладки '+k,s:'bad',v:'нет обработчиков'})});
 const counts=[['jobs','Работы'],['vehicles','Машины'],['workers','Работники'],['warehouses','Склады'],['zones','Полигоны'],['profiles','Профили']];
 counts.forEach(([k,l])=>{const n=(S[k]||[]).length;
  out.push({g:'Данные',n:l,s:n?'ok':'warn',v:n?fI(n)+' зап.':'пусто'})});
 const capNames={wh:'таблица warehouses',vehWh:'vehicles.warehouse_id',zoneWh:'zones.warehouse_id',zoneLayer:'zones.props / layer_*',
  client:'jobs.client',win:'jobs.window_*',dim:'jobs.габариты',shifts:'workers.shifts',rules:'таблица rules',vol:'vehicles.cap_volume'};
 Object.keys(capNames).forEach(k=>out.push({g:'Поля базы',n:capNames[k],s:S.cap[k]?'ok':'bad',v:S.cap[k]?'есть':'нет — нужна миграция'}));
 const poly=S.zones.filter(z=>z.geojson&&z.geojson.type==='Feature').length;
 out.push({g:'Полигоны',n:'Один полигон = одна зона',s:S.zones.length===poly?'ok':'bad',v:poly+' из '+S.zones.length});
 const named=S.zones.filter(z=>U.polyName(z.props,null).src).length;
 out.push({g:'Полигоны',n:'Имя из description / name',s:named?'ok':'warn',v:named+' из '+S.zones.length});
 const nowh=S.zones.filter(z=>!z.warehouseId).length;
 out.push({g:'Полигоны',n:'Склад у каждого полигона',s:nowh?'warn':'ok',v:nowh?nowh+' без склада':'все привязаны'});
 const nodespot=S.vehicles.filter(v=>!MS.calc.depot(v)).length;
 out.push({g:'Рейсы',n:'Склад отправления у машин',s:nodespot?'warn':'ok',v:nodespot?nodespot+' без склада':'все заданы'});
 out.push({g:'Среда',n:'Режим хранения',s:'ok',v:MS.db.cloud()?'Supabase':'локально (браузер)'});
 out.push({g:'Среда',n:'Карта Leaflet',s:MS.geo.ready()?'ok':'warn',v:MS.geo.ready()?'инициализирована':'не открыта или CDN недоступен'});
 out.push({g:'Среда',n:'Библиотека XLSX',s:typeof XLSX!=='undefined'?'ok':'warn',v:typeof XLSX!=='undefined'?'загружена':'CSV всё равно работает'});
 out.push({g:'Среда',n:'Клиент Supabase',s:MS.db.client()?'ok':'warn',v:MS.db.client()?'создан':'нет — только демо-режим'});
 return out;
}
function renderDiag(){
 const rows=checks(),bad=rows.filter(r=>r.s==='bad').length,warn=rows.filter(r=>r.s==='warn').length;
 const sum=U.$('#diagSum');if(sum)sum.textContent=bad?bad+' проблем':(warn?warn+' предупреждений':'всё в порядке');
 const t=U.$('#diagTable');if(!t)return;
 const groups=[...new Set(rows.map(r=>r.g))];
 t.innerHTML=`<thead><tr><th>Раздел</th><th>Проверка</th><th>Состояние</th><th>Значение</th></tr></thead><tbody>${
  groups.map(g=>rows.filter(r=>r.g===g).map((r,i)=>`<tr>
   <td>${i===0?`<b style="color:var(--ink)">${esc(g)}</b>`:''}</td>
   <td>${esc(r.n)}</td>
   <td><span class="pill ${r.s==='ok'?'ok':r.s==='warn'?'warn':'danger'}">${r.s==='ok'?'ок':r.s==='warn'?'внимание':'проблема'}</span></td>
   <td class="mono">${esc(r.v)}</td></tr>`).join('')).join('')}</tbody>`;
}
function render(){
 const c=MS.db.conn();
 U.$('#cfgUrl').value=MS.db.cfg.url;U.$('#cfgKey').value=MS.db.cfg.key;
 U.$('#setupState').innerHTML=`${ic(MS.db.cloud()?'cloud':'db',15)}
  <span>${MS.db.cloud()?'Подключено к Supabase':'Локальный режим — данные в этом браузере'}</span>
  <span class="pill ${c.state==='ok'?'ok':c.state==='bad'?'danger':'warn'}">${esc(c.text)}</span>
  ${MS.db.needMig()?'<span class="pill warn">нужна миграция</span>':''}`;
 renderSql();renderDiag();
}
function migModal(){
 MS.openM('mig',`<div class="mh"><span class="ptitle">SQL-миграция · склады и полигоны</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <div class="mb" style="display:flex;flex-direction:column;gap:11px">
  <div class="hint2">${ic('info',14)}<span>Выполните один раз в <b>Supabase → SQL Editor → New query → Run</b>. Миграция идемпотентна: существующие данные не удаляются, повторный запуск безопасен.</span></div>
  <pre class="sqlpre">${esc(MS.sql.all)}</pre></div>
 <div class="mf"><button class="btn btn-ghost" data-action="mig-download">${ic('download',14)} Скачать</button>
  <button class="btn btn-primary" data-action="mig-copy">${ic('save',14)} Скопировать</button></div>`,720);
}
async function copy(text,name){
 try{await navigator.clipboard.writeText(text);MS.toast(name+' скопирован в буфер','ok')}
 catch(_){U.dl(name.includes('играц')?'marshrut-migration.sql':'marshrut-schema.sql',text,'text/plain;charset=utf-8');MS.toast('Буфер недоступен — SQL скачан файлом','ok')}
}
MS.act('mig-sql',()=>{MS.pop('mpop',false);migModal()});
MS.act('mig-copy',()=>copy(MS.sql.all,'SQL-миграция'));
MS.act('mig-download',()=>{U.dl('marshrut-migration.sql',MS.sql.all,'text/plain;charset=utf-8');MS.toast('Миграция скачана','ok')});
MS.act('copy-sql',()=>copy(currentSql(),'SQL'));
MS.act('download-sql',()=>{U.dl(sqlView==='schema'?'marshrut-schema.sql':'marshrut-'+sqlView+'.sql',currentSql(),'text/plain;charset=utf-8');MS.toast('SQL скачан','ok')});
MS.act('mig-recheck',async()=>{
 const t=MS.toast('Проверяем поля базы…','info',{timeout:0});
 try{await MS.db.load();MS.geo.refresh();MS.render();t.close();
  MS.toast(MS.db.needMig()?'Часть полей всё ещё отсутствует':'База актуальна — все поля на месте',MS.db.needMig()?'warn':'ok',{timeout:5000})}
 catch(e){t.close();MS.errT('Ошибка проверки',e)}});
MS.act('diag-run',()=>{renderDiag();MS.toast('Диагностика обновлена','info',{timeout:2000})});
MS.act('conn-save',()=>{
 const u=U.$('#cfgUrl').value.trim().replace(/\/$/,''),k=U.$('#cfgKey').value.trim();
 if(!/^https:\/\/.+/.test(u)){MS.toast('URL вида https://xxxx.supabase.co','warn');return}
 if(k.length<20){MS.toast('Ключ слишком короткий — вставьте полный publishable key','warn');return}
 try{localStorage.setItem(MS.db.CK,JSON.stringify({url:u,key:k}))}catch(_){}
 location.reload()});
MS.act('conn-reset',()=>{try{localStorage.removeItem(MS.db.CK)}catch(_){}location.reload()});
MS.act('conn-test',async()=>{
 MS.db.cfg.url=U.$('#cfgUrl').value.trim().replace(/\/$/,'')||MS.db.cfg.url;
 MS.db.cfg.key=U.$('#cfgKey').value.trim()||MS.db.cfg.key;
 const t=MS.toast('Проверяем соединение…','info',{timeout:0});
 const ok=await MS.db.probeConn();t.close();
 MS.toast(ok?'Соединение установлено — можно входить':'База не подтвердила ключ или недоступна',ok?'ok':'warn',{timeout:5000});
 render()});
MS.act('relogin',()=>MS.tabs.setup.logout&&MS.tabs.setup.logout());
MS.registerTab({id:'setup',title:'Подключение',icon:'db',mount,render});
MS.tabs.setup={render,migModal,checks,logout:null};
})();
