'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const {test}=require('node:test'),assert=require('node:assert/strict');
const env=vm.createContext({});
for(const n of ['engine','atlas','actor','motion'])vm.runInContext(fs.readFileSync('game/'+n+'.js','utf8'),env);
const {atlas,bindingsArt,entries,restPose,travelPose,recordMovement,combatPose,introPose,moves,Fight,halfStep,limb,heelOf,floorHip,armEnds,socket,staffGrip,retreatHop,guards}=
 vm.runInContext('({atlas,bindingsArt,entries,restPose,travelPose,recordMovement,combatPose,introPose,moves,Fight,halfStep,limb,heelOf,floorHip,armEnds,socket,staffGrip,retreatHop,guards})',env);
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' versus '+b);
function valid(pose){
 for(const v of Object.values(pose).flat())assert.ok(Number.isFinite(v));
}
test('las diez configuraciones tienen piezas y puntos de anclaje válidos',()=>{
 assert.equal(bindingsArt.length,10);
 for(const [i,b] of bindingsArt.entries()){
  const sheet=atlas['rig'+i];
  for(const name of ['head','body','thigh','calf','upper','lower']){
   assert.ok(sheet[b[name][0]]);
   for(const coord of b[name].slice(1,name==='head'?3:5))assert.ok(coord>=0&&coord<=1)
  }
  assert.ok(fs.statSync('game/rig'+i+'.webp').size>120000)
 }
});
test('retroceder mueve primero el pie trasero y conserva el apoyo delantero',()=>{
 for(const side of [1,-1])for(const direction of [1,-1])for(let id=0;id<5;id++){
  const back=direction<0,D=halfStep(direction,false,id);
  for(let d=0;d<=2*D;d+=.5){
   const q=travelPose(restPose(id,0),direction,d,false,id),first=d<D;
   const fixed=back===first?'front':'rear';
   const base=restPose(id,0)[fixed];
   const footWorld=side*direction*d+side*q[fixed];
   near(footWorld,side*(base+(first?0:2*D*direction)));
   near(q[fixed==='front'?'fl':'rl'],0);
   if(d===D/2)assert.ok(q[back?'rl':'fl']>7)
  }
 }
});
test('los pasos mantienen ambas piernas dentro del alcance de sus articulaciones',()=>{
 for(const [index,b] of bindingsArt.entries()){
  const heel=heelOf(b);
  for(const dir of [-1,1,2])for(let d=0;d<88;d+=.5){
   const q=travelPose(restPose(index%5,d/60),Math.sign(dir),d,dir===2,index%5);
   assert.ok(Math.hypot(q.front-q.x-6,-q.fl-heel-q.y)<164);
   assert.ok(Math.hypot(q.rear-q.x+12,-q.rl-heel-q.y)<164)
  }
 }
});
test('invertir la dirección en pleno paso preserva el pie levantado',()=>{
 for(const side of [0,1]){
  const f=new Fight(0,1),p=f.p[side];
  for(let i=0;i<6;i++){
   const z={x:(i<5?-1:1)*p.facing};
   p.beforeX=p.x;f.step(side?{}:z,side?z:{});recordMovement(p);
   if(i>=4){
    assert.ok(p.motion.rl>5);near(p.motion.fl,0);
   }
  }
 }
});
test('frenada progresiva y posición neutra en las dos orientaciones',()=>{
 for(const side of [0,1]){
  const f=new Fight(0,1),p=f.p[side];
  for(let i=0;i<15;i++){
   const z=i<5?{x:-p.facing}:{};
   p.beforeX=p.x;f.step(side?{}:z,side?z:{});recordMovement(p);
   if(i===4)assert.ok(p.motion.rear<guards[p.id][1]-6);
   if(i===5)assert.ok(p.motion.rear<guards[p.id][1]-5);
   valid(p.motion)
  }
  near(p.motion.rear,guards[p.id][1]);near(p.motion.front,guards[p.id][0]);near(p.motion.fl,0);near(p.motion.rl,0)
 }
});
test('los ciclos de selección mueven ambos brazos y el torso, y enlazan sin salto',()=>{
 for(let i=0;i<5;i++){
  const len=entries[i].at(-1)[0],samples=[];
  for(let t=0;t<len;t+=1/60){
   const s=introPose(i,t);valid(s);samples.push(s);
   valid(introPose(i,t,.45))
  }
  for(const field of [s=>s.near[0],s=>s.far[1],s=>s.lean]){
   const q=samples.map(field);assert.ok(Math.max(...q)-Math.min(...q)>7);
   near(field(introPose(i,len-.001)),field(introPose(i,len+.001)),.1)
  }
 }
});
test('la rodilla mantiene la longitud de los dos segmentos',()=>{
 for(let x=-86;x<=86;x+=2){
  const [a,b]=limb(0,-144,x,-27);
  near(Math.hypot(a,b+144),84);near(Math.hypot(a-x,b+27),80)
 }
});
test('todas las técnicas tienen preparación, contacto y recuperación válidos',()=>{
 for(let id=0;id<5;id++){
  const p=new Fight(id,0).p[0];
  for(const [key,m] of Object.entries(moves)){
   p.attack=m;p.key=key;
   for(let t=1;t<=m.end;t++){
    p.t=t;valid(combatPose(p,t/60,0))
   }
  }
 }
})

