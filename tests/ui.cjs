const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process')
const root=path.resolve(__dirname,'../app/src/main/assets')
const server=http.createServer((req,res)=>{
 const p=path.basename(req.url)
 if(p==='report'){let s='';req.on('data',d=>s+=d);req.on('end',()=>{console.log(s);res.end();finish()});return}
 if(p){res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':'application/octet-stream');return fs.createReadStream(path.join(root,p)).on('error',()=>res.end()).pipe(res)}
 res.setHeader('Content-Type','text/html;charset=utf-8')
 res.end('<script>let stored="";window.Android={save:x=>{stored=x;return true},read:()=>stored,};window.confirm=()=>true;function report(s){fetch("/report",{method:"POST",body:s})}onunhandledrejection=e=>report(String(e.reason));onerror=m=>report(m)</script>'+fs.readFileSync(path.join(root,'index.html'),'utf8').replace('</html>','')+`<script>
 function verify(ok){if(!ok)throw Error("check failed")}
 for(let i of [8,9,-1]){
 edit(i);$('name').value='Искра';$('rare').value='редкое';$('stats').value='Скорость +'+(i<0?11:8)+'%';$('full').checked=true
 if(i===8)$('effect').value='Щит'
 if(i<0)$('type').value=8
 submitItem(i)}
 verify(document.body.innerText.includes('+3 п. п.'))
 buildPage();$('keep').value='Щит';$('more').value='Скорость';rules(false)
 comparePage(trial);verify(document.body.innerText.includes('Надеть сейчас'))
 replaceItem(9);verify(JSON.parse(stored).profiles[db.active].kit[9].stats[0].includes('11'))
 save(undo(p));verify(p.kit[9].stats[0].includes('8'))
 let c=document.createElement('canvas');c.width=700;c.height=320;let ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,700,320);ctx.fillStyle='black';ctx.font='40px Arial'
 ;['Искра','Редкое кольцо','Скорость +11%','Прочность 10/10'].forEach((v,i)=>ctx.fillText(v,15,60+i*65))
 shared(c.toDataURL());setTimeout(async()=>{await readImage();verify(val('type')==='8'&&document.querySelector('#properties textarea').value.includes('11%'));report('UI OK')},500)
 </script>`)}).listen(0,'127.0.0.1',()=>{
 browser=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+require('os').tmpdir()+'/d4test'+Date.now(),'http://127.0.0.1:'+server.address().port],{stdio:'ignore'})
 timer=setTimeout(()=>{console.error('timeout');finish()},90000)
})
let browser,timer
function finish(){clearTimeout(timer);browser.kill();server.closeAllConnections();server.close()}


