const $=id=>document.getElementById(id),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const b=(s,f,c='')=>'<button class="'+c+'" onclick="'+f+'">'+s+'</button>',row=(...a)=>'<div class="row">'+a.join('')+'</div>'
const field=(id,t,v='',multi=false)=>'<label>'+t+(multi?'<textarea id="'+id+'">'+esc(v)+'</textarea>':'<input id="'+id+'" value="'+esc(v)+'">')+'</label>'
const val=id=>$(id).value.trim(),check=(id,t,v)=>'<label><input type="checkbox" id="'+id+'" '+(v?'checked':'')+'>'+t+'</label><br>'
const db=migrate(JSON.parse(Android.read()||'{}'))
let p,trial,revision
function loadProfile(){p=db.profiles[db.active]||{rev:0,kit:{},rules:[],lang:'rus'}}
loadProfile()
function save(next=p){
 const fresh={...db,profiles:{...db.profiles,[db.active]:next}}
 if(!Android.save(JSON.stringify(fresh))){alert('Ошибка записи');throw Error()}
 Object.assign(db,fresh);p=next
}
const icons={
home:'M12 3 3 7v6l3 5 6 4 6-4 3-5V7Z M12 8v8 M8 12h8',
gear:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
build:'M5 4v16 M12 4v16 M19 4v16 M2 9h6 M9 15h6 M16 8h6',
scan:'M3 9V4h5 M16 4h5v5 M3 15v5h5 M16 20h5v-5 M3 12h18',
bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',
find:'M11 4a7 7 0 1 0 .01 14A7 7 0 0 0 11 4 M16 16l5 5 M8 11h6 M11 8v6',
helm:'M4 18V9a8 8 0 1 1 16 0v9l-6 3v-8l4-3H6l4 3v8Z',
body:'M8 3 2 6l2 6 3-1v10h10V11l3 1 2-6-6-3q-4 6-8 0Z',
hand:'M7 19 3 12q0-3 3-1l2 2V5q1-3 3 0v5-7q2-2 3 0v7-5q2-2 3 0v6-3q2-2 3 0v6l-3 6H8Z',
legs:'M6 3h12l2 18h-6l-2-11-2 11H4Z M6 7h12',
boot:'M5 3h11l-2 11 6 3v4H4l3-8Z M6 7h9',
sword:'M5 19 19 5 M3 15l6 6 M8 13l8-10h5v5L11 16',
orb:'M12 4a7 7 0 1 0 .01 14A7 7 0 0 0 12 4 M8 21h8 M12 8l3 3-3 3-3-3Z',
neck:'M3 3q2 8 9 10 7-2 9-10 M12 13l4 4-4 5-4-5Z',
ring:'M12 8a7 7 0 1 0 .01 14A7 7 0 0 0 12 8 M8 4l4 4 4-4-2-2h-4Z'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
function page(title,s,tab=''){
 stopScan()
 const main=document.querySelector('main')
 main.className=tab==='scan'?'camera':''
 main.innerHTML='<header><span>'+icon('bolt')+' Build Helper <em>D4</em></span>'+(tab==='home'?'<select aria-label="Язык игры" id="lang"><option value="rus">RU</option><option value="eng">EN</option></select>':b('К герою','home()','mini'))+'</header>'+(title?'<h1>'+title+'</h1>':'')+s+
 (tab==='scan'?'':'<nav>'+[['home','Герой','home()'],['gear','Предметы','gear()'],['find','Находка','findItem()'],['build','Билд','buildPage()']].map(([k,t,f])=>b(icon(k)+t,f,k===tab?'active':'')).join('')+'</nav>')
 scrollTo(0,0)
}
function backHome(){home()}
function count(){return Object.values(p.kit).filter(x=>x.complete||x.empty||x.na).length}
function nextSlot(start=0){return slots.findIndex((_,i)=>i>=start&&!p.kit[i]?.complete&&!p.kit[i]?.empty&&!p.kit[i]?.na)}
function home(){
 let cards=['helm','body','hand','legs','boot','sword','orb','neck','ring','ring'].map((k,i)=>{
 const x=p.kit[i],ok=x?.complete||x?.empty
 return '<button aria-label="'+slots[i]+'" class="slot '+(ok?'done':i===nextSlot()?'next':'')+'" onclick="'+(x?.na?'gear()':x?'edit('+i+')':'scan('+i+',true)')+'">'+(x?.na?'—':icon(k))+(i>7?'<small>'+(i-7)+'</small>':'')+'</button>'
 }).join('')
 page('','<div class="eyebrow">PS5　 /　 Сезон '+esc(db.active.replace(' / —',''))+'</div><h1>Волшебница</h1><div class="skill">'+icon('bolt')+' Шаровая молния</div>'+
 '<section class="kit"><div class="line"><strong>Экипировка</strong><span>'+count()+' / 10</span></div><div class="slots">'+cards+'</div><small>'+(nextSlot()<0?'Все слоты учтены':'Дальше · '+slots[nextSlot()])+'</small></section>'+
 b(icon('scan')+(nextSlot()<0?'Сканировать заново':count()?'Досканировать героя':'Сканировать героя'),'scan(Math.max(0,nextSlot()))','red')+
 b(icon('find')+'Проверить находку','findItem()','violet')+
 (p.undo?b('Отменить последнюю замену','save(undo(p));home()'):'')+
 (p.draft?b('Отложено · '+esc(p.draft.name),'comparePage(p.draft)'):'')+
 '<p class="meta">'+esc(p.variant||'Вариант не выбран')+' · Maxroll не проверен<br>'+(p.time?new Date(p.time).toLocaleString('ru'):'')+'</p>','home')
 $('lang').value=p.lang;$('lang').onchange=()=>save({...p,lang:val('lang')})
}
function gear(){
 page('Экипировка',(nextSlot()<0?'':b('Досканировать','scan(nextSlot())','red'))+slots.map((s,i)=>{
 let x=p.kit[i]
 return '<section><strong>'+s+'</strong><p>'+esc(!x?'Не показано':x.na?'Не применяется':x.empty?'Пусто':x.name+' · '+(x.complete?'проверено':'уточнить')+' · '+x.source)+'</p>'+(x?.na?'':row(b('Правка','edit('+i+')'),b('Камера','scan('+i+',true)'))+b('Пустой слот','emptySlot('+i+')'))+'</section>'
 }).join(''),'gear')
}
function emptySlot(i){if(confirm('Отметить слот пустым?')){save({...change(p,p.rev,i,{empty:true}),undo:null});gear()}}
function findItem(){page('Проверить находку',b('Открыть камеру','scan(-1)','red')+gallery()+b('Ввести вручную','edit(-1)')+'<p>Можно также выбрать «Поделиться» в галерее. Выдели только находку.</p>','find')}
function gallery(){return '<label>Выбрать скриншот<input type="file" accept="image/*" onchange="if(this.files[0])shared(URL.createObjectURL(this.files[0]))"></label>'}
function edit(i,x,raw=''){
 const a=x||p.kit[i]||{}
 page(i<0?'Новая находка':slots[i],(raw?'<details open><summary>Проверь текст</summary><pre>'+esc(raw)+'</pre></details>':'')+
 (i<0?'<label>Тип<select id="type">'+slots.slice(0,9).map((s,k)=>'<option value="'+k+'">'+(k===8?'Кольцо':s)+'</option>').join('')+'</select></label>':'')+
 field('name','Название',a.name)+field('rare','Редкость',a.rare)+field('power','Сила предмета',a.power)+check('two','Двуручное оружие',a.two)+
 field('stats','По свойству на строку · Скорость +8,5% [7-10]',a.stats?.join('\n'),true)+field('effect','Эффект или аспект',a.effect)+field('socket','Гнёзда, камни и руны · ? если неясно',a.socket)+field('upgrade','Улучшения',a.upgrade)+check('full','Проверил всё описание, включая пустые поля',!raw&&a.complete)+b(i<0?'Сравнить':'Сохранить','submitItem('+i+')','red'))
 if(i<0)$('type').value=a.type??''
}
function submitItem(i){
 if(!val('name')||i<0&&!val('type'))return alert('Укажи название и тип')
 let type=i<0?+val('type'):Math.min(8,i)
 let x={id:String(Date.now()),type,name:val('name'),rare:val('rare'),power:val('power'),two:type===5&&$('two').checked,stats:val('stats').split('\n').filter(Boolean),effect:val('effect'),socket:val('socket'),upgrade:val('upgrade'),source:'Вручную',complete:$('full').checked}
 if(!x.rare||x.stats.some(l=>!stat(l))||JSON.stringify(x).includes('?'))x.complete=false
 if(i<0)return comparePage(x)
 save({...change(p,p.rev,i,x),undo:null});gear()
}
function comparePage(x){
 trial=x;revision=p.rev
 page('Примерка','<strong>'+esc(x.name)+'</strong><p>Требования Maxroll не проверены. Сравнение свойств вещей без расчёта DPS.</p>'+
 (x.type===8?[8,9]:[x.type]).map(i=>{
 let r=compare(p,i,x)
 return '<section><strong>'+slots[i]+' · '+esc(p.kit[i]?.name||'—')+'</strong><h2>'+r.verdict+'</h2>'+r.issues.map(t=>'<p>'+esc(t)+'</p>').join('')+
 '<details open><summary>Подробнее · сейчас → после</summary>'+r.details.map(t=>'<p>'+esc(t)+'</p>').join('')+'<small>После улучшения результат и стоимость неизвестны. Аспекты и камни не переносятся.</small></details>'+
 (!p.kit[i]?b('Ввести надетое','save({...p,draft:trial});edit('+i+')'):p.kit[i].na||i===6&&p.kit[5]?.two?'':b('Я заменил','replaceItem('+i+')','red'))+'</section>'
 }).join('')+b('Исправить','edit(-1,trial)')+b('Отложить','save({...p,draft:trial});home()')+b('Оставить как есть','home()'))
}
function replaceItem(i){
 if(p.rev!==revision)return alert('Повтори сравнение')
 if(trial.two&&!confirm('Вторая рука станет недоступна. Продолжить?'))return
 save({...change(p,revision,i,trial),draft:null});home()
}
function buildPage(){
 let [season,patch]=db.active.split(' / ')
 page('Мой билд','<small>Maxroll · Ball Lightning Sorcerer Guide<br>Требования Maxroll не проверены</small>'+
 row(field('season','Сезон',season),field('patch','Патч',patch))+field('variant','Вариант',p.variant)+field('goal','Цель',p.goal)+row(field('level','Уровень',p.level),field('paragon','Парагон',p.paragon))+
 b('Сохранить профиль','profile()','red')+'<small>Смена сезона или патча открывает отдельный профиль. Для возврата введи прежние значения.</small>'+
 '<h2>Личные приоритеты</h2>'+field('keep','Обязательный эффект · точное название',p.rules.filter(r=>r.action==='keep').map(r=>r.condition).join('\n'),true)+field('more','Чем больше, тем лучше · по убыванию важности',p.rules.filter(r=>r.action==='more').map(r=>r.condition).join('\n'),true)+b('Подтвердить приоритеты','rules(false)')+
 '<details><summary>Импорт JSON версии 1</summary>'+field('json','Вставь проверенный JSON',JSON.stringify({version:1,profile:db.active,rules:p.rules},null,2),true)+b('Проверить и применить','rules(true)')+'</details><h2>Отчёт</h2>'+
 p.rules.map(r=>'<section>'+esc(r.condition)+' · '+(Object.values(p.kit).some(x=>r.action==='keep'?norm(x.effect||'')===norm(r.condition):x.stats?.some(l=>stat(l)?.key===norm(r.condition)))?'найдено':count()<10?'проверь остальные слоты':'нет совпадения')+'<br><small>'+esc(r.reason)+'</small></section>').join('')+b('Удалить этот профиль','erase()'),'build')
}
function profile(){
 const id=val('season')+' / '+(val('patch')||'—')
 if(!/^\d+$/.test(val('season')))return alert('Укажи номер сезона')
 if(id!==db.active){save();db.active=id;loadProfile()}
 else save({...p,variant:val('variant'),goal:val('goal'),level:val('level'),paragon:val('paragon'),rules:(p.variant||'')!==val('variant')?[]:p.rules})
 save();home()
}
function erase(){if(confirm('Удалить экипировку, правила и историю активного профиля?')){delete db.profiles[db.active];loadProfile();save();home()}}
function rules(importing){
 try{
 let rules=[]
 if(importing){
 let j=JSON.parse(val('json'))
 if(j.version!==1||j.profile!==db.active||!Array.isArray(j.rules))throw Error()
 rules=j.rules
 }else for(let action of ['keep','more'])val(action).split('\n').filter(Boolean).forEach((condition,i)=>rules.push({id:action+i,source:'Игрок',section:'Мой билд',scope:db.active,status:'confirmed',condition,priority:1000-i,action,reason:(action==='keep'?'Сохрани эффект ':'Увеличь свойство ')+condition}))
 if(!rules.every(r=>r.scope===db.active&&r.status==='confirmed'&&['keep','more'].includes(r.action)&&Number.isFinite(r.priority)&&['id','source','section','reason','condition'].every(k=>typeof r[k]==='string'&&r[k].trim())))throw Error()
 if(confirm('Применить правила?\n'+rules.map(r=>r.source+' · '+r.condition+' · '+r.reason).join('\n'))){save({...p,rules});buildPage()}
 }catch{alert('Проверь формат, сезон, патч и подтверждение правил')}
}


