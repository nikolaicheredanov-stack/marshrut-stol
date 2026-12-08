/* Вкладка «Графики»: недельная сетка смен, шаблоны, доступность и потребность */
(function(){
const {S,U,D}=MS,{esc,fI,f1,tm}=U,C=MS.calc,ic=MS.ic;
const scope=()=>S.workers.filter(w=>S.ui.sch.scope==='all'||w.position===S.ui.sch.scope);
const avail=()=>D.DAYS.map((_,d)=>scope().filter(w=>w.status==='active').reduce((s,w)=>s+C.shiftH((w.shifts||{})[d]),0));
const need=()=>D.DAYS.map((_,d)=>S.vehicles.filter(v=>{const w=C.vW(v);return w&&w.status==='active'&&C.worksOn(w,d)&&v.route.length}).reduce((s,v)=>s+C.met(v).min/60,0));
function mount(sec){sec.innerHTML=`
 <div class="thead"><span class="tt">Графики работы</span><div class="tstats" id="scS"></div>
  <div class="ttools"><select data-tf="sch.scope"><option value="all">Все работники</option><option value="driver">Только водители</option><option value="courier">Только курьеры</option></select>
   <button class="btn btn-sm" data-action="shift-template" data-t="52" data-edit>Шаблон 5/2</button>
   <button class="btn btn-sm" data-action="shift-template" data-t="22" data-edit>Шаблон 2/2</button>
   <button class="btn btn-sm btn-ghost" data-action="shift-clear" data-edit>Очистить</button>
   <button class="btn btn-sm btn-ghost" data-action="copy-link" data-tab="sched">Ссылка</button></div></div>
 <div class="tscroll"><div class="sech"><span class="ptitle">Недельная сетка смен</span><span class="cpill">Клик по дню — изменить смену</span></div>
  <div class="sgrid"><table class="sg" id="sgTable"></table></div>
  <div class="chart"><div class="chart-h"><b>Доступность и потребность по дням</b>
   <div class="lg"><span class="lgi"><i class="lgs a"></i> Доступно часов смены</span><span class="lgi"><i class="lgs r"></i> Требуется часов по плану</span><span class="lgi"><i class="lgs d"></i> Дефицит</span></div></div>
   <div id="chartBox"></div>
   <p style="font:500 10px var(--body);color:var(--ink3);margin-top:10px">Потребность — сумма часов рейсов машин, чей водитель работает в этот день.</p></div></div>`}
function chart(av,rq){const W=760,H=230,PL=44,PB=34,PT=18,gw=(W-PL-16)/7,mx=Math.max(4,...av,...rq)*1.15,y=v=>H-PB-(v/mx)*(H-PB-PT);
 let g='';for(let i=0;i<=4;i++){const v=mx*i/4,yy=y(v);
  g+=`<line x1="${PL}" y1="${yy}" x2="${W-10}" y2="${yy}" stroke="var(--line)"/><text x="${PL-8}" y="${yy+4}" text-anchor="end" font-family="JetBrains Mono" font-size="9" fill="var(--ink3)">${f1(v)}</text>`}
 const bars=D.DAYS.map((d,i)=>{const x=PL+i*gw,bw=gw*.3,ax=x+gw*.16,rx=x+gw*.52,ah=Math.max(1,H-PB-y(av[i])),rh=Math.max(1,H-PB-y(rq[i])),df=rq[i]>av[i]+.25;
  return `<g><rect x="${ax}" y="${y(av[i])}" width="${bw}" height="${ah}" rx="4" fill="url(#gA)"/>
   <rect x="${rx}" y="${y(rq[i])}" width="${bw}" height="${rh}" rx="4" fill="url(#gR)"/><rect x="${rx}" y="${y(rq[i])}" width="${bw}" height="${rh}" rx="4" fill="url(#hatch)"/>
   ${df?`<rect x="${rx-2}" y="${y(rq[i])-2}" width="${bw+4}" height="${rh+4}" rx="5" fill="none" stroke="var(--danger)" stroke-width="2"/>`:''}
   <text x="${ax+bw/2}" y="${y(av[i])-5}" text-anchor="middle" font-family="JetBrains Mono" font-size="9" font-weight="700" fill="var(--ink2)">${av[i]?f1(av[i]):''}</text>
   <text x="${rx+bw/2}" y="${y(rq[i])-5}" text-anchor="middle" font-family="JetBrains Mono" font-size="9" font-weight="700" fill="${df?'var(--danger)':'var(--ink2)'}">${rq[i]?f1(rq[i]):''}</text>
   <text x="${x+gw/2}" y="${H-12}" text-anchor="middle" font-family="Manrope" font-size="10" font-weight="800" fill="${i>4?'var(--coral)':'var(--ink3)'}">${d}</text>
   ${df?`<text x="${x+gw/2}" y="${H-24}" text-anchor="middle" font-family="JetBrains Mono" font-size="8" font-weight="700" fill="var(--danger)">−${f1(rq[i]-av[i])}</text>`:''}</g>`}).join('');
 U.$('#chartBox').innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><defs>
  <linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mint)"/><stop offset="1" stop-color="var(--cyan)"/></linearGradient>
  <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--amber)"/><stop offset="1" stop-color="var(--coral)"/></linearGradient>
  <pattern id="hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(0,0,0,.28)" stroke-width="3"/></pattern></defs>
  ${g}<line x1="${PL}" y1="${H-PB}" x2="${W-10}" y2="${H-PB}" stroke="var(--line2)" stroke-width="1.5"/>${bars}</svg>`}
function render(){const ws=scope(),av=avail(),rq=need(),def=av.reduce((s,a,i)=>s+Math.max(0,rq[i]-a),0);
 U.$('#scS').innerHTML=`<span class="stat w">${ic('users',13)} В графике <b>${ws.length}</b></span>
  <span class="stat d">${ic('clock',13)} Доступно <b>${fI(av.reduce((a,b)=>a+b,0))} ч</b></span>
  <span class="stat p">${ic('route',13)} Требуется <b>${fI(rq.reduce((a,b)=>a+b,0))} ч</b></span>
  ${def>0.5?`<span class="stat h">${ic('alert',13)} Дефицит <b>${f1(def)} ч</b></span>`:''}`;
 const t=U.$('#sgTable');
 if(!ws.length){t.innerHTML=`<tbody><tr><td><div class="empty">${ic('users',36)}<b>Нет работников в этом фильтре</b></div></td></tr></tbody>`;chart(av,rq);return}
 t.innerHTML=`<thead><tr><th>Работник</th>${D.DAYS.map((d,i)=>`<th class="${i>4?'we':''}">${d}</th>`).join('')}<th>Часы</th></tr></thead><tbody>${ws.map(w=>{const na=w.status!=='active';
  return `<tr><td><div class="who"><span class="avatar" style="--ac:${w.color}">${esc(U.ini(w.name))}</span><span><b>${esc(w.name)}</b><small>${D.POS[w.position].l}${na?' · '+D.WST[w.status].l:''}</small></span></div></td>
  ${D.DAYS.map((_,d)=>{const s=(w.shifts||{})[d];
   return `<td><button class="cell ${s?'on':'off'} ${na?'na':''}" style="--sc:${w.color}" data-action="shift-cell" data-w="${w.id}" data-d="${d}" ${MS.edit()?'':'disabled'}>${s?`<b>${esc(s.s)}–${esc(s.e)}</b><small>${f1(C.shiftH(s))} ч</small>`:'Выходной'}</button></td>`}).join('')}
  <td class="srow-sum">${f1(C.hours(w))}</td></tr>`}).join('')}</tbody>`;
 chart(av,rq)}
function shiftModal(wid,d){if(!MS.guard())return;const w=MS.wrk(wid);if(!w)return;const s=(w.shifts||{})[d];
 MS.openM('shift',`<div class="mh"><span class="ptitle">${esc(w.name)} · ${D.DAYS[d]}</span><button class="btn btn-icon btn-sm btn-ghost" data-action="modal-close">${ic('x',15)}</button></div>
 <div class="mb" style="display:flex;flex-direction:column;gap:12px">
  <div class="presets"><button class="btn btn-sm" data-action="shift-preset" data-w="${wid}" data-d="${d}" data-s="${C.R().dayStart}" data-e="${C.R().dayEnd}">День ${C.R().dayStart}–${C.R().dayEnd}</button>
   <button class="btn btn-sm" data-action="shift-preset" data-w="${wid}" data-d="${d}" data-s="09:00" data-e="18:00">09–18</button>
   <button class="btn btn-sm" data-action="shift-preset" data-w="${wid}" data-d="${d}" data-s="20:00" data-e="08:00">Ночь 20–08</button>
   <button class="btn btn-sm btn-danger" data-action="shift-preset" data-w="${wid}" data-d="${d}" data-s="" data-e="">Выходной</button></div>
  <form id="shiftForm" data-w="${wid}" data-d="${d}" style="display:flex;flex-direction:column;gap:11px">
   <div class="g2"><div class="fg"><label>Начало</label><input type="time" name="s" value="${esc(s?s.s:C.R().dayStart)}" step="900"></div>
    <div class="fg"><label>Конец</label><input type="time" name="e" value="${esc(s?s.e:C.R().dayEnd)}" step="900"></div></div>
   <div class="hint2">${ic('info',14)}<span>Ночная смена через полночь считается корректно. Пустые поля — выходной.</span></div>
   <div class="mf" style="padding:0;border:none"><button type="button" class="btn btn-ghost" data-action="modal-close">Отмена</button><button class="btn btn-primary">${ic('check',14)} Применить</button></div></form></div>`,480)}
MS.onSubmit('shiftForm',async(form,fd)=>{if(!MS.guard())return;const w=MS.wrk(form.dataset.w),d=+form.dataset.d;if(!w)return;
 const s=String(fd.get('s')||''),en=String(fd.get('e')||''),bf=MS.snap(['workers'],{workers:[w.id]});
 w.shifts={...(w.shifts||{})};if(s&&en)w.shifts[d]={s,e:en};else delete w.shifts[d];
 MS.render();try{await MS.db.saveWrk(w);MS.pushU('смена',bf);MS.db.log('staff',`Смена ${w.name} · ${D.DAYS[d]}`,s&&en?`${s}–${en}`:'выходной');
  MS.closeM();MS.toast('Смена обновлена','ok',{timeout:2200})}catch(e){MS.errT('Ошибка',e)}});
MS.act('shift-cell',el=>shiftModal(el.dataset.w,+el.dataset.d));
MS.act('shift-preset',async el=>{if(!MS.guard())return;const w=MS.wrk(el.dataset.w),d=+el.dataset.d;if(!w)return;
 const bf=MS.snap(['workers'],{workers:[w.id]});w.shifts={...(w.shifts||{})};
 if(el.dataset.s)w.shifts[d]={s:el.dataset.s,e:el.dataset.e};else delete w.shifts[d];
 MS.render();try{await MS.db.saveWrk(w);MS.pushU('смена',bf);MS.closeM();MS.toast('Смена обновлена','ok',{timeout:2000})}catch(e){MS.errT('Ошибка',e)}});
MS.act('shift-template',async el=>{if(!MS.guard())return;const ws=scope().filter(w=>w.status==='active');
 if(!ws.length){MS.toast('Нет активных работников','warn');return}
 const bf=MS.snap(['workers'],{workers:ws.map(w=>w.id)}),t=el.dataset.t,s=C.R().dayStart,e2=C.R().dayEnd;
 ws.forEach(w=>{w.shifts=t==='52'?{0:{s,e:e2},1:{s,e:e2},2:{s,e:e2},3:{s,e:e2},4:{s,e:e2}}:{0:{s,e:e2},1:{s,e:e2},4:{s,e:e2},5:{s,e:e2}}});
 MS.render();try{for(const w of ws)await MS.db.saveWrk(w);MS.pushU('шаблон смен',bf);MS.db.log('staff','Шаблон '+(t==='52'?'5/2':'2/2'),ws.length+' работников');
  MS.toast(`Шаблон применён к ${ws.length}`,'ok',{action:{label:'Отменить',fn:MS.undo}})}catch(e){MS.errT('Ошибка',e)}});
MS.act('shift-clear',async()=>{if(!MS.guard())return;const ws=scope(),bf=MS.snap(['workers'],{workers:ws.map(w=>w.id)});
 ws.forEach(w=>w.shifts={});MS.render();
 try{for(const w of ws)await MS.db.saveWrk(w);MS.pushU('очистка смен',bf);MS.toast('Смены очищены','danger',{action:{label:'Отменить',fn:MS.undo}})}catch(e){MS.errT('Ошибка',e)}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.tf;if(k==='sch.scope'){S.ui.sch.scope=e.target.value;render()}});
MS.registerTab({id:'sched',title:'Графики',icon:'calendar',mount,render});
MS.tabs.sched={render};
})();
