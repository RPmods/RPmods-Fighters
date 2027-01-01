// CPU canvas comparison. These figures are render costs, not Android FPS.
// Invoke from repository root. Optional arguments: game directory, sample count.
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const {performance}=require('node:perf_hooks'),vm=require('node:vm'),fs=require('node:fs');
const dir=process.argv[2]||'game',samples=+(process.argv[3]||140);
const canvas=createCanvas(1280,720), c=canvas.getContext('2d');
canvas.getBoundingClientRect=()=>({width:1280,height:720,left:0,top:0});
const media={play:async()=>{},pause(){},paused:true},document={querySelector:s=>s==='canvas'?canvas:media,getElementById:()=>({}),addEventListener(){},createElement:()=>createCanvas(1,1)};
for(let [name,file] of [['display','title'],['label','label']])GlobalFonts.registerFromPath(dir+'/'+file+'.ttf',name);
const env=vm.createContext({window:{},document,Audio:function(){return media},console,requestAnimationFrame:()=>{},performance});
function run(txt){return vm.runInContext(txt,env)}
for(let [,file] of fs.readFileSync(dir+'/index.html','utf8').matchAll(/script src="(.*?)"/g))
 run(fs.readFileSync(dir+'/'+file,'utf8').replace(/boot\(\);\s*$/,''));
async function measure(){
 for(let k of fs.readdirSync(dir).filter(k=>/\.webp$/.test(k)))run('img')[k.slice(0,-5)]=await loadImage(dir+'/'+k);
 run('loading=false;done();profile.hero=2;heroAge=3;now=4;profile.quality=1;let benchSeed=57;Math.random=()=>((benchSeed=(benchSeed*1664525+1013904223)>>>0)/4294967296)');
 const tick=run('(n,scene)=>{if(scene==="fight"){keys=n%50<24?{KeyD:"right"}:{};if(n%23===0)taps.A=true;if(n%90===0)taps.C=true} frame(last+1000/60)}');
 for(let scene of ['fight','lobby','select']){
  run('stage=0;selection=[2,0];practice=true;go("'+scene+'");if(mode==="fight")resetTraining();elapsed=1;now=4');
  const times=[];
  for(let n=0;n<samples+25;n++){
   const start=performance.now();tick(n,scene);c.getImageData(630,325,1,1);
   if(n>=25)times.push(performance.now()-start);
  }
  times.sort((a,b)=>a-b);
  console.log(scene,'median_ms',times[samples>>1].toFixed(2),'p95_ms',times[Math.floor(samples*.95)].toFixed(2))
 }
}
measure().catch(e=>{console.error(e);process.exitCode=1})
