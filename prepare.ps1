$ErrorActionPreference = "Stop"
 $assets = Join-Path $PSScriptRoot "app/src/main/assets"
$file = Join-Path $assets "eng.traineddata"
$hash = "7D4322BD2A7749724879683FC3912CB542F19906C83BCC1A52132556427170B2"
if (!(Test-Path $file)) { Invoke-WebRequest "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/eng.traineddata" -OutFile $file }
if ((Get-FileHash $file).Hash -ne $hash) { throw "SHA256: $file" }
$file = Join-Path $assets "rus.traineddata"
$hash = "E16E5E036CCE1D9EC2B00063CF8B54472625B9E14D893A169E2B0DEDEB4DF225"
if (!(Test-Path $file)) { Invoke-WebRequest "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/rus.traineddata" -OutFile $file }
if ((Get-FileHash $file).Hash -ne $hash) { throw "SHA256: $file" }
$file = Join-Path $assets "tesseract-core-lstm.wasm.js"
$hash = "8F04AA0CC81E7BDE33F80E92FA01A7A665F0B4884D098ACF5DE9C7104A11DFAA"
if (!(Test-Path $file)) { Invoke-WebRequest "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/tesseract-core-lstm.wasm.js" -OutFile $file }
if ((Get-FileHash $file).Hash -ne $hash) { throw "SHA256: $file" }
$file = Join-Path $assets "tesseract.min.js"
$hash = "A8E29918D098B2B06E1012BDAEFFB4AEC0445C5D5654709023E0BD1F442A80E8"
if (!(Test-Path $file)) { Invoke-WebRequest "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js" -OutFile $file }
if ((Get-FileHash $file).Hash -ne $hash) { throw "SHA256: $file" }
$file = Join-Path $assets "worker.min.js"
$hash = "ACA1229639FC9907D86F96E825955A2B7C5716D17F3BC3ACD71F9C7AB66181FC"
if (!(Test-Path $file)) { Invoke-WebRequest "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js" -OutFile $file }
if ((Get-FileHash $file).Hash -ne $hash) { throw "SHA256: $file" }