test('patadas y poses extremas no alargan los huesos en ningún traje',()=>{
 for(const [n,b] of bindingsArt.entries()){
  const id=n%5,p=new Fight(id,0).p[0];
  for(const key of ['B','D','lowD','airDive','airBlow','airC','grab','gR','fH']){
   p.key=key;p.attack=moves[key];
   for(p.t=1;p.t<=p.attack.end;p.t++){
    const q=combatPose(p,p.t/60,0),y=floorHip(q,b);
    for(const [x,f,l] of [[q.x+6,q.front,q.fl],[q.x-12,q.rear,q.rl]]){
     const [u,v,r,s]=limb(x,y,f,-heelOf(b)-l);
     near(Math.hypot(u-x,v-y),84);near(Math.hypot(u-r,v-s),80)
    }
   }
  }
 }
});
test('ambas manos de Gizz sujetan el mismo eje en guardia, retirada y presentación',()=>{
 for(const b of [bindingsArt[1],bindingsArt[6]])for(let j=0;j<380;j++){
  for(const q of [introPose(1,j/60),travelPose(restPose(1,j/60),-1,j,false,1),restPose(1,j/60)]){
   if(q.grip<1)continue;
   const [x,y]=socket(q.x,q.y,q.lean,0,-90);
   const a=socket(x,y,q.lean,...b.shoulder.slice(0,2)),c=socket(x,y,q.lean,...b.shoulder.slice(2));
   const hand=armEnds(...a,q.near);
   const [ex,ey,hx,hy]=staffGrip(...c,hand,q.tool,67);
   near(Math.hypot(ex-c[0],ey-c[1]),47);near(Math.hypot(hx-ex,hy-ey),56);
   const theta=q.tool*Math.PI/180;
   near((hx-hand[2])*Math.cos(theta)+(hy-hand[3])*Math.sin(theta),0);
   assert.ok(Math.hypot(hx-hand[2],hy-hand[3])>32)
  }
 }
});
test('cinco retiradas y cinco saltos diferentes',()=>{
 const walk=new Set(),hop=new Set();
 for(let id=0;id<5;id++){
  const pose=travelPose(restPose(id,0),-1,halfStep(-1,false,id)/2,false,id);
  walk.add([pose.lean,pose.rl,pose.near[1]].join());
  for(let i=1;i<=20;i++){
   const q=retreatHop(restPose(id,0),{id,hop:i});valid(q);
   if(i===10)hop.add([q.fl,q.rl].join());
   if(i===1||i===20){near(q.fl,0);near(q.rl,0)}
  }
 }
 assert.equal(walk.size,5);assert.equal(hop.size,5)
})
test('la esquina permite bajar el pie sin soltar la dirección ni perder la guardia',()=>{
 for(let id=0;id<5;id++){
  const f=new Fight(id,2),p=f.p[0];p.x=101;f.p[1].x=360;
  for(let i=0;i<21;i++){
   p.beforeX=p.x;f.step({x:-1},{});recordMovement(p)
  }
  near(p.x,82);near(p.motion.rl,0);near(p.motion.fl,0);assert.ok(p.block)
 }
})

