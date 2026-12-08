const puppeteer=require('puppeteer-core');
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
for(const [n,vp] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2}]]){
const p=await b.newPage(); await p.setViewport(vp); const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8765/?v='+Date.now(),{waitUntil:'load'}); await new Promise(r=>setTimeout(r,2500));
await p.screenshot({path:`../shots/final-${n}.png`}); console.log(n,JSON.stringify(errs)); await p.close();}
await b.close();})();
