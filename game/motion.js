'use strict';
// Timed keys for the five character introductions. Each row holds the time,
// hip shift, body and head angles, the two pairs of arm angles, prop and light.
// Arms use absolute angles measured from the downward vertical.
const entries=[
 [ // Wizz touches her fists together, winds up and sets her guard.
 [0,-10,-15,-6,-16,5,11,31,0,0],
 [.55,-5,0,9,-13,103,29,148,0,.2],
 [1.08,0,6,5,-9,138,21,157,0,.85],
 [1.4,1,9,6,-13,145,19,157,0,1],
 [1.9,10,9,-1,-43,96,50,138,0,.38],
 [2.9,4,3,-6,-27,122,28,166,0,0],
 [3.52,-6,-6,-12,-48,108,35,149,0,.14],
 [4.04,6,3,-5,-19,145,47,128,0,.72],
 [4.91,0,1,2,-22,135,33,156,0,.12],
 [5.85,-10,-15,-6,-16,5,11,31,0,0]],
 [ // Gizz sweeps her staff out, spins it through her hand, then plants it.
 [0,-6,-8,-5,-37,58,16,82,96,0],
 [.66,8,6,1,8,78,31,133,45,.4],
 [1.42,-2,3,-7,17,86,18,155,7,.12],
 [2,-5,-2,-10,-8,92,30,137,34,0],
 [2.93,4,7,3,15,91,16,126,412,.85],
 [3.32,2,2,-2,-19,100,45,146,411,.3],
 [4.14,-4,-1,-7,-24,97,35,153,423,0],
 [5.15,8,4,-2,-19,111,45,141,403,.4],
 [6.22,-6,-8,-5,-37,58,16,82,456,0]],
 [ // Ladyfuyu opens two fans and frames her face before sweeping outward.
 [0,-3,2,9,-27,28,12,30,-54,.12],
 [.74,-8,-4,0,-35,102,22,129,-86,0],
 [1.34,-2,1,-5,-28,110,33,144,-56,.2],
 [1.63,4,5,-11,-32,108,48,147,-37,.58],
 [2.5,2,0,-7,-53,68,56,111,-91,.2],
 [3.31,-3,-3,-4,-47,83,39,153,-116,0],
 [4.14,-1,5,6,-25,105,64,119,-74,.55],
 [5.17,4,-1,-5,-38,81,35,109,-86,.2],
 [6,-3,2,9,-27,28,12,30,-54,.12]],
 [ // Hooded Wizz draws her cloak in, then casts from the rear shoulder.
 [0,-8,0,12,-14,112,7,52,5,0],
 [.78,-4,2,0,-18,126,21,92,13,.1],
 [1.54,4,-5,-11,-2,133,41,135,28,.44],
 [2,8,8,-2,-59,57,73,122,43,1],
 [2.98,3,6,4,-49,42,51,160,25,.45],
 [3.71,-8,0,8,-32,86,47,137,13,0],
 [4.41,0,-3,1,-43,109,29,122,17,.1],
 [5.46,-8,0,12,-14,112,7,52,5,0]],
 [ // Akira brings a gloved hand to her cap, then gives the order.
 [0,-5,1,10,-10,42,10,21,0,0],
 [.5,-2,-4,5,3,133,7,28,0,0],
 [1.03,2,-1,-3,91,173,16,60,0,.23],
 [1.61,5,-3,-8,89,175,32,105,0,.1],
 [2.23,1,5,-2,-24,109,72,114,0,.84],
 [3.23,-5,2,-5,-27,87,44,147,0,.33],
 [4.54,3,-6,-2,-25,98,28,117,0,0],
 [5.6,-5,1,10,-10,42,10,21,0,0]]
];
function introPose(id,t,lock=0){
 const frames=entries[id],time=t%frames[frames.length-1][0];
 let j=1;while(j<frames.length-1&&time>frames[j][0])j++;
 const a=frames[j-1],b=frames[j],k=ease((time-a[0])/(b[0]-a[0]));
 const at=i=>lerp(a[i],b[i],k);
 const s=restPose(id,t),w=Math.sin(t*3.2),wave=Math.sin(t*2.8-.63);
 s.x+=at(1);s.lean=at(2)+w*1.2;s.head=at(3)+wave*1.65;
 s.near=[at(4)+w,at(5)+wave*2];s.far=[at(6)+wave,at(7)-w*2];
 if(id===1)s.tool=at(8);
 if(id===2)s.tool=[at(8),36+wave*16,.9-.78*Math.pow(Math.max(0,1-Math.min(time,6-time)),2)];
 if(id===3)s.cape=at(8)+w*5;
 s.nearFx=at(9);s.farFx=at(9)*.6;
 if(lock){
  const fin=[
   [9,6,-4,-33,126,66,105],[3,3,-6,6,100,49,144],[-6,-2,-9,-52,92,68,124],
   [6,8,0,-56,53,57,126],[2,-1,-8,-23,98,53,144]
  ][id],p=ease(lock/.42);
  s.x=lerp(s.x,fin[0],p);s.lean=lerp(s.lean,fin[1],p);s.head=lerp(s.head,fin[2],p);
  s.near=s.near.map((v,i)=>lerp(v,fin[i+3],p));s.far=s.far.map((v,i)=>lerp(v,fin[i+5],p));
  s.farFx=p;s.nearFx=.7*p;
  if(id===1)s.tool=lerp(s.tool,47+360*Math.round((s.tool-47)/360),p);
  if(id===2)s.tool=[lerp(s.tool[0],-76,p),lerp(s.tool[1],46,p),lerp(s.tool[2],1,p)];
  s.cape=lerp(s.cape,37,p)
 }
 return s
}
function previewActor(id,alt,x,base,scale,dir,age,lock){
 const enter=ease(age/.38),accent=lock?Math.sin(Math.PI*clamp(lock/.76,0,1)):0;
 const s=introPose(id,age,lock);
 // The upper body stays framed while the feet move in combat space.
 const z=scale*(1+.055*accent);
 showActor(id,alt,s,x-dir*(1-enter)*118,base+z*165,z,dir)
}

