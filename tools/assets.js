const puppeteer=require('puppeteer-core');
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage();
await p.setViewport({width:64,height:64,deviceScaleFactor:1});
await p.goto('http://localhost:8765/');
await p.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="http://localhost:8765/img/miggy-coin.webp" width=64 height=64 style="border-radius:50%">`);
await new Promise(r=>setTimeout(r,300));
await p.screenshot({path:'../site/favicon.png',omitBackground:true});
await p.setViewport({width:1200,height:630,deviceScaleFactor:1});
await p.goto('http://localhost:8765/',{waitUntil:'load'}); await new Promise(r=>setTimeout(r,2500));
await p.screenshot({path:'../site/og.jpg',type:'jpeg',quality:82});
await b.close();})();
