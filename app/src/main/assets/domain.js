const slots=['Шлем','Нагрудник','Перчатки','Штаны','Сапоги','Оружие','Вторая рука','Амулет','Кольцо 1','Кольцо 2']
const patterns=[/шлем|helm/i,/нагруд|chest armor/i,/перчат|gloves/i,/штаны|pants/i,/сапог|boots/i,/оружие|посох|жезл|кинжал|меч|staff|wand|dagger|sword|weapon/i,/фокус|сфера|focus|off.hand/i,/амулет|amulet/i,/кольцо|ring\b/i]
const norm=s=>s.toLowerCase().trim().replace(/\s+/g,' ')
function stat(s){
 s=s.replace(/(\d)\s+(?=\d{3}\b)/g,'$1').replace(/\+\s*\[/,'[')
 const range=s.match(/\[(.*?)\]/)
 let line=s.replace(/\[.*?\]/,'').replace(/−/g,'-').trim()
 let nums=line.match(/[+-]?\d+(?:[.,]\d+)?\s*%?/g)
 if(!nums||nums.length!==1||/[\[\]]|\d\s+[.,]|[.,]\s+\d/.test(line))return
 const n=nums[0],key=norm(line.replace(n,'').trim().replace(/^к\s+|[:+]+$/gi,''))
 if(!/[a-zа-яё]/i.test(key)||/[.,]$/.test(key))return
 const value=Number(n.replace('%','').replace(',','.'))
 if(!Number.isFinite(value)||Math.abs(value)>1e7)return
 if(range){
 const bounds=range[1].replaceAll(',','.').match(/\d+(?:\.\d+)?/g)
 if(bounds?.length!==2||+bounds[0]>+bounds[1])return
 }
 return {key,value,unit:n.includes('%')?'%':'',range:range?.[1]}
}
function parse(text){
 const lines=text.split('\n').map(s=>s.trim()).filter(Boolean)
 const types=lines.slice(0,5).flatMap(l=>patterns.map((r,i)=>r.test(l)?i:-1)).filter(i=>i>=0)
 const type=types[0],rare=lines.find(l=>/легендар|уникаль|редк|магическ|обычн|legendary|unique|rare|magic|common/i.test(l))
 const end=/прочност|durability|стоимость продажи|sell value/i
 const footer=lines.filter(l=>end.test(l))
 const item={name:lines[0]||'',type,rare:rare||'',two:/двуруч|two.hand|посох|staff/i.test(text),stats:[],effect:'',socket:'',upgrade:'',source:'OCR'}
 let bad=[]
 for(const l of lines.slice(1)){
 if(end.test(l)||l===rare||patterns[type]?.test(l)&&!/\d/.test(l))continue
 if(/руна|камень|гнезд|гнёзд|socket|rune|gem/i.test(l))item.socket+=l+' '
 else if(/улучш|upgrade|masterwork/i.test(l))item.upgrade+=l+' '
 else if(/аспект|aspect|эффект|effect/i.test(l))item.effect+=l+' '
 else if(stat(l))item.stats.push(l)
 else bad.push(l)
 }
 const distinct=new Set(types)
 item.complete=!!(rare&&type!=null&&distinct.size===1&&item.name.length>2&&footer.length&&new Set(footer.map(l=>l.replace(/[0-9]/g,""))).size===footer.length&&end.test(lines.at(-1))&&item.stats.length&&!bad.length&&!text.includes('?')&&(!/unique|уникаль|легендар|legendary/i.test(rare)||!!item.effect)&&new Set(item.stats.map(l=>stat(l).key)).size===item.stats.length)
 return {item,bad,multiple:distinct.size>1||footer.length>2}
}
class Gate{
 reset(){this.count=0;this.key=''}
 accept(key,time,ok){
 if(!ok||this.key!==key||time-this.last>5000)this.reset()
 if(!ok||this.block===key||time<=this.last)return false
 this.key=key;this.last=time
 if(++this.count===3){this.block=key;this.reset();return true}
 return false
 }
}
function migrate(x){return {version:1,active:'16 / —',profiles:{},...x}}
function change(p,rev,i,item){
 if(p.rev!==rev)throw Error('Комплект изменился. Повтори сравнение')
 let kit={...p.kit,[i]:item}
 if(i===5&&item?.two)kit[6]={na:true}
 else if(i===5&&kit[6]?.na)delete kit[6]
 return {...p,kit,rev:rev+1,undo:p.kit,time:Date.now()}
}
function undo(p){return p.undo?{...p,kit:p.undo,undo:null,rev:p.rev+1,time:Date.now()}:p}
function compare(p,i,item){
 const before=p.kit,old=before[i],after=change(p,p.rev,i,item).kit
 const issues=[],details=[],gains=[]
 if(!old||old.na)issues.push('Покажи '+slots[i])
 if(i===6&&before[5]?.two)issues.push('Двуручное оружие занимает обе руки')
 if(i===6&&!before[5]||i===5&&item.two&&!before[6])issues.push('Покажи оружие и вторую руку')
 const affected=i===5&&item.two?[5,6]:[i]
 const known=x=>x&&(x.empty||x.na||x.complete)
 if(i===5&&!item.two&&before[6]?.na)issues.push("После замены вторая рука свободна. Уточни комплект")
 if(!known(item)||affected.some(k=>!known(before[k])))issues.push('Нужно полное описание')
 const totals=kit=>{
 let m={}
 for(let k of affected)for(let s of kit[k]?.stats||[]){
 let v=stat(s)
 if(!v){issues.push('Уточни строку «'+s+'»');continue}
 let id=v.key+' '+v.unit
 if(m[id]&&v.unit){issues.push('Нельзя сложить проценты без правила');continue}
 m[id]={...v,value:(m[id]?.value||0)+v.value}
 }
 return m}
 const a=totals(before),b=totals(after)
 for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
 let v=a[k]||b[k],diff=a[k]&&b[k]?+(b[k].value-a[k].value).toFixed(4):null
 details.push(v.key+' · '+(a[k]?a[k].value+v.unit:'—')+' → '+(b[k]?b[k].value+v.unit:'—')+(diff==null?'':'  ('+(diff>0?'+':'')+diff+(v.unit?' п. п.':'')+')'))
 if(diff!==0)gains.push({key:v.key,diff})
 }
 let changed=false
 for(let [f,label] of [['effect','Эффект'],['socket','Гнёзда'],['upgrade','Улучшение']]){
 const val=kit=>affected.map(k=>kit[k]?.[f]).filter(Boolean).join(' + ')||'—'
 if(val(before)!==val(after)){details.push(label+' · '+val(before)+' → '+val(after));changed=true}
 if(val(before).includes('?')||val(after).includes('?'))issues.push('Уточни поле «'+label+'»')
 }
 const effects=kit=>Object.values(kit).map(x=>norm(x?.effect||'')).filter(Boolean)
 const has=(kit,r)=>effects(kit).includes(norm(r.condition))
 const rules=p.rules||[]
 let lost=false
 for(const r of rules.filter(r=>r.action==='keep')){
 if(!has(after,r)){if(has(before,r))lost=true;issues.push('Нужен эффект «'+r.condition+'». '+r.reason)}
 else details.push('Сохранён эффект «'+r.condition+'»')
 }
 if(item.effect&&effects(after).filter(e=>e===norm(item.effect)).length>1)issues.push('Повтор эффекта. Проверь совместимость')
 let verdict='Недостаточно данных'
 if(!issues.length){
 const ranked=gains.map(g=>({...g,rule:rules.find(r=>r.action==='more'&&norm(r.condition)===g.key)})).sort((x,y)=>(y.rule?.priority||0)-(x.rule?.priority||0))
 if(ranked.length&&ranked.every(g=>g.rule&&g.diff!=null)&&!changed){
 let top=ranked[0];details.push(top.rule.reason)
 verdict=ranked.some(g=>g.diff*top.diff<0&&g.rule.priority===top.rule.priority)?'Зависит от цели':top.diff>0?'Надеть сейчас':'Оставить старое'
 }else if(changed||ranked.length)issues.push('Уточни приоритеты и различия эффектов')
 }else if(lost&&issues.length===1)verdict='Оставить старое'
 return {verdict,issues,details}
}
if(typeof module!='undefined')module.exports={stat,parse,Gate,change,compare,undo,migrate}