// Starting in a neutral stance, the foot in the direction of travel
// steps first. The support foot cancels the root displacement exactly.
function halfStep(direction,running){return running?42:direction<0?31:35}
function travelPose(s,direction,distance,running){
 const back=direction<0,half=halfStep(direction,running);
 const phase=(distance/half)%2,second=phase>=1,t=phase%1;
 const advance=direction*half;
 const a=advance*(second?1-t:2*ease(t)-t);
 const b=advance*(second?2*ease(t)-1-t:-t);
 s.rear+=back?a:b;s.front+=back?b:a;
 const lift=Math.sin(t*Math.PI)**2;
 const movingFront=back===second;
 const height=lift*(running?23:back?11:14);
 const flex=lift*(second?14:-11)*direction;
 if(movingFront){s.fl=height;s.ft=flex}else{s.rl=height;s.rt=flex}
 const weight=Math.sin(phase*Math.PI),spread=Math.sin(phase*Math.PI*.5)**2;
 // A retreat is a guarded, short shuffle, chest angled away from the punch.
 s.y+=(running?8:back?6:5)+spread*(running?15:back?9:12)-lift*1.5;
 s.x+=direction*(running?8:4)+weight*(back?2.5:4);
 // As the stance widens, let the hips trail the leading foot. Limit
 // extension before the knees straighten even in the lowest heels.
 if(back)s.x+=spread*6;
 const reach=(dx,lift)=>-23.8-lift-Math.sqrt(Math.max(0,162**2-dx*dx));
 const drop=Math.max(reach(s.front-s.x-6,s.fl),reach(s.rear-s.x+12,s.rl))-s.y;
 if(drop>-4)s.y+=drop>=4?drop:(drop+4)**2/16;
 s.lean+=(back?-11:running?22:6)+weight*(back?1.35:2);
 s.head+=back?5:running?8:1;
 if(back){
  s.near=[-12+weight*4,148+weight*4];s.far=[29-weight*4,164-weight*3];
  s.cape-=9;
 }else{
  const v=running?27:10;
  s.near[0]+=v*weight-(running?17:0);s.near[1]-=running?52:5;
  s.far[0]-=v*weight;s.far[1]-=running?30:8;
  s.cape+=running?25:9
 }
 return s
}
function mixPose(a,b,t){
 if(!a||t>=1)return b;if(t<=0)return a;
 const out={};
 for(const key of ['x','y','lean','head','front','rear','fl','rl','ft','rt','cape','spin','pivotX','nearFx','farFx']){
  out[key]=lerp(a[key]||0,b[key]||0,t)
 }
 out.center=lerp(a.center??-146,b.center??-146,t);
 for(const key of ['near','far','tool']){
  out[key]=typeof a[key]==='number'?lerp(a[key],b[key],t):
   a[key].map((v,j)=>lerp(v,b[key][j],t))
 }
 return out
}
function strikePose(s,p){
 const m=p.attack,elapsed=p.t,k=p.key,contact=m.start;
 const air=p.y>0||k.startsWith('air'),low=m.low||k.startsWith('low');
 const rise=m.rise||m.pose===11,dive=m.dive||m.hidden;
 const kicking=m.pose===13||m.pose===14||k==='airBlow';
 const multi=!!m.hits;
 const first=elapsed<=contact,n=multi&&!first?p.contacts:0;
 const u=multi&&n?Math.max(0,elapsed-p.nextHit+m.gap):elapsed-contact;
 const reach=multi&&n?Math.max(0,1-u/m.gap):elapsed/contact;
 const hold=multi?2:Math.min(m.active,5);
 const recovery=multi&&n>=m.hits?ease((u-2)/15):ease((elapsed-contact-hold)/Math.max(1,m.end-contact-hold));
 const strength=1-recovery;
 const load=ease(elapsed/Math.max(1,contact*.55))*(1-ease((elapsed/contact-.56)/.37));
 const extend=multi&&n?(u<2?1:1-ease((u-2)/(m.gap*.55))*.91):
  ease((reach-.50)/.50)*(1-ease((u-hold)/Math.max(3,(m.end-contact-hold)*.68)));
 const hit=extend*strength;
 s.cape+=hit*30-load*8;
 s.y+=load*13+hit*4;
 s.x+=clamp((hit*16-load*10),-12,18);
 s.lean+=hit*13-load*14;
 s.head+=load*8-hit*3;
 if(air){
  s.rear=-57;s.rl=52;s.rt=36;s.front=49;s.fl=31;s.ft=20;
  s.lean+=dive?21:5
 }
 if(low){s.y+=strength*(kicking?70:51);s.lean+=strength*17;s.head-=strength*6}
 if(kicking||dive){
  // Fold, extend, then retract the knee. Foot height follows the hit type.
  const peak=low?26:dive?12:air?124:k==='D'?192:151;
  const tuck=ease(elapsed/(.55*contact))*strength*(1-hit);
  s.front=lerp(s.front,62,tuck);s.fl=lerp(s.fl,low?28:92,tuck);
  s.front=lerp(s.front,low?154:dive?78:156,hit);
  s.fl=lerp(s.fl,peak,hit);
  s.ft=lerp(s.ft,low?5:dive?33:-63,hit);
  s.rear+=38*hit;
  s.lean-=(low?36:dive?8:51)*hit;s.x-=hit*16;
  s.near=[-27-44*hit,122-hit*56];s.far=[31,153-hit*12];
  if(dive){s.y+=hit*18;s.rl=89;s.rear=-86;s.lean+=7}
 }else{
  const drive=(k==='C'||multi||m.level>=3)&&!m.grab;
  const near=drive&&(!multi||n%2===0);
  const punch=near?s.near:s.far;
  const elbow=rise?147:low?59:m.shot?78:85;
  const wrist=rise?165:low?74:air?64:m.shot?101:94;
  punch[0]=lerp(punch[0]-load*38,elbow,hit);
  punch[1]=lerp(punch[1]-load*17,wrist,hit);
  if(near){s.lean+=hit*12;s.far=[29-37*hit,146-hit*24]}
  else s.near=[-23-12*hit,129-9*hit];
  if(rise){s.lean-=23*hit;s.head-=17*hit;s.fl+=hit*38}
  if(k==='grab'){s.near=[-12+89*hit,123-26*hit];s.far=[40+32*hit,140-32*hit]}
  if(p.id===1)s.tool=lerp(s.tool-49*load,96,hit);
  if(p.id===2)s.tool=[-96+172*hit,40+53*hit,.96];
  if(m.level>2){s.nearFx=near?hit:0;s.farFx=near?0:hit}
 }
 return s
}
function combatPose(p,clock,distance){
 const s=restPose(p.id,clock);
 if(p.fall||p.wakeup){
  const v=p.wakeup?ease(p.wakeup/7):p.y?ease((12-p.vy)/18):1;
  s.spin=-88*v;s.center=-146+115*v;s.pivotX=-24*v;
  s.near=[-13,63];s.far=[13,27];s.head=-13;
  s.rear=-46;s.front=24;s.fl=14;s.rl=3;
  return s
 }
 if(p.stun){
  const a=.34+.66*ease(p.recoil/9);
  s.lean-=29*a;s.x-=14*a;s.y+=14*a;s.head-=21*a;
  s.near=[-20-27*a,115-70*a];s.far=[24+11*a,135-76*a];s.cape+=22*a;
  return s
 }
 if(p.roll){
  const u=clamp((24-p.roll)/24,0,1),dip=Math.sin(Math.PI*u);
  s.spin=360*ease(u)*(p.rollDir||p.facing)*p.facing;
  s.center=-146+62*dip;s.rear=-51;s.front=49;s.rl=65*dip;s.fl=56*dip;
  s.lean+=48*dip;s.head+=17*dip;s.near=[0,165];s.far=[31,160];
  return s
 }
 if(p.attack)return strikePose(s,p);
 if(p.y>0||p.hop||p.vy){
  const lift=clamp((p.y+Math.abs(p.vy)*3)/95,0,1);
  s.rear=-58;s.front=51;s.rl=lift*53;s.fl=lift*87;
  s.rt=lift*48;s.ft=lift*21;s.lean+=p.hop?-18:lift*11;
  s.near=[-52,68];s.far=[54,149];s.cape+=lift*24;
  return s
 }
 if(p.walk&&!p.guard&&!p.duck)return travelPose(s,p.walk*p.facing,distance,p.run||p.prev.run);
 if(p.land)s.y+=p.land*2.3;
 if(p.duck){s.y+=64;s.lean+=15;s.rear+=35;s.front-=8;s.head-=5}
 if(p.guard||p.block){
  const recoil=clamp(p.guard/12,0,1);
  s.x-=9+6*recoil;s.lean-=7+4*recoil;s.head+=7;
  s.near=[11,164];s.far=[39,181];s.y+=8;s.cape+=7;
  if(p.id===2)s.tool=[-12,5,1]
 }
 return s
}
function recordMovement(p){
 const dx=p.x-p.beforeX,dir=p.walk*p.facing;
 // A reversal retraces the unfinished step with the same foot in the air.
 // Convert the phase when the stride length changes (e.g. walk to run).
 const stride=halfStep(dir,p.run||p.prev.run);
 let distance=0;
 if(dir&&p.stepDir){
  const oldPhase=(p.stepDistance/p.stepHalf)%2;
  distance=stride*(dir===p.stepDir?oldPhase:2-oldPhase)
 }
 p.stepDistance=dir?distance+Math.min(14,Math.abs(dx)):0;
 p.stepHalf=stride;p.stepDir=dir;p.animTime=(p.animTime||0)+1/60;
 const target=combatPose(p,p.animTime,p.stepDistance);
 let previous=p.motion||restPose(p.id,p.animTime);
 // Ease changes of state, never delay the active contact pose.
 const state=p.fall?'fall':p.roll?'roll':p.stun?'stun':p.guard?'guard':p.attack?p.key:
  p.hop||p.y||p.vy?'air':p.duck?'duck':dir?'walk'+dir:'rest';
 if(p.motionState!==state){
  if(Math.abs(previous.spin)>270&&state!=='roll')previous={...previous,spin:previous.spin-360*Math.sign(previous.spin)};
  p.settle=p.motionState?.startsWith('walk')&&state==='rest';
  p.startWalk=dir&&(!p.motionState||p.motionState==='rest'||p.motionState.startsWith('walk'));
  p.motionState=state;p.fromPose=previous;p.blend=0;
  p.blendTicks=p.attack?Math.min(4,p.attack.start-1):p.stun||p.guard?2:p.roll?1:p.settle?9:6;
 }
 p.blend=(p.blend||0)+1;
 p.prevMotion=previous;
 const phase=clamp(p.blend/(p.blendTicks||1),0,1);
 p.motion=mixPose(p.fromPose,target,ease(phase));
 if(p.startWalk&&phase<1){
  // The torso eases into guard while the first support foot is already locked.
  for(const f of ['rear','front','rl','fl','rt','ft'])p.motion[f]=target[f]
 }else if(p.settle&&phase<1){
  const from=p.fromPose,first=from.rl>from.fl;
  for(const r of [true,false]){
   const pos=r?'rear':'front',lift=r?'rl':'fl';
   const u=clamp((phase-(r===first?0:.44))/.56,0,1);
   p.motion[pos]=lerp(from[pos],target[pos],ease(u));
   const step=Math.min(9,Math.abs(from[pos]-target[pos])*.48);
   p.motion[lift]=from[lift]*(1-ease(u))+step*Math.sin(u*Math.PI)**2
  }
 }
}
function livePose(p,i){
 if(mode==='ko'){
  if(duel.winner===2)return restPose(p.id,elapsed);
  const won=duel.winner===i;
  const end=won?introPose(p.id,1.15+elapsed*.8):combatPose({...p,fall:true,y:0,wakeup:0},0,0);
  if(won&&p.id===0){end.near=[124,160];end.head=-8;end.nearFx=.68}
  return mixPose(p.motion||restPose(p.id,0),end,ease(elapsed/(won?.53:.42)))
 }
 if(mode==='ready')return restPose(p.id,elapsed-2.3);
 if(!p.motion)return combatPose(p,0,0);
 return mode!=='fight'||duel.freeze?p.motion:mixPose(p.prevMotion,p.motion,clamp(stepRemainder*60,0,1))
}
