'use strict';
// Serve the actual output below a repository path, with no root fallback.
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve('dist/web'),base='/RPmods-Fighters/';
const mime={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',
 png:'image/png',ogg:'audio/ogg',mp4:'video/mp4',ttf:'font/ttf'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost').pathname;
 const name=url.slice(base.length)||'index.html',file=path.resolve(root,name);
 if(!url.startsWith(base)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
  res.writeHead(404).end();return
 }
 const data=fs.readFileSync(file);
 res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'text/plain','Content-Length':data.length});
 res.end(data)
});
async function test(browser,url,mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile});
 const errors=[];
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 page.on('response',r=>{if(r.status()>=400){errors.push(r.url());console.error(r.status(),r.url())}});
 const state=async name=>{
  await page.waitForFunction(v=>mode===v&&!loading&&zones.length>0,name);
  console.log('OK',mobile?'táctil':'teclado',name)
 };
 const click=async(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const shot=name=>page.screenshot({path:'build/web/'+name+'.jpg',quality:88});
 await page.goto(url);
 await page.waitForSelector('#begin:enabled');
 assert.deepEqual(errors,[]);
 assert.equal(await page.textContent('#begin'),'INICIAR');
 assert.equal(await page.evaluate(()=>nativeTick===null&&loading&&music.paused),true);
 if(mobile){
  await page.waitForTimeout(500);await shot('vertical');await page.tap('#begin');
  await page.waitForSelector('#rotate',{state:'visible'});
  assert.equal(await page.isVisible('#cover'),true);
  await page.setViewportSize({width:1280,height:720});
  await page.waitForFunction(()=>!matchMedia('(orientation: portrait)').matches);
  await page.tap('#begin')
 }else{
  await page.waitForTimeout(500);await shot('portada');
  if(await page.isVisible('#expand')){
   await page.click('#expand');await page.waitForFunction(()=>!!document.fullscreenElement);
   await page.keyboard.press('f');await page.waitForFunction(()=>!document.fullscreenElement)
  }
  await page.click('#guide');await page.waitForSelector('#help[open]');
  await page.click('#help button');
  await page.evaluate(()=>document.activeElement.blur());
  await page.keyboard.press('Enter')
 }
 await page.waitForFunction(()=>!loading&&mode==='intro');
 await page.click('#skip');
 await state('lobby');
 assert.equal(await page.evaluate(()=>window.webLauncher.hidePad),!mobile);
 if(!mobile){
  await page.keyboard.press('h');assert.equal(await page.evaluate(()=>window.webLauncher.hidePad),false);
  await page.keyboard.press('h');
  await click(811,613);
  await page.waitForFunction(()=>profile.hero===3);
  await page.reload();
  await page.waitForSelector('#begin:enabled');
  assert.equal(await page.evaluate(()=>profile.hero),3);
  await page.click('#begin');await page.click('#skip');await state('lobby')
 }
 await click(1063,511);await state('select');
 await click(108,644);await page.waitForFunction(()=>selection[0]===0);
 await click(916,646);await page.waitForFunction(()=>selection[1]===1);
 assert.ok(await page.evaluate(()=>img.introPose0&&img.introPose1&&!img.cel00&&!img.rig0));
 await click(639,649);await state('stage');
 await click(997,589);await state('fight');
 assert.ok(await page.evaluate(()=>artState==='ready'&&img.cel00&&img.cel15&&!img.cel20&&
  Object.keys(img).filter(k=>k.startsWith('cel')).length===10));
 const x=await page.evaluate(()=>duel.p[0].x);
 if(mobile){
  await page.touchscreen.tap(1016,626);
  await page.waitForFunction(()=>duel.p[0].history.includes('A'));
  await shot('tactil');
  await page.setViewportSize({width:390,height:844});await page.waitForSelector('#rotate:visible');
  await page.setViewportSize({width:1280,height:720});await page.waitForSelector('#rotate',{state:'hidden'})
 }else{
  await page.keyboard.down('ArrowLeft');await page.waitForFunction(x=>duel.p[0].x<x-10,x);
  await page.keyboard.up('ArrowLeft');await page.keyboard.press('j');
  await page.waitForFunction(()=>duel.p[0].history.some(s=>s.includes('A')));
  await shot('combate');await page.keyboard.press('p')
 }
 await state('pause');
 assert.deepEqual(errors,[]);
 await page.close()
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+base;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});
 try{for(const mobile of [false,true])await test(browser,url,mobile)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
