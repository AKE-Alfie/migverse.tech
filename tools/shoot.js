const puppeteer=require('puppeteer-core');
const [,,url,prefix]=process.argv;
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
for(const [name,vp] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2}]]){
 const p=await b.newPage(); await p.setViewport(vp);
 const errs=[]; p.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(url,{waitUntil:'load'}); await new Promise(r=>setTimeout(r,2500));
 await p.screenshot({path:`${prefix}-${name}-hero.png`});
 for(const v of ['skills','work']){
   await p.evaluate(v=>{document.querySelector(`.hero [data-to="${v}"]`)?.click()},v); await new Promise(r=>setTimeout(r,2200));
   await p.screenshot({path:`${prefix}-${name}-${v}.png`});
   await p.evaluate(()=>{document.querySelector('.spread[data-active] .more')?.click()}); await new Promise(r=>setTimeout(r,900));
   await p.screenshot({path:`${prefix}-${name}-${v}-open.png`});
   await p.evaluate(()=>{const s=document.querySelector('.spread[data-active]'); s&&s.scrollTo(0,s.scrollHeight)}); await new Promise(r=>setTimeout(r,1200));
   await p.screenshot({path:`${prefix}-${name}-${v}-p2.png`});
   await p.evaluate(()=>{document.querySelector('.spread[data-active] .back')?.click()}); await new Promise(r=>setTimeout(r,2000));
 }
 console.log(name,'errors:',JSON.stringify(errs));
 await p.close();
}
await b.close();})();
