// Fixed 60 Hz simulation. Units are virtual stage pixels, timing is in ticks.
'use strict';
const roster = [
  {name:'Wizz',color:'#ff3657',light:'#ffb090',role:'Combate cercano',skill:'Impacto carmesí',rise:'Ascenso ígneo',super:'Sol escarlata',speed:5.5,quote:'Un solo golpe puede cambiarlo todo.'},
  {name:'Gizz',color:'#ae69ff',light:'#e4c0ff',role:'Control y engaño',skill:'Prisma lunar',rise:'Paso espectral',super:'Eclipse gemelo',speed:6.15,quote:'Entonces tendrás que encontrarme primero.'}
];
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
function move(pose,start,active,end,damage,reach,stun,push,level,extra={}){
 return {pose,start,active,end,damage,reach,stun,push,level,...extra};
}
const moves={
 A:move(9,4,4,13,43,151,14,12,1),
 B:move(13,6,5,19,55,180,16,18,1),
 C:move(10,10,6,29,101,177,23,27,2,{lunge:3}),
 D:move(13,12,6,34,122,210,24,48,2),
 lowA:move(5,5,5,15,36,141,15,12,1,{low:1}),
 lowB:move(14,6,5,17,44,171,16,14,1,{low:1}),
 lowC:move(11,9,5,31,87,146,23,26,2,{lift:10}),
 lowD:move(14,11,6,35,94,221,33,46,2,{low:1,lift:6,fall:1}),
 airA:move(9,4,8,18,52,144,18,11,1,{high:1}),
 airB:move(13,5,10,21,68,161,19,11,1,{high:1}),
 airC:move(10,7,10,24,87,154,20,13,2,{high:1}),
 airD:move(13,9,11,27,101,183,21,19,2,{high:1}),
 grab:move(10,4,3,32,126,109,36,86,3,{lunge:4,grab:1,lift:9,fall:1}),
 wS:move(10,8,10,36,138,178,26,71,3,{lunge:10}),
 wR:move(11,6,9,45,146,162,33,43,3,{lift:14,inv:7,rise:1,fall:1}),
 gS:move(15,13,1,37,104,0,24,40,3,{shot:1}),
 gR:move(13,11,8,35,106,191,26,38,3,{inv:10,blink:1,high:1}),
 wU:move(15,10,19,56,282,260,40,95,4,{inv:13,lunge:11,lift:10,fall:1}),
 gU:move(15,12,1,51,250,0,41,90,4,{inv:13,shot:1,lift:10,fall:1})
};
function actor(id,x,facing,power=0){
 return {id,x,facing,power,y:0,vy:0,hp:1000,trail:1000,vx:0,attack:null,t:0,stun:0,guard:0,fall:0,roll:0,run:false,duck:false,block:false,
  combo:0,walk:0,prev:{},commands:[],buffer:null,lastTap:-99,pose:0,hit:false,energy:0,ghost:0,guardGauge:100};
}
class Fight{
 constructor(first,second,difficulty=1,random=Math.random){
  this.ids=[first,second];this.level=difficulty;this.random=random;this.score=[0,0];this.round=0;this.events=[];this.reset();
 }
 reset(){
  this.round++;this.tick=0;this.clock=60*60;this.freeze=0;this.winner=null;this.shots=[];
  this.p=this.ids.map((id,i)=>actor(id,i?930:350,i?-1:1,this.p?this.p[i].power:0));
  this.decision=0;this.plan={};this.events=[];
 }
 emit(type,p,extra={}){this.events.push({type,x:p.x,y:p.y,id:p.id,side:this.p.indexOf(p),...extra})}
 cpu(){
  const [enemy,p]=this.p,d=Math.abs(enemy.x-p.x),f=p.facing,r=this.random,l=this.level;
  if(--this.decision>0)return this.plan;
  this.decision=Math.floor(13+r()*12-l*4);
  let z={}; const chance=a=>r()<a;
  if((enemy.attack&&d<250||this.shots.some(s=>s.owner===enemy&&Math.abs(s.x-p.x)<280))&&chance(.24+.23*l)){
   z.x=-f;z.down=!!enemy.attack?.low;
  }else if(d>202){
   if(p.id&&chance(.33))z.S=true;
   else if(chance(.09+.035*l))z.R=true;
   else {z.x=f;z.up=chance(.14);z.run=chance(.36)}
  }else if(chance(.18-.066*l)){z.x=-f}
  else if(p.power>=100&&chance(.43))z.U=true;
  else if(d<106&&chance(.19)){z.x=f;z.C=true}
  else if(chance(.1)){z.roll=true;z.x=f}
  else {let k=['A','B','C','D','S','R'][Math.floor(r()*6)];z[k]=true;z.down=chance(.19);if(d>157)z.x=f}
  return this.plan=z;
 }
 read(p,z){
  const rel=(z.x||0)*p.facing,dir=(z.down?2:5)+rel;
  if(p.dir!==dir){
   if(dir===6){if(this.tick-p.lastTap<14)p.run=true;p.lastTap=this.tick}
   p.commands.push([dir,this.tick]);p.dir=dir;
  }
  p.commands=p.commands.filter(v=>this.tick-v[1]<23);
  const cmd=p.commands.map(v=>v[0]).join(''),pressed=k=>z[k]&&!p.prev[k];
  let key=['U','S','R','C','D','B','A'].find(pressed);
  if(pressed('roll')||((pressed('A')||pressed('B'))&&z.A&&z.B))key='roll';
  if(key&&key!=='roll'){
   if(/[ABCD]/.test(key)&&!p.y){
    if(/23?652?3?6$/.test(cmd)||/23?623?6$/.test(cmd))key='U';
    else if(/23?6$/.test(cmd))key='S';
    else if(/21?4$/.test(cmd))key='R';
   }
   if(['U','S','R'].includes(key))key=(p.id?'g':'w')+key;
   else if(p.y>0)key='air'+key;
   else if(z.down)key='low'+key;
   else if(key==='C'&&rel>0&&Math.abs(this.p[0].x-this.p[1].x)<106)key='grab';
  }
  if(key)p.buffer={key,until:this.tick+8};
  if(pressed('up'))p.jump=this.tick+4;
  p.prev={...z};
 }
 step(a={},b=null){
  this.events=[];
  if(this.winner!==null)return;
  if(b===null)b=this.cpu();
  this.p.forEach((p,i)=>this.read(p,i?b:a));
  if(this.freeze>0){this.freeze--;return}
  this.tick++;this.clock--;
  this.p.forEach((p,i)=>this.update(p,this.p[1-i],i?b:a));
  let [u,v]=this.p,dx=v.x-u.x;
  if(Math.abs(dx)<83&&!u.roll&&!v.roll&&Math.abs(u.y-v.y)<125){
   let sign=dx>=0?1:-1,mid=clamp((u.x+v.x)/2,123,1157);
   u.x=mid-sign*41.5;v.x=mid+sign*41.5;
  }
  const checks=[];
  this.p.forEach((p,i)=>{
   const q=this.p[1-i],m=p.attack,d=(q.x-p.x)*p.facing;
   if(!m||p.hit||m.shot||p.t<m.start||p.t>=m.start+m.active)return;
   if(d< -20||d>m.reach||Math.abs(q.y-p.y)>(m.rise?260:m.low?40:135)||m.grab&&(q.y||q.stun||q.guard)||q.duck&&p.key==='A')return;
   checks.push([p,q,m,false]);
  });
  this.shots=this.shots.filter(s=>{
   s.x+=s.speed;const q=this.p.find(j=>j!==s.owner);
   if(Math.abs(s.x-q.x)<(s.m.level===4?88:54)&&q.y<114&&!q.roll&&!q.inv){
    checks.push([s.owner,q,s.m,true]);return false;
   }
   return s.x>-100&&s.x<1380;
  });
  for(let h of checks)this.impact(...h);
  for(let p of this.p)p.pose=this.pose(p);
  if(!u.hp||!v.hp||this.clock<=0){
   this.winner=u.hp===v.hp?2:u.hp>v.hp?0:1;
   if(this.winner<2)this.score[this.winner]++;
   this.emit('finish',u);
  }
 }
 update(p,q,z){
  p.trail=Math.max(p.hp,p.trail-4);p.walk=0;p.block=false;p.duck=false;p.inv=false;
  p.x+=p.vx;p.vx*=.77;
  if(p.y||p.vy){
   p.y+=p.vy;p.vy-=.95;if(p.attack?.high&&p.key.startsWith('air'))p.x+=p.drift||0;
   if(p.y<=0){p.y=p.vy=0;if(p.attack?.high&&p.key.startsWith('air'))p.attack=null;this.emit('land',p)}
  }
  if(p.ghost)p.ghost--;
  if(!p.stun&&!p.attack&&!p.roll)p.facing=q.x>=p.x?1:-1;
  if(p.stun||p.guard){
   if(p.stun)p.stun--;if(p.guard)p.guard--;
   p.duck=p.guard&&z.down;p.x=clamp(p.x,82,1198);return;
  }
  p.fall=0;
  if(!p.roll)p.guardGauge=Math.min(100,p.guardGauge+.17);
  if(p.buffer&&this.tick<=p.buffer.until&&!p.roll){
   let k=p.buffer.key,m=moves[k],old=p.attack;
   if(k==='roll'&&!p.y&&!old){
    p.roll=24;p.rollDir=z.x||p.facing;p.buffer=null;this.emit('roll',p)
   }else if(m&&(m.level!==4||p.power>=100)&&(!old||(p.hit&&(m.level>old.level||old.level===1&&k!==p.key&&m.level===1)&&!old.grab))&&(!p.y||k.startsWith('air'))){
    p.attack=m;p.key=k;p.t=0;p.hit=false;p.buffer=null;p.run=false;
    if(m.level===4){p.power-=100;this.freeze=17;this.emit('super',p)}
    else this.emit('swing',p,{lvl:m.level});
   }
  }
  if(p.roll){
   p.roll--;p.inv=p.roll>4;p.x+=p.rollDir*12;
  }else if(p.attack){
   let m=p.attack;p.t++;p.inv=p.t<=(m.inv||0);
   if(m.lunge&&p.t<=m.start+2)p.x+=p.facing*m.lunge;
   if(m.blink&&p.t===6){p.ghost=17;p.x+=p.facing*Math.min(242,Math.abs(q.x-p.x)+84);p.facing=q.x>=p.x?1:-1}
   if(p.t===m.start){
    if(m.rise){p.vy=12;p.drift=0}
    if(m.shot){
     this.shots.push({m,owner:p,x:p.x+100*p.facing,speed:p.facing*(m.level===4?18:12)});
     this.emit('cast',p)
    }
   }
   if(p.t>=m.end)p.attack=null;
  }else{
   if(p.jump>=this.tick&&!p.y){
    p.vy=19.5;p.drift=(z.x||0)*7;p.jump=0;this.emit('jump',p)
   }
   if(z.x!==p.facing)p.run=false;
   if(p.y||p.vy)p.x+=p.drift||0;
   else{
    p.duck=!!z.down;
    p.block=z.x===-p.facing||!!z.block;
    if(!p.duck&&!z.block&&z.x){
     p.walk=z.x;p.x+=z.x*roster[p.id].speed*(p.run||z.run?1.8:p.block?.69:1)
    }
   }
  }
  p.x=clamp(p.x,82,1198);
 }
 impact(p,q,m,shot){
  if(q.inv||q.fall&&q.stun>0)return;
  if(!shot)p.hit=true;
  let dir=q.x>p.x?1:-1;
  let guard=(q.block||q.guard>0)&&!q.y&&!m.grab&&(!m.low||q.duck)&&(!m.high||!q.duck);
  if(guard){
   q.guardGauge-=m.level*8+3;
   if(q.guardGauge<=0){q.guardGauge=100;guard=false;this.emit('break',q)}
  }
  p.combo=guard?0:q.stun?p.combo+1:1;
  let dmg=guard?(m.level>2?Math.floor(m.damage*.1):0):Math.round(m.damage*Math.max(.47,1-.11*(p.combo-1)));
  q.hp=Math.max(guard?1:0,q.hp-dmg);
  q.attack=null;q.roll=0;q.run=false;q.vx=dir*(guard?7:m.push*.27);
  if(guard)q.guard=8+2*m.level;
  else {
   q.guard=0;q.stun=m.stun;q.fall=m.fall;
   if(m.lift||q.y){q.vy=m.lift||5;q.drift=0}
   q.buffer=null;
  }
  this.freeze=Math.max(this.freeze,guard?3:3+m.level*2);
  if(m.level!==4)p.power=Math.min(300,p.power+(guard?6:11+4*m.level));
  q.power=Math.min(300,q.power+Math.round(dmg*.18)+3);
  this.emit(guard?'guard':'strike',p,{x:q.x-dir*32,y:q.y+(m.low?57:153),dir,damage:dmg,level:m.level,combo:p.combo});
 }
 pose(p){
  if(p.stun)return 7;
  if(p.guard)return p.duck?5:4;
  if(p.roll)return p.roll<6?3:6;
  const m=p.attack;
  if(m){if(p.t<m.start)return (m.pose===13||m.pose===14)?12:8;
   if(p.t<m.start+m.active+4)return m.pose;
   return m.pose===13?12:m.pose===14?5:8}
  if(p.y)return 6;if(p.duck)return 5;if(p.block&&!p.walk)return 4;
  if(p.walk)return (this.tick%18<9)?(p.run?3:2):1;
  return (this.tick%64<32)?0:1;
 }
}
if(typeof module!=='undefined')module.exports={Fight,moves,roster};
