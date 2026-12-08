/* Вкладка «Журнал»: события пользователей и системы */
(function(){
const {S,U}=MS,{esc,ini,dtRu}=U,ic=MS.ic;
const LGI={auth:'logout',plan:'route',rules:'poly',fleet:'truck',staff:'users',users:'shield',data:'file'};
function mount(sec){sec.innerHTML=`
 <div class="thead"><span class="tt">Журнал <span class="cpill" id="lgN">0</span></span>
  <div class="ttools"><div class="swrap">${ic('search',15)}<input type="search" data-tq="log" placeholder="Поиск по событиям…"></div>
   <select data-tf="log.user" id="lgUser"><option value="all">Все пользователи</option></select>
   <select data-tf="log.kind"><option value="all">Все события</option><option value="auth">Авторизация</option><option value="plan">Планирование</option>
    <option value="rules">Правила</option><option value="fleet">Машины</option><option value="staff">Работники</option><option value="users">Пользователи</option><option value="data">Данные</option></select>
   <button class="btn btn-danger btn-sm" data-action="log-clear" id="btnLgC">Очистить</button>
   <button class="btn btn-sm btn-ghost" data-action="copy-link" data-tab="log">Ссылка</button></div></div>
 <div class="tscroll"><div class="logs" id="lgList"></div></div>`}
function render(){const f=S.ui.log,q=f.q.trim().toLowerCase();U.$('#lgN').textContent=S.log.length;
 const s=U.$('#lgUser'),c=s.value;
 s.innerHTML='<option value="all">Все пользователи</option>'+S.profiles.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
 s.value=MS.prf(c)?c:'all';U.$('#btnLgC').style.display=MS.admin()?'':'none';
 const a=S.log.filter(e=>(f.user==='all'||e.userId===f.user)&&(f.kind==='all'||e.kind===f.kind)&&
  (!q||`${e.text} ${e.detail}`.toLowerCase().includes(q))).slice(0,200);
 U.$('#lgList').innerHTML=a.length?a.map(e=>{const p=e.userId?MS.prf(e.userId):null;
  return `<div class="log"><span class="logt">${dtRu(e.ts)}</span>
   <span class="avatar" style="--ac:${p?(p.role==='admin'?'#FF6257':'#22D3EE'):'#8A93A3'}">${esc(p?ini(p.name):'SYS')}</span>
   <span class="logx">${ic(LGI[e.kind]||'info',13)}${esc(e.text)}<small>${esc(p?p.name:'Система')}${e.detail?' · '+esc(e.detail):''}</small></span></div>`}).join('')
  :`<div class="empty">${ic('act',36)}<b>Событий нет</b><p>Действия пользователей появятся здесь.</p></div>`}
MS.act('log-clear',async()=>{if(!MS.admin())return;S.log=[];
 if(!MS.db.cloud())MS.db.lSave();else{try{await MS.db.client().from('activity_log').delete().gt('id',0)}catch(_){}}
 render();MS.toast('Журнал очищен','ok')});
const debRender=U.deb(render,140);
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.tq==='log'){S.ui.log.q=e.target.value;debRender()}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.tf;if(k&&k.startsWith('log.')){S.ui.log[k.split('.')[1]]=e.target.value;render()}});
MS.registerTab({id:'log',title:'Журнал',icon:'act',mount,render});
MS.tabs.log={render};
})();
