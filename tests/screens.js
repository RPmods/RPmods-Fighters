// Run from root with npm package @napi-rs/canvas installed.
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas=createCanvas(1280,720);
canvas.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:720});canvas.setPointerCapture=()=>{};
GlobalFonts.registerFromPath('game/title.ttf','display');GlobalFonts.registerFromPath('game/label.ttf','label');
const media={play:async()=>{},pause(){},paused:true};
let storage={},raf;
const env=vm.createContext({console,document:{querySelector:(s)=>s==='canvas'?canvas:media,getElementById:()=>({}),addEventListener:()=>{}},window:{},Audio:function(){return media},requestAnimationFrame:f=>raf=f,localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}});
function run(js){return vm.runInContext(js,env)}
for(const f of ['engine','rects','app','battle'])run(fs.readFileSync('game/'+f+'.js','utf8').replace(/boot\(\);\s*$/,''));
fs.mkdirSync('build/screens',{recursive:true});
async function main(){
 for(const k of ['duo','a0','a1','a2','a3','sol','nocturne'])run('img')[k]=await loadImage('game/'+k+'.webp');
 const snap=(name,js='')=>{
  run(js+';frame(last+17)');fs.writeFileSync('build/screens/'+name+'.jpg',canvas.toBuffer('image/jpeg',94))
 };
 const tap=(x,y,pointerId=1)=>canvas.onpointerdown({clientX:x,clientY:y,preventDefault(){},pointerId});
 const check=mode=>assert.equal(run('mode'),mode);
 snap('lobby',"loading=false;done();heroAge=1;now=2");
 tap(1001,611);check('match');snap('match','elapsed=1.1');
 run('elapsed=3.3;frame(last+16)');check('select');snap('select','elapsed=1');
 tap(307,640);tap(959,650);assert.equal(run('selection.join()'),'1,0');
 snap('select2');tap(560,639);check('stage');snap('stage');
 tap(540,520);snap('stage2');tap(1010,599);check('load');snap('load');
 run('elapsed=2;frame(last+17)');check('dialog');snap('dialog','elapsed=1.8');tap(1100,615);check('ready');snap('ready');
 run('elapsed=2;frame(last+17)');check('fight');snap('fight');
 tap(217,558,2);tap(1036,634,3);assert.equal(run('input().x'),1);assert.equal(run('input().A'),true);
 run('frame(last+20)');assert.equal(run('duel.p[0].key'),'A');
 canvas.onpointerup({pointerId:2});canvas.onpointerup({pointerId:3});tap(635,124);check('pause');snap('pause');tap(510,403);snap('guide');
 run('go("fight");stage=0;selection=[0,1];duel=new Fight(0,1);duel.p[0].x=570;duel.p[1].x=723;duel.p[0].power=150;duel.step({S:true},{});for(let i=0;i<7;i++){duel.step({},{});duel.events.forEach(burst)}');
 snap('strike');run("duel.score[0]=2;duel.winner=0;go('ko');elapsed=2;frame(last+17)");check('result');snap('result');
 tap(800,630);check('lobby');run('frame(last+17)');tap(110,336);check('gacha');snap('gacha');
 tap(194,623);check('reveal');snap('prize','elapsed=2.7');assert.equal(run('profile.coins'),300);
 snap('settings','go("settings")');snap('gizz','go("lobby");profile.hero=1;heroAge=1');
 const icon=createCanvas(192,192),ic=icon.getContext('2d');
 ic.fillStyle='#18172a';ic.fillRect(0,0,192,192);ic.drawImage(run('img.duo'),239,63,430,430,0,0,192,192);
 ic.fillStyle='#d91f3c';ic.fillRect(0,150,192,42);ic.font='40px display';ic.fillStyle='#fff';ic.textAlign='center';ic.fillText('FIGHTERS',96,183);
 fs.mkdirSync('android/res/drawable-nodpi',{recursive:true});fs.writeFileSync('android/res/drawable-nodpi/icon.png',icon.toBuffer('image/png'));
 console.log('All screens and multitouch checks passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
