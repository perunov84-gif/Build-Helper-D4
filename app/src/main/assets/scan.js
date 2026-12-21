let stream,session=0,target,single,zoom=1,busy=false,paused=false,video
let seen,removed,choices,latest,initialName
function stopScan(){
 session++;stream?.getTracks().forEach(t=>t.stop());stream=null;video=null;latest=null
}
function pauseScan(){if(video){stopScan();paused=true;$('pause').textContent='Далее';hint('Камера остановлена. Черновик сохранён на экране.')}}
function hint(s){if($('hint'))$('hint').textContent=s}
function togglePause(){if(paused)startVideo();else pauseScan()}
function magnify(){
 zoom=zoom>=2.5?1:zoom+.5
 $('cam').style.transform='scale('+zoom+')';$('zoom').textContent=zoom+'×'
}
function skip(){
 let n=nextSlot(target+1)
 if(target<0)return findItem()
 if(single||n<0)return gear()
 scan(n)
}
function addProp(s='',auto=false){
 const area=$('properties'),line=document.createElement('div')
 line.className='prop'
 const input=document.createElement('textarea'),del=document.createElement('button')
 input.rows=s.length>26?3:2;input.value=s;input.placeholder='Например, +167 к интеллекту';input.setAttribute('aria-label','Свойство')
 const key=propKey(s)
 if(key)seen.set(key,input)
 del.textContent='×';del.setAttribute('aria-label','Удалить свойство')
 del.onclick=()=>{$('full').checked=false;if(key)removed.add(key);line.remove()}
 line.append(input,del);area.append(line)
 if(!auto){$('full').checked=false;input.focus()}
}
function alternative(label,apply){
 if(choices.has(label)||choices.size>=30)return
 choices.add(label)
 const button=document.createElement('button')
 button.className='option';button.textContent=label
 button.onclick=()=>{$('full').checked=false;apply();button.remove()}
 $('alternatives').append(button)
}
function fillCard(x,raw){
 $('raw').textContent=raw
 if(x.type!=null&&target>=0&&x.type!==Math.min(8,target)){hint('Другой тип предмета. Вернись к выбранному слоту.');return}
 if(x.name&&initialName&&norm(x.name).startsWith(norm(initialName))&&!$('name').dataset.edited){
 initialName=x.name;$('name').value=x.name
 }
 if(x.name&&initialName&&!norm(initialName).startsWith(norm(x.name))&&norm(initialName)!==norm(x.name)){
 alternative('Прочитано другое название · '+x.name,()=>{initialName=x.name;$('name').value=x.name})
 hint('Название изменилось. Сверь текст перед продолжением.');return
 }
 if(x.name)initialName=x.name
 if(target<0&&val('type')&&x.type!=null&&x.type!==+val('type')){hint('Тип изменился. Проверь предмет.');return}
 if(target<0&&x.type!=null&&!val('type'))$('type').value=x.type
 for(const k of ['name','rare','power','upgrade','effect','socket']){
 if(!x[k]||k==='name'&&x.name!==initialName)continue
 const el=$(k)
 if(!el.value&&!el.dataset.edited)el.value=x[k]
 else if(el.value!==x[k])alternative('Вариант · '+x[k],()=>el.value=x[k])
 }
 if(x.two&&!$('two').dataset.edited)$('two').checked=true
 for(const s of x.stats){
 let key=propKey(s)
 if(!key||removed.has(key))continue
 let input=seen.get(key)
 if(!input)addProp(s,true)
 else if(!input.dataset.edited&&s.startsWith(input.value+' '))input.value=s
 else if(input.value!==s)alternative('Заменить на '+s,()=>{if(input.isConnected)input.value=s})
 }
 hint(raw.trim()?'Прочитано · '+$('properties').children.length+' свойств. Сверь значения.':'Не вижу текст. Приблизь карточку.')
}
function scan(i,one=false,x=null,raw=''){
 target=i;single=one;zoom=1;paused=false;seen=new Map;removed=new Set;choices=new Set;initialName=''
 const title=i<0?'Находка':slots[i]
 page('','<div class="live"><div class="viewer"><video id="cam" muted playsinline></video><strong>'+title+'</strong><div class="tools">'+b('1×','magnify()').replace('<button','<button id="zoom"')+b('Пауза','togglePause()').replace('<button','<button id="pause"')+'</div></div><div id="hint" role="status">Наведи камеру на одну карточку</div>'+
 '<div class="draft"><h2>Описание · '+title+'</h2><div id="alternatives"></div>'+
 (i<0?'<label>Тип<select id="type"><option value="">Выбери тип</option>'+slots.slice(0,9).map((s,j)=>'<option value="'+j+'">'+(j===8?'Кольцо':s)+'</option>').join('')+'</select></label>':'')+
 field('name','Название')+row(field('rare','Редкость'),field('power','Сила предмета'))+
 '<label>Свойства</label><div id="properties"></div>'+b('+ Свойство','addProp()')+
 '<details><summary>Текст кадра</summary><pre id="raw"></pre></details>'+
 field('effect','Эффект или аспект','',true)+field('socket','Гнёзда, камни, руны','',true)+field('upgrade','Улучшения')+check('two','Двуручное оружие',false)+check('full','Проверил все поля и конец описания',false)+
 b('Очистить черновик','if(confirm(&quot;Начать заново?&quot;))scan(target,single)')+'</div></div>'+
 '<div class="foot row">'+b(i<0?'Назад':'Пропуск','skip()')+b(i<0?'Сравнить':'Сохранить','commitScan()','red')+'</div>','scan')
 document.querySelector('.draft').oninput=e=>{e.target.dataset.edited=1;if(e.target.id!=='full')$('full').checked=false}
 $('full').onchange=()=>{if($('full').checked&&!paused)pauseScan()}
 if(x){document.querySelector('.live').style.display='flex';fillCard(x,raw);paused=true;document.querySelector('.viewer').style.display='none';$('hint').textContent='Сверь значения со скриншотом';return}
 startVideo()
}
function commitScan(){
 if(!val('name')||target<0&&!val('type'))return alert('Укажи название и тип')
 let type=target<0?+val('type'):Math.min(target,8)
 let stats=Array.from(document.querySelectorAll('#properties textarea'),el=>el.value.trim()).filter(Boolean)
 const x={id:String(Date.now()),type,name:val('name'),rare:val('rare'),power:val('power'),stats,effect:val('effect'),socket:val('socket'),upgrade:val('upgrade'),two:type===5&&$('two').checked,source:'Проверка скана',complete:$('full').checked}
 if(!x.rare||stats.some(l=>!stat(l))||JSON.stringify(x).includes('?'))x.complete=false
 if(target<0)return comparePage(x)
 save({...change(p,p.rev,target,x),undo:null});skip()
}
async function startVideo(){
 $('full').checked=false;const token=++session
 paused=false;$('pause').textContent='Пауза';video=$('cam')
 try{
 let feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}})
 if(token!==session){feed.getTracks().forEach(t=>t.stop());return}
 stream=feed;video.srcObject=feed;await video.play()
 if(token===session)loop(token)
 }catch{if(token===session){pauseScan();hint('Камера недоступна. Проверь разрешение или заполни поля.')}}
}
async function loop(token){
 if(token!==session)return
 const again=()=>setTimeout(()=>loop(token),550)
 if(busy||!video?.videoWidth)return again()
 const c=document.createElement('canvas'),w=video.videoWidth,h=video.videoHeight
 const fit=Math.min(video.clientWidth/w,video.clientHeight/h)*zoom
 const sw=Math.min(w,video.clientWidth/fit),sh=Math.min(h,video.clientHeight/fit)
 let scale=Math.min(1,1400/Math.max(sw,sh))
 c.width=Math.round(sw*scale);c.height=Math.round(sh*scale)
 if(!c.width||!c.height)return again()
 c.getContext('2d').drawImage(video,(w-sw)/2,(h-sh)/2,sw,sh,0,0,c.width,c.height)
 busy=true
 try{
 if(!$('raw').textContent)hint('Читаю карточку…')
 const d=await readCard(c,p.lang)
 if(token===session)fillCard(extractCard(d.text),d.text)
 }catch{if(token===session){pauseScan();hint('Не удалось прочитать. Нажми «Далее» для повтора или заполни поля.')}}
 finally{busy=false}
 if(token===session)again()
}

