const puppeteer=require('puppeteer-core');
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage(); await p.setViewport({width:1024,height:768}); const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8765/#skills',{waitUntil:'load'}); await new Promise(r=>setTimeout(r,2500));
await p.screenshot({path:'../shots/new-tablet-skills.png'}); console.log('tablet errors',JSON.stringify(errs)); await b.close();})();
