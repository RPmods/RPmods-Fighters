// Run from root with npm package @napi-rs/canvas installed.
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas=createCanvas(1280,720);
canvas.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:720});canvas.setPointerCapture=()=>{};
GlobalFonts.registerFromPath('game/title.ttf','display');GlobalFonts.registerFromPath('game/label.ttf','label');
const media={play:async()=>{},pause(){},paused:true};
let storage={},raf;
const env=vm.createContext({console,document:{createElement:()=>createCanvas(1,1),querySelector:(s)=>s==='canvas'?canvas:media,getElementById:()=>({}),addEventListener:()=>{}},window:{},Audio:function(){return media},requestAnimationFrame:f=>raf=f,localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}});
function run(js){return vm.runInContext(js,env)}
for(const f of ['engine','atlas','app','art','actor','motion','controls','frames','cels','battle'])run(fs.readFileSync('game/'+f+'.js','utf8').replace(/boot\(\);\s*$/,''));
fs.mkdirSync('build/screens',{recursive:true});
async function main(){
 for(const k of ['atrium',...run('portraits'),...run('actorSheets'),'gear','winter','frost','rift','relics','sol','nocturne',...run('showcaseSheets'),...run('roster.flatMap((_,id)=>duelSheets(id))')])run('img')[k]=await loadImage('game/'+k+'.webp');
 run(`const preloaded={...img};function animateStep(a={},b={}){
  const advance=!duel.freeze;
  for(const p of duel.p){p.beforeX=p.x;p.beforeY=p.y}
  duel.step(a,b);
  if(advance)for(const p of duel.p)recordMovement(p,p===duel.p[0]&&!!profile.worn[p.id]);
  else for(const p of duel.p)p.prevMotion=p.motion
 }`);
 const snap=(name,js='')=>{
  run(js+';frame(last+17)');fs.writeFileSync('build/screens/'+name+'.jpg',canvas.toBuffer('image/jpeg',94))
 };
 const tap=(x,y,pointerId=1)=>canvas.onpointerdown({clientX:x,clientY:y,preventDefault(){},pointerId});
 const check=mode=>assert.equal(run('mode'),mode);
 snap('lobby',"loading=false;done();heroAge=1;now=2;profile.hero=0");
 tap(1001,611);check('match');snap('match','elapsed=1.1');
 run('elapsed=3.3;frame(last+16)');check('select');snap('select','elapsed=1;selectedAt=[now-1,now-1]');
 tap(188,640);tap(815,650);assert.equal(run('selection.join()'),'1,0');
 snap('select2','selectedAt=[now-1.2,now-1.2]');tap(560,639);check('select');snap('lock','confirmedAt=now-.53');run('confirmedAt=now-.82;frame(last+17)');check('stage');snap('stage');
 tap(540,520);snap('stage2');tap(1010,599);check('load');snap('load');
 run('elapsed=3;frame(last+17)');check('dialog');snap('dialog','elapsed=1.8');tap(1100,615);check('ready');snap('ready');
 run('elapsed=3;frame(last+17)');check('fight');snap('fight');
 tap(217,558,2);tap(1036,634,3);assert.equal(run('input().x'),1);assert.equal(run('input().A'),true);
 run('frame(last+20)');assert.equal(run('duel.p[0].key'),'A');
 canvas.onpointerup({pointerId:2});canvas.onpointerup({pointerId:3});tap(635,124);check('pause');snap('pause');tap(510,403);snap('guide');
 run('go("fight");stage=0;selection=[0,1];duel=new Fight(0,1);duel.p[0].x=1290;duel.p[1].x=1443;duel.p[0].power=150;animateStep({S:true},{});for(let i=0;i<10;i++){animateStep({},{});duel.events.forEach(burst)}');
 snap('strike');run("duel.score[0]=2;duel.winner=0;go('ko');elapsed=3;frame(last+17)");check('result');snap('result','elapsed=2.95');
 tap(800,630);check('lobby');run('frame(last+17)');tap(110,336);check('gacha');snap('gacha');
 tap(194,623);check('reveal');snap('prize','elapsed=2.7');assert.equal(run('profile.coins'),300);
 snap('vestidor','go("closet");model=0');snap('misiones','go("quests")');
 run('openEditor()');snap('editor');
 snap('settings','go("settings")');snap('gizz','go("lobby");profile.hero=1;heroAge=1');
 snap('team','Object.assign(img,preloaded);go("select");selection=[3,4];elapsed=1;selectedAt=[now-1,now-1]');
 snap('bloom','go("lobby");profile.hero=2;heroAge=1.3');
 snap('rivals','go("select");selection=[2,0];elapsed=1;selectedAt=[now-1,now-1]');
 snap('duel','practice=true;selection=[2,0];opponent="Práctica";stage=2;go("fight");resetTraining();duel.p[1].x+=128;duel.tick=33');
 run('animateStep({up:true},{});for(let k=0;k<12;k++)animateStep({},{});animateStep({path:[2,1,4],x:-1,C:true},{});for(let k=0;k<6;k++)animateStep({},{})');
 snap('dive');
 assert.ok(run("duel.p[0].key==='airDive'&&combatCel(duel.p[0],0)===47"));
 snap('festival','profile.worn[2]=true;stage=1;resetTraining();animateStep({path:[2,6,2,6],A:true},{});for(let k=0;k<31;k++){animateStep({},{});duel.events.forEach(burst)}');
 snap('fuyuguide','profile.hero=2;go("guide");guideId=2');
 snap('frost','practice=true;selection=[4,3];stage=0;go("fight");resetTraining();duel.p[1].x+=136');
 // Exercise every pose mapping in both wardrobes, including same-character duels.
 run(`
  for(let i=0;i<5;i++){
   selection=[i,i];duel=new Fight(i,i);stage=i%4;go("fight");
   for(let worn of [false,true]){
    profile.worn[i]=worn;
    for(const key of ['A','B','C','D','lowD','airC','airBlow','blow',prefix[i]+'S',prefix[i]+'U']){
     const p=duel.p[0];p.key=key;p.attack=moves[key];p.t=p.attack.start;
     fighter(p,0)
    }
   }
   for(let j=0;j<5;j++)if(!exchanges[''+i+j]?.[1])throw Error('Missing exchange')
  }
  go("quests");frame(last+17)
 `);
 const coins=run('profile.coins');tap(1010,195);tap(1010,195);
 assert.equal(run('profile.coins'),coins+100);
 // Complete gestures between ticks, cancellation, and radial hysteresis.
 run('go("fight");profile.pad=[];selection=[0,1];resetTraining()');
 const up=(id,x,y)=>canvas.onpointerup({pointerId:id,clientX:x,clientY:y});
 const move=(id,x,y,points=[])=>canvas.onpointermove({pointerId:id,clientX:x,clientY:y,getCoalescedEvents:()=>points.map(([clientX,clientY])=>({clientX,clientY}))});
 tap(232,478,1);up(1,232,478);run('duel.step(input(true),{})');
 assert.ok(run('duel.p[0].drift>0&&duel.p[0].vy>0'));assert.equal(run('input(true).x'),0);
 run('resetTraining()');tap(159,641);move(1,251,548,[[160,633],[225,610]]);
 up(1,251,548);tap(1016,626,2);up(2,1016,626);
 run('duel.step(input(true),{})');assert.equal(run('duel.p[0].key'),'wS');
 run('resetKeys()');tap(159,548);move(1,180,548);assert.equal(run('input(true).x'),1);
 move(1,174,548);assert.equal(run('input(true).x'),1);
 move(1,168,548);assert.equal(run('input(true).x'),0);
 move(1,229,478);canvas.onpointercancel({pointerId:1});
 assert.ok(run('!input().x&&!input().up&&!input().path.length'));
 // Two complete touches in a single 60 Hz interval must still have a neutral.
 run('resetTraining()');
 tap(72,548);up(1,72,548);tap(72,548);up(1,72,548);
 run('duel.step(input(true),{})');assert.equal(run('duel.p[0].hop'),19);
 // The airborne diagonal is sampled even when the joystick thumb lifts first.
 run('selection=[2,1];resetTraining();for(let j=0;j<10;j++)animateStep({up:true},{})');
 tap(85,622);tap(979,501,2);up(1,85,622);up(2,979,501);
 run('duel.step(input(true),{})');assert.equal(run('duel.p[0].key'),'airDive');
 run('for(let i=0;i<28;i++)budgetEffects(1/28)');
 assert.equal(run('fullFx()'),false);
 run('for(let i=0;i<170;i++)budgetEffects(1/60)');
 assert.ok(run('fullFx()'));
 run('resetTraining();perf.start=1000;perf.frames=0;perf.low=perf.high=0');
 tap(68,548,7);tap(1016,626,8);
 run('for(let j=1;j<=40;j++)sampleFight(1000+j*50)');
 assert.ok(run('reducedDensity&&canvas.width<1280&&input().x===-1&&input().A'));
 move(7,159,639);assert.ok(run('input().down&&!input().x&&input().A'));
 run('for(let j=1;j<=390;j++)sampleFight(3000+j*1000/60)');
 assert.ok(run('!reducedDensity&&canvas.width===1280&&input().down&&input().A'));
 up(7,159,639);up(8,1016,626);run('resetKeys()');
 run('go("lobby");frame(last+17);frame(last+17)');
 assert.ok(run('zones.length===panel.zones.length'));
 run('go("select");frame(last+17);frame(last+17)');
 assert.ok(run('zones.length===panel.zones.length+1'));
 run('go("load")');assert.ok(run('!panel&&pieceCache.size<=24'));
 for(let i=0;i<5;i++)for(let alt of [0,1]){
  run('selection=['+i+','+i+'];resetTraining();profile.worn['+i+']='+alt);
  run('for(let k=0;k<8;k++)previewActor(selection[0],'+alt+',500,490,2.2,1,k*.7,0)');
  run('duel.winner=1;go("result");elapsed=2.91;frame(last+16)');
  assert.ok(run('victories[selection[1]].length>20'))
 }
 snap('defeat','elapsed=3;duel.score=[1,2];opponent="Ren";reward=50');
 canvas.getBoundingClientRect=()=>({left:0,top:0,width:1600,height:720});
 snap('wide','resizeGame();go("lobby");profile.hero=3;heroAge=2');
 console.log('All screens and multitouch checks passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
