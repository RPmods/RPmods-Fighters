const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,isMobile:true});
  const errors=[];
  page.setDefaultTimeout(6000);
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
  await page.touchscreen.tap(1073,295);await state('closet');
  await page.touchscreen.tap(850,525);assert.equal(await page.evaluate(()=>profile.worn[2]),true);
  await page.touchscreen.tap(81,51);await state('lobby');
  await page.touchscreen.tap(1071,369);await state('quests');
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
  await tap(1042,138);await page.waitForFunction(()=>picker&&zones.length>=10);
  await tap(195,323);await page.waitForFunction(()=>!picker&&padItem(6,true).k==='AB');
  await tap(1120,55);await state('lobby');
  await page.reload();await state('intro');await page.tap('#skip');await state('lobby');
  assert.equal((await item(6)).k,'AB');assert.ok((await item(0)).r>initial.r);
  await tap(1063,511);await state('select');
  await tap(279,644);await page.waitForFunction(()=>selection[0]===2);
  await tap(639,649);await state('stage');await tap(321,539);await tap(997,589);await state('fight');
  const before=await page.evaluate(()=>profile.coins);
  await tap(640,386);
  await page.waitForFunction(()=>duel.p[0].roll>0);
  await tap(818,151);await page.waitForFunction(()=>duel.p[0].roll===0);
  // Send two real touchscreen contacts through Chromium, including a
  // diagonal and a return to neutral, instead of calling the parser directly.
  const cdp=await page.context().newCDPSession(page);
  const finger=(x,y,id=1)=>({x:x+160,y,id});
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const joy=await item(0),a=await item(1),forward=finger(joy.x+93,joy.y);
  await send('touchStart',finger(joy.x,joy.y+81));
  await send('touchMove',finger(joy.x+61,joy.y+65));
  await send('touchMove',forward);
  await send('touchStart',forward,finger(a.x,a.y,2));
  await page.waitForFunction(()=>duel.p[0].key==='fS');
  await send('touchEnd');
  await page.waitForFunction(()=>!touches.size&&duel.p[1].hp===902);
  await tap(818,151);await page.waitForFunction(()=>duel.p[1].hp===1000);
  // Two independent contacts, direct down-back and C during the jump.
  const c=await item(3),backDown=finger(joy.x-74,joy.y+77);
  await send('touchStart',finger(joy.x,joy.y-95));
  await page.waitForFunction(()=>duel.p[0].y>67);
  await send('touchMove',backDown);
  await send('touchStart',backDown,finger(c.x,c.y,2));
  await send('touchEnd');
  await page.waitForFunction(()=>duel.p[0].key==='airDive');
  await tap(818,151);await page.waitForFunction(()=>!duel.p[0].y&&!duel.p[0].attack);
  // A complete flick between simulation steps must keep the diagonal exactly once.
  await page.evaluate(()=>{
   const joy=padItem(0),x=joy.x+160+73,y=joy.y-72;
   const event={pointerId:23,clientX:x,clientY:y,cancelable:true,bubbles:true};
   // Apply the same quick release to the captured pad without a timing race.
   const finger={k:'joy',index:0};
   stick(finger,...getXY(event));touches.set(23,finger);finishPointer(event,false);
   const a=input(true),b=input(true);
   if(!a.up||a.x!==1||b.x||b.up)throw Error('Se perdió la diagonal o quedó pulsada')
  });
  const max=await item(8);await tap(max.x,max.y);
  await page.waitForFunction(()=>hiddenReady(duel.p[0]));
  await page.evaluate(()=>{
   for(const code of ['KeyI','KeyK','KeyU','KeyU','ArrowUp']){
    window.dispatchEvent(new KeyboardEvent('keydown',{code}));duel.step(input(true),{});
    window.dispatchEvent(new KeyboardEvent('keyup',{code}));duel.step(input(true),{})
   }
  });
  await page.waitForFunction(()=>duel.p[1].hp===592);
  assert.equal(await page.evaluate(()=>profile.coins),before);
  await page.evaluate(()=>{practice=true;selection=[4,3];stage=3;go('load')});
  await state('fight');
  assert.ok(await page.evaluate(()=>img.cel43&&img.cel35&&!img.cel20&&img.gear&&!img.walk3&&!img.a14));
  await page.evaluate(()=>{selection=[2,4];stage=0;go('load')});
  await state('fight');
  assert.ok(await page.evaluate(()=>img.rig7&&img.cel40&&!img.cel30&&img.winter&&!img.cr1));
  await page.setViewportSize({width:1024,height:768});
  await page.waitForFunction(()=>bleedY>=119&&canvas.height===768);
  assert.ok(await page.evaluate(()=>defaultPad.every((_,i)=>{
   const b=padItem(i);return b.x-b.r>=0&&b.x+b.r<=1280&&b.y+b.r<=840
  })));
  assert.deepEqual(errors,[]);
  console.log('OK editor, asignaciones, práctica, MAX 2 y proporciones de pantalla')
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