function shared(url){
 page('Выдели находку','<canvas id="frame"></canvas><div id="hint">Оставь одну карточку целиком</div>'+['Слева','Сверху','Справа','Снизу'].map((s,i)=>'<label>'+s+'<input type="range" min="0" max="95" value="0" id="cut'+i+'"></label>').join('')+b('Прочитать','readImage()','red')+b('Ввести вручную','edit(-1)'))
 const token=session,img=new Image(),c=$('frame')
 function crop(){
 const [l,t,r,bottom]=[0,1,2,3].map(i=>+val('cut'+i)/100)
 const w=img.width*(1-l-r),h=img.height*(1-t-bottom)
 if(w<10||h<10){c.width=0;return}
 let scale=Math.min(1.5,1800/w,2100/h)
 c.width=w*scale;c.height=h*scale;c.getContext('2d').drawImage(img,l*img.width,t*img.height,w,h,0,0,c.width,c.height)
 }
 img.onload=()=>{if(token===session){crop();document.querySelectorAll('[type=range]').forEach(x=>x.oninput=crop)}URL.revokeObjectURL(url)}
 img.onerror=()=>{if(token===session)hint('! Не удалось открыть изображение')}
 img.src=url
}
async function readImage(){
 const token=session
 if(busy)return hint("Дождись окончания чтения и повтори");if(!$('frame').width)return
 busy=true;hint('◷ Читаю карточку')
 try{
 const d=await readCard($('frame'),p.lang)
 if(token!==session)return
 const r=parse(d.text)
 if(r.multiple||!d.text.trim())return hint('! Выдели одну карточку с читаемым текстом')
 scan(-1,true,extractCard(d.text),d.text)
 }catch{if(token===session)hint('! Ошибка OCR. Используй ручной ввод')}
 finally{busy=false}
}


