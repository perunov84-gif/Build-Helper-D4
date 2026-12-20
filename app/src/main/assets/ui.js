const $=id=>document.getElementById(id),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const b=(s,f,c='')=>'<button class="'+c+'" onclick="'+f+'">'+s+'</button>',row=(...a)=>'<div class="row">'+a.join('')+'</div>'
const field=(id,t,v='',multi=false)=>'<label>'+t+(multi?'<textarea id="'+id+'">'+esc(v)+'</textarea>':'<input id="'+id+'" value="'+esc(v)+'">')+'</label>'
const val=id=>$(id).value.trim(),check=(id,t,v)=>'<label><input type="checkbox" id="'+id+'" '+(v?'checked':'')+'>'+t+'</label><br>'
const db=migrate(JSON.parse(Android.read()||'{}'))
let p,trial,revision
function loadProfile(){p=db.profiles[db.active]||{rev:0,kit:{},rules:[],lang:'rus',voice:true}}
loadProfile()
function save(next=p){
 const fresh={...db,profiles:{...db.profiles,[db.active]:next}}
 if(!Android.save(JSON.stringify(fresh))){alert('Ошибка записи');throw Error()}
 Object.assign(db,fresh);p=next
}
function page(title,s){
 stopScan();document.querySelector('main').innerHTML='<header><span>BUILD HELPER <em>D4</em></span>'+b('Герой','home()','mini')+'</header>'+(title?'<h1>'+title+'</h1>':'')+s
 scrollTo(0,0)
}
function backHome(){home()}
function count(){return Object.values(p.kit).filter(x=>x.complete||x.empty||x.na).length}
function nextSlot(start=0){return slots.findIndex((_,i)=>i>=start&&!p.kit[i]?.complete&&!p.kit[i]?.empty&&!p.kit[i]?.na)}
function home(){
 page('Волшебница','<small>PS5　 /　 СЕЗОН '+esc(db.active)+'</small><section><strong>✧　Шаровая молния</strong><p>'+esc(p.variant||'Вариант не выбран')+'</p><progress max="10" value="'+count()+'"></progress><br>'+count()+' из 10 слотов учтено<br><small>'+(p.time?new Date(p.time).toLocaleString('ru'):'Ещё нет проверок')+'</small></section>'+
 b(nextSlot()<0?'Пересканировать героя':count()?'Досканировать':'Сканировать героя','scan(Math.max(0,nextSlot()))','red')+
 b('Проверить находку','findItem()','violet')+row(b('Экипировка','gear()'),b('Мой билд','buildPage()'))+
 (p.undo?b('Отменить последнюю замену','save(undo(p));home()'):'')+
 (p.draft?b('Отложено · '+esc(p.draft.name),'comparePage(p.draft)'):'')+
 '<section>'+check('voice','Голосовые подсказки',p.voice)+'<label>Текст игры<select id="lang"><option value="rus">Русский</option><option value="eng">English</option></select></label><small>Требования Maxroll не проверены</small></section>')
 $('lang').value=p.lang;$('lang').onchange=()=>save({...p,lang:val('lang')});$('voice').onchange=()=>save({...p,voice:$('voice').checked})
}
function gear(){
 page('Экипировка',(nextSlot()<0?'':b('Досканировать','scan(nextSlot())','red'))+slots.map((s,i)=>{
 let x=p.kit[i]
 return '<section><strong>'+s+'</strong><p>'+esc(!x?'Не показано':x.na?'Не применяется':x.empty?'Пусто':x.name+' · '+(x.complete?'проверено':'уточнить')+' · '+x.source)+'</p>'+(x?.na?'':row(b('Правка','edit('+i+')'),b('Камера','scan('+i+',true)'))+b('Пустой слот','emptySlot('+i+')'))+'</section>'
 }).join(''))
}
function emptySlot(i){if(confirm('Отметить слот пустым?')){save({...change(p,p.rev,i,{empty:true}),undo:null});gear()}}
function findItem(){page('Проверить находку',b('Открыть камеру','scan(-1)','red')+gallery()+b('Ввести вручную','edit(-1)')+'<p>Можно также выбрать «Поделиться» в галерее. Выдели только находку.</p>')}
function gallery(){return '<label>Выбрать скриншот<input type="file" accept="image/*" onchange="if(this.files[0])shared(URL.createObjectURL(this.files[0]))"></label>'}
function edit(i,x,raw=''){
 const a=x||p.kit[i]||{}
 page(i<0?'Новая находка':slots[i],(raw?'<details open><summary>Проверь текст</summary><pre>'+esc(raw)+'</pre></details>':'')+
 (i<0?'<label>Тип<select id="type">'+slots.slice(0,9).map((s,k)=>'<option value="'+k+'">'+(k===8?'Кольцо':s)+'</option>').join('')+'</select></label>':'')+
 field('name','Название',a.name)+field('rare','Редкость',a.rare)+check('two','Двуручное оружие',a.two)+
 field('stats','По свойству на строку · Скорость +8,5% [7-10]',a.stats?.join('\n'),true)+field('effect','Эффект или аспект',a.effect)+field('socket','Гнёзда, камни и руны · ? если неясно',a.socket)+field('upgrade','Улучшения',a.upgrade)+check('full','Проверил всё описание, включая пустые поля',!raw&&a.complete)+b(i<0?'Сравнить':'Сохранить','submitItem('+i+')','red'))
 if(i<0)$('type').value=a.type??''
}
function submitItem(i){
 if(!val('name')||i<0&&!val('type'))return alert('Укажи название и тип')
 let type=i<0?+val('type'):Math.min(8,i)
 let x={id:String(Date.now()),type,name:val('name'),rare:val('rare'),two:type===5&&$('two').checked,stats:val('stats').split('\n').filter(Boolean),effect:val('effect'),socket:val('socket'),upgrade:val('upgrade'),source:'Вручную',complete:$('full').checked}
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
 p.rules.map(r=>'<section>'+esc(r.condition)+' · '+(Object.values(p.kit).some(x=>r.action==='keep'?norm(x.effect||'')===norm(r.condition):x.stats?.some(l=>stat(l)?.key===norm(r.condition)))?'найдено':count()<10?'проверь остальные слоты':'нет совпадения')+'<br><small>'+esc(r.reason)+'</small></section>').join('')+b('Удалить этот профиль','erase()'))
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


