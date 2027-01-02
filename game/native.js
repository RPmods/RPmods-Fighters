'use strict';
// One synchronous call per simulation tick, independent of refresh rate.
// The browser uses the JS reference implementation without an Android VM.
const schema = {
 integers:'id facing hp power t stun guard fall roll run duck block max hop chill contacts chain downTime wakeup land recoil combo walk hit ghost jump inv recovery nextHit rollDir guardAt'.split(' '),
 fixed:'x y vx vy trail drift guardGauge targetX'.split(' '),
 actions:'none max roll'.split(' '),
 events:'swing jump roll escape max super cast land break guard strike perfect tech reversal'.split(' ')
};
if(typeof module!=='undefined')module.exports=schema;
function connectSimulation(bridge,moves){
 const names=[...schema.actions,...Object.keys(moves)];
 const index=Object.fromEntries(names.map((v,i)=>[v,i]));
 const args=[],flags=new Set(['hit','inv','duck','block','run']);
 const fixed=v=>Math.round((v||0)*1000);
 return (f,a,b)=>{
  args.length=0;args.push(f.tick);
  for(let side=0;side<2;side++){
   const p=f.p[side],z=side?b:a;
   for(const k of schema.integers)args.push(+p[k]||0);
   for(const k of schema.fixed)args.push(fixed(p[k]));
   args.push(index[p.key]||0,+!!p.attack,p.attack?p.attack.active-moves[p.key].active:0,
     index[p.buffer?.key]||0,p.buffer?.from||0,p.buffer?.until||0,z.x||0,+!!z.down,+!!z.block,+!!z.run)
  }
  args.push(f.shots.length);
  for(const s of f.shots)args.push(s.owner===f.p[0]?0:1,s.code,fixed(s.x),fixed(s.y),fixed(s.speed),fixed(s.dy));
  const r=bridge.tick(args.join(',')).split(',').map(Number);
  let n=0;
  if(r[n++]!==501)throw Error('Estado nativo no válido');
  f.freeze=r[n++];
  for(const p of f.p){
   const old=p.facing;
   for(const k of schema.integers){const v=r[n++];p[k]=flags.has(k)?!!v:v}
   for(const k of schema.fixed)p[k]=r[n++]/1000;
   if(old!==p.facing){p.commands=[];p.lastTap=p.back=-99}
   const key=r[n++],active=r[n++],extra=r[n++],keep=r[n++];
   if(!keep)p.buffer=null;
   if(key)p.key=names[key];
   p.attack=active?moves[p.key]:null;
   if(p.attack&&extra)p.attack={...p.attack,active:p.attack.active+extra,end:p.attack.end+extra};
  }
  const count=r[n++];f.shots.length=0;
  for(let i=0;i<count;i++){
   const owner=f.p[r[n++]],code=r[n++];
   f.shots.push({owner,code,m:moves[names[code]],x:r[n++]/1000,y:r[n++]/1000,speed:r[n++]/1000,dy:r[n++]/1000})
  }
  const events=r[n++];
  for(let i=0;i<events;i++){
   const type=schema.events[r[n++]],p=f.p[r[n++]],m=moves[names[r[n++]]]||{};
   const x=r[n++]/1000,y=r[n++]/1000,dir=r[n++],damage=r[n++],combo=r[n++],flag=r[n++],extra=flag===1;
   if(type==='swing'||type==='super'){if(m.level>=3)p.commands=[];if(m.hidden)p.sequence=[]}
   f.emit(type,p,{x,y,dir,damage,combo,counter:extra,punish:flag===2,heavy:extra,lvl:m.level,level:m.level,hidden:m.hidden,alt:m.alt,boosted:m.boosted})
  }
  if(n!==r.length)throw Error('Desfase de simulación')
 }
}
if(typeof module!=='undefined')module.exports.connectSimulation=connectSimulation;