for(const n of ['frames','cels'])vm.runInContext(fs.readFileSync('game/'+n+'.js','utf8'),env);
const {frameBounds,combatCel,gesture,prepareCels,releaseCels,duelSheets}=vm.runInContext(
 '({frameBounds,combatCel,gesture,prepareCels,releaseCels,duelSheets})',env);
env.mode='fight';
test('cada recorte de combate y presentación está dentro de su textura WebP',()=>{
 assert.equal(Object.keys(frameBounds).length,30);
 for(const [name,rows] of Object.entries(frameBounds)){
  const intro=name[2]==='4';
  const bytes=fs.readFileSync('game/'+(intro?'introPose'+name[1]:'cel'+name.slice(1))+'.webp');
  assert.equal(bytes.toString('ascii',12,16),'VP8X');
  const W=bytes.readUIntLE(24,3)+1,H=bytes.readUIntLE(27,3)+1;
  assert.equal(rows.length,intro?9:16);
  for(const [x,y,w,h,a] of rows){
   assert.ok(x>=2&&y>=2&&w>80&&h>60&&x+w<=W-2&&y+h<=H-2&&a>0&&a<w,name)
  }
 }
});
test('los contactos se mantienen durante la pausa del impacto',()=>{
 for(const [key,frame] of Object.entries({A:18,C:22,D:26,lowD:30,wR:54,gS:58,grab:61,airDive:47})){
  const m=moves[key];
  const p={id:0,key,attack:m,t:m.start};
  assert.equal(combatCel(p,0),frame,key)
 }
 const f=new Fight(0,1);f.p[1].x=f.p[0].x+140;
 for(let i=0;i<12;i++)f.step({C:true},{});
 assert.ok(f.freeze);
 while(f.freeze){
  assert.equal(combatCel(f.p[0],0),22);
  f.step({},{})
 }
});
test('el paso utiliza los ocho cuadros de cada dirección, sin activar el esqueleto',()=>{
 for(let id=0;id<5;id++)for(const side of [0,1])for(const dir of [-1,1]){
  const f=new Fight(id,id),p=f.p[side],poses=new Set(),keys=[{},{}];
  keys[side]={x:dir*p.facing};
  for(let i=0;i<28;i++){
   p.beforeX=p.x;f.step(...keys);recordMovement(p,false);
   poses.add(combatCel(p,side))
  }
  assert.equal(p.motion,undefined);
  assert.deepEqual([...poses].sort(),Array.from({length:8},(_,n)=>(dir<0?80:88)+n))
 }
});
test('selección recorre las nueve poses y regresa al inicio sin saltarse cuadros',()=>{
 for(let id=0;id<5;id++){
  const seen=new Set();let prev=0;
  for(let i=0;i<=258;i++){
   const n=Math.round(gesture(i/60,id));
   assert.ok(Math.abs(n-prev)<=1);prev=n;seen.add(n)
  }
  assert.equal(prev,0);assert.equal(seen.size,9)
 }
});
test('carga acotada, reintento de texturas y descarte de una carga anterior',async()=>{
 const status=()=>vm.runInContext('artState',env);
 env.profile={worn:{}};env.img={};env.selection=[2,2];
 let failed=true;
 env.loadArt=async(key,keep)=>{
  if(failed&&key==='cel22')throw Error('offline');
  if(keep())env.img[key]=1
 };
 prepareCels();await new Promise(setImmediate);
 assert.equal(status(),'error');failed=false;prepareCels();await new Promise(setImmediate);
 assert.equal(status(),'ready');assert.equal(Object.keys(env.img).length,5);
 env.selection=[1,4];env.profile.worn[1]=true;
 let resolve;const gate=new Promise(r=>resolve=r);
 env.loadArt=async(key,keep)=>{await gate;if(keep())env.img[key]=1};
 prepareCels();assert.equal(status(),'loading');
 releaseCels();resolve();await new Promise(setImmediate);
 assert.equal(status(),'idle');assert.deepEqual(env.img,{});
 prepareCels();await new Promise(setImmediate);
 assert.deepEqual(Object.keys(env.img),Array.from(duelSheets(4)))
});
