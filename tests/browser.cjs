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
  assert.deepEqual(errors,[])
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
