'use strict';
let camera=WORLD/2,mag=1.15;
const perf={start:0,frames:0,fps:0,ticks:0,cost:0,mean:0,reported:false};
function sampleFight(ts){
 if(mode!=='fight'||!perf.start||ts-perf.start>2000){
  perf.start=ts;perf.frames=perf.cost=perf.ticks=0;return
 }
 perf.frames++;
 if(ts-perf.start>=1000){
  perf.fps=Math.round(perf.frames*1000/(ts-perf.start));
  perf.mean=perf.cost/Math.max(1,perf.ticks);
  if(nativeTick&&!perf.reported&&perf.ticks>=30){
   console.info('RPCombat sample '+perf.fps+' fps · '+perf.mean.toFixed(2)+' ms/tick');
   perf.reported=true
  }
  perf.start=ts;perf.frames=perf.cost=perf.ticks=0
 }
}
let particles=[],shake=0,cut=null,hits=[0,0],reward=0;
function resetFx(){camera=WORLD/2;mag=1.15;particles=[];hits=[0,0];shake=0;cut=null}
function burst(e){
 let x=e.x,y=586-e.y,c=roster[e.id].color,guard=e.type==='guard';
 if(e.type==='strike'||guard){
  shake=guard?2:2+e.level*1.55;
  if(!guard&&e.level>=2){
   sound(109,38,.24,.48);sound(840,120,.18,.21,0,true)
  }
  if(!guard&&e.id===2){
   const count=profile.quality?11:4;
   for(let j=0;j<count;j++){
    const a=j*2.4+duel.tick*.4;
    particles.push({petal:a,x,y,dx:e.dir*(85+Math.cos(a)*257),dy:-50-Math.sin(a)*211,
      total:.56,life:.35+(j%5)*.05,c:j%2?'#ffe5fa':'#ff7fd5'})
   }
  }
  sound(guard?1770:190,guard?700:40,.23,guard?.22:.48);sound(guard?6400:3250,230,.17,.52,0,true);
  if(e.combo>1||e.counter)hits[e.side]=[e.counter?'CONTRA':e.combo+' HITS',now+.76];
  particles.push({x,y,life:.21,total:.21,c:guard?'#8bd6ff':c,ring:1});
  for(let i=0;i<(profile.quality?9+e.level*4:5+e.level);i++){
   let a=Math.random()*TAU,s=120+Math.random()*670;
   particles.push({x,y,dx:Math.cos(a)*s,dy:Math.sin(a)*s,life:.14+Math.random()*.19,total:.33,c:guard?'#a9efff':[c,white,gold][i%3]})
  }
 }else if(e.type==='super'){
  cut={alt:e.alt,boosted:e.boosted,id:e.id,side:e.side,t:e.hidden?.54:.33,hidden:e.hidden};
  if(e.hidden)announce('hidden');cue();sound(190,1450,.64,.18)
 }else if(e.type==='swing'||e.type==='roll'||e.type==='jump')sound(2450,230,.22,.13,0,true);
 else if(e.type==='finish')cue();
 else if(e.type==='cast')sound(1370,137,.37,.16);
 else if(e.type==='break')toast('¡Guardia rota!');
 else if(e.type==='max'){announce('max');cue();toast('¡Modo MAX!')}
 else if(e.type==='escape')toast('Escape de guardia');
 else if(e.type==='land'){
  sound(166,72,.19,e.heavy?.4:.13);
  if(e.heavy)shake=7;
  for(let i=0;i<(e.heavy?20:7);i++)particles.push({x:e.x,y:580,dx:(i%2?1:-1)*(80+Math.random()*240),dy:-Math.random()*145,life:.23,total:.24,c:'#ffeacc'})
 }
}
function paintFx(dt){
 const budget=profile.quality?125:50;
 if(particles.length>budget)particles.splice(0,particles.length-budget);
 for(let o of particles){
  o.life-=dt;if(o.life<=0)continue;let a=o.life/o.total;alpha(a);
  if(o.petal!==undefined){
   o.x+=dt*o.dx;o.y+=dt*o.dy;o.dy+=dt*580;
   ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.petal+a*5);
   ctx.scale(.5+a,.7+Math.sin(a*5+o.petal)*.4);
   poly([-9,0,-2,-4,7,-3,4,0,7,3,0,4],o.c);ctx.restore()
  }else if(o.ring){circle(o.x,o.y,(1-a)*111+15,null,o.c,11*a);halo(o.x,o.y,66,'#fff7ca');diamond(o.x,o.y,a*36,white)}
  else{o.x+=o.dx*dt;o.y+=o.dy*dt;o.dy+=dt*680;line(o.x,o.y,o.x+o.dx*.058,o.y+o.dy*.058,o.c,4*a)}
 }
 alpha(1);
 let alive=0;
 for(const p of particles)if(p.life>0)particles[alive++]=p;
 particles.length=alive
}
function glyph(x,y,size,col,t){
 ctx.save();ctx.translate(x,y);ctx.rotate(t);halo(0,0,size*1.8,col+'c3');
 for(let i=0;i<3;i++){diamond(0,0,size*(1-.18*i),i===2?white:null,i===0?white:col);ctx.rotate(.48)}
 circle(0,0,size*.82,null,white,2);ctx.restore()
}
// Ladyfuyu's two hand-drawn extensions: 48–63 aerial, 64–79 ground.
// Select by simulation time, so hitstop holds the exact contact drawing.
function fuyuFrame(p){
 const m=p.attack,k=p.key,t=p.t;
 if(p.stun||p.guard||p.roll||p.hop||p.fall||p.wakeup)return -1;
 if(!m){
  if(p.y||p.vy)return p.vy>15?49:p.vy>7?50:p.vy>-4?51:p.vy>-13?56:59;
  if(p.land)return p.land>6?60:p.land>3?61:p.land>1?62:63;
  if(p.duck||p.walk||p.block)return -1;
  const n=duel.tick%136;
  return n<10?64:n<21?65:n<83?66:n<89?67:n<115?66:65
 }
 if(k==='airDive'||k==='airFan'||m.hidden){
  const offset=m.hidden?t-17:t;
  if(offset<0)return t<4?67:t<11?74:51;
  if(p.y===0&&t>m.start)return p.land>2?60:p.land?61:63;
  return offset<3?52:offset<5?53:offset<8?54:55
 }
 if(k==='airPetal')return t<4?52:t<7?53:t<11?54:55;
 if(k==='airB'||k==='airD'||k==='airBlow')return t<m.start-3?56:t<m.start?57:t<m.start+6?58:59;
 if(k==='airA'||k==='airC')return t<m.start?52:t<m.start+4?53:t<m.start+8?54:56;
 if(m.hits){
  if(!p.contacts)return t<m.start-4?67:t<m.start?76:77;
  if(p.contacts===m.hits)return t<p.nextHit?75:t<p.nextHit+5?78:79;
  const u=m.gap-(p.nextHit-t);
  return (p.contacts%2?[77,77,78,79]:[71,71,70,69])[clamp(Math.floor(u*4/m.gap),0,3)]
 }
 if(k==='fR'||k==='lowC')return t<3?72:t<6?73:t<m.start?74:t<m.start+6?75:p.y?51:63;
 if(k==='A'||k==='C'||k==='fS'){
  const u=t-m.start;
  if(u<0)return t<m.start*.36?68:t<m.start*.75?69:70;
  if(u<5)return k==='A'?70:71;
  return u<9?78:u<14?79:66
 }
 return -1
}
function poseOf(p,i){
 if(mode==='ko'||mode==='result'){
  if(duel.winner===2)return p.hp?28:26;
  if(i===duel.winner)return elapsed<.36?36:29;
  if(p.hp)return 27;
  return elapsed<.08?7:elapsed<.17?24:elapsed<.38?38:elapsed<.54?25:26
 }
 if(mode==='dialog')return elapsed<.54+i*2.35?28:p.id===2?40:36;
 if(p.fall&&(p.y>0||p.vy))return p.vy>7?24:p.vy>-5?38:25;
 if(p.roll)return p.roll>19?44:p.roll>5?45:47;
 if(p.hop)return p.pose;
 if(p.id===2){const f=fuyuFrame(p);if(f!==-1)return f}
 if(p.walk&&!p.attack&&!p.stun&&!p.guard&&!p.y){
  const run=p.run||p.prev.run,seq=run?20:16;
  if(p.block)return [4,19,36,17][Math.floor(duel.tick/8)%4];
  return seq+Math.floor(duel.tick/(run?4:6))%4
 }
 if(!p.attack&&!p.stun&&!p.guard&&!p.y&&!p.duck&&!p.block&&!p.land){
  if(p.id===2)return p.pose;
  return [0,36,0,16][Math.floor(duel.tick/17)%4]
 }
 return p.pose
}
// A few extra animation sheets have a different pose order. Index each
// explicitly so a knockdown never displays an attack or a guard frame.
const extraPoses={
 a5:[33,41,44,45,36,39,25,27,40,42,43,47,37,38,45,37],
 a11:[33,41,44,45,36,39,25,27,40,42,43,47,37,38,45,37]
};
function frameIndex(id,n,dress){
 const order=extraPoses[(dress?'c':'a')+(id*3+2)];
 return n>=32&&order?order[n-32]:n
}
const kIsDive=p=>p.key==='airFan'||p.key==='airDive'||p.attack?.hidden;
function fighter(p,i){
 const id=p.id,n=poseOf(p,i),dress=i===0&&profile.worn[id];
 const index=frameIndex(id,n,dress);
 const a=n>=48?(dress?'cr':'lv')+(n<64?'1':'2'):(dress?'c':'a')+(id*3+Math.floor(index/16));
 const [sx,sy,w,h]=rects[a][index%16];
 const hue=roster[id].color,fx=i===0&&profile.equipped>=0?auras[profile.equipped][1]:hue;
 const out=mode==='ko',m=out?null:p.attack;
 let y=585-p.y,xx=p.x;
 if(out){
  const t=clamp((elapsed-.08)/.46,0,1);
  y=585-p.y*(1-t)-(p.hp?0:Math.sin(t*Math.PI)*87);
  if(!p.hp)xx-=p.facing*t*83
 }
 if([25,26,38,39].includes(n))xx=clamp(xx,w*.5,WORLD-w*.5);
 let anchor=({9:.4,10:.43,12:.4,13:.26,14:.28,15:.36,31:.36,32:.32,33:.42,34:.42,35:.27,41:.37,43:.42,46:.36})[n]||.5;
 if(id===2&&[12,13,14,34,35].includes(n))anchor+=.08;
 if(n>=48)anchor=[.54,.56,.57,.57,.54,.53,.48,.44,.54,.48,.43,.44,.52,.52,.53,.54,
   .55,.55,.54,.54,.54,.55,.50,.43,.52,.52,.48,.50,.54,.43,.50,.54][n-48];
 ctx.save();ctx.translate(p.x,586);
 ctx.scale(1,.17);circle(0,0,Math.max(38,106-p.y*.22),'#05061194');if(p.power>=100||i===0&&profile.equipped>=0)circle(0,0,112,null,fx,5);
 ctx.restore();
 if(p.chill)halo(xx,y-90,168,"#80e7ffaa");
 if(p.max){
  halo(xx,y-125,210,'#ffa43978');
  for(let j=0;j<12;j++){const u=(now*1.45+j*.083)%1;line(xx+Math.cos(j*41)*88,y-u*245,xx+Math.cos(j*41)*88,y-u*245-24,'#ffdf8ebb',2)}
 }
 if(i===0&&profile.equipped>=0){
  halo(xx,y-140,201,fx+'52');
  for(let j=0;j<11;j++)diamond(xx+Math.sin(j*47+now*2)*98,y-((now*50+157*j)%311),4,fx)
 }
 ctx.save();ctx.translate(xx,y);ctx.scale(p.facing,1);
 if(!out&&p.guard){
  // Yield at the torso on contact, then return to the planted guard.
  ctx.rotate(-.105*clamp((p.guard-3)/9,0,1))
 }
 if(!out&&p.recoil&&p.stun&&!p.fall)ctx.rotate(-.085*Math.sin(p.recoil*Math.PI/10));
 if(!out&&p.roll&&n===45){ctx.translate(0,-115);ctx.rotate((19-p.roll)*TAU/14);ctx.translate(0,111)}
 // Keep the supporting foot planted through breathing and recovery.
 const idle=[0,16,36,40].includes(n)&&!m;
 const bob=idle?1.5+1.5*Math.sin(now*5+i):0;

 function draw(off){ctx.drawImage(img[a],sx,sy,w,h,-w*anchor+off,-h+bob,w,h-bob)}
 if(profile.quality&&!out&&(p.ghost||p.roll||p.run&&p.walk||m&&m.level>2&&p.t<m.start+5)){
  alpha(.18);draw(-67);alpha(.33);draw(-31);alpha(1)
 }
 if(id===selection[1-i]&&i===1&&!profile.worn[id])ctx.filter='hue-rotate(156deg)';
 draw(0);ctx.filter='none';
 if(m&&p.t>=m.start-3&&p.t<m.start+m.active+4){
  const t=(p.t-m.start+3)/(m.active+7),high=m.rise||m.pose===11,kick=m.pose===13;
  let ry=high?-247:m.low?-48:m.dive||m.hidden?-54:kick?-173:-195;
  if(id===2&&(kIsDive(p)||m.rise||m.hits||p.key==='C')){
   const dive=kIsDive(p),u=m.hits?clamp(1-(p.nextHit-p.t)/m.gap,0,1):t;
   const origin=dive?-100:-159;
   ctx.save();ctx.translate(34,origin);
   ctx.rotate((dive?-.31:m.rise?-.94:-.56)+(m.hits&&p.contacts%2?-.25:0));
   ctx.globalCompositeOperation='lighter';
   for(let j=0;j<(profile.quality?3:1);j++){
    const r=160-14*j;
    ctx.beginPath();ctx.arc(0,0,r,-2.55+u*1.45,.56+u*.7);
    ctx.arc(0,0,r-(12-3*j),.56+u*.7,-.8+u*.5,true);ctx.closePath();
    ctx.fillStyle=grad(0,-r,r,40,'#9d4fff04','#ce54ed63','#ffe5fbb3');ctx.fill()
   }
   ctx.restore()
  }
  if(id===2&&m.hits&&p.contacts<m.hits){
   // Alternate the two blades of the flurry around the impact point.
   const phase=(p.t-p.nextHit)/m.gap;
   fan(119+Math.cos(phase*Math.PI)*34,ry+Math.sin(phase*Math.PI)*(p.contacts%2?58:-58),phase*3);
  }
  if(id===2&&m.level>=3){
   for(let j=0;j<(profile.quality?13:6);j++){
    const q=t*3+j*2.4;
    diamond(65+Math.cos(q)*(50+122*t),ry+Math.sin(q)*(40+126*t),4+j%6,j%2?'#ffe9fe':'#ff96df')
   }
  }
  if(id!==2&&m.level>=3&&!m.shot){
   halo(m.level===4?170:113,ry,105,hue+'ac');
   if(id===4){
    for(let j=0;j<7;j++){
     const height=(22+j%3*16)*Math.sin(Math.PI*t),x=58+j*23;
     poly([x-11,-7,x+19,-7-height*2.4,x+10,-5],j%2?'#97e7ffac':'#defcffbf','#e6faff')
    }
   }else if(id===0){
    for(let j=0;j<8;j++){
     const q=(j*.125+t)%1,dy=Math.sin(j*2.4)*38;
     poly([125,ry+dy,120-124*q,ry+dy-28*q,109,ry+dy+10],j%2?'#ffb845db':'#ff3636ae')
    }
   }else glyph(106,ry,33,hue,now*4)
  }
  if(!m.shot){
   ctx.translate(high?46:15,ry+52);ctx.scale(1,high?1.3:.65);
   for(let k=0;k<3;k++)circle(0,0,(m.low?168:126)+k*6,null,k?roster[id].light:hue,9-k*3,-2+t*1.65,-.78+t*1.65)
  }
 }
 ctx.restore()
}
function fan(x,y,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 halo(0,0,92,'#ff7edead');
 ctx.translate(0,22);
 for(let i=0;i<12;i++){
  const a=-2.89+i*.22,b=a+.23;
  poly([0,0,69*Math.cos(a),69*Math.sin(a),69*Math.cos(b),69*Math.sin(b)],i%2?'#c581ff':'#8742bd',gold,1.4);
  diamond(49*Math.cos(a),49*Math.sin(a),4,'#ffceef')
 }
 circle(0,0,6,gold,white);ctx.restore()
}
function hud(){
 box(-bleedX,-bleedY,W+2*bleedX,141+bleedY,grad(0,0,0,141,'#050818ef','#070c1e00'));
 duel.p.forEach((p,i)=>{
  let r=roster[p.id],a=i?'right':'left',x=i?1156:124;
  ctx.save();ctx.translate((i?1:-1)*Math.max(0,bleedX-sideInset)*.77,-bleedY*.78);
  avatar(p.id,i?1173:26,24,81);
  ctx.save();ctx.translate(i?1160:120,0);ctx.scale(i?-1:1,1);
  slash(-5,49,458,30,'#10152d',white,7);box(4,54,438*p.trail/1000,20,'#ef492d');
  box(4,54,438*p.hp/1000,20,grad(0,54,0,74,'#fffdd8','#ffcf62','#fc9b2f'));
  box(4,82,315*p.guardGauge/100,4,'#aee8ff');
  for(let j=0;j<2;j++)diamond(421-25*j,31,9,duel.score[i]>j?gold:'#12182a',gold);
  for(let j=0;j<3;j++){slash(j*93,97,92,13,'#0e1835',soft,4);box(j*93+4,99,82*clamp(p.power/100-j,0,1),9,p.power>=100*(j+1)?r.light:r.color)}
  ctx.restore();
  if(p.max){
   title('MAX',x,132,25,gold,a);
   box(i?x-60-204*p.max/480:x+60,128,204*p.max/480,7,gold)
  }
  title(r.name.toUpperCase(),x,28,31,white,a);label(i?opponent+' · CPU':'TÚ',x+(i?-1:1)*(p.id===2||p.id===3?161:91),30,17,pale,a);
  let hit=hits[i];if(hit&&hit[1]>now)title(hit[0],i?1198:82,212,51,gold,a);ctx.restore()
 });
 diamond(640,57,59,'#0e1426ed',gold);title(practice?'P':String(Math.ceil(duel.clock/60)).padStart(2,'0'),640,51,56,white,'center')
}
function panorama(dt){
 const [a,b]=duel.p,dist=Math.abs(a.x-b.x),follow=1-Math.exp(-10*dt);
 const target=clamp(1.32-Math.max(0,dist-350)*.00048-Math.max(a.y,b.y)*.00075,1,1.32);
 mag=Math.min(mag+(target-mag)*follow,1280/(dist+250),550/(320+Math.max(a.y,b.y)));
 const half=640/mag,center=(a.x+b.x)/2;
 camera=clamp(camera+(clamp(center,half,WORLD-half)-camera)*follow,
  Math.max(half,Math.max(a.x,b.x)-half+120),Math.min(WORLD-half,Math.min(a.x,b.x)+half-120));
 const im=mapArt(stage),ratio=(camera-half)/(WORLD-2*half);
 const vw=W+bleedX*2,vh=H+bleedY*2;
 const scale=Math.max((vw+220)/im.width,(vh+22)/im.height)*(1+.13*(mag-1));
 const w=im.width*scale,h=im.height*scale;
 ctx.drawImage(im,-bleedX-10-(w-vw-20)*ratio,clamp(598-h*.82,H+bleedY+9-h,-bleedY-9),w,h);
 full(stage===0?'#06133b22':'#16112430');
 const ice=stage===0,rift=stage===1;
 for(let j=0;j<(profile.quality?65:26);j++){
  const plane=j%3,speed=(plane+1)*14;
  const x=((j*211+now*speed*.36-camera*(.19+.22*plane))%(vw+120)+vw+120)%(vw+120)-bleedX-60;
  let y=(j*79+now*speed)%(vh+45)-bleedY-22;
  if(rift||stage===2)y=720-y;
  alpha(.4+.27*Math.sin(j+now*2));
  if(ice)circle(x+Math.sin(j+now)*11,y,plane+1,white);
  else diamond(x,y,2+plane,rift?'#ffbc60':stage===2?'#ffafe2':'#ffe799')
 }
 alpha(1);
 if(stage===2){
  // Lanterns drift on a deeper plane, behind the falling cherry petals.
  for(let k=0;k<6;k++){
   const x=(k*337+196-camera*.18),y=490-((now*(12+k)+k*129)%470);
   halo(x,y,35,'#ffb95a63');box(x-6,y-8,12,16,'#ff996f');box(x-4,y-7,8,13,'#ffe49c')
  }
 }
 if(stage===3){
  for(let k=0;k<8;k++){
   const x=(now*51+k*78)%(vw+650)-bleedX-260-camera*.12,y=152+Math.sin(k*7+now*.6)*42;
   const flap=Math.sin(now*6+k)*8;
   line(x-12,y+flap,x,y,'#322746ad',2);line(x,y,x+11,y+flap,'#322746ad',2)
  }
 }
 if(profile.quality&&(ice||rift)){
  for(let j=0;j<9;j++){
   const x=j*310-camera*.61+110,y=142+(j*93)%355+Math.sin(j+now)*18;
   ctx.save();ctx.translate(x,y);ctx.rotate(j+now*.48);
   const c=ice?'#ccfaff':'#ff713b';
   poly([0,-26,9,5,-3,20,-8,5],c+'69',c+'bb');line(0,-26,-3,20,c);ctx.restore()
  }
  if(rift){alpha(.65+.28*Math.sin(now*1.7));halo(640,136,406,'#ff370053');alpha(1)}
  else{
   for(let j=0;j<4;j++)halo(120+j*364-camera*.04,46+42*Math.sin(now*.45+j),196,j%2?'#7df9fc2e':'#65ffa333')
  }
 }
 ctx.translate(640,596);ctx.scale(mag,mag);ctx.translate(-camera,-586);
 // Near ground markings scroll at world speed.
 for(let j=0;j<24;j++)line(j*156-420,622,j*156-368,622,ice?'#ffffff59':'#ffedce35',2)
}
function arena(dt){
 ctx.save();if(shake){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake=Math.max(0,shake-dt*47)}
 panorama(dt);
 const active=duel.p[0].attack&&!duel.p[1].attack?0:1;
 fighter(duel.p[1-active],1-active);fighter(duel.p[active],active);
 for(let s of duel.shots){
  if(s.m.fan){fan(s.x,586-s.y,duel.tick*.38);continue}
  if(s.m.chill||s.owner.id===3){glyph(s.x,449,43,roster[s.owner.id].color,now*4);continue}
  let d=Math.sign(s.speed);halo(s.x,441,89,'#863afe8b');glyph(s.x,441,s.m.level===4?73:40,'#b15dff',now*6);
  if(s.m.level===4)glyph(s.x-d*60,414,45,'#e475ff',-now*5)
 }
 paintFx(dt);ctx.restore();hud();
 if(cut){
  cut.t-=dt;let r=roster[cut.id];ctx.save();alpha(Math.min(1,cut.t*8));
  slash(-42-bleedX,141,1364+2*bleedX,221,grad(0,141,1030,342,'#120e2a',r.color,'#160d28'),gold,61);
  ctx.beginPath();ctx.rect(-bleedX,141,W+2*bleedX,221);ctx.clip();
  portrait(cut.id,355-cut.t*95,-58,1190,1);title(cut.hidden?'LLUVIA DE GLICINAS':(cut.boosted?'MAX  ':'')+(cut.alt?secondDM[cut.id]:r.super).toUpperCase(),1206,253,76,white,'right',585);ctx.restore();
  if(cut.t<=0)cut=null
 }
}
function results(){
 const ok=duel.winner===0,i=duel.winner,id=selection[i];
 bg(stage,.67);portrait(id,337,20+Math.sin(now)*8,785,1);
 box(-bleedX,440,W+bleedX*2,280+bleedY,grad(0,440,0,720,'#07071a00','#080e23c9'));
 title(ok?'VICTORIA':'DERROTA',927,156,112,ok?gold:white,'center');
 title(duel.score[0]+'  —  '+duel.score[1],928,278,71,white,'center');
 label('Ganadora   /   '+roster[id].name+'   ·   '+(ok?'Tú':opponent),928,363,24,white,'center');
 label('+'+reward+' monedas',928,422,27,gold,'center');
 button(722,495,412,76,'REVANCHA',()=>go('load'),true);button(723,600,411,63,'VOLVER AL MENÚ',()=>go('lobby'))
}
const exchanges={
 '03':['¿Cuánto tiempo estuve al otro lado?','El suficiente para que aprendiera a volver.'],
 '30':['Si cruzas ese umbral, no hay vuelta atrás.','Entonces dime de dónde has salido tú.'],
 '13':['Reconocería esos pasos en cualquier mundo.','Veamos si también los oyes detrás de ti.'],
 '31':['Esta vez he cerrado todas las salidas.','Para eso llevo el bastón.'],
 '23':['Tu capa huele a ceniza. ¿Y el jardín?','Aquí dentro guardo la última semilla.'],
 '32':['Necesito viento para abrir la grieta.','Abre bien los ojos cuando despliegue mis abanicos.'],
 '33':['Hay una puerta de más.','Y solo una llave.'],
 '04':['Akira, tus glaciales me cerraron el paso.','Tu fuego habría despertado a la montaña.'],
 '40':['Wizz, apaga esa llama. El lago se agrieta.','Entonces acabemos antes de que ceda.'],
 '14':['Ni una huella. ¿Cómo llegaste aquí?','El hielo también sabe guardar secretos.'],
 '41':['Veo tres sombras, pero solo una respira.','Averigua cuál antes de que caiga mi bastón.'],
 '24':['¿Has visto florecer la nieve?','Enséñame.'],
 '42':['Cuidado, el viento ha cambiado.','Lo sé. Lo llamé yo.'],
 '34':['Al otro lado de la grieta hay un sol.','Y a este lado estoy yo.'],
 '43':['Cierra el portal. Se está helando el valle.','Dame un minuto. Aún falta alguien.'],
 '44':['Tu reflejo ha parpadeado.','El tuyo acaba de bajar la guardia.'],
 '00':['Ya he peleado contra mí misma.','¿Y qué hice la última vez?'],
 '01':['Gizz, esta vez voy a contar tus pasos.','Cuenta los que quieras. Yo cuento tus parpadeos.'],
 '02':['Ese abanico… ¿lo trajiste de mi mundo?','Lo encontré donde dejaste ardiendo el jardín.'],
 '10':['¿Sigues abriendo portales a puñetazos?','¿Tienes una forma más rápida de volver a casa?'],
 '11':['Bonita ilusión. Hasta copiaste mi voz.','Espera a ver cuál de las dos se desvanece.'],
 '12':['¿Cómo supiste cuál era mi sombra?','Las sombras no levantan pétalos al correr.'],
 '20':['Wizz, prometiste no quemar las glicinas.','Lo recuerdo. Hoy solo voy a usar los puños.'],
 '21':['Tu reflejo se mueve antes que tú, Gizz.','Mira bien el agua. Ya estoy a tu espalda.'],
 '22':['Una flor, dos reflejos en el estanque.','Que el viento decida cuál de las dos se queda.']
};
function resetTraining(){
 duel=new Fight(...selection,0);
 const [p,q]=duel.p;
 p.x=WORLD/2-134;q.x=WORLD/2+133;p.power=300;
 if(p.id===2)p.hp=p.trail=250;
 resetKeys();resetFx();stepRemainder=0
}
function battle(dt){
 if(!duel)return;
 if(mode==='result'){results();return}
 if(mode==='fight'){
  stepRemainder+=dt;
  while(stepRemainder>=1/60&&duel.winner===null){
   stepRemainder-=1/60;
   if(practice){
    duel.clock=3601;duel.p[0].power=300;
    const dummy=duel.p[1];
    if(!dummy.stun&&!dummy.wakeup)dummy.hp=dummy.trail=1000
   }
   const stamp=typeof performance==='undefined'?0:performance.now();
   duel.step(input(true),practice?{}:null);
   if(stamp){perf.ticks++;perf.cost+=performance.now()-stamp}
   duel.events.forEach(burst)
  }
  if(duel.winner!==null){if(practice)resetTraining();else{cut=null;go('ko')}}
 }
 arena(mode==='pause'?0:dt);
 if(mode==='dialog'){
  const side=elapsed<2.45?0:1,id=selection[side],r=roster[id],t=elapsed-side*2.45;
  box(-bleedX,444,W+2*bleedX,276+bleedY,grad(0,444,0,616,'#04072100','#05081bfa'));
  slash(69,539,930,140,'#0d102ae8',r.color,22);
  avatar(id,104,559,99);
  title(r.name.toUpperCase(),226,580,35,r.light);
  const s=exchanges[selection.join('')][side];
  label(s.slice(0,Math.floor((t+.05)*49)),226,632,24,white,'left',728);
  button(1036,583,183,64,'OMITIR',()=>go('ready'));if(elapsed>4.95)go('ready')
 }else if(mode==='ready'||mode==='ko'){
  const ko=mode==='ko';const word=ko?(duel.winner===2?'EMPATE':duel.clock<=0?'TIEMPO':'K.O.'):elapsed<1.54?(duel.round>=3?'RONDA FINAL':'RONDA '+duel.round):'¡LUCHA!';
  if(!ko&&!called&&elapsed>=1.54){called=true;announce('fight')}
  box(-bleedX,245,W+2*bleedX,192,grad(0,245,1280,245,'#06091a0a','#080921dd','#06091a0a'));
  title(word,640,330,112+24*Math.exp(-elapsed*9),gold,'center');
  if(!ko&&elapsed>2.3)go('fight');
  if(ko&&elapsed>1.9){
   if(duel.score.some(s=>s>=2)){
    reward=duel.winner===0?100:50;profile.coins+=reward;profile.played++;if(duel.winner===0)profile.wins++;save();go('result')
   }else{duel.reset();resetFx();go('ready')}
  }
 }else if(mode==='fight'){
  controls();
  if(practice){
   const player=duel.p[0];
   slash(357,645,496,47,'#090e22cd',soft);
   label(player.history.join('  ')||'Historial de comandos',605,668,21,white,'center',453);
   if(perf.fps&&perf.mean>0)label((nativeTick?'C++':'WEB')+'   '+perf.fps+' FPS   ·   '+perf.mean.toFixed(2)+' ms/paso',604,627,15,pale,'center',410);
   button(732,125,169,55,'REINICIAR',resetTraining);
   if(selection[0]===2&&!duel.p[0].max&&!(duel.p[0].attack&&duel.p[0].key==='fH'))label('B+C para activar MAX',358,161,20,gold,'center')
  }
 }
 else if(mode==='pause'){
  full('#040617d9');title('PAUSA',640,155,79,gold,'center');
  button(427,257,426,79,'CONTINUAR',pause,true);
  button(427,368,426,76,'TÉCNICAS',()=>{returnMode='pause';go('guide')});
  button(427,478,426,76,'ABANDONAR',()=>go('lobby'));
  button(427,584,426,70,'CONTROLES',openEditor)
 }
}
boot();
