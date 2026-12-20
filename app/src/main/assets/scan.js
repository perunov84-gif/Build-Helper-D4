let frameNumber=0,lastFrame=-1,stream,session=0,video,target,single,gate,zoom,lastText='',spoken='',busy=false,fragment='',ring=false
function stopScan(){
 session++;stream?.getTracks().forEach(t=>t.stop());stream=null;video=null;fragment='';lastText='';spoken=''
}
function pauseScan(){if(stream||video){stopScan();page('Пауза',b('Продолжить','scan(target,single)','red'))}}
function hint(s,color='#ffd264',say=true){
 if(!$('hint'))return
 $('hint').textContent=s;$('hint').style.color=color;$('frame').style.outlineColor=color
 if(say&&p.voice&&spoken!==s){spoken=s;Android.speak(s)}
}
function requestSlot(){return target<0?'Покажи находку':'Открой инвентарь. Покажи предмет — '+slots[target]}
function skip(){
 let n=nextSlot(target+1)
 if(single||n<0)return gear()
 scan(n)
}
function manual(){
 let r=parse(lastText)
 if(target>=0&&r.item.type!=null&&r.item.type!==Math.min(target,8))return alert('Показан другой слот')
 edit(target,lastText?r.item:undefined,lastText)
}
async function scan(i,one=false){
 target=i;single=one;zoom=1;gate=new Gate();ring=i!==9
 page('','<p>'+(i<0?'Находка':slots[i]+' · '+count()+' из 10')+'</p><div class="split"><canvas id="frame"></canvas><div><div id="hint"></div>'+
 row(b('−','zoom=Math.max(1,zoom-.25)'),b('+','zoom=Math.min(4,zoom+.25)'),b('Пауза','pauseScan()'))+
 (i===9?b('Выбрал второе кольцо','ring=true;gate.reset()'):'')+
 row(b('Повтор','scan(target,single)'),i>=0?b('Пропуск','skip()'):'')+
 b('Проверить вручную','manual()','violet')+check('sound','Озвучка',p.voice)+(i<0?gallery():'')+'</div></div>')
 $('sound').onchange=()=>save({...p,voice:$('sound').checked})
 const token=session
 try{
 video=document.createElement('video');video.muted=true;video.playsInline=true
 const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}})
 if(token!==session){feed.getTracks().forEach(t=>t.stop());return}
 stream=feed;video.srcObject=feed;await video.play()
 if(token!==session)return
 hint(requestSlot())
 const c=$('frame')
 function draw(){
 if(session!==token)return
 const w=video.videoWidth,h=video.videoHeight
 if(w&&h){frameNumber=video.getVideoPlaybackQuality?.().totalVideoFrames||video.currentTime;
 const sw=Math.min(w,h*.83)/zoom,sh=h/zoom
 c.width=Math.min(1100,sw);c.height=c.width*sh/sw
 c.getContext('2d').drawImage(video,(w-sw)/2,(h-sh)/2,sw,sh,0,0,c.width,c.height)
 }
 requestAnimationFrame(draw)
 }
 draw();setTimeout(()=>loop(token),900)
 }catch{if(token===session)hint('! Камера недоступна. Выбери ручной ввод или импорт.','#ff8888')}
}
function quality(c){
 const ctx=c.getContext('2d'),w=c.width,h=c.height
 const d=ctx.getImageData(0,0,w,h).data
 let edges=0,white=0,sample=[]
 for(let i=0;i<d.length-8;i+=32){
 if(Math.abs(d[i]-d[i+8])>50)edges++
 if(d[i]>248&&d[i+1]>248&&d[i+2]>248)white++
 if(i%2048===0)sample.push(d[i])
 }
 return {sample,problem:white>w*h*.02?'Убери блик':edges<w*h*.0006?'Поднеси телефон ближе или наведи резкость':''}
}
function joinCard(old,text){
 if(!old||old===text)return text
 const a=old.trim().split('\n'),b=text.trim().split('\n')
 if(a[0]!==b[0]||a[1]!==b[1]||a.length<4)return text
 for(let k=Math.min(a.length-2,b.length-2);k>=2;k--)
 if(a.slice(-k).join('\n')===b.slice(2,2+k).join('\n'))return a.concat(b.slice(2+k)).join('\n')
 return text
}
async function loop(token,prev){
 if(token!==session)return
 const again=s=>setTimeout(()=>loop(token,s),380)
 if(busy||lastFrame===frameNumber)return again(prev);lastFrame=frameNumber
 const c=$('frame'),q=quality(c)
 if(q.problem){gate.reset();hint('! '+q.problem,'#ff8989');return again()}
 if(!prev||prev.length!==q.sample.length||prev.reduce((n,v,k)=>n+Math.abs(v-q.sample[k]),0)>prev.length*18){
 gate.reset();hint('◷ Задержись на секунду','#ffb161',false);return again(q.sample)
 }
 busy=true
 try{
 hint('◷ Читаю '+(gate.count||0)+'/3','#ffb161',false)
 let d=await readCard(c,p.lang)
 if(token!==session)return
 let text=joinCard(fragment,d.text),r=parse(text),x=r.item
 lastText=text
 let problem=r.multiple?'Оставь в рамке одну карточку':target>=0&&x.type!==Math.min(8,target)?requestSlot():!ring?'Подтверди выбор второго кольца':!x.complete?'Покажи низ описания или проверь вручную':d.confidence<85||d.words?.some(w=>w.confidence<65)?'Поднеси телефон ближе':''
 if(!x.complete&&!r.multiple&&x.rare&&text.length<3000)fragment=text;else if(r.multiple||!x.rare)fragment=''
 if(problem){gate.reset();hint('? '+problem+(r.bad.length?' · '+r.bad[0].slice(0,55):''),'#ffd264',false);if(p.voice&&spoken!==problem){spoken=problem;Android.speak(problem)};return again(q.sample)}
 if(gate.accept(JSON.stringify(x),performance.now(),true)){
 if(target<0)return edit(-1,x,text)
 save({...change(p,p.rev,target,{...x,id:String(Date.now())}),undo:null})
 Android.beep()
 let n=nextSlot(target+1)
 hint('✓ '+slots[target]+' — сохранено.'+(single||n<0?' Готово':' Дальше — '+slots[n]),'#74e0a2')
 setTimeout(()=>{if(token===session)skip()},1800);return
 }
 }catch(e){if(token===session)hint('! Ошибка чтения. Повтори или введи вручную','#ff8989');return}
 finally{busy=false}
 again(q.sample)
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
 if(busy||!$('frame').width)return
 busy=true;hint('◷ Читаю карточку')
 try{
 const d=await readCard($('frame'),p.lang)
 if(token!==session)return
 const r=parse(d.text)
 if(r.multiple||!d.text.trim())return hint('! Выдели одну карточку с читаемым текстом')
 edit(-1,r.item,d.text)
 }catch{if(token===session)hint('! Ошибка OCR. Используй ручной ввод')}
 finally{busy=false}
}


