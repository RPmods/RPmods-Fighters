'use strict';
let touches=new Map(),keys={},taps={},particles=[],shake=0,cut=null,hits=[0,0],reward=0;
const layout=[['A',1036,633,50],['B',1150,611,50],['C',996,523,49],['D',1109,501,49],['S',1213,493,44],['R',1200,388,45],['U',1083,389,45],['roll',923,638,44]];
const keyMap={KeyJ:'A',KeyK:'B',KeyU:'C',KeyI:'D',KeyL:'S',KeyO:'R',KeyP:'U',Space:'roll',ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',KeyA:'left',KeyD:'right',KeyS:'down',KeyW:'up'};
function resetKeys(){keys={};touches.clear();taps={}}
function resetFx(){particles=[];hits=[0,0];shake=0;cut=null}
function pause(){if(mode==='fight')go('pause');else if(mode==='pause')go('fight')}
function getXY(e){let b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]}
function stick(t,x,y){
 let dx=x-149,dy=y-553,r=Math.hypot(dx,dy)||1;
 t.x=dx/Math.max(r,75);t.y=dy/Math.max(r,75);
}
function input(clear=false){
 const v={...keys,...taps};if(clear)taps={};
 for(let t of touches.values()){
  if(t.k==='joy'){
   if(Math.abs(t.x)>.31)v[t.x<0?'left':'right']=true;
   if(Math.abs(t.y)>.43)v[t.y<0?'up':'down']=true;
  }else v[t.k]=true
 }
 v.x=(v.right?1:0)-(v.left?1:0);return v
}
canvas.onpointerdown=e=>{
 e.preventDefault();unlock();const [x,y]=getXY(e);
 if(mode==='intro'){done();return}
 for(let i=zones.length-1;i>=0;i--){let z=zones[i];if(x>=z.x&&y>=z.y&&x<=z.x+z.w&&y<=z.y+z.h){sound();z.fn();return}}
 if(mode!=='fight')return;
 canvas.setPointerCapture(e.pointerId);
 if(x<360&&y>312){let t={k:'joy'};stick(t,x,y);touches.set(e.pointerId,t);return}
 let chosen=layout.map(([k,b,d,r])=>[k,Math.hypot(x-b,y-d)/r]).sort((u,v)=>u[1]-v[1])[0];
 if(chosen[1]<1.23){taps[chosen[0]]=true;touches.set(e.pointerId,{k:chosen[0]})}
};
canvas.onpointermove=e=>{let t=touches.get(e.pointerId);if(t?.k==='joy')stick(t,...getXY(e))};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>touches.delete(e.pointerId);
window.onkeydown=e=>{
 if(e.repeat)return;unlock();if(mode==='intro'){done();return}
 if(e.code==='Escape'){pause();return}
 if(mode==='dialog'&&e.code==='Enter'){go('ready');return}
 if(keyMap[e.code]){e.preventDefault();keys[keyMap[e.code]]=true;taps[keyMap[e.code]]=true}
};
window.onkeyup=e=>delete keys[keyMap[e.code]];
function suspend(){if(mode==='fight')go('pause');resetKeys();music.pause();if(mode==='intro')video.pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else{syncAudio();if(mode==='intro')video.play().catch(done)}});
window.onblur=suspend;window.onfocus=()=>{syncAudio();if(mode==='intro')video.play().catch(done)};
function controls(){
 const z=input();ctx.save();alpha(.75);
 circle(149,553,113,'#12162e75','#f2f2ff9c',2);circle(149,553,71,null,soft,2);
 let joy=[...touches.values()].find(t=>t.k==='joy');
 for(let i=0;i<4;i++){ctx.save();ctx.translate(149,553);ctx.rotate(i*TAU/4);poly([-12,-84,0,-98,12,-84],white);ctx.restore()}
 circle(149+(joy?joy.x:z.x)*62,553+(joy?joy.y:z.up?-1:z.down?1:0)*62,48,'#8493bd8e',white,3);
 for(let [k,x,y,r] of layout){
  const sel=!!z[k],color=k==='U'?gold:(k==='S'||k==='R')?roster[selection[0]].light:white;
  if(k==='U'&&duel.p[0].power>=100)halo(x,y,68,'#ffa62c');
  circle(x,y,r,sel?color:'#0e1331c4',color,sel?5:2);circle(x,y,r-6,null,soft);
  title(k==='roll'?'EV':k,x,y-2,41,sel?ink:color,'center')
 }ctx.restore();
 button(592,106,96,53,'',pause);box(629,120,7,24,white);box(644,120,7,24,white)
}
function burst(e){
 let x=e.x,y=586-e.y,c=roster[e.id].color,guard=e.type==='guard';
 if(e.type==='strike'||guard){
  shake=guard?3:3+e.level*2;
  sound(guard?1770:190,guard?700:40,.23,guard?.22:.48);sound(guard?6400:3250,230,.17,.52,0,true);
  if(e.combo>1)hits[e.side]=[e.combo,now+.76];
  particles.push({x,y,life:.21,total:.21,c:guard?'#8bd6ff':c,ring:1});
  for(let i=0;i<10+e.level*4;i++){
   let a=Math.random()*TAU,s=120+Math.random()*670;
   particles.push({x,y,dx:Math.cos(a)*s,dy:Math.sin(a)*s,life:.14+Math.random()*.19,total:.33,c:guard?'#a9efff':[c,white,gold][i%3]})
  }
 }else if(e.type==='super'){
  cut={id:e.id,side:e.side,t:.51};cue();sound(190,1450,.64,.18)
 }else if(e.type==='swing'||e.type==='roll'||e.type==='jump')sound(2450,230,.22,.13,0,true);
 else if(e.type==='finish')cue();
 else if(e.type==='cast')sound(1370,137,.37,.16);
 else if(e.type==='break')toast('¡Guardia rota!');
 else if(e.type==='land')sound(166,72,.14,.13)
}
function paintFx(dt){
 for(let o of particles){
  o.life-=dt;if(o.life<=0)continue;let a=o.life/o.total;alpha(a);
  if(o.ring){circle(o.x,o.y,(1-a)*111+15,null,o.c,11*a);halo(o.x,o.y,92,'#fff7ca');diamond(o.x,o.y,a*78,white)}
  else{o.x+=o.dx*dt;o.y+=o.dy*dt;o.dy+=dt*680;line(o.x,o.y,o.x+o.dx*.058,o.y+o.dy*.058,o.c,4*a)}
 }
 alpha(1);particles=particles.filter(o=>o.life>0)
}
function glyph(x,y,size,col,t){
 ctx.save();ctx.translate(x,y);ctx.rotate(t);halo(0,0,size*1.8,col+'c3');
 for(let i=0;i<3;i++){diamond(0,0,size*(1-.18*i),i===2?white:null,i===0?white:col);ctx.rotate(.48)}
 circle(0,0,size*.82,null,white,2);ctx.restore()
}
function poseOf(p,i){
 if(mode==='ko'||mode==='result'){
  if(i===duel.winner)return elapsed<.39?28:29;
  if(duel.winner===2)return 28;
  return elapsed<.12?24:elapsed<.33?25:26
 }
 if(mode==='dialog')return 28;
 if(p.stun&&p.fall)return p.y>12?25:p.stun>4?26:27;
 if(p.roll)return p.roll>19?30:p.roll>5?6:5;
 if(p.attack&&p.key==='airD'&&p.t>=p.attack.start)return 31;
 if(p.walk&&!p.attack&&!p.stun&&!p.guard&&!p.y){
  const run=p.run||p.prev.run,seq=run?20:16;
  return seq+Math.floor(duel.tick/(run?4:6))%4
 }
 if(!p.attack&&!p.stun&&!p.guard&&!p.y&&!p.duck&&!p.block)return 0;
 return p.pose
}
function fighter(p,i){
 const id=p.id,n=poseOf(p,i),a='a'+(id+(n>15?2:0)),[sx,sy,w,h]=rects[a][n%16];
 const hue=roster[id].color,fx=i===0&&profile.equipped>=0?auras[profile.equipped][1]:hue;
 let m=p.attack,y=585-p.y,xx=p.x;
 if(n===25&&mode==='ko')y-=Math.sin((elapsed-.12)/.21*Math.PI)*48;
 if(n===26||n===25)xx=clamp(xx,153,1127);
 let anchor=({9:.4,10:.43,12:.4,13:.26,14:.28,15:.36,31:.36})[n]||.5;
 ctx.save();ctx.translate(p.x,586);
 ctx.scale(1,.17);circle(0,0,Math.max(38,106-p.y*.22),'#05061194');if(p.power>=100||i===0&&profile.equipped>=0)circle(0,0,112,null,fx,5);
 ctx.restore();
 if(i===0&&profile.equipped>=0){
  halo(xx,y-140,201,fx+'52');
  for(let j=0;j<11;j++)diamond(xx+Math.sin(j*47+now*2)*98,y-((now*50+157*j)%311),4,fx)
 }
 ctx.save();ctx.translate(xx,y);ctx.scale(p.facing,1);
 if(p.roll&&n===6){ctx.translate(0,-115);ctx.rotate((19-p.roll)*TAU/14);ctx.translate(0,111)}
 let bob=n===0?3+3*Math.sin(now*5+i):0;
 function draw(off){ctx.drawImage(img[a],sx,sy,w,h,-w*anchor+off,-h+bob,w,h)}
 if(p.ghost||p.roll||p.run&&p.walk||m&&m.level>2&&p.t<m.start+5){
  alpha(.18);draw(-67);alpha(.33);draw(-31);alpha(1)
 }
 if(id===selection[1-i]&&i===1)ctx.filter='hue-rotate(156deg)';
 draw(0);ctx.filter='none';
 if(m&&p.t>=m.start-3&&p.t<m.start+m.active+4){
  const t=(p.t-m.start+3)/(m.active+7),high=m.pose===11,kick=m.pose===13;
  let ry=high?-263:m.low?-42:kick?-189:-211;
  if(m.level>=3&&!m.shot){halo(m.level===4?170:113,ry,134,hue+'c8');glyph(m.level===4?162:106,ry,m.level===4?92:51,hue,now*4)}
  if(!m.shot){
   ctx.translate(high?46:15,ry+52);ctx.scale(1,high?1.3:.65);
   for(let k=0;k<3;k++)circle(0,0,(m.low?168:126)+k*6,null,k?roster[id].light:hue,9-k*3,-2+t*1.65,-.78+t*1.65)
  }
 }
 ctx.restore()
}
function hud(){
 box(0,0,W,141,grad(0,0,0,141,'#050818ef','#070c1e00'));
 duel.p.forEach((p,i)=>{
  let r=roster[p.id],a=i?'right':'left',x=i?1156:124;
  avatar(p.id,i?1173:26,24,81);
  ctx.save();ctx.translate(i?1160:120,0);ctx.scale(i?-1:1,1);
  slash(-5,49,458,30,'#10152d',white,7);box(4,54,438*p.trail/1000,20,'#ef492d');
  box(4,54,438*p.hp/1000,20,grad(0,54,0,74,'#fffdd8','#ffcf62','#fc9b2f'));
  box(4,82,315*p.guardGauge/100,4,'#aee8ff');
  for(let j=0;j<2;j++)diamond(421-25*j,31,9,duel.score[i]>j?gold:'#12182a',gold);
  for(let j=0;j<3;j++){slash(j*93,97,92,13,'#0e1835',soft,4);box(j*93+4,99,82*clamp(p.power/100-j,0,1),9,p.power>=100*(j+1)?r.light:r.color)}
  ctx.restore();
  title(r.name.toUpperCase(),x,28,31,white,a);label(i?opponent+' · CPU':'TÚ',x+(i?-87:87),30,17,pale,a);
  let hit=hits[i];if(hit&&hit[1]>now)title(hit[0]+' HITS',i?1198:82,212,51,gold,a)
 });
 diamond(640,57,59,'#0e1426ed',gold);title(String(Math.ceil(duel.clock/60)).padStart(2,'0'),640,51,56,white,'center')
}
function arena(dt){
 ctx.save();if(shake){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake=Math.max(0,shake-dt*47)}
 ctx.drawImage(stage?img.sol:img.nocturne,-9,-5,1298,730);
 box(-9,-5,1298,730,stage?'#1b12322e':'#090b201f');motes(29,stage?'#fff1ab':'#ffa1cc',.9);
 duel.p.forEach(fighter);
 for(let s of duel.shots){
  let d=Math.sign(s.speed);halo(s.x,441,89,'#863afe8b');glyph(s.x,441,s.m.level===4?73:40,'#b15dff',now*6);
  if(s.m.level===4)glyph(s.x-d*60,414,45,'#e475ff',-now*5)
 }
 paintFx(dt);ctx.restore();hud();
 if(cut){
  cut.t-=dt;let r=roster[cut.id];ctx.save();alpha(Math.min(1,cut.t*8));
  slash(-32,141,1349,221,grad(0,141,1030,342,'#120e2a',r.color,'#160d28'),gold,61);
  ctx.beginPath();ctx.rect(0,141,W,221);ctx.clip();
  portrait(cut.id,355-cut.t*95,-58,1190,1);title(r.super.toUpperCase(),1206,253,76,white,'right',585);ctx.restore();
  if(cut.t<=0)cut=null
 }
}
function results(){
 const ok=duel.winner===0,i=duel.winner,id=selection[i];
 bg(stage,.67);portrait(id,337,20+Math.sin(now)*8,785,1);
 box(0,440,W,280,grad(0,440,0,720,'#07071a00','#080e23c9'));
 title(ok?'VICTORIA':'DERROTA',927,156,112,ok?gold:white,'center');
 title(duel.score[0]+'  —  '+duel.score[1],928,278,71,white,'center');
 label('Ganadora   /   '+roster[id].name+'   ·   '+(ok?'Tú':opponent),928,363,24,white,'center');
 label('+'+reward+' monedas',928,422,27,gold,'center');
 button(722,495,412,76,'REVANCHA',()=>go('load'),true);button(723,600,411,63,'VOLVER AL MENÚ',()=>go('lobby'))
}
function battle(dt){
 if(!duel)return;
 if(mode==='result'){results();return}
 if(mode==='fight'){
  stepRemainder+=dt;
  while(stepRemainder>=1/60&&duel.winner===null){
   stepRemainder-=1/60;duel.step(input(true));duel.events.forEach(burst)
  }
  if(duel.winner!==null){cut=null;go('ko')}
 }
 arena(mode==='pause'?0:dt);
 if(mode==='dialog'){
  const side=elapsed<2.2?0:1,r=roster[selection[side]];
  box(0,483,W,237,grad(0,483,0,643,'#05081b00','#05081bea'));
  avatar(selection[side],94,557,106);
  title(r.name.toUpperCase(),227,579,38,r.light);
  let s=side===0?(!selection[0]?r.quote:'¿Puedes seguir el ritmo de mi sombra?'):selection[0]===selection[1]?'Veamos quién domina mejor esta técnica.':selection[1]?r.quote:'Solo necesito acertar una vez.';
  label(s.slice(0,Math.floor(((side?elapsed-2.2:elapsed)+.05)*43)),227,635,25,white,'left',765);
  button(1036,583,183,64,'OMITIR',()=>go('ready'));if(elapsed>4.5)go('ready')
 }else if(mode==='ready'||mode==='ko'){
  const ko=mode==='ko';const word=ko?(duel.winner===2?'EMPATE':duel.clock<=0?'TIEMPO':'K.O.'):elapsed<1?'RONDA '+duel.round:'¡LUCHA!';
  box(0,245,W,192,grad(0,245,1280,245,'#06091a0a','#080921dd','#06091a0a'));
  title(word,640,330,112+24*Math.exp(-elapsed*9),gold,'center');
  if(!ko&&elapsed>1.55)go('fight');
  if(ko&&elapsed>1.9){
   if(duel.score.some(s=>s>=2)){
    reward=duel.winner===0?100:50;profile.coins+=reward;profile.played++;if(duel.winner===0)profile.wins++;save();go('result')
   }else{duel.reset();resetFx();go('ready')}
  }
 }else if(mode==='fight')controls();
 else if(mode==='pause'){
  box(0,0,W,H,'#040617d9');title('PAUSA',640,155,79,gold,'center');
  button(427,257,426,79,'CONTINUAR',pause,true);
  button(427,368,426,76,'TÉCNICAS',()=>{returnMode='pause';go('guide')});
  button(427,478,426,76,'ABANDONAR',()=>go('lobby'))
 }
}
boot();
