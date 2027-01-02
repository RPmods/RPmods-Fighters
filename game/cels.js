'use strict';
// Five full-body sheets per fighter. Sheet 4 is a separate waist-up sequence.
const celGroups=[0,1,2,3,5],showcaseSheets=roster.map((_,i)=>'introPose'+i);
const duelSheets=id=>celGroups.map(group=>'cel'+id+group);
let artRequest=0,artState='idle';
function prepareCels(){
 const request=++artRequest;
 const need=new Set(selection.flatMap((id,side)=>!side&&profile.worn[id]?[]:duelSheets(id)));
 for(const key of Object.keys(img))if(/^cel\d\d$/.test(key)&&!need.has(key))delete img[key];
 const pending=[...need].filter(key=>!img[key]);
 artState=pending.length?'loading':'ready';
 if(!pending.length)return;
 Promise.all(pending.map(key=>loadArt(key,()=>request===artRequest))).then(()=>{
  if(request===artRequest)artState='ready'
 },()=>{if(request===artRequest)artState='error'})
}
function releaseCels(){
 ++artRequest;artState='idle';
 for(const key of Object.keys(img))if(/^cel\d\d$/.test(key))delete img[key]
}

// Timing in animation ticks. Use real contact ticks for staggered multi-hit
// moves. A hit stop holds the same drawing for both participants.
const strikes={
 A:[16,17,18,19,16],C:[20,21,22,23,16],
 B:[24,25,26,27,16],D:[20,24,26,27,16],
 lowA:[31,28,29,28,31],lowB:[31,28,30,28,31],
 lowD:[31,28,30,28,31],lowC:[28,52,53,52,31],
 airA:[44,45,46,45,44],airB:[44,45,47,45,44],
 grab:[17,60,61,23,16],repel:[33,21,22,23,16],
 rise:[52,53,54,55,31],cast:[56,57,58,59,16],
 finisher:[56,57,58,59,16],dive:[44,45,47,45,31]
};
const volley=[18,22,26,58,22,26,18,58];
function attackCel(p){
 const m=p.attack,k=p.key,t=p.t,after=t-m.start;
 if(m.hidden)return t<5?52:t<14?54:t<22?45:p.y?47:t<40?30:t<52?28:43;
 if(m.hits&&after>=0&&after<m.active){
  const hit=p.contacts?p.contacts-1:Math.floor(after/m.gap);
  const next=p.contacts?p.nextHit:m.start+(hit+1)*m.gap;
  if(next-t<=3&&hit+1<m.hits)return hit%2?24:21;
  return hit+1>=m.hits?(m.alt?54:58):volley[(hit+p.id)%volley.length]
 }
 const sequence=m.rise?strikes.rise:m.dive?strikes.dive:m.shot?strikes.cast:
  m.hits||k==='wS'||k==='vS'?strikes.finisher:
  k==='airC'?strikes.airA:k==='airD'||k==='airBlow'?strikes.airB:strikes[k]||strikes.D;
 if(after<0){
  if((k==='D'||k==='blow'||k==='gR')&&after>=-4)return 25;
  return sequence[t*2<m.start?0:1]
 }
 if(after<m.active||m.shot&&after<5)return sequence[2];
 if(m.rise&&p.y)return 55;
 if(k.startsWith('air')&&p.y)return 45;
 const recover=(after-m.active)/(m.end-m.start-m.active);
 if(recover<.2&&sequence[2]===26)return 25;
 return sequence[recover<.66?3:4]
}
const breathFrames=[0,1,2,1,3,1,2,1],sprintFrames=[12,13,14,15];
function combatCel(p,side){
 if(mode==='ko'){
  if(duel.winner===2)return p.hp?0:40;
  if(duel.winner===side)return elapsed<.2?0:elapsed<.82?62:63;
  return p.hp?38:elapsed<.1?37:elapsed<.53?39:40
 }
 if(p.fall)return p.y||p.vy?39:p.downTime<12?40:p.downTime<17?41:42;
 if(p.stun)return p.y?39:p.recoil>=7?36:p.recoil>=3?37:38;
 if(p.guard)return (p.duck?34:32)+(p.guard>5?1:0);
 if(p.roll)return p.roll>19?48:p.roll>13?49:p.roll>8?50:51;
 if(p.attack)return attackCel(p);
 if(p.wakeup>3)return 43;
 if(p.hop||p.y||p.vy)return p.vy>6?44:p.vy< -8?55:45;
 if(p.duck)return p.block?34:28;
 if(p.land>2)return 31;
 if(p.walk&&p.stepDir){
  const phase=(p.stepDistance/(2*p.stepHalf))%1;
  if(p.run||p.prev.run)return sprintFrames[Math.floor(4*phase)];
  return (p.stepDir<0?80:88)+Math.floor(8*phase)
 }
 if(p.block)return 32;
 if(p.settleTicks)return p.settleDir===1?7:8;
 if(p.recovery)return 33;
 const clock=mode==='ready'?elapsed:p.animTime||0;
 return breathFrames[Math.floor(clock*5+p.id)%breathFrames.length]
}
const celScale=[1.025,1.045,1.037,1.04,1.06];
function drawCel(p,frame){
 const group=frame>>4,code=''+p.id+group;
 const [sx,sy,w,h,pivot]=frameBounds['s'+code][frame%16];
 // Register the idle sheets to a shared standing height with a shallow
 // breathing dip. The same scalar applies to both axes and feet stay at y=0.
 const z=frame<4?[313,308,304,313][frame]/h:celScale[p.id];
 if(mirrorTint)ctx.filter='hue-rotate(138deg)';
 if(p.roll&&p.rollDir!==p.facing)ctx.scale(-1,1);
 ctx.drawImage(img['cel'+code],sx,sy,w,h,-pivot*z,-h*z,w*z,h*z)
}

// Keep eyes, face, hands and hair on the same painted frame. On confirmation
// complete the gesture from its current position, without restarting it.
function gesture(age,id){
 const t=(Math.max(0,age)+id*.075)%4.3;
 if(t<.6)return 0;
 if(t<1.32)return 4*ease((t-.6)/.72);
 if(t<1.85)return 4;
 if(t<2.3)return 4+4*ease((t-1.85)/.45);
 if(t<3.06)return 8;
 return 8*(1-ease((t-3.06)/1.24))
}
function drawPortraitCel(id,n,x,y,height,dir){
 const [sx,sy,w,h,axis]=frameBounds['s'+id+'4'][n],z=height/h;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 ctx.drawImage(img[showcaseSheets[id]],sx,sy,w,h,-axis*z,0,w*z,height);
 ctx.restore()
}
function showcase(id,x,base,scale,dir,age,lock){
 const start=gesture(age,id),confirm=ease(clamp(lock/.51,0,1)),n=Math.round(start+(8-start)*confirm);
 const time=age+lock,entry=ease(clamp(time/.36,0,1)),lobby=mode==='lobby';
 const height=lobby?694+bleedY*1.52:scale*218;
 const y=(lobby?42-bleedY*.52:base-height*.77)+Math.sin(time*2.65+id)*4;
 const px=x+dir*((entry-1)*105+Math.sin(time*1.94)*5+12*confirm);
 drawPortraitCel(id,n,px,y,height,dir)
}
