const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process')
const root=path.resolve(__dirname,'../app/src/main/assets')
const server=http.createServer((req,res)=>{
 const p=path.basename(req.url)
 if(p==='report'){let s='';req.on('data',d=>s+=d);req.on('end',()=>{console.log(s);res.end();finish()});return}
 if(p){res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':'application/octet-stream');return fs.createReadStream(path.join(root,p)).on('error',()=>res.end()).pipe(res)}
 res.setHeader('Content-Type','text/html;charset=utf-8')
 res.end(`<script src="/tesseract.min.js"></script><script src="/ocr.js"></script><canvas width="650" height="200"></canvas><script>
 function report(x){fetch('/report',{method:'POST',body:JSON.stringify(x)})}
 onerror=m=>report(m)
 async function run(){
 let c=document.querySelector('canvas'),g=c.getContext('2d'),out=[]
 for(let i=0;i<20;i++){
 let ru=i<10;g.fillStyle='white';g.fillRect(0,0,650,200);g.fillStyle='black';g.font='40px Arial'
 g.fillText((ru?'Кольцо молнии ':'Lightning Ring ')+i,30,65)
 g.fillText((ru?'Скорость +':'Speed +')+(8+i)+'.5%',30,140)
 let t=performance.now(),d=await readCard(c,ru?'rus':'eng')
 out.push([d.text.trim(),Math.round(performance.now()-t)])}
 report(out)}
 run().catch(e=>report(String(e)))</script>`)
}).listen(0,'127.0.0.1',()=>{
 browser=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--user-data-dir='+require('os').tmpdir()+'/d4test'+Date.now(),'http://127.0.0.1:'+server.address().port],{stdio:'ignore'})
 timer=setTimeout(()=>{console.error('timeout');finish()},90000)
})
let browser,timer
function finish(){clearTimeout(timer);browser.kill();server.closeAllConnections();server.close()}
