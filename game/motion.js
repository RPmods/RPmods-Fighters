'use strict';
// Timed keys for the five character introductions. Each row holds the time,
// hip shift, body and head angles, the two pairs of arm angles, prop and light.
// Arms use absolute angles measured from the downward vertical.
const entries=[
 [ // Wizz touches her fists together, winds up and sets her guard.
 [0,-10,-15,-6,-16,5,11,31,0,0],
 [.27,-9,-9,4,-24,52,25,86,0,.06],
 [.55,-5,0,9,-13,103,29,148,0,.2],
 [1.08,0,6,5,-9,138,21,157,0,.85],
 [1.4,1,9,6,-13,145,19,157,0,1],
 [1.57,-2,6,2,-25,137,28,150,0,.83],
 [1.9,10,9,-1,-43,96,50,138,0,.38],
 [2.22,6,5,-6,-39,101,43,147,0,.11],
 [2.9,4,3,-6,-27,122,28,166,0,0],
 [3.52,-6,-6,-12,-48,108,35,149,0,.14],
 [3.78,-4,-3,-9,-37,117,50,127,0,.31],
 [4.04,6,3,-5,-19,145,47,128,0,.72],
 [4.91,0,1,2,-22,135,33,156,0,.12],
 [5.42,-6,-10,1,-31,68,28,89,0,0],
 [5.85,-10,-15,-6,-16,5,11,31,0,0]],
 [ // Two-handed salute, release, one-handed windmill and catch.
 [0,-3,-3,-5,-12,78,22,127,38,0],
 [.47,3,1,-9,-4,84,29,137,26,.12],
 [1.13,8,5,-1,5,97,46,146,21,.58],
 [1.56,7,4,-2,8,92,50,142,32,.17],
 [1.98,-3,-2,-7,1,79,54,128,66,.32],
 [2.24,-7,-4,-8,12,78,49,116,125,.72],
 [2.51,-8,-3,-6,15,82,33,126,251,1],
 [2.76,-7,2,-2,10,92,29,147,353,.75],
 [3.13,3,6,3,10,99,39,150,417,.32],
 [3.72,1,3,-1,-8,87,36,139,393,.1],
 [4.54,-7,-5,-7,-13,73,22,116,383,0],
 [5.12,-8,-6,-7,-13,74,18,109,386,.05],
 [5.83,-5,-4,-5,-11,79,28,119,399,.3],
 [6.22,-3,-3,-5,-12,78,22,127,398,0]],
 [ // Ladyfuyu opens two fans and frames her face before sweeping outward.
 [0,-3,2,9,-27,28,12,30,-54,.12],
 [.36,-7,-3,5,-44,62,26,93,-93,.04],
 [.74,-8,-4,0,-35,102,22,129,-86,0],
 [1.08,-6,-2,-3,-39,101,27,137,-72,.12],
 [1.34,-2,1,-5,-36,100,33,144,-66,.2],
 [1.63,4,5,-11,-37,99,48,147,-58,.58],
 [2.03,8,4,-9,-45,90,70,115,-72,.94],
 [2.5,2,0,-7,-53,68,56,111,-91,.2],
 [3.31,-3,-3,-4,-47,83,39,153,-116,0],
 [3.87,-6,1,0,-37,105,48,144,-83,.27],
 [4.14,-1,5,6,-25,105,64,119,-74,.55],
 [5.17,4,-1,-5,-38,81,35,109,-86,.2],
 [5.62,1,1,1,-42,60,26,55,-76,.11],
 [6,-3,2,9,-27,28,12,30,-54,.12]],
 [ // Hooded Wizz draws her cloak in, then casts from the rear shoulder.
 [0,-8,0,12,-14,112,7,52,5,0],
 [.35,-9,-1,10,-20,110,10,59,1,.04],
 [.78,-4,2,0,-18,126,21,92,13,.1],
 [1.54,4,-5,-11,-2,133,41,135,28,.44],
 [1.75,1,-7,-10,-18,111,47,133,26,.64],
 [2,8,8,-2,-59,57,73,122,43,1],
 [2.27,9,9,1,-61,52,70,129,51,.76],
 [2.98,3,6,4,-49,42,51,160,25,.45],
 [3.71,-8,0,8,-32,86,47,137,13,0],
 [4.06,-7,-2,6,-39,93,33,130,7,.06],
 [4.41,0,-3,1,-43,109,29,122,17,.1],
 [4.95,-3,-3,6,-22,116,22,92,14,.05],
 [5.46,-8,0,12,-14,112,7,52,5,0]],
 [ // Akira brings a gloved hand to her cap, then gives the order.
 [0,-5,1,10,-10,42,10,21,0,0],
 [.3,-3,-2,8,-14,91,5,22,0,0],
 [.5,-2,-4,5,3,133,7,28,0,0],
 [.82,0,-2,1,54,157,12,41,0,.06],
 [1.03,2,-1,-3,91,173,16,60,0,.23],
 [1.61,5,-3,-8,89,175,32,105,0,.1],
 [1.88,2,0,-7,56,142,49,122,0,.32],
 [2.23,1,5,-2,-24,109,72,114,0,.84],
 [2.53,0,5,-3,-29,99,72,109,0,1],
 [3.23,-5,2,-5,-27,87,44,147,0,.33],
 [3.82,-1,-3,-3,-23,98,36,145,0,.13],
 [4.54,3,-6,-2,-25,98,28,117,0,0],
 [5.14,-1,-2,6,-22,74,21,76,0,0],
 [5.6,-5,1,10,-10,42,10,21,0,0]]
];
// Piecewise cubic interpolation carries velocity through keys without
// overshooting joint limits or snapping backwards on a staff rotation.
function curveValue(keys,j,time,i){
 const a=keys[j-1],b=keys[j],left=keys[j-2],right=keys[j+1];
 const dt=b[0]-a[0],u=clamp((time-a[0])/dt,0,1),s=(b[i]-a[i])/dt;
 const tangent=(x,y)=>x*y<=0?0:2*x*y/(x+y);
 const m=left?tangent((a[i]-left[i])/(a[0]-left[0]),s):0;
 const n=right?tangent(s,(right[i]-b[i])/(right[0]-b[0])):0;
 return lerp(a[i],b[i],ease(u))+u*(1-u)*dt*((1-u)*m-u*n)
}
function introPose(id,t,lock=0){
 const frames=entries[id],period=frames[frames.length-1][0],time=t%period;
 let j=1;while(j<frames.length-1&&time>frames[j][0])j++;
 const at=i=>curveValue(frames,j,time,i);
 const s=restPose(id,t),w=Math.sin(t*3.2),wave=Math.sin(t*2.8-.63);
 s.x+=at(1);s.lean=at(2)+w*1.2;s.head=at(3)+wave*1.65;
 s.near=[at(4)+w,at(5)+wave*2];s.far=[at(6)+wave,at(7)-w*2];
 if(id===1){
  s.tool=at(8);s.grip=1-ease((time-1.45)/.52)+ease((time-3.14)/.62)
 }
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
  if(id===1){s.tool=lerp(s.tool,31+360*Math.round((s.tool-31)/360),p);s.grip=lerp(s.grip,1,p)}
  if(id===2)s.tool=[lerp(s.tool[0],-76,p),lerp(s.tool[1],46,p),lerp(s.tool[2],1,p)];
  s.cape=lerp(s.cape,37,p)
 }
 return s
}
function previewActor(id,alt,x,base,scale,dir,age,lock){
 if(!alt)return showcase(id,x,base,scale,dir,age,lock);
 const enter=ease(age/.38),accent=lock?Math.sin(Math.PI*clamp(lock/.76,0,1)):0;
 const s=introPose(id,age,lock);
 // The upper body stays framed while the feet move in combat space.
 const z=scale;
 ctx.save();ctx.translate(x-dir*(1-enter)*118,base-z*guards[id][3]-5*accent);
 ctx.scale(dir*z,z);
 paintActor(id,alt,s);signature(id,s,alt,age+lock,accent);
 ctx.restore()
}

