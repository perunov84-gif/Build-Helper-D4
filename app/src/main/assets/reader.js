// Черновик допускает неполные строки и значения выше базового диапазона.
function extractCard(raw){
 const lines=raw.split(/\n/).map(s=>s.replace(/^[^а-яёa-z\d+]+|[|}]+$/gi,'').trim()).filter(Boolean)
 const typeLine=lines.findIndex(l=>patterns.some(r=>r.test(l))&&/уникал|легендар|редк|магичес|unique|rare|magic|legendary/i.test(l))
 const base=parse(raw).item
 const type=typeLine<0?base.type:patterns.findIndex(r=>r.test(lines[typeLine]))
 const out={name:'',rare:typeLine<0?(type==null?"":base.rare):lines[typeLine],stats:[],type,two:base.two}
 if(typeLine>0){
 let titles=lines.slice(0,typeLine).filter(l=>!(/на герое|наслед|прокрутк|equipped|ancestral/i.test(l))).map(l=>l.replace(/Ф/g,'О').match(/[А-ЯЁа-яёA-Za-z-]{3,}(?: [А-ЯЁа-яёA-Za-z-]{3,})*/)?.[0]).filter(Boolean)
 out.name=titles.slice(-2).join(' ')
 }else if(base.name&&type!=null&&!/на герое|прокрутка/i.test(base.name))out.name=base.name
 const clean=lines.map(s=>s.replace(/(\d)\s+(?=\d{3}(?:\D|$))/g,'$1').replace(/[|}]/g,'').trim())
 for(let i=0;i<clean.length;i++){
 let l=clean[i],m
 if(/прокрутка|скрыть транс|фаворит|продажи|требуемый уровень/i.test(l))continue
 if(m=l.match(/(?:сила предмета|item power)\D*(\d+)/i)){out.power=m[1];continue}
 if(/^(качество:|quality:)/i.test(l)){out.upgrade=l;continue}
 if(/пытаясь|^эффект[: ]|^аспект|^aspect/i.test(l)){
 out.effect=clean.slice(i,i+9).join(' ').split(/(?:\S+\s*\(\d+\/\d+\)|Прокрутка|Скрыть транс)/i)[0].trim();continue
 }
 if(/руна|гнезд|гнёзд|камень|socket|gem|rune|\(\d+\/\d+\)/i.test(l)){out.socket=clean.slice(i,i+2).join(' ');continue}
 if(/^(?:\d+\s*)?\+\s*\d/.test(l)||/^\d+\s*ед\.\s*брони/i.test(l)||/^[а-яёa-z ]+\s+[+-]\d/i.test(l)){
 l=l.replace(/^\d+\s*\+/,'+').replace(/^\+\s+/,'+')
 for(let j=1;j<=2;j++){
 let next=clean[i+j]||''
 if(/макс.*альн[а-яё]*[ ;]*$|всем$|\[[^\]]*$| -$/i.test(l)&&!/\]$/.test(l)&&next&&!/прокрутк|\+\d/i.test(next))l+=' '+next
 else break
 }
 l=l.replace(/^[а-яё]\s+(?=\+\d)/i,'').replace(/[.; ]+$/,'').replace(/\s*\+?\s*\[/,' [').replace(/(\d)\s+(?=\d{3}\b)/g,'$1').replace(/ п - \d+\]$/,'').trim()
 if(/[а-яёa-z]{2}/i.test(l))out.stats.push(l)
 }
 }
 if(type!=null&&!out.stats.length&&base.stats.length)out.stats=base.stats
 return out
}
function propKey(l){
 let t=norm(l.split('[')[0]).replace(/[^а-яёa-z]/gi,'')
 if(/макс.*альн/.test(t))return 'здоровье'+(l.match(/[0-9]+/)||[''])[0]
 return (/^\d/.test(l)?"база":"")+t
}
