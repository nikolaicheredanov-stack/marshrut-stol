/* Слой данных: Supabase + локальный режим, миграции возможностей, realtime, undo-restore, демо-данные */
MS.db=(function(){
const {S,U,D}=MS,{uid,esc,polyName}=U,C=MS.calc;
const SUPA_URL='https://hsmybrgkihkruymmozvo.supabase.co';
const SUPA_KEY='sb_publishable_-AunYyOpuXRDFCiaQQQjuA_gDyIt';
const CK='ms.cfg.v9',DK='ms.local.v9',LEGACY=['ms.cfg.v9','ms.cfg.v8','ms.cfg.v7','ms.cfg.v6','ms.supabase.cfg'];
const cfg=(()=>{let best={url:SUPA_URL,key:SUPA_KEY};LEGACY.forEach(k=>{try{const s=JSON.parse(localStorage.getItem(k)||'null');if(s&&typeof s.key==='string'&&s.key.length>best.key.length)best={url:s.url||best.url,key:s.key}}catch(e){}});return best})();
let sb=null,cloud=false,mute=0,chan=null,conn={state:'load',text:'Проверяем базу…',sub:''};
const muteNow=()=>{mute=Date.now()+1200};
const M={
 job:{f:r=>({id:r.id,type:r.type,doc:r.doc,client:r.client||'',contact:r.contact||'',phone:r.phone||'',address:r.address,lat:r.lat,lng:r.lng,pieces:r.pieces||0,pallets:r.pallets||0,weight:+r.weight||0,volWeight:+r.vol_weight||0,len:r.len_cm||0,wid:r.wid_cm||0,hei:r.hei_cm||0,windowFrom:r.window_from||'',windowTo:r.window_to||'',cargo:r.cargo||'',note:r.note||'',vehicleId:r.vehicle_id,routeOrder:r.route_order}),
  t:j=>{const o={id:j.id,type:j.type,doc:j.doc,contact:j.contact||null,phone:j.phone||null,address:j.address,lat:j.lat,lng:j.lng,pieces:U.num(j.pieces),pallets:U.num(j.pallets),weight:U.num(j.weight),vol_weight:U.num(j.volWeight),cargo:j.cargo||null,note:j.note||null,vehicle_id:j.vehicleId||null,route_order:j.routeOrder??null};
   if(S.cap.client)o.client=j.client||null;if(S.cap.win){o.window_from=j.windowFrom||null;o.window_to=j.windowTo||null}
   if(S.cap.dim){o.len_cm=U.num(j.len);o.wid_cm=U.num(j.wid);o.hei_cm=U.num(j.hei)}return o}},
 veh:{f:r=>({id:r.id,name:r.name,type:r.type,workerId:r.worker_id,warehouseId:r.warehouse_id||null,plate:r.plate||'',capPieces:r.cap_pieces||0,capPallets:r.cap_pallets||0,capWeight:+r.cap_weight||0,capVolume:+r.cap_volume||0,color:r.color,status:r.status,note:r.note||'',showRoute:r.show_route!==false,expanded:r.expanded!==false,route:[]}),
  t:v=>{const o={id:v.id,name:v.name,type:v.type,worker_id:v.workerId||null,plate:v.plate||null,cap_pieces:U.num(v.capPieces),cap_pallets:U.num(v.capPallets),cap_weight:U.num(v.capWeight),color:v.color,status:v.status,note:v.note||null,show_route:v.showRoute!==false,expanded:v.expanded!==false};
   if(S.cap.vehWh)o.warehouse_id=v.warehouseId||null;if(S.cap.vol)o.cap_volume=U.num(v.capVolume);return o}},
 wrk:{f:r=>({id:r.id,name:r.name,position:r.position,phone:r.phone||'',tabNo:r.tab_no||'',employment:r.employment||'staff',status:r.status,color:r.color,note:r.note||'',shifts:r.shifts||{}}),
  t:w=>{const o={id:w.id,name:w.name,position:w.position,phone:w.phone||null,tab_no:w.tabNo||null,employment:w.employment,status:w.status,color:w.color,note:w.note||null};if(S.cap.shifts)o.shifts=w.shifts||{};return o}},
 wh:{f:r=>({id:r.id,name:r.name,address:r.address,lat:r.lat,lng:r.lng,contact:r.contact||'',phone:r.phone||'',hours:r.hours||'',color:r.color||'#22D3EE',status:r.status||'active',note:r.note||''}),
  t:w=>({id:w.id,name:w.name,address:w.address,lat:w.lat,lng:w.lng,contact:w.contact||null,phone:w.phone||null,hours:w.hours||null,color:w.color,status:w.status,note:w.note||null})},
 zone:{f:r=>({id:r.id,name:r.name,color:r.color,vehicleId:r.vehicle_id,warehouseId:r.warehouse_id||null,visible:r.visible!==false,geojson:r.geojson,layerId:r.layer_id||null,layerName:r.layer_name||'',fIndex:r.feature_index??0,props:r.props||(r.geojson&&r.geojson.properties)||{}}),
  t:z=>{const o={id:z.id,name:z.name,color:z.color,vehicle_id:z.vehicleId||null,visible:z.visible!==false,geojson:z.geojson};
   if(S.cap.zoneWh)o.warehouse_id=z.warehouseId||null;
   if(S.cap.zoneLayer){o.layer_id=z.layerId||null;o.layer_name=z.layerName||null;o.feature_index=z.fIndex??0;o.props=z.props||{}}return o}},
 prof:{f:r=>({id:r.id,name:r.name,role:r.role,position:r.position||'',phone:r.phone||'',active:r.active!==false,createdAt:r.created_at,lastLogin:r.last_login}),
  t:p=>({id:p.id,name:p.name,role:p.role,position:p.position||null,phone:p.phone||null,active:p.active!==false})}};
function seed(){
 const W=(id,name,address,lat,lng,contact,phone,hours,color,status,note)=>({id,name,address,lat,lng,contact,phone,hours,color,status,note});
 const warehouses=[W('h1','Склад Север · Химки','Химки, ул. Транспортная, 12',55.8945,37.4302,'Диспетчерская Север','+7 (495) 574-20-10','08:00–20:00','#22D3EE','active','Кросс-док, 2 рампы'),
 W('h2','Склад Юго-Восток · Котельники','Котельники, ул. Сосновая, 5',55.6592,37.858,'Игорь Панов','+7 (495) 978-30-40','07:00–22:00','#A8E63C','active','Изотерм +2…+8'),
 W('h3','Склад Юг · Домодедово','Домодедово, Каширское ш., 3А',55.4402,37.7644,'Склад «Юг-Логистик»','+7 (495) 960-44-12','08:00–20:00','#FFB020','active','Приём паллет до 18:00'),
 W('h4','Хаб Центр · Варшавское','Москва, Варшавское ш., 125с1',55.6407,37.6152,'Сергей Батурин','+7 (925) 909-31-66','круглосуточно','#F45BD8','active','Курьерский хаб'),
 W('h5','Резерв · Подольск','Подольск, ул. Кирова, 42',55.4312,37.5457,'—','—','по запросу','#8B7CFF','closed','Резервная площадка')];
 const J=(doc,type,client,contact,phone,address,lat,lng,pieces,pallets,weight,vw,l,wi,h,wf,wt,cargo)=>({id:uid(),doc,type,client,contact,phone,address,lat,lng,pieces,pallets,weight,volWeight:vw,len:l,wid:wi,hei:h,windowFrom:wf,windowTo:wt,cargo,note:'',vehicleId:null,routeOrder:null});
 const jobs=[J('НК-104512','delivery','ООО «АкваДом»','Ольга Мельник','+7 (915) 302-44-18','Химки, ул. Ленинградская, 29',55.8893,37.445,6,0,84,140,60,40,45,'09:00','14:00','Смесители и сантехника'),
 J('НК-104518','delivery','ТС «СтройБаза»','Андрей Лосев','+7 (926) 771-05-93','Долгопрудный, Лихачёвский пр-т, 9',55.9384,37.51,12,1,210,380,120,80,110,'08:00','12:00','Лакокрасочные материалы'),
 J('ЗК-20831','pickup','Кофейня «Утро»','Ирина Штерн','+7 (903) 615-22-40','Красногорск, ул. Павшинская, 4',55.8226,37.3706,3,0,46,60,50,40,40,'10:00','17:00','Возврат: кофемашины'),
 J('НК-104521','delivery','АО «ДатаЛайн»','Пётр Зимин','+7 (925) 480-31-07','Москва, Ленинградский пр-т, 39с79',55.7943,37.5596,8,0,120,210,60,60,80,'09:00','18:00','Серверные комплектующие'),
 J('НК-104507','delivery','ИП Юрченко','Наталья Юрченко','+7 (916) 904-12-55','Люберцы, Октябрьский пр-т, 112',55.6865,37.8967,10,0,95,160,80,60,60,'08:00','13:00','Упаковка и плёнка'),
 J('ЗК-20840','pickup','Магазин «Гвоздь»','Олег Ким','+7 (495) 978-30-21','Котельники, ул. Сосновая, 5',55.6592,37.858,4,0,62,70,60,40,50,'','','Возврат инструмента'),
 J('НК-104529','delivery','ООО «Керамика+»','Виктор Савельев','+7 (926) 040-77-19','Реутов, ул. Ленина, 12',55.7519,37.8556,5,1,140,320,120,80,90,'11:00','16:00','Плитка керамическая'),
 J('НК-104533','delivery','Ателье «Силуэт»','Анна Соловьёва','+7 (985) 220-64-31','Москва, ул. Тверская, 12с1',55.7649,37.6053,2,0,18,24,40,30,20,'10:00','15:00','Документы и образцы'),
 J('ЗК-20845','pickup','Кафе «Веранда»','Марк Левин','+7 (495) 640-18-90','Москва, ул. Арбат, 24',55.7494,37.5912,6,0,54,88,60,50,50,'14:00','19:00','Посуда для возврата'),
 J('НК-104536','delivery','Книжный «Азбука»','Дарья Клюева','+7 (926) 811-35-72','Москва, Пятницкая ул., 32',55.7401,37.6276,3,0,27,35,50,40,35,'','','Книги, печать'),
 J('НК-104540','delivery','Сеть «ТехноПолис»','Роман Аверин','+7 (916) 552-08-64','Москва, Кутузовский пр-т, 32',55.7414,37.5344,9,1,230,410,120,80,140,'09:00','13:00','Бытовая техника'),
 J('ЗК-20852','pickup','Лаборатория «Геликс»','Приёмка','+7 (495) 330-27-14','Москва, Профсоюзная ул., 61А',55.6559,37.5407,2,0,12,30,40,30,30,'08:00','11:00','Мед. расходники'),
 J('НК-104544','delivery','ООО «СветТрейд»','Георгий Ахмедов','+7 (925) 118-42-06','Москва, Ленинский пр-т, 45',55.7006,37.5878,7,0,160,240,100,60,60,'12:00','18:00','Светильники LED'),
 J('НК-104548','delivery','ЗооСеть «Лапа»','Светлана Ежова','+7 (915) 774-29-83','Мытищи, ул. Мира, 32',55.9105,37.7361,14,2,320,520,120,100,120,'09:00','15:00','Корм для животных'),
 J('ЗК-20857','pickup','ОКБ «Стрела»','Ирина Рой','+7 (495) 516-80-44','Королёв, пр-т Космонавтов, 12',55.9222,37.8544,4,0,88,120,80,60,60,'10:00','16:00','Приборы в сервис'),
 J('НК-104551','delivery','АвтоГАЗ Сервис','Алексей Гром','+7 (926) 390-15-27','Балашиха, ш. Энтузиастов, 30',55.7963,37.9382,11,1,260,430,120,80,100,'08:00','14:00','Автозапчасти ГАЗ'),
 J('НК-104555','delivery','Отель «Уют»','Мария Ковач','+7 (916) 208-51-39','Подольск, ул. Кирова, 42',55.4312,37.5457,8,1,190,310,120,80,90,'11:00','17:00','Текстиль для отеля'),
 J('ЗК-20861','pickup','Склад «Юг-Логистик»','Приёмка','+7 (495) 960-44-12','Домодедово, Каширское ш., 3А',55.4402,37.7644,16,3,410,620,120,100,150,'07:00','12:00','Паллеты с товаром'),
 J('НК-104559','delivery','Зоомагазин «Хвост»','Тимур Валеев','+7 (903) 774-60-25','Видное, Советская ул., 8',55.5527,37.7027,5,0,72,110,60,40,50,'','','Зоотовары'),
 J('НК-104562','delivery','Бьюти-склад «Ирис»','Полина Рощина','+7 (925) 664-19-08','Одинцово, Можайское ш., 71',55.6789,37.2636,6,0,130,200,80,60,60,'10:00','16:00','Косметика'),
 J('ЗК-20866','pickup','ТЦ «Кунцево Плаза»','Администрация','+7 (495) 988-02-73','Москва, ул. Ярцевская, 27',55.7402,37.4128,3,0,35,52,50,40,40,'13:00','20:00','Образцы'),
 J('НК-104567','delivery','Офис «Синара»','Вера Ланская','+7 (916) 402-77-51','Москва, пр-т Вернадского, 86Д',55.6621,37.4823,4,0,58,90,60,40,40,'09:00','18:00','Канцтовары'),
 J('НК-104570','delivery','Детский мир «Кроха»','Денис Крылов','+7 (926) 153-88-40','Коммунарка, ул. А. Монаховой, 94',55.5716,37.47,9,1,205,340,130,80,110,'10:00','14:00','Детские коляски'),
 J('ЗК-20871','pickup','Склад «Южный порт»','Сергей Батурин','+7 (925) 909-31-66','Москва, Варшавское ш., 125с1',55.6407,37.6152,12,2,350,500,120,100,130,'08:00','13:00','Оборудование'),
 J('НК-104574','delivery','Выставка «ЭкспоСтенд»','Артём Селиванов','+7 (915) 020-48-73','Москва, ул. Складочная, 1с18',null,null,3,0,41,66,120,60,60,'','','Стенды выставочные'),
 J('НК-104578','delivery','Типография «Оттиск»','Ксения Малинина','+7 (985) 640-90-17','Москва, ул. Правды, 24с3',55.7883,37.5793,2,0,16,22,40,30,25,'09:00','17:00','Полиграфия')];
 const sh52=()=>({0:{s:'09:00',e:'18:00'},1:{s:'09:00',e:'18:00'},2:{s:'09:00',e:'18:00'},3:{s:'09:00',e:'18:00'},4:{s:'09:00',e:'18:00'}});
 const sh22=()=>({0:{s:'08:00',e:'20:00'},1:{s:'08:00',e:'20:00'},4:{s:'08:00',e:'20:00'},5:{s:'08:00',e:'20:00'}});
 const workers=[{id:'w1',name:'Сергей Ковалёв',position:'driver',phone:'+7 (925) 640-18-32',tabNo:'Т-0101',employment:'staff',status:'active',color:'#FFB020',note:'Категории B, C',shifts:sh22()},
 {id:'w2',name:'Марина Царёва',position:'driver',phone:'+7 (916) 208-77-45',tabNo:'Т-0102',employment:'staff',status:'active',color:'#22D3EE',note:'Изотерм',shifts:sh52()},
 {id:'w3',name:'Павел Гусев',position:'driver',phone:'+7 (903) 555-90-12',tabNo:'Т-0103',employment:'staff',status:'active',color:'#A8E63C',note:'',shifts:sh52()},
 {id:'w4',name:'Илья Сомов',position:'courier',phone:'+7 (926) 311-04-68',tabNo:'Т-0104',employment:'contract',status:'active',color:'#F45BD8',note:'Авто + метро',shifts:{0:{s:'12:00',e:'20:00'},1:{s:'12:00',e:'20:00'},2:{s:'12:00',e:'20:00'},3:{s:'12:00',e:'20:00'},4:{s:'12:00',e:'20:00'},5:{s:'12:00',e:'18:00'}}},
 {id:'w5',name:'Дмитрий Лапин',position:'driver',phone:'+7 (917) 442-19-05',tabNo:'Т-0105',employment:'staff',status:'vacation',color:'#8B7CFF',note:'Отпуск',shifts:{}},
 {id:'w6',name:'Ольга Ким',position:'forwarder',phone:'+7 (985) 220-71-33',tabNo:'Т-0106',employment:'staff',status:'active',color:'#FF6257',note:'Сборные грузы',shifts:sh52()},
 {id:'w7',name:'Артём Носов',position:'courier',phone:'+7 (903) 118-52-40',tabNo:'Т-0107',employment:'contract',status:'active',color:'#2FE6A8',note:'Пеший/метро',shifts:{1:{s:'16:00',e:'22:00'},3:{s:'16:00',e:'22:00'},5:{s:'11:00',e:'19:00'},6:{s:'11:00',e:'19:00'}}}];
 const V=(id,name,type,workerId,warehouseId,plate,cp,cpl,cw,cv,color,status,note,ex)=>({id,name,type,workerId,warehouseId,plate,capPieces:cp,capPallets:cpl,capWeight:cw,capVolume:cv,color,status,note,showRoute:true,expanded:ex,route:[]});
 const vehicles=[V('v1','ГАЗель Next · фургон','van','w1','h1','А 412 КМ 777',120,6,1500,16,'#FFB020','active','Гидроборт',true),
 V('v2','Соболь NN · изотерм','isotherm','w2','h2','В 083 ОР 750',80,4,900,9,'#22D3EE','active','+2…+8',true),
 V('v3','Ford Transit','van','w3','h3','Е 517 ТУ 799',100,5,1200,12,'#A8E63C','active','',true),
 V('v4','Курьер · авто + метро','courier','w4','h4','—',12,0,60,1,'#F45BD8','active','До 15 кг',false),
 V('v5','Hyundai Porter · тент','tent','w5','h1','К 220 НВ 797',110,6,1400,15,'#8B7CFF','repair','Ремонт',false)];
 [0,1,2,3].forEach(i=>{jobs[i].vehicleId='v1';jobs[i].routeOrder=i+1});[4,5,6].forEach((i,k)=>{jobs[i].vehicleId='v2';jobs[i].routeOrder=k+1});
 const F=(desc,coords)=>({type:'Feature',properties:{description:desc},geometry:{type:'Polygon',coordinates:[coords]}});
 const mk=(id,desc,color,vid,wid,li,ln,fi,coords)=>({id,name:desc,color,vehicleId:vid,warehouseId:wid,visible:true,layerId:li,layerName:ln,fIndex:fi,props:{description:desc},geojson:F(desc,coords)});
 const zones=[mk('z1','Химки — центр','#FFB020','v1','h1','L1','Север · Химки — Долгопрудный',0,[[37.36,55.855],[37.50,55.855],[37.52,55.905],[37.40,55.915],[37.34,55.885],[37.36,55.855]]),
 mk('z2','Долгопрудный','#A8E63C',null,'h1','L1','Север · Химки — Долгопрудный',1,[[37.46,55.915],[37.58,55.915],[37.60,55.965],[37.47,55.97],[37.44,55.94],[37.46,55.915]]),
 mk('z3','Красногорск — Павшино','#8B7CFF',null,null,'L1','Север · Химки — Долгопрудный',2,[[37.28,55.79],[37.42,55.79],[37.44,55.845],[37.31,55.85],[37.26,55.82],[37.28,55.79]]),
 mk('z4','Люберцы','#22D3EE','v2','h2','L2','Юго-Восток · Люберцы — Реутов',0,[[37.84,55.645],[37.97,55.645],[37.99,55.715],[37.87,55.72],[37.82,55.685],[37.84,55.645]]),
 mk('z5','Котельники','#F45BD8',null,'h2','L2','Юго-Восток · Люберцы — Реутов',1,[[37.80,55.63],[37.90,55.63],[37.92,55.675],[37.82,55.68],[37.78,55.655],[37.80,55.63]]),
 mk('z6','Реутов','#FF6257',null,null,'L2','Юго-Восток · Люберцы — Реутов',2,[[37.82,55.725],[37.93,55.725],[37.95,55.785],[37.84,55.79],[37.80,55.755],[37.82,55.725]])];
 const profiles=[{id:'demo-admin',name:'Ирина Соколова',role:'admin',position:'Начальник транспортного отдела',phone:'+7 (916) 204-11-90',active:true,createdAt:Date.now()},
 {id:'demo-disp',name:'Павел Гусев',role:'dispatcher',position:'Старший диспетчер',phone:'+7 (903) 555-90-12',active:true,createdAt:Date.now()},
 {id:'demo-view',name:'Анна Крылова',role:'viewer',position:'Клиентский отдел',phone:'+7 (985) 640-22-17',active:true,createdAt:Date.now()}];
 return{jobs,vehicles,workers,warehouses,zones,profiles,log:[],views:[],rules:{...D.DEF_RULES},set:{theme:'night',base:'night',routes:true,zones:true,wh:true,zlab:true,hint:false,heavy:'all'}}}
function lLoad(){try{const r=localStorage.getItem(DK);if(r){const d=JSON.parse(r);if(d&&Array.isArray(d.jobs)&&Array.isArray(d.warehouses))return d}}catch(e){}
 for(const k of ['ms.local.v8','ms.local.v7']){try{const o=localStorage.getItem(k);if(o){const d=JSON.parse(o);if(d&&Array.isArray(d.jobs)&&Array.isArray(d.warehouses)){localStorage.setItem(DK,o);return d}}}catch(e){}}
 const s=seed();try{localStorage.setItem(DK,JSON.stringify(s))}catch(e){}return s}
function lSave(){try{localStorage.setItem(DK,JSON.stringify({jobs:S.jobs,vehicles:S.vehicles,workers:S.workers,warehouses:S.warehouses,zones:S.zones,profiles:S.profiles,log:S.log.slice(0,300),views:S.views,rules:S.rules,set:S.set}));
 const e=U.$('#saveState');if(e)e.textContent='Локально · '+U.tRu()}catch(e){}}
async function probe(){if(!cloud){Object.keys(S.cap).forEach(k=>S.cap[k]=true);return}
 const q=[['warehouses','id','wh'],['vehicles','warehouse_id','vehWh'],['zones','warehouse_id','zoneWh'],['zones','layer_id','zoneLayer'],['jobs','client','client'],['jobs','window_from','win'],['jobs','len_cm','dim'],['workers','shifts','shifts'],['rules','id','rules'],['vehicles','cap_volume','vol']];
 const res=await Promise.all(q.map(([t,c])=>sb.from(t).select(c).limit(1)));q.forEach((_,i)=>S.cap[q[i][2]]=!res[i].error)}
async function load(){
 if(!cloud){const d=lLoad();S.jobs=d.jobs;S.vehicles=d.vehicles;S.workers=d.workers;S.warehouses=d.warehouses;S.zones=d.zones;S.profiles=d.profiles||[];S.log=d.log||[];S.views=d.views||[];
  S.rules={...D.DEF_RULES,...(d.rules||{})};Object.assign(S.set,d.set||{});Object.keys(S.cap).forEach(k=>S.cap[k]=true);C.areaCache.clear();C.recompute();await explode();await healNames();return}
 await probe();
 const [j,v,w,z,p,l,vw,st]=await Promise.all([sb.from('jobs').select('*').order('route_order',{ascending:true,nullsFirst:false}),sb.from('vehicles').select('*').order('name'),sb.from('workers').select('*').order('name'),sb.from('zones').select('*').order('created_at'),sb.from('profiles').select('*'),sb.from('activity_log').select('*').order('created_at',{ascending:false}).limit(200),sb.from('saved_views').select('*'),sb.from('user_settings').select('settings').eq('user_id',S.me.id).maybeSingle()]);
 const er=j.error||v.error||w.error||z.error||p.error;if(er)throw new Error(er.message);
 S.jobs=j.data.map(M.job.f);S.vehicles=v.data.map(M.veh.f);S.workers=w.data.map(M.wrk.f);S.zones=z.data.map(M.zone.f);
 S.profiles=(p.data||[]).map(M.prof.f);S.log=(l.data||[]).map(r=>({id:r.id,ts:r.created_at,userId:r.user_id,kind:r.kind,text:r.text,detail:r.detail}));
 S.views=(vw.data||[]).map(r=>({id:r.id,name:r.name,f:r.filters}));if(st.data&&st.data.settings)Object.assign(S.set,st.data.settings);
 S.warehouses=[];if(S.cap.wh){const{data}=await sb.from('warehouses').select('*').order('name');S.warehouses=(data||[]).map(M.wh.f)}
 if(S.cap.rules){const{data}=await sb.from('rules').select('data').eq('id',1).maybeSingle();if(data&&data.data)S.rules={...D.DEF_RULES,...data.data}}
 C.areaCache.clear();C.recompute();await explode();await healNames();const e=U.$('#saveState');if(e)e.textContent='Supabase · '+U.tRu()}
async function explode(){const olds=S.zones.filter(z=>z.geojson&&z.geojson.type!=='Feature');if(!olds.length)return;
 const news=[],rm=[];
 olds.forEach(z=>{rm.push(z.id);const fs=U.feats(z).filter(f=>f.geometry&&/Polygon/.test(f.geometry.type));
  fs.forEach((f,i)=>{const props=f.properties||{},pn=polyName(props,fs.length>1?`${z.name} · полигон ${i+1}`:z.name),gw=C.whInFeat(f);
   news.push({id:uid(),name:pn.name,color:fs.length>1?D.PAL[(S.zones.length+i)%8]:z.color,vehicleId:z.vehicleId||null,warehouseId:z.warehouseId||(gw&&gw.id)||null,
    visible:z.visible!==false,geojson:f,layerId:z.layerId||z.id,layerName:z.layerName||z.name,fIndex:i,props})})});
 S.zones=S.zones.filter(z=>!rm.includes(z.id)).concat(news);C.areaCache.clear();
 try{if(cloud){if(news.length){const{error}=await sb.from('zones').insert(news.map(M.zone.t));if(error)throw error}
   const{error}=await sb.from('zones').delete().in('id',rm);if(error)throw error}else lSave();
  log('rules','Зоны разбиты на полигоны',news.length+' полигонов · имена из description');
  MS.toast(`Зоны разделены на полигоны: <b class="mono">${news.length}</b><small>Названия взяты из description</small>`,'ok',{timeout:7000})}catch(e){MS.errT('Не удалось разделить зоны',e)}
 MS.geo.invalidate()}
async function healNames(){const ch=[];
 S.zones.forEach(z=>{const props=z.props&&Object.keys(z.props).length?z.props:((U.feats(z)[0]||{}).properties||{});
  if(!z.props||!Object.keys(z.props).length)z.props=props;
  const pn=polyName(props,null);if(!pn.name)return;
  const auto=/· полигон \d+$/.test(z.name)||z.name===z.layerName||!z.name;
  if(auto&&z.name!==pn.name){z.name=pn.name;ch.push(z)}});
 if(!ch.length)return;MS.geo.invalidate();
 try{for(const z of ch)await saveZone(z);log('rules','Названия полигонов из description',ch.length+' шт.')}catch(e){}}
async function saveJobs(a){if(!a.length)return;muteNow();if(!cloud){lSave();return}const{error}=await sb.from('jobs').upsert(a.map(M.job.t));if(error)throw new Error(error.message)}
async function insJobs(a){if(!a.length)return;muteNow();if(!cloud){S.jobs.push(...a);lSave();return}const{error}=await sb.from('jobs').insert(a.map(M.job.t));if(error)throw new Error(error.message)}
async function delJobs(ids){if(!ids.length)return;muteNow();if(!cloud){lSave();return}const{error}=await sb.from('jobs').delete().in('id',ids);if(error)throw new Error(error.message)}
async function rpc(fn,args){muteNow();if(!cloud){lSave();return}const{error}=await sb.rpc(fn,args);if(error)throw new Error(error.message)}
async function reloadJobs(){if(!cloud)return;const{data}=await sb.from('jobs').select('*');if(data){S.jobs=data.map(M.job.f);C.recompute()}}
async function assign(ids,vid,at){await rpc('assign_jobs',{p_job_ids:ids,p_vehicle_id:vid,p_at:at??null});await reloadJobs()}
async function unassign(ids){await rpc('unassign_jobs',{p_job_ids:ids});await reloadJobs()}
async function reorder(vid,ids){await rpc('reorder_route',{p_vehicle_id:vid,p_job_ids:ids});await reloadJobs()}
async function put(t,map){muteNow();if(!cloud){lSave();return}const{error}=await sb.from(t).upsert(map);if(error)throw new Error(error.message)}
async function del(t,id){muteNow();if(!cloud){lSave();return}const{error}=await sb.from(t).delete().eq('id',id);if(error)throw new Error(error.message)}
const saveVeh=v=>put('vehicles',M.veh.t(v)),delVeh=i=>del('vehicles',i);
const saveWrk=w=>put('workers',M.wrk.t(w)),delWrk=i=>del('workers',i);
const saveWh=w=>{if(cloud&&!S.cap.wh)return Promise.reject(new Error('Нет таблицы warehouses — выполните миграцию 002'));return put('warehouses',M.wh.t(w))};
const delWh=i=>del('warehouses',i);
const saveZone=z=>put('zones',M.zone.t(z)),delZone=i=>del('zones',i);
async function insZones(a){if(!a.length)return;muteNow();if(!cloud){lSave();return}const{error}=await sb.from('zones').insert(a.map(M.zone.t));if(error)throw new Error(error.message)}
async function delZones(ids){if(!ids.length)return;muteNow();if(!cloud){lSave();return}const{error}=await sb.from('zones').delete().in('id',ids);if(error)throw new Error(error.message)}
const saveProf=p=>put('profiles',M.prof.t(p)),delProf=i=>del('profiles',i);
async function saveRules(){muteNow();if(!cloud){lSave();return}if(!S.cap.rules)throw new Error('Нет таблицы rules — выполните миграцию 002');const{error}=await sb.from('rules').upsert({id:1,data:S.rules});if(error)throw new Error(error.message)}
async function log(kind,text,detail){const e={id:uid(),ts:Date.now(),userId:S.me&&S.me.id,kind,text,detail:detail||''};S.log.unshift(e);if(S.log.length>300)S.log.length=300;
 if(!cloud){lSave();return}muteNow();try{await sb.from('activity_log').insert({user_id:S.me.id,kind,text,detail:detail||null})}catch(_){}}
async function saveView(v){muteNow();if(!cloud){lSave();return}const{error}=await sb.from('saved_views').insert({id:v.id,name:v.name,filters:v.f});if(error)throw new Error(error.message)}
async function delView(i){muteNow();if(!cloud){lSave();return}await sb.from('saved_views').delete().eq('id',i)}
async function saveSet(){if(!cloud){lSave();return}muteNow();try{await sb.from('user_settings').upsert({user_id:S.me.id,settings:S.set})}catch(_){}}
async function restore(e){muteNow();const ord=['profiles','workers','warehouses','vehicles','zones','jobs'],rev=[...ord].reverse();
 const mp={jobs:M.job.t,vehicles:M.veh.t,workers:M.wrk.t,warehouses:M.wh.t,zones:M.zone.t,profiles:M.prof.t};
 if(!cloud){rev.forEach(t=>{const ids=e.created[t];if(ids&&ids.length)S[t]=S[t].filter(x=>!ids.includes(x.id))});
  ord.forEach(t=>{const rows=e.before[t];if(rows&&rows.length){const a=S[t];rows.forEach(r=>{const i=a.findIndex(x=>x.id===r.id);i>=0?a[i]=r:a.push(r)})}});
  C.areaCache.clear();C.recompute();lSave();return}
 for(const t of rev){const ids=e.created[t];if(ids&&ids.length){if(t==='warehouses'&&!S.cap.wh)continue;const{error}=await sb.from(t).delete().in('id',ids);if(error)throw new Error(error.message)}}
 for(const t of ord){const rows=e.before[t];if(rows&&rows.length){if(t==='warehouses'&&!S.cap.wh)continue;const{error}=await sb.from(t).upsert(rows.map(mp[t]));if(error)throw new Error(error.message)}}
 await load()}
function sub(){if(!cloud||!sb)return;if(chan)sb.removeChannel(chan);
 const cb=U.deb(async()=>{if(Date.now()<mute)return;try{await load();MS.render()}catch(e){}},400);
 chan=sb.channel('ms');['jobs','vehicles','workers','zones','warehouses','activity_log','rules'].forEach(t=>chan.on('postgres_changes',{event:'*',schema:'public',table:t},cb));chan.subscribe()}
function mkClient(){sb=null;if(!cfg.url||!cfg.key){setConn('warn','Реквизиты базы не заданы');return false}
 if(typeof supabase==='undefined'){setConn('warn','Библиотека Supabase не загрузилась','работает локально');return false}
 try{sb=supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});return true}catch(e){setConn('bad','Ошибка клиента: '+e.message);return false}}
