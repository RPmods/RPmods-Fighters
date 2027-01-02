// Fixed 60 Hz simulation. Units are virtual stage pixels, timing is in ticks.
'use strict';
const roster = [
  {name:'Wizz',color:'#ff3657',light:'#ffb090',role:'Combate cercano',skill:'Impacto carmesí',rise:'Ascenso ígneo',super:'Sol escarlata',speed:5.5,quote:'Un solo golpe puede cambiarlo todo.'},
  {name:'Gizz',color:'#ae69ff',light:'#e4c0ff',role:'Bastón y espejismos',skill:'Prisma lunar',rise:'Paso espectral',super:'Eclipse gemelo',speed:6.15,quote:'Entonces tendrás que encontrarme primero.'},
  {name:'Ladyfuyu',color:'#ff76c4',light:'#ffd4ec',role:'Abanico y ataque aéreo',skill:'Abanico de glicina',rise:'Flor ascendente',super:'Vendaval de seda',speed:5.85,quote:'Cada pétalo guarda un secreto.'},
  {name:'Wizz · Capa',color:'#ed6140',light:'#ffd69a',role:'Portales y emboscadas',skill:'Umbral rojo',rise:'Fisura',super:'Salto dimensional',speed:5.15},
  {name:'Akira',color:'#69cdff',light:'#bcefff',role:'Hielo y control de espacio',skill:'Aguja polar',rise:'Muralla de hielo',super:'Frente glaciar',speed:5.25}
];
const prefix=['w','g','f','v','i'],WORLD=2740,SPAN=908;
const secondDM=['Puño del eclipse','Órbita violeta','Danza de los pétalos','Dos horizontes','Noche boreal'];
// Motions use numpad directions relative to the opponent. A diagonal is optional.
const patterns=[/236214236$/, /214214$/, /236214236$/, /214236$/, /214214236$/];
function motion(path){
 return path.replace(/5/g,'').replace(/(.)\1+/g,'$1')
  .replace(/2[13]?6/g,'236').replace(/2[13]?4/g,'214')
  .replace(/([46])[13](?=2)/g,'$1')
}
const hiddenReady=p=>p.id===2&&p.hp<=250&&p.max>0&&p.power>=100;
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
function move(pose,start,active,end,damage,reach,stun,push,level,extra={}){
 return {pose,start,active,end,damage,reach,stun,push,level,...extra};
}
const moves={
 A:move(9,6,4,20,43,151,14,12,1),
 B:move(13,8,5,26,55,180,16,18,1),
 C:move(10,12,6,37,101,177,23,27,2,{lunge:3}),
 D:move(13,15,6,43,122,210,24,48,2),
 lowA:move(5,6,5,19,36,141,15,12,1,{low:1}),
 lowB:move(14,8,5,21,44,171,16,14,1,{low:1}),
 lowC:move(11,9,5,31,87,146,23,26,2,{lift:10}),
 lowD:move(14,11,6,35,94,221,33,46,2,{low:1,lift:6,fall:1}),
 airA:move(9,4,8,18,52,144,18,11,1,{high:1}),
 airB:move(13,5,10,21,68,161,19,11,1,{high:1}),
 airC:move(10,7,10,24,87,154,20,13,2,{high:1}),
 airD:move(13,9,11,27,101,183,21,19,2,{high:1}),
 grab:move(10,4,3,32,126,109,36,86,3,{lunge:4,grab:1,lift:9,fall:1}),
 wS:move(10,10,10,41,138,178,26,71,3,{lunge:10}),
 wR:move(11,6,9,45,146,162,33,43,3,{lift:14,inv:7,rise:1,fall:1}),
 gS:move(15,13,1,37,104,0,24,40,3,{shot:1}),
 gR:move(13,11,8,35,106,191,26,38,3,{inv:10,blink:1,high:1}),
 repel:move(10,6,5,37,65,216,29,115,2,{inv:8,fall:1,lift:7}),
 blow:move(13,15,6,40,132,215,38,103,2,{fall:1,lift:9,lunge:2}),
 airBlow:move(31,10,11,30,114,184,31,83,2,{fall:1,lift:7,high:1}),
 fS:move(41,12,1,38,98,0,21,29,3,{shot:1,fan:1}),
 fR:move(42,7,13,46,134,151,34,47,3,{lift:13,inv:6,rise:1,fall:1}),
 airDive:move(43,6,18,36,132,183,32,64,3,{high:1,dive:2,fall:1,lift:6}),
 airPetal:move(41,9,1,31,76,0,19,26,3,{high:1,shot:1,fan:1,angled:1}),
 airFan:move(43,5,17,32,116,164,27,41,3,{high:1,dive:1}),
 vS:move(10,14,9,42,119,186,27,32,3,{blink:1,inv:8}),
 vR:move(41,18,1,46,123,0,29,58,3,{shot:1,lift:5,fall:1}),
 iS:move(41,15,1,42,92,0,24,29,3,{shot:1,chill:1}),
 iR:move(42,9,9,44,121,184,30,51,3,{lift:12,inv:8,fall:1,chill:1}),
 fH:move(43,23,14,66,408,157,52,119,5,{inv:11,lift:14,fall:1,hidden:1})
};
// A flurry has distinct contact windows and a single launch on its last hit.
for(let id=0;id<prefix.length;id++){
 for(const kind of ['U','X','V']){
  const boosted=kind==='X',alt=kind==='V',hits=(alt?[2,5,4,3,6]:[3,4,5,3,4])[id]+(boosted?3:0);
  const gap=alt?10:8,start=alt?16:11,active=gap*(hits-1)+6;
  const damage=Math.round((boosted?425:alt?320:286)/(hits*.83));
  moves[prefix[id]+kind]=move(41,start,active,start+active+23,damage,id===1?229:190,38,91,4,
   {inv:boosted?16:10,lunge:alt?9:id===2?16:13,lift:alt?15:10,fall:1,hits,gap,boosted,alt,blink:id===3,chill:id===4})
 }
}
const nativeTick=typeof RPCombat!=='undefined'?connectSimulation(RPCombat,moves):null;
function actor(id,x,facing,power=0){
 return {id,x,facing,power,y:0,vy:0,hp:1000,trail:1000,vx:0,attack:null,t:0,stun:0,guard:0,fall:0,roll:0,run:false,duck:false,block:false,
  max:0,sequence:[],history:[],back:-99,hop:0,chill:0,contacts:0,chain:0,downTime:0,wakeup:0,land:0,recoil:0,combo:0,walk:0,prev:{},pressAt:{},guardAt:-99,commands:[],buffer:null,lastTap:-99,pose:0,hit:false,energy:0,ghost:0,guardGauge:100};
}
class Fight{
 constructor(first,second,difficulty=1,random=Math.random){
  this.ids=[first,second];this.level=difficulty;this.random=random;this.score=[0,0];this.round=0;this.events=[];this.reset();
 }
 reset(){
  this.round++;this.tick=0;this.clock=60*60;this.freeze=0;this.winner=null;this.shots=[];
  this.p=this.ids.map((id,i)=>actor(id,WORLD/2+(i?241:-241),i?-1:1,this.p?this.p[i].power:0));
  this.decision=0;this.plan={};this.events=[];
 }
 emit(type,p,extra={}){this.events.push({type,x:p.x,y:p.y,id:p.id,side:this.p.indexOf(p),...extra})}
 cpu(){
  const [enemy,p]=this.p,d=Math.abs(enemy.x-p.x),f=p.facing,r=this.random,l=this.level;
  if(--this.decision>0)return this.plan;
  this.decision=Math.floor(15+r()*11-l*4);
  // React to visible attacks and punish a missed heavy during its recovery.
  const windup=enemy.attack&&enemy.t>=9-l*3,miss=windup&&!enemy.hit&&enemy.t>=enemy.attack.start+enemy.attack.active;
  let z={}; const chance=a=>r()<a;
  if(l&&p.guard&&p.power>=100&&d<170&&chance(.105*l))z.C=z.D=true;
  else if(l&&hiddenReady(p)&&d<410&&chance(.5))z.H=true;
  else if(l&&p.hp<=250&&!p.max&&p.power>=200&&chance(.44)){z.B=z.C=true}
  else if(l&&p.attack&&p.hit&&p.attack.level<3){z[p.attack.level===1?'C':'S']=true}
  else if(l&&p.id===2&&p.y>68&&d<280&&chance(.62))z.S=true;
  else if(miss&&l&&d<167&&chance(.28*l))z[d<140?'A':'C']=true;
  else if(enemy.y>52&&enemy.vy<7&&d<183&&chance(.2*l))z.R=true;
  else if((windup&&!miss&&d<250||this.shots.some(s=>s.owner===enemy&&Math.abs(s.x-p.x)<280))&&chance(.24+.23*l)){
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
  const rel=(z.x||0)*p.facing,dir=(z.down?2:z.up?8:5)+rel;
  const log=v=>{p.history.push(v);if(p.history.length>11)p.history.shift()};
  const pressed=k=>z[k]&&(!p.prev[k]||z.pulses?.[k]);
  if(rel===-1&&p.prev.x!==-p.facing&&!p.guard&&!p.stun&&!p.attack&&!p.y)p.guardAt=this.tick;
  if(rel!==-1)p.guardAt=-99;
  let jumped=pressed('up');
  for(const d of [...(z.path||[]).map(v=>p.facing===1?v:v+2*(1-((v-1)%3))),dir]){
   if(d===p.dir)continue;
   const straight=p.dir===5||p.dir===undefined;
   if(d===6&&straight){if(this.tick-p.lastTap<=14)p.run=true;p.lastTap=this.tick}
   if(d===4&&straight){
    if(this.tick-p.back<=14&&!p.y&&!p.attack&&!p.roll&&!p.guard&&!p.stun&&!p.hop&&!p.fall)p.hop=20;
    p.back=this.tick
   }
   if(d>6&&!(p.dir>6))jumped=true;
   if(d!==5)log('·↙↓↘←·→↖↑↗'[p.facing===1?d:d+2*(1-((d-1)%3))]);
   p.commands.push([d,this.tick]);p.dir=d;
  }
  while(p.commands.length&&(this.tick-p.commands[0][1]>38||p.commands.length>24))p.commands.shift();
  const keys=['A','B','C','D'].filter(pressed);
  for(const k of keys)p.pressAt[k]=this.tick;
  let cmd='';
  // Two thumbs rarely land on the same tick. During the first three
  // startup ticks a down+C air normal can complete its quarter circle.
  const early=p.id===2&&p.y>0&&p.attack===moves.airC&&p.t<=3&&
   !p.hit&&p.airDownAt>=this.tick-3&&!keys.length;
  if(pressed('A')||pressed('C')||early){
   let i=p.commands.length-1;
   while(i>=0&&p.commands[i][0]===5)i--;
   if(i>=0&&this.tick-p.commands[i][1]<=11)cmd=motion(p.commands.map(v=>v[0]).join(''))
  }
  if(keys.length)log(keys.join('+'));
  let key=['H','U','S','R','C','D','B','A'].find(pressed);
  if(hiddenReady(p)){
   const entry=jumped?'8':key;
   p.sequence=p.sequence.filter(([,t])=>this.tick-t<=42);
   if(entry)p.sequence.push([entry,this.tick]);
   if(entry==='8'&&p.sequence.slice(-5).map(a=>a[0]).join('')==='DBCC8')key='H';
  }else p.sequence=[];
  const chord=(a,b)=>{
   if(!z[a]||!z[b]||!(pressed(a)||pressed(b)))return false;
   if(Math.abs(p.pressAt[a]-p.pressAt[b])>3)return false;
   const old=p.attack;
   if(old&&!p.hit&&old.level<=2&&p.t<=3&&p.t<old.start&&
      (p.key.endsWith(a)||p.key.endsWith(b)))p.attack=null;
   return true
  };
  if(pressed('roll')||chord('A','B'))key='roll';
  else if(chord('B','C'))key='max';
  else if(chord('C','D'))key=p.y?'airBlow':'blow';
  const ac=key&&key.length===1&&chord('A','C');
  if(early&&/2(?:14|36)$/.test(cmd)){
   p.attack=null;key='C';p.airDownAt=-99
  }
  if(key&&key.length===1){
   if('AC'.includes(key)){
    if(p.id===2&&p.y>0&&key==='C'&&(/214$/.test(cmd)||/1$/.test(cmd)))key='airDive';
    else if(p.id===2&&p.y>0&&key==='C'&&cmd.endsWith('236'))key='airPetal';
    else if(!p.y&&patterns[p.id].test(cmd))key='V';
    else if(!p.y&&cmd.endsWith('236236'))key=ac&&p.max?'X':'U';
    else if(cmd.endsWith('236')&&(!p.y||p.id===2))key='S';
    else if(!p.y&&cmd.endsWith('214'))key='R';
   }
   if(key==='H')key=hiddenReady(p)?'fH':null;
   else if(key==='S'&&p.id===2&&p.y>0)key='airFan';
   else if(['U','X','V','S','R'].includes(key))key=prefix[p.id]+key;
   else if(p.y>0)key=key.startsWith('air')?key:'air'+key;
   else if(z.down)key='low'+key;
   else if(key==='C'&&rel>0&&Math.abs(this.p[0].x-this.p[1].x)<106)key='grab';
  }
  if(key){
   // Allow two ticks for separate thumbs on A+C in MAX. The physical
   // combination button already sends both presses in the same tick.
   const wait=p.max&&key===prefix[p.id]+'U'&&!ac&&!z.U;
   p.buffer={key,until:this.tick+8,from:this.tick+(wait?2:0)};
   const airDown=key==='airC'&&p.id===2&&cmd.endsWith('2');
   p.airDownAt=airDown?this.tick:-99;
   if(!wait)p.commands=airDown?[[2,this.tick]]:[];
  }
  if(jumped&&key!=='fH')p.jump=this.tick+4;
  p.prev={...z};
 }
 step(a={},b=null){
  this.events=[];
  if(this.winner!==null)return;
  if(b===null)b=this.cpu();
  this.p.forEach((p,i)=>this.read(p,i?b:a));
  if(this.freeze>0){this.freeze--;return}
  this.tick++;this.clock--;
  if(nativeTick)nativeTick(this,a,b);
  else this.referenceStep(a,b);
  const [u,v]=this.p;
  for(const p of this.p)p.pose=this.pose(p);
  if(!u.hp||!v.hp||this.clock<=0){
   this.winner=u.hp===v.hp?2:u.hp>v.hp?0:1;
   if(this.winner<2)this.score[this.winner]++;
   this.emit('finish',u);
  }
 }
 // Portable reference for browsers without the Android native module.
 referenceStep(a,b){
  this.p.forEach((p,i)=>this.update(p,this.p[1-i],i?b:a));
  let [u,v]=this.p,dx=v.x-u.x;
  if(Math.abs(dx)<102&&!u.roll&&!v.roll&&Math.abs(u.y-v.y)<125){
   let sign=dx>=0?1:-1,mid=clamp((u.x+v.x)/2,133,WORLD-133);
   u.x=mid-sign*51;v.x=mid+sign*51;
  }
  if(Math.abs(v.x-u.x)>SPAN){
   const sign=v.x>u.x?1:-1,mid=(u.x+v.x)/2;
   u.x=mid-sign*SPAN/2;v.x=mid+sign*SPAN/2
  }
  const checks=[];
  this.p.forEach((p,i)=>{
   const q=this.p[1-i],m=p.attack,d=(q.x-p.x)*p.facing;
   if(!m||(p.hit&&(!m.hits||p.contacts>=m.hits||p.t<p.nextHit))||m.shot||p.t<m.start||p.t>=m.start+m.active)return;
   // The diving heel can meet a standing head before it reaches a low guard.
   const height=m.dive&&p.y>=q.y?(q.duck?116:169):m.rise?260:m.hidden?182:m.low?40:135;
   if(d< -20||d>m.reach+(p.id===1&&m.level<=2&&!m.low?37:0)||Math.abs(q.y-p.y)>height||m.grab&&(q.y||q.stun||q.guard)||q.duck&&p.key==='A')return;
   checks.push([p,q,m,false]);
  });
  this.shots=this.shots.filter(s=>{
   s.x+=s.speed;s.y+=s.dy;const q=this.p.find(j=>j!==s.owner);
   if(Math.abs(s.x-q.x)<(s.m.level===4?88:54)&&s.y>=q.y+10&&s.y<=q.y+(q.duck?162:258)&&!q.inv&&!q.fall){
    checks.push([s.owner,q,s.m,true]);return false;
   }
   return s.y>0&&s.x>-100&&s.x<WORLD+100;
  });
  // Read both intentions before resolving contact. Simultaneous grabs
  // separate the fighters only once, regardless of player order.
  const grab=checks.find(([,q,m])=>m.grab&&q.attack&&q.t<=4&&
   ['C','D','grab'].includes(q.key)&&!q.inv&&!q.fall);
  if(grab){
   for(const [i,fighter] of this.p.entries()){
    fighter.attack=fighter.buffer=null;
    fighter.recovery=11;fighter.vx=fighter.x<this.p[1-i].x?-12:12;
    fighter.hit=false;fighter.chain=fighter.combo=fighter.jump=0
   }
   this.freeze=7;this.emit('tech',grab[1])
  }
  for(const h of checks)if(!grab||h[3])this.impact(...h);
 }
 update(p,q,z){
  if(p.max)p.max--;if(p.chill)p.chill--;
  if(p.land)p.land--;
  if(p.wakeup)p.wakeup--;
  if(p.recoil)p.recoil--;
  p.trail=Math.max(p.hp,p.trail-4);p.walk=0;p.block=false;p.duck=false;p.inv=false;
  p.x+=p.vx;p.vx*=.77;
  if(p.y||p.vy){
   p.y+=p.vy;p.vy-=.95;if(p.attack?.high&&p.key.startsWith('air'))p.x+=p.drift||0;
   if(p.y<=0){
    p.y=p.vy=0;p.land=p.attack?.dive===2?10:5;
    if(p.attack?.dive===2)p.recovery=p.hit?4:10;
    if(p.attack?.high&&p.key.startsWith('air'))p.attack=null;
    this.emit('land',p,{heavy:!!p.fall});
   }
  }
  if(p.ghost)p.ghost--;
  if(!p.stun&&!p.attack&&!p.roll&&!p.hop){
   const newSide=q.x>=p.x?1:-1;
   if(newSide!==p.facing){p.commands=[];p.back=p.lastTap=-99;p.facing=newSide}
  }
  if(p.buffer&&this.tick>p.buffer.until)p.buffer=null;
  if(p.fall){
   p.stun=Math.max(1,p.stun-1);
   if(!p.y&&!p.vy&&++p.downTime>=19){
    p.fall=p.stun=p.downTime=0;p.wakeup=7;p.inv=true;
   }
   p.x=clamp(p.x,82,WORLD-82);return;
  }
  if(p.wakeup>3)p.inv=true;
  if(p.guard&&p.buffer?.key==='blow'&&p.power>=100&&!p.y&&!p.stun){
   p.power-=100;p.guard=0;p.vx=0;p.buffer.key='repel';this.emit('reversal',p)
  }
  if(p.guard&&p.buffer?.key==='roll'&&p.power>=100){
   p.guard=0;p.power-=100;p.vx=0;this.emit('escape',p)
  }
  if(p.stun||p.guard){
   if(p.stun)p.stun--;if(p.guard)p.guard--;
   p.duck=p.guard&&z.down;p.x=clamp(p.x,82,WORLD-82);return;
  }
  if(p.recovery){p.recovery--;p.x=clamp(p.x,82,WORLD-82);return}
  if(p.hop){
   if(p.hop===20){p.vy=7;p.drift=-p.facing*8.4;p.run=false;this.emit('jump',p)}
   if(p.hop>4)p.x=clamp(p.x+p.drift,82,WORLD-82);
   p.hop--;return
  }
  if(!p.roll)p.guardGauge=Math.min(100,p.guardGauge+.17);
  if(p.buffer&&this.tick<=p.buffer.until&&this.tick>=p.buffer.from&&!p.roll){
   let k=p.buffer.key,m=moves[k],old=p.attack;
   const chain=old&&p.hit&&!old.grab&&p.t<=old.start+old.active+5&&(m?.level>old.level||
    (k!==p.key&&(old.level===1&&m?.level===1&&p.chain<1||p.max&&old.level===3&&m?.level===3)));
   if(k==='max'&&!p.max&&!p.y&&p.power>=100&&(!old||p.hit&&old.level<=2)){
    p.power-=100;p.max=480;p.attack=p.buffer=null;p.run=false;this.freeze=9;this.emit('max',p)
   }else if(k==='roll'&&!p.y&&!old){
    p.roll=24;p.rollDir=z.x||p.facing;p.buffer=null;this.emit('roll',p)
   }else if(m&&(m.level<4||p.power>=100)&&(!m.hidden||hiddenReady(p))&&(!m.boosted||p.max)&&
     (!old||chain||(m.hidden&&old.level<=2&&!old.grab))&&
     (k.startsWith('air')?p.y>0:!p.y)){
    if(chain&&m.level===3&&old.level===3)p.max=Math.max(0,p.max-90);
    p.chain=chain?p.chain+1:0;p.contacts=0;
    if(m.level>=3)p.commands=[];
    p.nextHit=0;p.attack=m;p.key=k;p.t=0;p.hit=false;p.buffer=null;p.run=false;
    if(m.level>=4){
     p.power-=100;this.freeze=m.hidden?26:17;
     if(m.hidden){p.max=0;p.jump=0;p.sequence=[];p.targetX=q.x}
     if(m.boosted)p.max=0;this.emit('super',p,{hidden:m.hidden,alt:m.alt,boosted:m.boosted});
    }
    else this.emit('swing',p,{lvl:m.level});
   }
  }
  if(p.roll){
   p.roll--;p.inv=p.roll>4;p.x+=p.rollDir*12;
  }else if(p.attack){
   let m=p.attack;p.t++;p.inv=p.t<=(m.inv||0);
   if(m.lunge&&(!p.hit||m.hits&&p.contacts<m.hits)&&p.t<=(m.hits?m.start+m.active-4:m.start+2)){
    // Avoid driving the leading shoulder through the defender at point blank.
    p.x+=p.facing*Math.min(m.lunge,Math.max(0,(q.x-p.x)*p.facing-(m.grab?98:158)))
   }
   if(m.dive&&p.t===3){p.vy=m.dive===2?-13:-10;p.drift=p.facing*(m.dive===2?13:10)}
   if(m.hidden){
    if(p.t===4){p.vy=22;p.drift=0}
    if(p.t>=5&&p.t<=25)p.x+=clamp((p.targetX-p.facing*73-p.x)/(26-p.t),-19,19);
    if(p.t===22)p.vy=-23;
   }
   if(m.blink&&p.t===6){p.ghost=17;p.x+=p.facing*Math.min(242,Math.abs(q.x-p.x)+84);p.facing=q.x>=p.x?1:-1}
   if(p.t===m.start){
    if(m.rise){p.vy=12;p.drift=0}
    if(m.shot){
     this.shots.push({m,owner:p,x:p.x+100*p.facing,y:145+p.y,dy:m.angled?-7:0,speed:p.facing*(m.level===4?18:m.fan?14:12)});
     this.emit('cast',p)
    }
   }
   if(p.t>=m.end){p.attack=null;p.contacts=0}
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
     p.walk=z.x;p.x+=z.x*roster[p.id].speed*(p.chill?.59:1)*(p.run||z.run?1.68:p.block?.69:1)
    }
   }
  }
  p.x=clamp(p.x,82,WORLD-82);
 }
 impact(p,q,m,shot){
  if(q.inv||q.fall)return;
  const counter=!!(q.attack&&q.t<q.attack.start&&!m.grab);
  const punish=!!(q.attack&&!q.hit&&q.t>=q.attack.start+q.attack.active&&!m.grab);
  if(m.hidden&&q.y)m={...m,damage:160,lift:8,push:136,stun:30};
  if(!shot||p.attack===m)p.hit=true;
  if(m.hits){
   if(!p.contacts){
    // Once a dash connects, reserve the entire string even at maximum range.
    const extra=p.t-m.start;
    if(extra&&p.attack===m)p.attack=m={...m,active:m.active+extra,end:m.end+extra};
   }
   p.contacts++;p.nextHit=p.t+m.gap;
   const final=p.contacts>=m.hits||p.nextHit>=m.start+m.active;
   if(final)p.contacts=m.hits;
   else m={...m,fall:0,lift:0,push:10,stun:m.gap+9,flurry:true}
  }
  let dir=q.x>p.x?1:-1;
  let guard=(q.block||q.guard>0)&&!q.y&&!m.grab&&!m.hidden&&(!m.low||q.duck)&&(!m.high||!q.duck);
  const precise=guard&&this.tick-q.guardAt<=4;
  if(precise)q.guardAt=-99;
  if(guard&&!precise){
   q.guardGauge-=m.level*8+3;
   if(q.guardGauge<=0){q.guardGauge=100;guard=false;this.emit('break',q)}
  }
  p.combo=guard?0:q.stun?p.combo+1:1;
  let dmg=precise?0:guard?(m.level>2?Math.floor(m.damage*.1):0):Math.round(m.damage*(counter?1.12:punish?1.08:1)*(p.max&&m.level<4?1.12:1)*Math.max(.47,1-.11*(p.combo-1)));
  q.hp=Math.max(guard?1:0,q.hp-dmg);
  q.attack=null;q.roll=q.hop=0;q.run=false;q.vx=dir*(guard?7:m.push*.27);
  if(guard)q.guard=(precise?4:8)+2*m.level;
  else {
   if(m.chill)q.chill=96;
   q.guard=0;q.stun=m.stun+(counter?5:0);q.fall=!!m.fall;q.downTime=0;q.recoil=9;q.land=0;q.jump=0;q.recovery=0;
   if(m.lift||q.y){q.vy=m.lift||5;q.drift=0}
   q.buffer=null;
  }
  this.freeze=Math.max(this.freeze,m.flurry?4:guard?6:5+m.level*2+(m.level===2?2:0));
  if(m.level<4&&m!==moves.repel)p.power=Math.min(300,p.power+(guard?6:11+4*m.level));
  q.power=Math.min(300,q.power+Math.round(dmg*.18)+(precise?15:3));
  this.emit(precise?'perfect':guard?'guard':'strike',p,{x:q.x-dir*32,y:q.y+(m.low?57:153),dir,damage:dmg,level:m.level,combo:p.combo,counter,punish,hidden:m.hidden});
 }
 pose(p){
  if(p.fall)return p.y>0||p.vy?25:p.downTime<11?26:p.downTime<15?39:27;
  if(p.stun)return p.recoil>6?37:p.recoil>2?7:p.stun>4?24:36;
  if(p.guard)return p.duck?5:p.guard>7?4:36;
  if(p.hop)return p.hop>16?44:p.hop>8?45:p.hop>4?6:47;
  if(p.roll)return p.roll<6?3:6;
  const m=p.attack;
  if(m){
   const k=p.key,t=p.t-m.start,after=t-m.active;
   if(m.hits){
    if(t<0)return t<-4?40:8;
    if(after>=0||p.contacts===m.hits)return after<5?(m.alt?42:41):after<10?33:36;
    const n=Math.max(0,p.contacts-1);
    if(p.nextHit-p.t<3&&p.contacts)return n%2?8:40;
    return (m.alt?[11,35,42,10]:[41,9,10,15])[n%4]
   }
   if(m.hidden)return p.t<4?44:t<0?42:after<0?43:after<7?47:40;
   if(k==='airDive'||k==='airFan')return t<0?45:43;
   if(k.startsWith('air'))return t<0?6:after<2?(k==='airD'?46:m.pose===13?31:m.pose):45;
   if(k==='lowA')return t<0||after>2?5:32;
   if(m.low)return t<0?30:after<3?14:30;
   if(k==='wR'||k==='fR'||k==='lowC')return t<0?30:after<4?(k==='lowC'?11:42):p.y?45:47;
   if(k==='gR')return t<-5?44:t<0?45:after<2?42:after<8?47:36;
   if(k==='grab')return t<0?8:after<3?15:after<9?11:36;
   if(m.level>=3)return t<-3?40:t<0?(p.id===2?40:8):after<4?(k==='wU'?15:41):after<9?33:36;
   if(m.pose===13)return t<-3?12:t<0?34:after<1?(k==='B'?35:13):after<5?34:12;
   return t<-3?8:t<0?33:after<2?m.pose:after<6?33:36
  }
  if(p.y)return p.vy<-9?6:45;if(p.land&&!p.walk)return 47;if(p.duck)return 5;if(p.block&&!p.walk)return 4;
  if(p.walk)return (this.tick%18<9)?(p.run?3:2):1;
  return (this.tick%64<32)?0:1;
 }
}
if(typeof module!=='undefined')module.exports={Fight,moves,roster,hiddenReady,WORLD,SPAN,motion};
