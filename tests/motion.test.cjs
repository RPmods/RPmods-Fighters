'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const {test}=require('node:test'),assert=require('node:assert/strict');
const env=vm.createContext({});
for(const n of ['engine','atlas','actor','motion'])vm.runInContext(fs.readFileSync('game/'+n+'.js','utf8'),env);
const {atlas,bindingsArt,entries,restPose,travelPose,recordMovement,combatPose,introPose,moves,Fight,kneeOf}=
 vm.runInContext('({atlas,bindingsArt,entries,restPose,travelPose,recordMovement,combatPose,introPose,moves,Fight,kneeOf})',env);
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
  const back=direction<0,D=back?31:35;
  for(let d=0;d<=2*D;d+=.5){
   const q=travelPose(restPose(id,0),direction,d,false),first=d<D;
   const fixed=back===first?'front':'rear';
   const base=fixed==='front'?75:-76;
   const footWorld=side*direction*d+side*q[fixed];
   near(footWorld,side*(base+(first?0:2*D*direction)));
   near(q[fixed==='front'?'fl':'rl'],0);
   if(d===D/2)assert.ok(q[back?'rl':'fl']>7)
  }
 }
});
test('los pasos mantienen ambas piernas dentro del alcance de sus articulaciones',()=>{
 for(const [index,b] of bindingsArt.entries()){
  const [,,v,,ay]=b.calf,heel=74*(1-ay)/(ay-v);
  for(const dir of [-1,1,2])for(let d=0;d<88;d+=.5){
   const q=travelPose(restPose(index%5,d/60),Math.sign(dir),d,dir===2);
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
   if(i===4)assert.ok(p.motion.rear<-80);
   if(i===5)assert.ok(p.motion.rear<-79);
   valid(p.motion)
  }
  near(p.motion.rear,-76);near(p.motion.front,75);near(p.motion.fl,0);near(p.motion.rl,0)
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
  const [a,b]=kneeOf(0,-144,x,-27);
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