function setConn(state,text,sub){conn={state,text,sub:sub||''};
 const d=U.$('#cdot');if(d)d.className='cdot '+state;const t=U.$('#ctext');if(t)t.textContent=text;const s=U.$('#csub');if(s)s.textContent=conn.sub;
 if(S.ui.tab==='setup'&&MS.defs.setup.built)MS.defs.setup.render()}
async function probeConn(){if(!mkClient())return false;setConn('load','Проверяем базу…');
 try{const c=new AbortController();const t=setTimeout(()=>c.abort(),5000);
  const r=await fetch(cfg.url.replace(/\/$/,'')+'/auth/v1/health',{headers:{apikey:cfg.key},signal:c.signal});clearTimeout(t);
  if(r.ok){setConn('ok','База подключена','можно входить');return true}
  if(r.status===401||r.status===403){setConn('bad','Ключ не принят ('+r.status+')','вставьте полный publishable key');MS.pop('conn',true);U.$('#conn').classList.add('open');return false}
  setConn('warn','База ответила '+r.status);return false}
 catch(e){setConn('warn','Нет соединения с базой','демо-режим доступен');return false}}
return{cfg,M,seed,lLoad,lSave,load,saveJobs,insJobs,delJobs,assign,unassign,reorder,saveVeh,delVeh,saveWrk,delWrk,saveWh,delWh,
 saveZone,delZone,insZones,delZones,saveProf,delProf,saveRules,log,saveView,delView,saveSet,restore,sub,mkClient,probeConn,setConn,
 client:()=>sb,cloud:()=>cloud,setCloud:v=>{cloud=v},conn:()=>conn,needMig:()=>cloud&&Object.values(S.cap).some(v=>!v),
 CK,DK,supa:{url:SUPA_URL,key:SUPA_KEY}};
})();
