let worker,language
async function readCard(canvas,lang){
 if(language!==lang||!worker){
  if(worker)await worker.terminate()
  worker=null
  worker=await Tesseract.createWorker(lang,1,{
   workerPath:location.origin+'/worker.min.js',corePath:location.origin+'/tesseract-core-lstm.wasm.js',
   langPath:location.origin,gzip:false,cacheMethod:'none',workerBlobURL:true
  })
  language=lang
  await worker.setParameters({tessedit_pageseg_mode:'6'})
 }
 const {data}=await worker.recognize(canvas)
 return data
}
