const assert=require('node:assert/strict'),{stat,parse,Gate,change,compare,undo,migrate}=require('../app/src/main/assets/domain')
assert.equal(stat('8,5% Скорость [7-10]').value,8.5)
assert.equal(stat('Скорость +8.5%').unit,'%')
assert(!stat('Скорость 8 5%'))
let g=new Gate(),hits=0
for(let t=0;t<10000;t+=300)hits+=+g.accept('a',t,true)
assert.equal(hits,1)
const lines='Искра\nРедкое кольцо\nСкорость +8%\nПрочность 9/10'
let a=parse(lines).item
assert(a.complete)
for(let s of ['','?','Скорость +8%','Обрезано','Шлем','Уникальное кольцо','8 5%','Руна ?','Эффект ?','[1-2]'])assert(!parse(lines.split('Прочность')[0]+s).item.complete)
let p={rev:1,kit:{8:{...a,effect:'щит'},9:a},rules:[{action:'keep',condition:'щит'},{action:'more',condition:'скорость',priority:1}]}
let b={...a,stats:['Скорость +11%']}
assert.equal(compare(p,8,b).verdict,'Оставить старое')
assert.equal(compare(p,9,b).verdict,'Надеть сейчас')
assert(compare(p,9,b).details.join().includes('+3 п. п.'))
assert.equal(compare({...p,rules:[]},9,b).verdict,'Недостаточно данных')
assert.equal(compare(p,9,{...b,complete:false}).verdict,'Недостаточно данных')
let q=change(p,1,9,b)
assert.throws(()=>change(q,1,9,a))
assert.deepEqual(undo(JSON.parse(JSON.stringify(q))).kit,p.kit)
assert(change(p,1,5,{two:true}).kit[6].na)
assert(compare(p,5,{two:true}).issues.length)
assert.equal(migrate({active:'17'}).active,'17')
console.log('OK')