// Starting in a neutral stance, the foot in the direction of travel
// steps first. The support foot cancels the root displacement exactly.
// Each retreat has its own stride, heel clearance, stance and prop follow.
// The free foot travels 2 * half, while the support foot cancels root motion.
const retreats=[
 // half, lift, sink, lean, head, wrist lines, toe pitch
 [36,12,6,  0,-6,-16,143,38,153,13], // Wizz, compact boxing shuffle
 [39,14,4, -4,-5, -5, 82,40,147,16], // Gizz, shift hips then draw the staff
 [34,16,5, -2,-6,-40, 94,47,148,19], // Ladyfuyu, toe first and fans closing
 [41, 9,9,  6,-8,-26,117,60,117, 9], // hood, low sweeping retreat
 [32, 8,3, -6,-4,-11,118,45,133, 7]  // Akira, measured fencing step
];
function halfStep(direction,running,id=0){return running?45:direction<0?retreats[id][0]:36}
function travelPose(s,direction,distance,running,id=0){
 const back=direction<0,half=halfStep(direction,running,id);
 const phase=(distance/half)%2,second=phase>=1,t=phase%1;
 const [,height,sink,lean,head,a,b,c,d,pitch]=retreats[id];
 // Small differences in heel release and toe contact are part of the style.
 const arc=t+(back?[.03,-.03,-.075,.065,-.045][id]:0)*Math.sin(Math.PI*t);
 const lift=Math.sin(Math.PI*arc)**2;
 const weight=Math.sin(phase*Math.PI),spread=Math.sin(phase*Math.PI*.5)**2;
 const advance=direction*half;
 const freeStep=advance*(2*ease(arc)-t-(second?1:0));
 const support=advance*((second?1:0)-t);
 const front=back===second;
 s.front+=front?freeStep:support;s.rear+=front?support:freeStep;
 const high=lift*(running?26:back?height:14);
 const flex=lift*Math.cos(Math.PI*arc)*(back?pitch:running?-36:-19);
 if(front){s.fl=high;s.ft=flex}else{s.rl=high;s.rt=flex}
 s.y+=(running?9:back?sink:4)+spread*(running?11:back?5:8)-lift*(id===0?3:1.2);
 s.x+=direction*(running?10:back?2:4)+weight*(id===1?5:3);
 if(back){
  s.x+=spread*5;
  s.lean=lean+weight*(id===3?3.2:1.8);s.head=head-1.7*weight;
  s.near=[a+weight*3,b+2*weight];s.far=[c-3*weight,d-weight*4];
  if(id===1){s.tool=22+7*spread-3*weight;s.near[1]-=8*spread}
  if(id===2){s.tool=[-54+weight*13,24-16*spread,.93-.23*spread];s.far[0]+=10*lift}
  if(id===3){s.cape=-16+Math.sin(phase*Math.PI-.83)*7;s.far[1]+=7*spread}
  if(id===4){s.far[1]+=weight*8;s.near[0]+=spread*9}
 }else{
  const v=running?24:9;
  s.lean+=running?19:6;s.head+=running?5:-2;
  s.near[0]+=v*weight-(running?17:0);s.near[1]-=running?48:5;
  s.far[0]-=v*weight;s.far[1]-=running?30:8;
  if(id===1){s.grip=running?0:1;s.tool+=running?42:weight*5}
  s.cape+=running?25:9
 }
 s.y=floorHip(s,bindingsArt[id],true);
 return s
}
// The simulation sets the arc and vulnerability. Animate the takeoff, tuck,
// extension and impact inside the existing 20 ticks, with a separate landing.
function retreatHop(s,p){
 const id=p.id,u=clamp((20-p.hop)/20,0,1);
 const tuck=ease(u/.36)*(1-ease((u-.49)/.34));
 const land=ease((u-.67)/.15)*(1-ease((u-.82)/.18));
 const coil=Math.sin(Math.PI*clamp(u/.22,0,1));
 const style=[[44,72,-12],[71,40,-7],[53,81,-4],[32,64,14],[38,49,-10]][id];
 s.rl=tuck*style[0];s.fl=tuck*style[1];
 s.rt=26*tuck;s.ft=18*tuck;
 s.rear+=tuck*22;s.front-=tuck*25;
 s.y+=land*16+coil*8;s.lean+=style[2]*tuck+land*8;
 s.head-=5*tuck;s.cape+=-24*tuck+7*land;
 s.x-=tuck*9;s.near[1]+=10*tuck;s.far[0]+=15*tuck;
 if(id===1){s.tool+=tuck*34;s.near[1]+=9*tuck}
 if(id===2)s.tool=[-56-38*tuck,28+38*tuck,.94];
 return s
}
function mixPose(a,b,t){
 if(!a||t>=1)return b;if(t<=0)return a;
 const out={};
 for(const key of ['x','y','lean','head','front','rear','fl','rl','ft','rt','cape','spin','pivotX','nearFx','farFx','grip']){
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
  s.grip=0;s.near=[-27-44*hit,122-hit*56];s.far=[31,153-hit*12];
  if(dive){
   // Fold at the top and lead with the heel. Keep the other knee tucked
   // almost to the waist, the fans balancing on opposite sides of the arc.
   s.y+=hit*18;s.rl=89;s.rear=-86;s.lean+=7;
   if(m.dive&&p.id===2){
    const plunge=ease((elapsed-2)/(contact-2));
    s.front=lerp(43,m.dive===2?97:78,plunge);
    s.fl=lerp(99,9,plunge);s.ft=lerp(12,39,plunge);
    s.lean=lerp(11,48,plunge);s.head=lerp(-6,15,plunge);
    s.near=[-40-plunge*39,91-plunge*64];s.far=[35+plunge*31,133-plunge*64];
    s.tool=[-53-80*plunge,29+61*plunge,.75+.24*plunge];
   }
  }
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
  if(p.id===1){
   // Aim the tip slightly down so it clears her eyes on extension.
   s.grip=0;s.tool=lerp(s.tool+15*load,rise?32:low?115:101,hit);
   if(!near){s.near=[-20+47*hit,86+hit*3];s.far=[38+49*hit,140-49*hit]}
  }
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
  s.grip=0;s.near=[-13,63];s.far=[13,27];s.head=-13;
  s.rear=-46;s.front=24;s.fl=14;s.rl=3;
  return s
 }
 if(p.stun){
  const a=.34+.66*ease(p.recoil/9);
  const [lean,drop,head,reach]=[[26,16,22,13],[19,11,17,16],[23,14,16,19],[31,20,20,11],[16,10,14,9]][p.id];
  s.lean-=lean*a;s.x-=reach*a;s.y+=drop*a;s.head-=head*a;
  s.grip=0;s.near=[-20-27*a,115-70*a];s.far=[24+11*a,135-76*a];s.cape+=22*a;
  if(p.id===1){s.tool=30+57*a;s.near=[-23,90-a*31]}
  if(p.id===2)s.tool=[-76-44*a,39+47*a,.88-.19*a];
  return s
 }
 if(p.roll){
  const u=clamp((24-p.roll)/24,0,1),dip=Math.sin(Math.PI*u);
  s.spin=360*ease(u)*(p.rollDir||p.facing)*p.facing;
  s.center=-146+62*dip;s.rear=-51;s.front=49;s.rl=65*dip;s.fl=56*dip;
  s.lean+=48*dip;s.head+=17*dip;s.grip=0;s.near=[0,165];s.far=[31,160];
  return s
 }
 if(p.attack)return strikePose(s,p);
 if(p.hop)return retreatHop(s,p);
 if(p.y>0||p.vy){
  const lift=clamp((p.y+Math.abs(p.vy)*3)/95,0,1);
  s.rear=-58;s.front=51;s.rl=lift*53;s.fl=lift*87;
  s.rt=lift*48;s.ft=lift*21;s.lean+=lift*11;
  s.grip=0;s.near=[-52,68];s.far=[54,149];s.cape+=lift*24;
  return s
 }
 if(p.walk&&!p.guard&&!p.duck)return travelPose(s,p.walk*p.facing,distance,p.run||p.prev.run,p.id);
 if(p.land)s.y+=p.land*2.3;
 if(p.duck){s.y+=64;s.lean+=15;s.rear+=35;s.front-=8;s.head-=5}
 if(p.guard||p.block){
  const recoil=clamp(p.guard/12,0,1);
  s.x-=9+6*recoil;s.lean-=7+4*recoil;s.head+=7;
  s.grip=0;s.near=[11,164];s.far=[39,181];s.y+=8;s.cape+=7;
  if(p.id===2)s.tool=[-12,5,1]
 }
 return s
}
function recordMovement(p,articulated=true){
 const dx=p.x-p.beforeX,dir=Math.abs(dx)<.001?0:p.walk*p.facing;
 // A reversal retraces the unfinished step with the same foot in the air.
 // Convert the phase when the stride length changes (e.g. walk to run).
 const stride=halfStep(dir,p.run||p.prev.run,p.id);
 let distance=0;
 if(dir&&p.stepDir){
  const oldPhase=(p.stepDistance/p.stepHalf)%2;
  distance=stride*(dir===p.stepDir?oldPhase:2-oldPhase)
 }
 p.stepDistance=dir?distance+Math.min(14,Math.abs(dx)):0;
 if(!articulated){
  if(dir){p.settleDir=dir;p.settleTicks=4}
  else if(p.settleTicks)p.settleTicks--;
  if(p.attack||p.y||p.stun||p.guard||p.duck||p.roll)p.settleTicks=0
 }
 p.stepHalf=stride;p.stepDir=dir;p.animTime=(p.animTime||0)+1/60;
 if(!articulated)return;
 const target=combatPose(!dir&&p.walk?{...p,walk:0}:p,p.animTime,p.stepDistance);
 let previous=p.motion||restPose(p.id,p.animTime);
 // Ease changes of state, never delay the active contact pose.
 const state=p.fall?'fall':p.roll?'roll':p.stun?'stun':p.guard?'guard':p.attack?p.key:
  p.hop?'hop':p.y||p.vy?'air':p.duck?'duck':dir?'walk'+dir:'rest';
 if(p.motionState!==state){
  if(Math.abs(previous.spin)>270&&state!=='roll')previous={...previous,spin:previous.spin-360*Math.sign(previous.spin)};
  p.settle=p.motionState?.startsWith('walk')&&state==='rest';
  p.startWalk=dir&&(!p.motionState||p.motionState==='rest'||p.motionState.startsWith('walk'));
  p.motionState=state;p.fromPose=previous;p.blend=0;
  p.blendTicks=p.attack?Math.min(4,p.attack.start-1):p.stun||p.guard?2:p.roll?1:p.hop?3:p.settle?9:p.land?3:6;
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
