const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  page.on('console',e=>{if(e.type()==='error')console.error(e.text())});
  async function state(wanted){
   await page.waitForFunction(w=>typeof mode!=='undefined'&&!loading&&mode===w,wanted,{timeout:20000});
   await page.waitForTimeout(300);console.log('OK',wanted)
  }
  await page.goto(pathToFileURL(resolve('game/index.html')).href);
  await state('intro');
  await page.tap('#skip');await state('lobby');
  await page.touchscreen.tap(1044,602);await state('select');
  await page.touchscreen.tap(634,645);await state('stage');
  await page.touchscreen.tap(989,582);await state('dialog');
  await page.touchscreen.tap(1100,613);await state('fight');
  await page.touchscreen.tap(1036,633);
  await page.waitForFunction(()=>duel.tick>18);
  await page.touchscreen.tap(633,136);await state('pause');
  await page.touchscreen.tap(630,512);await state('lobby');
  await page.touchscreen.tap(130,341);await state('gacha');
  await page.touchscreen.tap(193,614);await state('reveal');
  await page.waitForFunction(()=>elapsed>2.1);
  await page.touchscreen.tap(639,642);await state('gacha');
  await page.touchscreen.tap(81,51);await state('lobby');
  // Simulate a tall phone in landscape. Verify both projection and persistence.
  await page.setViewportSize({width:1600,height:720});
  await page.waitForFunction(()=>canvas.width===1600&&bleedX===160);
  const tap=(x,y)=>page.touchscreen.tap(x+160,y);
  await tap(136,577);await state('editor');
  const item=i=>page.evaluate(i=>padItem(i,mode==='editor'),i);
  const initial=await item(0);
  await tap(516,131);
  await page.waitForFunction(()=>padItem(0,true).r>120);
  const from=await item(6);
  await page.mouse.move(from.x+160,from.y);
  await page.mouse.down();await page.mouse.move(800,386,{steps:5});await page.mouse.up();
  await page.waitForFunction(()=>chosen===6&&Math.abs(padItem(6,true).x-640)<1);
  await tap(1042,138);await page.waitForFunction(()=>picker&&zones.length>12);
  await tap(195,323);await page.waitForFunction(()=>!picker&&padItem(6,true).k==='AB');
  await tap(1120,55);await state('lobby');
  await page.reload();await state('intro');await page.tap('#skip');await state('lobby');
  assert.equal((await item(6)).k,'AB');assert.ok((await item(0)).r>initial.r);
  await tap(1063,511);await state('select');
  await tap(384,644);await page.waitForFunction(()=>selection[0]===2);
  await tap(639,649);await state('stage');await tap(997,589);await state('fight');
  const before=await page.evaluate(()=>profile.coins);
  await tap(640,386);
  await page.waitForFunction(()=>duel.p[0].roll>0);
  await tap(818,151);await page.waitForFunction(()=>duel.p[0].roll===0);
  const max=await item(9);await tap(max.x,max.y);
  await page.waitForFunction(()=>hiddenReady(duel.p[0]));
  await tap(439,158);
  await page.waitForFunction(()=>duel.p[1].hp===592);
  assert.equal(await page.evaluate(()=>profile.coins),before);
  await page.setViewportSize({width:1024,height:768});
  await page.waitForFunction(()=>bleedY>=119&&canvas.height===768);
  assert.ok(await page.evaluate(()=>defaultPad.every((_,i)=>{
   const b=padItem(i);return b.x-b.r>=0&&b.x+b.r<=1280&&b.y+b.r<=840
  })));
  assert.deepEqual(errors,[]);
  console.log('OK editor, asignaciones, práctica, MAX 2 y proporciones de pantalla')
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
