'use strict';
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false}),video=document.querySelector('video'),skip=document.getElementById('skip');
const W=1280,H=720, white='#fffaf1',gold='#ffdb90',pale='#cdd7f4',ink='#0a1021',soft='#e1edff66',TAU=2*Math.PI;
let mode='intro',elapsed=0,now=0,last=0,zones=[],loading=true,stage=0,selection=[0,1],duel,stepRemainder=0,heroAge=0,returnMode='lobby',opponent='Akira',prize,notice='',until=0;
let profile={coins:300,wins:0,played:0,difficulty:1,sound:true,hero:0,owned:[],equipped:-1};
try{Object.assign(profile,JSON.parse(localStorage.getItem('rp.fighters.1')||'{}'))}catch{}
function save(){try{localStorage.setItem('rp.fighters.1',JSON.stringify(profile))}catch{}}
const arenas=['Santuario de medianoche','Jardín de los cielos'],names=['Akira','Naoki','Sora','Hikari','Rei','Kaede'],difficulty=['Aprendiz','Normal','Experto'];
const auras=[['Brisa polar','#8de4ff'],['Jade','#74ffbc'],['Llama coral','#ff8763'],['Orquídea','#e796ff'],['Eclipse','#a999ff'],['Aurora solar','#ffd972']];
const img={},music=new Audio('dusk.ogg');music.loop=true;
let ac,noise;
function unlock(){
 if(!ac&&window.AudioContext){ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);
 let ar=noise.getChannelData(0);for(let n=0;n<ar.length;n++)ar[n]=2*Math.random()-1}
 if(ac&&ac.state==='suspended')ac.resume();syncAudio()
}
function syncAudio(){
 if(profile.sound&&mode!=='intro'&&!document.hidden){
  music.volume=mode==='fight'?.52:.28;if(music.paused)music.play().catch(()=>{})
 }else music.pause();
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
 if(scene==='match')opponent=names[Math.floor(Math.random()*names.length)];
 if(scene==='select')selection=[profile.hero,1-profile.hero];
 if(scene==='load'){duel=new Fight(...selection,profile.difficulty);resetFx();cue()}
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
 ctx.drawImage(id?img.sol:img.nocturne,-12+dx,-9,1304,735);
 box(0,0,W,H,'rgba(5,9,26,'+opacity+')')
}
function motes(num=42,col='#ffeab2',speed=1){
 for(let i=0;i<num;i++){
  let x=(i*251.7+now*13*speed)%1340-30,y=740-((i*97+speed*now*(11+i%17))%780);
  alpha(.36+.32*Math.cos(i+now*1.2));diamond(x+Math.sin(i+now)*9,y,1+i%4,col)
 }alpha(1)
}
function portrait(id,x,y,h,face=id?-1:1){
 ctx.save();ctx.translate(x,y);ctx.scale(face*(id?-1:1),1);ctx.drawImage(img.duo,id*768,0,768,1024,-h*.375,0,h*.75,h);ctx.restore()
}
function avatar(id,x,y,size){
 ctx.save();box(x,y,size,size,'#191632');ctx.beginPath();ctx.rect(x,y,size,size);ctx.clip();halo(x+size/2,y+size/2,size,roster[id].color);
 ctx.drawImage(img.duo,id?906:249,93,368,369,x,y,size,size);ctx.restore()
}
function pageHeader(text,cb){
 box(0,0,W,103,grad(0,0,0,102,'#070c1bef','#070c1b00'));back(cb);title(text,139,50,40)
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
 box(0,0,W,H,grad(0,0,1190,0,'#040817fc','#07112980','#080d1a08','#080f2259'));
 halo(631,315,530,r.color+'72');
 ctx.save();ctx.translate(616,382);ctx.rotate(now*.042);for(let n=0;n<4;n++){circle(0,0,303,null,'#fff0cc67',1,n*1.57,n*1.57+1.39);diamond(303,0,6,gold);ctx.rotate(Math.PI*.5)}ctx.restore();
 title(r.name.toUpperCase(),1220,298,245,'#f4edff33','right');
 portrait(id,644+11*Math.sin(now*.55),38+9*Math.cos(now*1.35)+Math.max(0,.28-heroAge)*155,841);
 box(0,450,W,270,grad(0,450,0,720,'#080d1f00','#05071aed'));
 box(0,0,W,105,grad(0,0,0,106,'#06091ce0','#08081200'));
 motes(47,'#fff5c3');
 avatar(id,42,27,62);ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.strokeRect(41,26,64,64);
 label('Jugador 01',122,43,22);label(profile.wins+' victorias',122,73,17,gold);
 wallet(968,54);button(1078,27,159,54,profile.sound?'SONIDO   ON':'SONIDO   OFF',()=>{profile.sound=!profile.sound;save();syncAudio()});
 brand(54,141);
 const links=[['INVOCAR','Auras'],['TÉCNICAS','Guía de combate'],['AJUSTES','Dificultad y sonido']];
 links.forEach(([s,n],i)=>{
  let x=48,y=306+i*91;box(x,y,283,77,grad(x,y,x+280,y,'#141833f0','#171a338c','#14183300'));
  line(x,y,x+241,y,soft);diamond(x+34,y+38,20,'#13172e',gold);
  if(!i){diamond(x+34,y+38,10,gold);line(x+34,y+15,x+34,y+61,gold,2)}
  if(i===1){for(let sign of [1,-1])line(x+34-sign*9,y+29,x+34+sign*9,y+47,gold,3)}
  if(i===2){circle(x+34,y+38,8,null,gold,3);circle(x+34,y+38,2,gold)}
  title(s,x+71,y+23,32);label(n,x+71,y+56,16,pale);
  area(x,y,273,82,()=>{returnMode='lobby';go(['gacha','guide','settings'][i])})
 });
 label('RPmods Games     /     v0.1.1',50,677,16,pale);
 title(r.name.toUpperCase(),637,605,70,white,'center');
 label(r.role,640,657,19,gold,'center');
 for(let k of [-1,1])button(598+k*169,594,83,56,k<0?'‹':'›',()=>{profile.hero=1-id;heroAge=0;save()});
 label('DUELO   /   1 VS. 1',1072,534,18,white,'center');
 button(902,565,337,95,'JUGAR',()=>go('match'),true)
}
function match(){
 lobby();zones=[];box(0,0,W,H,'#040819da');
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
  ctx.save();ctx.beginPath();ctx.rect(i?640:0,0,640,H);ctx.clip();
  halo(x,457,537,r.color+'b5');portrait(id,x+(i?1:-1)*160*Math.exp(-elapsed*10),64+Math.sin(now*1.8+i)*9,792,i?-1:1);
  box(i?640:0,403,640,317,grad(0,403,0,720,'#05091700','#05091dfa'));ctx.restore();
  title(r.name.toUpperCase(),x,522,76,white,'center');label(r.role,x,573,20,gold,'center');
  const labelX=i?1218:62;title(i?'P2  /  '+opponent+' · CPU':'P1  /  TÚ',labelX,130,31,white,i?'right':'left');
  roster.forEach((v,k)=>{
   let xx=x-97+k*107,yy=605;box(xx-4,yy-4,94,94,id===k?gold:soft);
   avatar(k,xx,yy,86);if(id!==k)box(xx,yy,86,86,'#050a2257');
   area(xx-7,yy-7,100,100,()=>{selection[i]=k;sound(385,855)})
  })
 });
 box(528,0,224,H,grad(528,0,752,0,'#10142600','#080c2090','#10142600'));
 pageHeader('SELECCIÓN',()=>go('lobby'));label('Elige a ambas peleadoras',1226,50,19,pale,'right');
 diamond(640,326,71,'#141326c9',gold);title('VS',640,316,87,gold,'center');
 button(497,613,286,71,'CONFIRMAR',()=>go('stage'),true)
}
function chooseStage(){
 bg(stage,.17);box(0,0,W,H,grad(0,220,0,720,'#08091c00','#080b20ed'));pageHeader('ESCENARIO',()=>{mode='select';elapsed=1});
 arenas.forEach((s,i)=>{
  const x=66+i*335;box(x-4,465,309,177,i===stage?gold:soft);ctx.drawImage(i?img.sol:img.nocturne,x,469,301,169);
  if(i!==stage)box(x,469,301,169,'#07081c55');label(s,x+150,669,20,i===stage?gold:white,'center');area(x,456,306,250,()=>stage=i)
 });
 title(arenas[stage].toUpperCase(),67,394,59);button(842,550,363,87,'COMBATIR',()=>go('load'),true)
}
function loadingScene(){
 bg(stage,.6);
 selection.forEach((id,i)=>{portrait(id,i?1040:240,50,760,i?-1:1);title(roster[id].name.toUpperCase(),i?1200:80,497,76,white,i?'right':'left')});
 box(0,505,W,215,grad(0,505,0,H,'#05091400','#050914'));title('VS',640,310,123,gold,'center');
 label(arenas[stage],640,577,25,white,'center');box(140,637,1000,5,soft);box(140,637,1000*Math.min(1,elapsed/1.65),5,gold);
 label('Retrocede para cubrirte. Agáchate para bloquear ataques bajos.',640,678,18,pale,'center');
 if(elapsed>1.7)go('dialog')
}
function guide(){
 bg(0,.87);pageHeader('TÉCNICAS',()=>go(returnMode));
 const info=[
 ['A  /  B','Puño y patada rápidos.'],['C  /  D','Puño y patada fuertes.'],['Guardia','Atrás para cubrirte. Abajo y atrás contra bajos.'],
 ['Movilidad','Arriba salta. Dos toques hacia delante para correr.'],
 ['Esquiva','Pulsa EV o A + B para rodar.'],['Agarre','Adelante + C a corta distancia.'],
 ['Combo','Encadena A, B, C y especial al impactar.'],['S  /  R','Abajo, adelante o atrás y un ataque.'],['Súper','Pulsa U con una barra de energía.']
 ];
 info.forEach(([l,s],i)=>{let y=149+i*58;line(50,y+29,703,y+29,soft);title(l,57,y,28,gold);label(s,185,y,19,white,'left',515)});
 roster.forEach((r,i)=>{let y=118+i*273;slash(738,y,493,254,'#111329e8',r.color);avatar(i,771,y+24,78);title(r.name,869,y+58,46,r.light);
  [r.skill,r.rise,r.super].forEach((s,k)=>label(['S    ','R    ','U    '][k]+s+'   /   '+[['Avance','Antiaéreo','Explosión'],['Proyectil','Cruce rápido','Prisma doble']][i][k],773,y+132+k*43,19,white,'left',418))
 })
}
function settings(){
 bg(0,.77);pageHeader('AJUSTES',()=>go('lobby'));title('DIFICULTAD DEL RIVAL',640,187,41,white,'center');
 difficulty.forEach((s,i)=>button(193+310*i,245,274,72,s.toUpperCase(),()=>{profile.difficulty=i;save()},profile.difficulty===i));
 button(399,393,482,73,profile.sound?'SONIDO ACTIVADO':'SONIDO DESACTIVADO',()=>{profile.sound=!profile.sound;save();syncAudio()});
 button(399,505,482,73,'REPETIR INTRO',opening);label('El progreso se guarda en este dispositivo.',640,649,19,pale,'center')
}
function pull(){
 if(profile.coins<100){toast('Completa un duelo para ganar monedas');return}
 profile.coins-=100;let n=Math.random();prize=n<.05?5:n<.3?3+Math.floor(Math.random()*2):Math.floor(Math.random()*3);
 const dup=profile.owned.includes(prize);
 if(!dup)profile.owned.push(prize);else profile.coins+=35;
 profile.equipped=prize;save();go('reveal');notice=dup?'Repetida · recuperas 35 monedas':'Nueva aura equipada';until=0;
 cue();sound(139,1550,1.4,.18);sound(1230,710,.8,.13,1.32)
}
function gacha(){
 bg(0,.63);halo(837,332,411,'#804eff88');motes(70,'#ffcfe8');
 const eq=profile.equipped,accent=eq<0?gold:auras[eq][1];
 halo(900,384,351,accent+'70');portrait(profile.hero,914,44+Math.sin(now*1.7)*9,750,-1);
 box(0,0,694,H,grad(0,0,694,0,'#070c21f8','#060c22d9','#05092000'));
 pageHeader('INVOCACIÓN',()=>go('lobby'));wallet(1080);
 title('AURAS DEL OCASO',62,163,65,gold);label('Efectos cosméticos para tu peleadora',63,226,22);
 label('Rara 70 %     Épica 25 %     Legendaria 5 %',63,275,19,pale);
 auras.forEach(([n,c],i)=>{
  let x=60+i%3*179,y=332+Math.floor(i/3)*75,own=profile.owned.includes(i);
  slash(x,y,169,61,eq===i?c:'#121931d9',c);label(own?n:'?',x+84,y+30,19,eq===i?ink:c,'center');
  area(x,y,169,61,()=>{if(own){profile.equipped=i===eq?-1:i;save()}else toast('Aún no has obtenido '+n)})
 });
 label('Repetida +35 monedas   ·   Toca un aura para equiparla',60,512,17,pale);
 button(62,578,430,80,'INVOCAR    /    100',pull,true);
 if(eq>=0){slash(761,603,399,65,'#0d1027ca',accent);title(auras[eq][0],960,633,37,accent,'center')}
}
function reveal(){
 const c=auras[prize][1],v=Math.min(elapsed/1.4,1);bg(0,.91);halo(640,330,480,c+'aa');
 ctx.save();ctx.translate(640,344);ctx.rotate(v*v*6+now*.22);
 for(let i=0;i<24;i++){ctx.rotate(TAU/24);poly([0,0,10,112+v*(i%2?370:660),-11,137],c+'6c')}
 for(let i=0;i<4;i++){ctx.rotate(.42);diamond(0,0,100+i*56+Math.sin(now*3)*7,null,c)}
 ctx.restore();motes(140,c,6);
 if(v===1){portrait(profile.hero,640,39,705);box(0,302,W,418,grad(0,302,0,660,'#08081700','#080817fa'));
 title(['RARA','ÉPICA','LEGENDARIA'][prize===5?2:prize>=3?1:0],640,416,33,c,'center');title(auras[prize][0].toUpperCase(),640,486,76,white,'center');label(notice,640,552,22,pale,'center');button(460,604,360,72,'CONTINUAR',()=>go('gacha'),true)}
 alpha(Math.max(0,1-Math.abs(elapsed-1.4)*5));box(0,0,W,H,white);alpha(1)
}
function frame(ts){
 const dt=Math.min(.08,(ts-last)*.001||.016);last=ts;
 if(!document.hidden){
  now+=dt;elapsed+=dt;heroAge+=dt;zones=[];
  if(loading){box(0,0,W,H,ink);title('RPmods',640,350,82,white,'center')}
  else if(mode==='intro'){if(elapsed>10)done()}
  else{
   let pages={lobby,match,select,stage:chooseStage,load:loadingScene,gacha,reveal,settings,guide};
   if(pages[mode])pages[mode]();else battle(dt);
   if(now<until){slash(353,92,574,52,'#090f21ed',gold);label(notice,640,117,19,gold,'center')}
  }
 }
 requestAnimationFrame(frame)
}
async function boot(){
 requestAnimationFrame(frame);
 const images=['duo','a0','a1','a2','a3','nocturne','sol'];
 try{
  await Promise.all([...images.map(k=>new Promise((res,rej)=>{let im=img[k]=new Image();im.onload=res;im.onerror=()=>rej(Error(k));im.src=k+'.webp'})),
   document.fonts.load('32px display').catch(()=>{}),document.fonts.load('32px label').catch(()=>{})]);
  loading=false;if(mode==='intro')opening()
 }catch(e){done();document.querySelector('main').textContent='No se pudo abrir el recurso '+e.message}
}
