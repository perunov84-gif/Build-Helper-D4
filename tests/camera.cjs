const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process')
const root=path.resolve(__dirname,'../app/src/main/assets')
const server=http.createServer((req,res)=>{
 const p=path.basename(req.url)
 if(p==='report'){let s='';req.on('data',d=>s+=d);req.on('end',()=>{console.log(s);res.end();finish()});return}
 if(p){res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':'application/octet-stream');return fs.createReadStream(path.join(root,p)).on('error',()=>res.end()).pipe(res)}
 res.setHeader('Content-Type','text/html;charset=utf-8')
 res.end('<script>let stored="";window.Android={save:x=>{stored=x;return true},read:()=>stored,};window.confirm=()=>true;function report(s){fetch("/report",{method:"POST",body:s})}onunhandledrejection=e=>report(String(e.reason));onerror=m=>report(m)</script>'+fs.readFileSync(path.join(root,'index.html'),'utf8').replace('</html>','')+`<script>
 function verify(ok){if(!ok)throw Error("check failed")}
 
 let feed=document.createElement('canvas');feed.width=640;feed.height=800
 function paint(){
 let f=feed.getContext('2d');f.fillStyle='#101010';f.fillRect(0,0,640,800)
 f.fillStyle='white';f.font='42px Arial'
 ;['Искра','Редкое кольцо','Скорость +11%','Прочность 10/10'].forEach((v,i)=>f.fillText(v,50,120+i*110))
 }
 paint();setInterval(paint,80);navigator.mediaDevices.getUserMedia=async()=>feed.captureStream(12)
 scan(8,true)
 setTimeout(()=>{
 let node=document.querySelector('#properties textarea')
 if(!node||!node.value.includes('11%')||p.kit[8])throw Error('Нет черновика')
 node.value='Скорость +12%';node.dispatchEvent(new Event('input',{bubbles:true}))
 setTimeout(()=>{
 if(node.value!=='Скорость +12%')throw Error('Правка потеряна')
 pauseScan();commitScan()
 if(!p.kit[8].stats.includes('Скорость +12%'))throw Error('Ошибка записи')
 report('Camera OK')
 },2500)},5000) </script>`)}).listen(0,'127.0.0.1',()=>{
 browser=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+require('os').tmpdir()+'/d4test'+Date.now(),'http://127.0.0.1:'+server.address().port],{stdio:'ignore'})
 timer=setTimeout(()=>{console.error('timeout');finish()},90000)
})
let browser,timer
function finish(){clearTimeout(timer);browser.kill();server.closeAllConnections();server.close()}


