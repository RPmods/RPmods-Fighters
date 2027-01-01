'use strict';
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false}),video=document.querySelector('video'),skip=document.getElementById('skip');
const W=1280,H=720, white='#fffaf1',gold='#ffdb90',pale='#cdd7f4',ink='#0a1021',soft='#e1edff66',TAU=2*Math.PI;
let mode='intro',elapsed=0,now=0,last=0,zones=[],loading=true,stage=0,selection=[0,1],duel,stepRemainder=0,heroAge=0,returnMode='lobby',opponent='Akira',prize,notice='',until=0;
let practice=false;
let prizeText='';
let profile={coins:300,wins:0,played:0,difficulty:1,sound:true,hero:0,voice:true,owned:[],equipped:-1};
try{Object.assign(profile,JSON.parse(localStorage.getItem('rp.fighters.1')||'{}'))}catch{}
function save(){try{localStorage.setItem('rp.fighters.1',JSON.stringify(profile))}catch{}}
const arenas=['Santuario de medianoche','Jardín de los cielos'],names=['Akira','Naoki','Sora','Hikari','Rei','Kaede'],difficulty=['Aprendiz','Normal','Experto'];
const auras=[['Brisa polar','#8de4ff'],['Jade','#74ffbc'],['Llama coral','#ff8763'],['Orquídea','#e796ff'],['Eclipse','#a999ff'],['Aurora solar','#ffd972']];
const img={},music=new Audio('dusk.ogg');music.loop=true;
let ac,noise,speaker,called=false;
const calls={};
function stopVoice(){
 if(speaker){speaker.pause();speaker=null}
 music.volume=mode==='fight'?.48:.27
}
function announce(name){
 stopVoice();
 if(!profile.sound||!profile.voice||document.hidden)return;
 const voice=calls[name]||(calls[name]=new Audio('voice/'+name+'.ogg'));
 speaker=voice;voice.currentTime=0;music.volume=.12;
 voice.onended=()=>{if(speaker===voice)stopVoice()};
 voice.play().catch(()=>{if(speaker===voice)stopVoice()})
}
function unlock(){
 if(!ac&&window.AudioContext){ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);
 let ar=noise.getChannelData(0);for(let n=0;n<ar.length;n++)ar[n]=2*Math.random()-1}
 if(ac&&ac.state==='suspended')ac.resume();syncAudio()
}
function syncAudio(){
 if(profile.sound&&mode!=='intro'&&!document.hidden){
  music.volume=speaker?.12:mode==='fight'?.48:.27;if(music.paused)music.play().catch(()=>{})
 }else{music.pause();stopVoice()}
 video.muted=!profile.sound
}
function sound(freq=620,target=900,d=.1,gain=.08,delay=0,hiss=false){
 if(!ac||!profile.sound)return;
 const t=ac.currentTime+delay,g=ac.createGain(),src=hiss?ac.createBufferSource():ac.createOscillator();
 if(hiss){
  src.buffer=noise;const filter=ac.createBiquadFilter();filter.frequency.value=freq;filter.frequency.exponentialRampToValueAtTime(target,t+d);src.connect(filter);filter.connect(g)
 }else{
  src.type='sine';src.frequency.setValueAtTime(freq,t);src.frequency.exponentialRampToValueAtTime(target,t+d);src.connect(g)
 }
 g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(gain,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 g.connect(ac.destination);src.start(t);src.stop(t+d+.01)
}
function cue(){sound(190,53,.36,.45);sound(2400,330,.23,.18,0,true)}
function go(scene){
 mode=scene;elapsed=0;zones=[];resetKeys();stepRemainder=0;syncAudio();
 if(scene==='guide')guideId=returnMode==='pause'?selection[0]:profile.hero;
 if(scene==='lobby')practice=false;
 if(scene==='match')opponent=names[Math.floor(Math.random()*names.length)];
 called=false;
 if(scene==='select'){selection=[profile.hero,(profile.hero+1)%roster.length];announce('select')}
 if(scene==='stage')announce('stage');
 if(scene==='ready')announce(duel.round>=3?'final':duel.round===1?'one':'two');
 if(scene==='ko')announce(duel.winner===2?'draw':duel.clock<=0?'time':'ko');
 if(scene==='result')announce(duel.winner?'lose':'win');
 if(['lobby','load','pause','editor'].includes(scene))stopVoice();
 if(scene==='load'){duel=new Fight(...selection,profile.difficulty);resetFx();if(practice)resetTraining();cue()}
 if(scene==='ready'||scene==='fight'||scene==='result')cue()
}
function done(){if(mode!=='intro')return;video.pause();video.hidden=skip.hidden=true;go('lobby')}
video.onended=done;video.onerror=done;skip.onclick=()=>{unlock();done()};
function opening(){
 mode='intro';elapsed=0;video.hidden=skip.hidden=false;video.currentTime=0;syncAudio();video.play().catch(()=>{video.muted=true;video.play().catch(done)})
}
function alpha(v){ctx.globalAlpha=clamp(v,0,1)}
function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function grad(x,y,x2,y2,...colors){let g=ctx.createLinearGradient(x,y,x2,y2);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function line(x,y,xx,yy,col=soft,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()}
function poly(points,bg,border,l=1){
 ctx.beginPath();for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);ctx.closePath();
 if(bg){ctx.fillStyle=bg;ctx.fill()}if(border){ctx.strokeStyle=border;ctx.lineWidth=l;ctx.stroke()}
}
function slash(x,y,w,h,bg,border,cut=14){poly([x+cut,y,x+w,y,x+w-cut,y+h,x,y+h],bg,border)}
function circle(x,y,r,bg,stroke,width=1,start=0,end=TAU){
 ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),start,end);
 if(bg){ctx.fillStyle=bg;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function halo(x,y,r,color){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');box(x-r,y-r,r*2,r*2,g)}
function diamond(x,y,r,col,border){poly([x,y-r,x+r,y,x,y+r,x-r,y],col,border)}
function label(s,x,y,size=21,color=white,align='left',display=false,max=1260){
 ctx.fillStyle=color;ctx.font=size+'px '+(display?'display':'label')+',sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y,max)
}
const title=(s,x,y,size=54,col=white,a='left',max=1240)=>label(s,x,y,size,col,a,true,max);
function area(x,y,w,h,fn){zones.push({x,y,w,h,fn})}
function button(x,y,w,h,text,fn,primary=false){
 if(primary){
  slash(x-5,y-5,w+10,h+10,'#221526aa','#f9e1a9',20);
  slash(x,y,w,h,grad(x,y,x+12,y+h,'#fff7cb','#f7d28c','#d59152'),'#fff3bf',18);
  slash(x+w-28,y,8,h,'#fff5c1',null,18);
  title(text,x+w/2-4,y+h/2-1,h*.56,'#301c20','center',w-38)
 }else{
  slash(x,y,w,h,grad(x,y,x,y+h,'#32405be8','#121a33f0'),'#adbde599');
  title(text,x+w/2,y+h/2,h*.5,white,'center',w-28)
 }
 area(x,y,w,h,fn)
}
function back(fn){button(32,26,87,55,'‹',fn)}
function bg(id=0,opacity=.5){
 const dx=Math.sin(now*.16)*9;
 scenery(id?img.sol:img.nocturne,dx);
 full('rgba(5,9,26,'+opacity+')')
}
function motes(num=42,col='#ffeab2',speed=1){
 for(let i=0;i<num;i++){
  let x=(i*251.7+now*13*speed)%(1340+bleedX*2)-30-bleedX,y=740+bleedY-((i*97+speed*now*(11+i%17))%(780+bleedY*2));
  alpha(.36+.32*Math.cos(i+now*1.2));diamond(x+Math.sin(i+now)*9,y,1+i%4,col)
 }alpha(1)
}
function portrait(id,x,y,h,face=id===1?-1:1){
 ctx.save();ctx.translate(x,y);ctx.scale(face*(id===1?-1:1),1);
 if(id===2)ctx.drawImage(img.fuyu,-h*.375,0,h*.75,h);
 else ctx.drawImage(img.duo,id*768,0,768,1024,-h*.375,0,h*.75,h);
 ctx.restore()
}
function avatar(id,x,y,size){
 ctx.save();box(x,y,size,size,'#191632');ctx.beginPath();ctx.rect(x,y,size,size);ctx.clip();halo(x+size/2,y+size/2,size,roster[id].color);
 if(id===2)ctx.drawImage(img.fuyu,255,64,398,398,x,y,size,size);
 else ctx.drawImage(img.duo,id?906:249,93,368,369,x,y,size,size);
 ctx.restore()
}
function pageHeader(text,cb){
 box(-bleedX,-bleedY,W+2*bleedX,103+bleedY,grad(0,0,0,102,'#070c1bef','#070c1b00'));back(cb);title(text,139,50,40)
}
function wallet(x=1050,y=54){circle(x,y,15,'#e9a548','#ffeabc',2);diamond(x,y,9,'#fff1b2','#b97937');label(profile.coins,x+28,y,23)}
function toast(s){notice=s;until=now+1.7}
function brand(x,y){
 ctx.save();ctx.translate(x,y);
 slash(0,0,122,27,'#f34251',null,9);title('RPmods',62,12,25,white,'center');
 title('FIGHTERS',-6,62,88,white);slash(2,104,243,4,grad(2,104,247,104,'#fff4ca','#ffffff1c'),null,3);ctx.restore()
}
function lobby(){
 let id=profile.hero,r=roster[id];bg(0,.09);
 full(grad(0,0,1190,0,'#040817fc','#07112980','#080d1a08','#080f2259'));
 halo(631,315,530,r.color+'72');
 ctx.save();ctx.translate(616,382);ctx.rotate(now*.042);for(let n=0;n<4;n++){circle(0,0,303,null,'#fff0cc67',1,n*1.57,n*1.57+1.39);diamond(303,0,6,gold);ctx.rotate(Math.PI*.5)}ctx.restore();
 title(r.name.toUpperCase(),1220,298,245,'#f4edff33','right',1160);
 portrait(id,644+11*Math.sin(now*.55),38+9*Math.cos(now*1.35)+Math.max(0,.28-heroAge)*155,841);
 box(-bleedX,450,W+bleedX*2,270+bleedY,grad(0,450,0,720,'#080d1f00','#05071aed'));
 box(-bleedX,-bleedY,W+bleedX*2,105+bleedY,grad(0,0,0,106,'#06091ce0','#08081200'));
 motes(47,'#fff5c3');
 avatar(id,42,27,62);ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.strokeRect(41,26,64,64);
 label('Jugador 01',122,43,22);label(profile.wins+' victorias',122,73,17,gold);
 wallet(968,54);button(1078,27,159,54,profile.sound?'SONIDO   ON':'SONIDO   OFF',()=>{profile.sound=!profile.sound;save();syncAudio()});
 brand(54,141);
 const links=[['INVOCAR','Auras'],['TÉCNICAS','Guía de combate'],['AJUSTES','Dificultad y sonido'],['CONTROLES','Palanca y botones']];
 links.forEach(([s,n],i)=>{
  let x=48,y=281+i*88;box(x,y,283,77,grad(x,y,x+280,y,'#141833f0','#171a338c','#14183300'));
  line(x,y,x+241,y,soft);diamond(x+34,y+38,20,'#13172e',gold);
  if(!i){diamond(x+34,y+38,10,gold);line(x+34,y+15,x+34,y+61,gold,2)}
  if(i===1){for(let sign of [1,-1])line(x+34-sign*9,y+29,x+34+sign*9,y+47,gold,3)}
  if(i===2){circle(x+34,y+38,8,null,gold,3);circle(x+34,y+38,2,gold)}
  if(i===3){circle(x+34,y+33,6,gold);line(x+34,y+36,x+34,y+46,gold,3);line(x+26,y+46,x+42,y+46,gold,3)}
  title(s,x+71,y+23,32);label(n,x+71,y+56,16,pale);
  area(x,y,273,82,()=>{returnMode='lobby';i===3?openEditor():go(['gacha','guide','settings'][i])})
 });
 label('RPmods Games     /     v0.2.0',50,677,16,pale);
 title(r.name.toUpperCase(),637,605,70,white,'center',224);
 label(r.role,640,657,19,gold,'center');
 for(let k of [-1,1])button(598+k*169,594,83,56,k<0?'‹':'›',()=>{profile.hero=(id+k+roster.length)%roster.length;heroAge=0;save()});
 button(963,478,224,57,'PRÁCTICA',()=>{practice=true;opponent='Práctica';go('select')});
 button(902,565,337,95,'JUGAR',()=>go('match'),true)
}
function match(){
 lobby();zones=[];full('#040819da');
 const found=elapsed>2.1;
 for(let i=0;i<3;i++)circle(640,281,106+i*12,null,i?soft:gold,i?1:5,now*(2-i*1.5),now*(2-i*1.5)+4.2);
 diamond(640,281,76,'#141733',gold);title(found?'VS':'0:0'+Math.floor(elapsed),640,278,55,gold,'center');
 title(found?'RIVAL ENCONTRADO':'BUSCANDO RIVAL',640,465,51,white,'center');label(found?opponent+'   /   CPU':'Emparejamiento simulado',640,523,23,pale,'center');
 button(514,590,252,68,'CANCELAR',()=>go('lobby'));
 if(elapsed>3.15)go('select')
}
function select(){
 bg(0,.72);
 selection.forEach((id,i)=>{
  const r=roster[id],x=i?1004:276;
  ctx.save();ctx.beginPath();ctx.rect(i?640:-bleedX,-bleedY,640+bleedX,H+2*bleedY);ctx.clip();
  halo(x,457,537,r.color+'b5');portrait(id,x+(i?1:-1)*160*Math.exp(-elapsed*10),64+Math.sin(now*1.8+i)*9,792,i?-1:1);
  box(i?640:-bleedX,403,640+bleedX,317+bleedY,grad(0,403,0,720,'#05091700','#05091dfa'));ctx.restore();
  title(r.name.toUpperCase(),x,522,76,white,'center');label(r.role,x,573,20,gold,'center');
  const labelX=i?1218:62;title(i?'P2  /  '+opponent+' · CPU':'P1  /  TÚ',labelX,130,31,white,i?'right':'left');
  roster.forEach((v,k)=>{
   let xx=x-43-(roster.length-1)*53.5+k*107,yy=605;box(xx-4,yy-4,94,94,id===k?gold:soft);
   avatar(k,xx,yy,86);if(id!==k)box(xx,yy,86,86,'#050a2257');
   area(xx-7,yy-7,100,100,()=>{selection[i]=k;elapsed=.23;sound(385,855)})
  })
 });
 box(528,0,224,H,grad(528,0,752,0,'#10142600','#080c2090','#10142600'));
 pageHeader(practice?'PRÁCTICA':'SELECCIÓN',()=>go('lobby'));label('Elige a ambas peleadoras',1226,50,19,pale,'right');
 diamond(640,326,71,'#141326c9',gold);title('VS',640,316,87,gold,'center');
 button(497,613,286,71,'CONFIRMAR',()=>go('stage'),true)
}
function chooseStage(){
 bg(stage,.17);full(grad(0,220,0,720,'#08091c00','#080b20ed'));pageHeader('ESCENARIO',()=>{mode='select';elapsed=1});
 arenas.forEach((s,i)=>{
  const x=66+i*335;box(x-4,465,309,177,i===stage?gold:soft);ctx.drawImage(i?img.sol:img.nocturne,x,469,301,169);
  if(i!==stage)box(x,469,301,169,'#07081c55');label(s,x+150,669,20,i===stage?gold:white,'center');area(x,456,306,250,()=>stage=i)
 });
 title(arenas[stage].toUpperCase(),67,394,59);button(842,550,363,87,'COMBATIR',()=>go('load'),true)
}
const tips=[
 'Wizz   /   Acércate con S y usa R para interceptar un salto.',
 'Gizz   /   Lanza un prisma con S. Usa R de cerca para cruzar al otro lado.',
 'Ladyfuyu   /   Pulsa S durante un salto para caer en picada con el abanico.'
];
function loadingScene(){
 const t=clamp(elapsed/(practice?1.4:2.45),0,1);
 bg(stage,.68);
 const w=Math.max(W+2*bleedX,(H+bleedY*2)*16/9)*(1.04-.04*t),h=w*9/16;
 ctx.drawImage(img.splash,640-w/2,-bleedY-10,w,h);
 full(grad(0,0,0,H,'#07081845','#06091900','#05071900','#08081ddc','#050819'));
 motes(54,'#ffc4fa',2);
 selection.forEach((id,i)=>{
  const r=roster[id],x=i?1218:62,a=i?'right':'left';
  title(r.name.toUpperCase(),x,505,66,white,a);
  label(i?opponent+'   /   CPU':'P1   /   TÚ',x,559,20,r.light,a)
 });
 title(practice?'PRÁCTICA':'VS',640,506,practice?49:72,gold,'center');label(arenas[stage],640,562,23,white,'center');
 box(61,609,1158,4,soft);box(61,609,1158*t,4,gold);diamond(61+1158*t,611,7,gold);
 label(tips[selection[0]],640,660,22,white,'center');
 if(t>=1)go(practice?'fight':'dialog')
}
let guideId=0;
function guide(){
 bg(0,.87);pageHeader('TÉCNICAS',()=>go(returnMode));
 const info=[
 ['A / B','Puño y patada rápidos. C y D son fuertes.'],
 ['Guardia','Atrás para cubrirte. Abajo y atrás contra bajos.'],
 ['Movilidad','Arriba para saltar. Adelante dos veces para correr.'],
 ['A+B','Esquiva. Desde guardia consume una barra.'],
 ['C+D','Golpe de derribo en el suelo o en el aire.'],
 ['Agarre','Adelante + C a corta distancia. Abajo + D barre.'],
 ['Combo','Encadena A, B, C y S al conectar cada golpe.'],
 ['S / R','Abajo y adelante o atrás + ataque. También A+C o B+D.'],
 ['U / A+D','Súper. Cuesta una barra. También dos veces abajo y adelante + ataque.'],
 ['B+C','MAX por una barra. Potencia ataques durante 8 s.']
 ];
 info.forEach(([l,s],i)=>{let y=132+i*56;line(51,y+27,682,y+27,soft);title(l,57,y,27,gold);label(s,181,y,19,white,'left',495)});
 const r=roster[guideId];
 slash(704,114,534,565,'#0f142dee',r.color,18);
 roster.forEach((v,i)=>{
  const x=765+i*156;
  box(x-3,139,98,98,i===guideId?gold:soft);avatar(i,x,142,92);
  area(x-15,130,128,120,()=>guideId=i)
 });
 title(r.name,750,282,48,r.light);
 const desc=[['Avance','Antiaéreo','Explosión'],['Proyectil','Cruce rápido','Prisma'],['Proyectil','Antiaéreo','Embestida']][guideId];
 [r.skill,r.rise,r.super].forEach((s,k)=>label(['S    ','R    ','U    '][k]+s+'   /   '+desc[k],750,344+k*44,21,white,'left',449));
 line(748,464,1189,464,soft);
 title(guideId===2?'MAX 2   /   LLUVIA DE GLICINAS':'CONSEJO',750,504,30,gold);
 const notes=guideId===2?['S en salto para atacar en picada.','Con 25 % de vida o menos, MAX y otra barra,','pulsa D, B, C, C, arriba o toca MAX 2.']:guideId===1?['Cruza con R cuando el rival te acorrale.','El prisma de S corta su avance.','En MAX, presiona con R y cancela en S.']:['Usa abajo + C contra un salto.','S avanza incluso si el golpe falla.','En MAX, encadena S con R al impactar.'];
 notes.forEach((s,i)=>label(s,750,550+38*i,19,pale,'left',450))
}
function settings(){
 bg(0,.77);pageHeader('AJUSTES',()=>go('lobby'));title('DIFICULTAD DEL RIVAL',640,167,41,white,'center');
 difficulty.forEach((s,i)=>button(193+310*i,219,274,72,s.toUpperCase(),()=>{profile.difficulty=i;save()},profile.difficulty===i));
 button(184,349,440,74,profile.sound?'SONIDO ACTIVADO':'SONIDO DESACTIVADO',()=>{profile.sound=!profile.sound;save();syncAudio()});
 button(648,349,440,74,profile.voice?'NARRADORA   /   ON':'NARRADORA   /   OFF',()=>{profile.voice=!profile.voice;save();if(profile.voice)announce('fight');else stopVoice()});
 button(184,457,440,74,'REPETIR INTRO',opening);button(648,457,440,74,'CONTROLES',openEditor,true);
 label('El progreso y los controles se guardan en este dispositivo.',640,631,21,pale,'center')
}
function pull(){
 if(mode!=='gacha')return;
 if(profile.coins<100){toast('Completa un duelo para ganar monedas');return}
 profile.coins-=100;let n=Math.random();prize=n<.05?5:n<.3?3+Math.floor(Math.random()*2):Math.floor(Math.random()*3);
 const dup=profile.owned.includes(prize);
 if(!dup)profile.owned.push(prize);else profile.coins+=35;
 profile.equipped=prize;save();go('reveal');prizeText=dup?'Repetida · recuperas 35 monedas':'Nueva aura equipada';until=0;
 cue();sound(139,1550,1.4,.18);sound(1230,710,.8,.13,1.32)
}
function emblem(i,x,y,size){
 ctx.drawImage(img.relics,i%3*384,Math.floor(i/3)*384,384,384,x-size/2,y-size/2,size,size)
}
function orbit(x,y,r,c,n,time){
 ctx.save();ctx.translate(x,y);ctx.rotate(time);
 circle(0,0,r,null,c+'94',2);circle(0,0,r-8,null,c+'55',1);
 for(let k=0;k<n;k++){
  ctx.rotate(TAU/n);diamond(0,r,7,c,white);
  circle(0,0,r+12,null,c,2,.06,TAU/n-.12);
  poly([-4,r-15,0,r-35,4,r-15],c)
 }
 ctx.restore()
}
function gacha(){
 bg(0,.58);
 const eq=profile.equipped,accent=eq<0?gold:auras[eq][1];
 halo(931,363,452,accent+'70');orbit(938,349,293,accent,8,now*.13);
 portrait(profile.hero,937,55+Math.sin(now*1.7)*9,794,-1);motes(70,'#ffcfe8');
 box(-bleedX,-bleedY,830+bleedX,H+bleedY*2,grad(0,0,830,0,'#070c21fa','#070c21fc','#060c22de','#05092000'));
 pageHeader('INVOCACIÓN',()=>go('lobby'));wallet(1080);
 title('AURAS DEL OCASO',62,137,57,gold);label('Rara 70 %      Épica 25 %      Legendaria 5 %',63,194,20,pale);
 auras.forEach(([n,c],i)=>{
  const x=62+i%3*184,y=230+Math.floor(i/3)*147,own=profile.owned.includes(i);
  slash(x,y,170,135,grad(0,y,0,y+135,eq===i?c+'ab':'#121931ef','#10132f'),eq===i?gold:c,9);
  halo(x+85,y+56,80,c+'73');emblem(i,x+85,y+51,91);
  if(own)diamond(x+144,y+18,8,eq===i?gold:white,c);
  label(n,x+85,y+114,19,white,'center');
  area(x,y,170,135,()=>{if(own){profile.equipped=i===eq?-1:i;save()}else toast('Aún no has obtenido '+n)})
 });
 label('Repetida +35 monedas   ·   Toca un aura para equiparla',61,542,18,pale);
 button(62,581,446,80,'INVOCAR    /    100',pull,true);
 if(eq>=0){slash(709,585,484,87,'#0d1027e0',accent);emblem(eq,780,628,76);title(auras[eq][0],840,626,37,accent)}
}
function reveal(){
 const c=auras[prize][1],tier=prize===5?2:prize>=3?1:0,impact=1.18+.27*tier;
 const t=elapsed-impact,p=clamp(elapsed/impact,0,1),r=265-188*p*p;
 bg(0,.88);halo(640,330,480,c+'99');
 if(t<0){
  for(let i=0;i<=tier;i++)orbit(640,338,r+38*i,c,6+2*i,(i%2?-1:1)*(p+p*p*3));
  for(let j=0;j<6;j++){
   const a=j*TAU/6+p*p*6,d=(1-p*p)*273;
   diamond(640+Math.cos(a)*d,338+Math.sin(a)*d,10+13*p,white,c)
  }
  halo(640,338,70+p*p*180,'#ffefd7');
  title('INVOCANDO',640,635,31,white,'center')
 }else{
  if(!called){
   called=true;cue();sound(610,1680,.62,.11);if(tier===2)announce('legend')
  }
  const lift=1-Math.exp(-7*t);
  ctx.save();ctx.translate(640,240);ctx.rotate(now*.13);
  for(let i=0;i<18+tier*8;i++){
   ctx.rotate(TAU/(18+tier*8));poly([0,0,14,96+lift*(i%2?280:710),-11,127],c+'4c')
  }
  ctx.restore();
  if(tier===2)for(const dir of [-1,1]){
   ctx.save();ctx.translate(640,265);ctx.scale(dir,1);
   for(let j=0;j<7;j++){
    const x=150+(440-37*j)*lift,y=-196+58*j;
    poly([80,0,x,y,x-70,y+65,134,106],grad(100,0,x,y,'#cc624620','#ffca6360','#fff7c7c0'),gold)
   }
   ctx.restore()
  }
  if(tier>=1)orbit(640,240,189,c,12,-now*.32);
  orbit(640,240,164,c,8,now*.39);emblem(prize,640,234+6*Math.sin(now*3),284*(1+.48*Math.exp(-10*t)));
  box(-bleedX,356,W+bleedX*2,364+bleedY,grad(0,356,0,670,'#08081700','#080817ff'));
  title(['RARA','ÉPICA','LEGENDARIA'][tier],640,430,33,c,'center');
  title(auras[prize][0].toUpperCase(),640,490,75,white,'center');label(prizeText,640,552,22,pale,'center');
  if(t>.23)button(460,604,360,72,'CONTINUAR',()=>go('gacha'),true)
 }
 motes(55+tier*29,c,4);
 alpha(Math.max(0,.86-Math.abs(t)*4));full(white);alpha(1)
}
function frame(ts){
 const dt=Math.min(.08,(ts-last)*.001||.016);last=ts;
 if(!document.hidden){
  now+=dt;elapsed+=dt;heroAge+=dt;zones=[];
  if(loading){full(ink);title('RPmods',640,350,82,white,'center')}
  else if(mode==='intro'){if(elapsed>10)done()}
  else{
   let pages={lobby,match,select,stage:chooseStage,load:loadingScene,gacha,reveal,settings,guide,editor};
   if(pages[mode])pages[mode]();else battle(dt);
   if(now<until){slash(353,92,574,52,'#090f21ed',gold);label(notice,640,117,19,gold,'center')}
  }
 }
 requestAnimationFrame(frame)
}
async function boot(){
 requestAnimationFrame(frame);
 const images=['duo','fuyu','splash','relics',...Object.keys(rects),'nocturne','sol'];
 try{
  await Promise.all([...images.map(k=>new Promise((res,rej)=>{let im=img[k]=new Image();im.onload=res;im.onerror=()=>rej(Error(k));im.src=k+'.webp'})),
   document.fonts.load('32px display').catch(()=>{}),document.fonts.load('32px label').catch(()=>{})]);
  loading=false;if(mode==='intro')opening()
 }catch(e){done();document.querySelector('main').textContent='No se pudo abrir el recurso '+e.message}
}
