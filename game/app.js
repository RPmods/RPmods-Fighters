'use strict';
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false}),video=document.querySelector('video'),skip=document.getElementById('skip');
const W=1280,H=720, white='#fffaf1',gold='#ffdb90',pale='#cdd7f4',ink='#0a1021',soft='#e1edff66',TAU=2*Math.PI;
let mode='intro',elapsed=0,now=0,last=0,zones=[],loading=true,stage=0,selection=[0,1],duel,stepRemainder=0,heroAge=0,returnMode='lobby',opponent='Ren',prize,notice='',until=0;
let practice=false;
let prizeText='';
let profile={closet:[],worn:{},claimed:[],pulls:0,coins:300,wins:0,played:0,difficulty:1,sound:true,hero:2,quality:1,voice:true,owned:[],equipped:-1};
try{Object.assign(profile,JSON.parse(localStorage.getItem('rp.fighters.1')||'{}'))}catch{}
function save(){try{localStorage.setItem('rp.fighters.1',JSON.stringify(profile))}catch{}}
const mapArt=i=>[img.frost,img.rift,img.nocturne,img.sol][i];
const outfits=['Guardia de marfil','Jade imperial','Festival del fuego','Manto de escarcha','Almirante nocturna'];
const arenas=['Corona de hielo','Umbral carmesí','Santuario de medianoche','Jardín de los cielos'],names=['Ren','Naoki','Sora','Hikari','Rei','Kaede'],difficulty=['Aprendiz','Normal','Experto'];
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
 if(scene==='select'){selectedAt=[now,now];selection=[profile.hero,(profile.hero+1)%roster.length];announce('select')}
 if(scene==='stage')announce('stage');
 if(scene==='ready')announce(duel.round>=3?'final':duel.round===1?'one':'two');
 if(scene==='ko')announce(duel.winner===2?'draw':duel.clock<=0?'time':'ko');
 if(scene==='result')announce(duel.winner?'lose':'win');
 if(['lobby','load','pause','editor'].includes(scene))stopVoice();
 if(scene==='load'){prepareMatch();duel=new Fight(...selection,profile.difficulty);resetFx();if(practice)resetTraining();cue()}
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
 if(typeof display==='number'){max=display;display=false}
 ctx.fillStyle=color;ctx.font=size+'px '+(display?'display':'label')+',sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
 // Identical, readable motion icons even if a WebView lacks arrow glyphs.
 if(!/[→↘↓↙←↖↑↗]/.test(s)){ctx.fillText(s,x,y,max);return}
 const arrows='→↘↓↙←↖↑↗',parts=String(s).split(/([→↘↓↙←↖↑↗])/).filter(Boolean);
 const widths=parts.map(c=>arrows.includes(c)?size:ctx.measureText(c).width);
 const w=widths.reduce((a,b)=>a+b,0);
 ctx.save();ctx.translate(x,y);ctx.scale(Math.min(1,max/w),1);ctx.translate(align==='right'?-w:align==='center'?-w/2:0,0);
 ctx.textAlign='left';
 parts.forEach((c,i)=>{
  if(arrows.includes(c)){
   ctx.save();ctx.translate(size/2,0);ctx.rotate(arrows.indexOf(c)*Math.PI/4);ctx.scale(size,size);
   poly([-.4,-.076,.08,-.076,.08,-.27,.42,0,.08,.27,.08,.076,-.4,.076],color);ctx.restore()
  }else ctx.fillText(c,0,0);
  ctx.translate(widths[i],0)
 });
 ctx.restore()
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
 scenery(mapArt(id),dx);
 full('rgba(5,9,26,'+opacity+')')
}
function motes(num=42,col='#ffeab2',speed=1){
 for(let i=0;i<num;i++){
  let x=(i*251.7+now*13*speed)%(1340+bleedX*2)-30-bleedX,y=740+bleedY-((i*97+speed*now*(11+i%17))%(780+bleedY*2));
  alpha(.36+.32*Math.cos(i+now*1.2));diamond(x+Math.sin(i+now)*9,y,1+i%4,col)
 }alpha(1)
}
// Each key pose is a separate drawing. Keep the upper body anchored
// while the hands, eyes, ribbons and the weapon change independently.
const crop=[[165,40,302],[154,7,282],[177,8,292],[151,24,316],[156,15,303]];
const portraits=roster.map((_,i)=>'stance'+i);
let selectedAt=[0,0];
function portrait(id,x,y,h,face=1,age=elapsed){
 const sheet=img[portraits[id]],side=sheet.width/2;
 const phase=(age+(.06*id))%4.6;
 let k=phase<.32?0:phase<.50?1:phase<.68?2:phase<2.68?3:phase<2.88?2:phase<3.11?1:0;
 if(mode==='ko'||mode==='fight'||mode==='result')k=3;
 const w=h*.895;
 ctx.save();ctx.translate(x,y);ctx.scale(face,1);
 ctx.drawImage(sheet,(k%2)*side+3,(k>>1)*side+4,side-6,side-11,-w*.5,0,w,w);
 ctx.restore()
}
function avatar(id,x,y,size){
 const [sx,sy,d]=crop[id];
 ctx.save();box(x,y,size,size,'#191632');ctx.beginPath();ctx.rect(x,y,size,size);ctx.clip();halo(x+size/2,y+size/2,size,roster[id].color);
 ctx.drawImage(img[portraits[id]],sx,sy,d,d,x,y,size,size);ctx.restore()
}
function petals(count,fast=false){
 ctx.save();
 for(let i=0;i<count;i++){
  const travel=now*(fast?1.9:1),u=(travel*(.063+.004*(i%7))+.0617*i)%1;
  const x=((i*201+u*350+23*Math.sin(i+4*u))%(W+2*bleedX+100))-bleedX-50;
  const y=u*(H+2*bleedY+60)-bleedY-30;
  ctx.save();ctx.translate(x,y);ctx.rotate(i+u*8);
  ctx.scale(.6+.31*(i%4),.42+Math.abs(Math.cos(i*6+now*2)));
  poly([-7,0,-2,-3,6,-3,4,0,6,2,-1,3],i%2?'#ffc0e6a3':'#fff2fc90');ctx.restore()
 }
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
 let id=profile.hero,r=roster[id];bg([1,2,2,1,0][id],.08);
 full(grad(0,0,1190,0,'#040817fc','#07112980','#080d1a08','#080f2259'));
 halo(631,315,530,r.color+'72');
 ctx.save();ctx.translate(616,382);ctx.rotate(now*.042);for(let n=0;n<4;n++){circle(0,0,303,null,'#fff0cc67',1,n*1.57,n*1.57+1.39);diamond(303,0,6,gold);ctx.rotate(Math.PI*.5)}ctx.restore();
 for(let i=0;i<6;i++){
  const t=now*.21+i*TAU/6;
  diamond(640+Math.cos(t)*336,365+Math.sin(t)*306,6,gold,white)
 }
 line(321,112,321,626,'#ffedce45');
 line(943,119,943,538,'#ffedce45');
 title(r.name.toUpperCase(),971,311,233,'#f4edff26','right',796);
 portrait(id,625+Math.max(0,.28-heroAge)*150,38+4*Math.cos(now*1.65),788,1,heroAge);
 if(id===2)petals(profile.quality?35:12);
 box(-bleedX,450,W+bleedX*2,270+bleedY,grad(0,450,0,720,'#080d1f00','#05071aed'));
 box(-bleedX,-bleedY,W+bleedX*2,105+bleedY,grad(0,0,0,106,'#06091ce0','#08081200'));
 motes(profile.quality?38:14,'#fff5c3');
 avatar(id,42,27,62);ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.strokeRect(41,26,64,64);
 label('Jugador 01',122,43,22);label(profile.wins+' victorias',122,73,17,gold);
 wallet(968,54);button(1078,27,159,54,profile.sound?'SONIDO   ON':'SONIDO   OFF',()=>{profile.sound=!profile.sound;save();syncAudio()});
 brand(54,130);
 title('B  L  O  O  M',56,254,22,r.light);
 const done=tasks().filter(([k])=>profile.claimed.includes(k)).length;
 slash(941,142,305,279,grad(941,142,985,425,'#0b102dbb','#0c1127ef'),'#e9dbff61',18);
 title('COLECCIÓN',980,177,27,gold);
 label('Trajes   '+profile.closet.length+' / 5',982,215,18);
 label('Auras   '+profile.owned.length+' / 6',1110,215,18,pale);
 for(let j=0;j<5;j++)box(978+j*47,240,42,4,j<profile.closet.length?gold:soft);
 const links=[['INVOCAR','Trajes exclusivos y auras'],['TÉCNICAS','Guía de combate'],['AJUSTES','Dificultad y sonido'],['CONTROLES','Palanca y botones']];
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
 label('RPmods Games     /     BLOOM   /   0.4.0',50,677,16,pale);
 title(r.name.toUpperCase(),637,605,70,white,'center',224);
 label(profile.worn[id]?outfits[id]+'  ·  Equipado':r.role,640,657,19,gold,'center');
 if(profile.worn[id])mannequin(id,true,829,518,172);
 for(let k of [-1,1])button(598+k*169,594,83,56,k<0?'‹':'›',()=>{profile.hero=(id+k+roster.length)%roster.length;heroAge=0;save()});
 button(963,270,224,62,'VESTIDOR',()=>{model=id;go('closet')});
 button(963,349,224,62,'MISIONES   '+done+'/4',()=>go('quests'));
 if(tasks().some(([k,n,t,v])=>v>=t&&!profile.claimed.includes(k)))diamond(1170,354,8,gold);
 label('1 vs. 1    /    '+difficulty[profile.difficulty],1079,451,17,pale,'center');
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
 bg(2,.7);
 selection.forEach((id,i)=>{
  const r=roster[id],x=i?1004:276;
  ctx.save();ctx.beginPath();ctx.rect(i?640:-bleedX,-bleedY,640+bleedX,H+2*bleedY);ctx.clip();
  const age=now-selectedAt[i];
  const edge=i?640:0;
  box(edge,0,640,720,grad(edge,0,edge+640,0,i?r.color+'72':'#0c132150',i?'#0c132150':r.color+'72'));
  for(let v=0;v<3;v++)circle(x,368,236+v*48,null,r.light+'68',1,now*.15+v,now*.15+v+4.8);
  halo(x,457,520,r.color+'99');
  portrait(id,x+(i?-24:24)+(i?1:-1)*144*Math.exp(-age*12),52+3*Math.sin(now*1.9+i),767,i?-1:1,age);
  if(id===2)petals(16);
  box(i?640:-bleedX,403,640+bleedX,317+bleedY,grad(0,403,0,720,'#05091700','#05091dfa'));ctx.restore();
  title(r.name.toUpperCase(),x,522,76,white,'center');label(!i&&profile.worn[id]?outfits[id]:r.role,x,573,20,gold,'center');
  const labelX=i?1218:62;title(i?'P2  /  '+opponent+' · CPU':'P1  /  TÚ',labelX,130,31,white,i?'right':'left');
  roster.forEach((v,k)=>{
   let xx=x-214+k*88,yy=608;box(xx-4,yy-4,84,84,id===k?gold:soft);
   avatar(k,xx,yy,76);if(!i&&profile.worn[k])diamond(xx+67,yy+8,8,gold,white);if(id!==k)box(xx,yy,76,76,'#050a2257');
   if(id===k){box(xx-4,yy+78,84,4,gold);diamond(xx+38,yy-8,8,gold,white)}
   area(xx-5,yy-6,86,88,()=>{selection[i]=k;selectedAt[i]=now;sound(385,855)})
  })
 });
 box(528,0,224,H,grad(528,0,752,0,'#10142600','#080c2090','#10142600'));
 pageHeader(practice?'PRÁCTICA':'SELECCIÓN',()=>go('lobby'));label('Elige a ambas peleadoras',1226,50,19,pale,'right');
 line(640,92,640,595,'#fdd79b9c',2);
 ctx.save();ctx.translate(640,326);ctx.rotate(now*.26);diamond(0,0,89,null,'#ffedc19b');ctx.restore();
 diamond(640,326,71,'#141326c9',gold);title('VS',640,316,87,gold,'center');
 button(497,613,286,71,'CONFIRMAR',()=>go('stage'),true)
}
function chooseStage(){
 bg(stage,.17);full(grad(0,220,0,720,'#08091c00','#080b20ed'));pageHeader('ESCENARIO',()=>{mode='select';elapsed=1});
 arenas.forEach((s,i)=>{
  const x=42+i*202;box(x-3,488,193,121,i===stage?gold:soft);
  const im=mapArt(i),sw=Math.min(im.width,im.height*1.63);
  ctx.drawImage(im,(im.width-sw)/2,0,sw,im.height,x,491,187,115);
  if(i!==stage)box(x,491,187,115,'#07081c55');label(s,x+93,635,17,i===stage?gold:white,'center',193);area(x,465,192,211,()=>stage=i)
 });
 title(arenas[stage].toUpperCase(),56,397,59);button(877,536,333,87,'COMBATIR',()=>go('load'),true)
}
const tips=[
 'Wizz   /   Acércate con ↓ → + A y castiga un salto con ↓ ← + A.',
 'Gizz   /   Lanza un prisma con ↓ → + A. Cruza al otro lado con ↓ ← + A.',
 'Ladyfuyu   /   En salto, ↓ ← + C hace una picada fuerte. ↓ → + C lanza un abanico.',
 'Wizz con capa   /   Usa ↓ → + A cerca de tu rival para aparecer a su espalda.',
 'Akira   /   Las agujas de hielo ralentizan a tu rival durante 1,6 segundos.'
];
function loadingScene(){
 const t=clamp(elapsed/(practice?1.4:2.45),0,battleLoaded?1:.94);
 bg(stage,.68);
 selection.forEach((id,i)=>{
  ctx.save();ctx.beginPath();ctx.rect(i?640:-bleedX,-bleedY,640+bleedX,H+2*bleedY);ctx.clip();
  halo(i?985:295,262,492,roster[id].color+'ab');
  portrait(id,(i?956:324)+(i?1:-1)*72*(1-t),6,840,i?-1:1);ctx.restore()
 });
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
 if(t>=1&&battleLoaded)go(practice?'fight':'dialog')
}
let guideId=0;
function guide(){
 bg(0,.87);pageHeader('TÉCNICAS',()=>go(returnMode));
 const info=[
 ['A / B','Puño y patada rápidos. C y D son fuertes.'],
 ['Guardia','Atrás para cubrirte. Abajo y atrás contra bajos.'],
 ['Movilidad','Arriba para saltar. → → corre. ← ← salta atrás.'],
 ['A+B','Esquiva. Desde guardia consume una barra.'],
 ['C+D','Golpe de derribo en el suelo o en el aire.'],
 ['Agarre','Adelante + C a corta distancia. Abajo + D barre.'],
 ['Combo','A, B, C y ↓ → + A. Enlaza al acertar.'],
 ['B+C','MAX durante 8 segundos. Cuesta una barra.'],
 ['DM','Desesperación. Cuesta una barra de energía.'],
 ['MAX DM','Activa MAX y usa otra barra con A+C para más golpes.']
 ];
 info.forEach(([l,s],i)=>{let y=132+i*56;line(51,y+27,682,y+27,soft);title(l,57,y,27,gold);label(s,181,y,19,white,'left',495)});
 const r=roster[guideId];
 slash(704,114,534,565,'#0f142dee',r.color,18);
 roster.forEach((v,i)=>{
  const x=745+i*95;
  box(x-3,133,84,84,i===guideId?gold:soft);avatar(i,x,136,78);
  area(x-5,130,89,96,()=>guideId=i)
 });
 title(r.name,744,251,40,r.light);
 const alt=['↓→ ↓← ↓→','↓← ↓←','↓→ ↓← ↓→','↓← ↓→','↓← ↓← ↓→'][guideId];
 [r.skill,r.rise,'DM · '+r.super,'MAX · '+r.super,'DM · '+secondDM[guideId]].forEach((s,k)=>{
  const y=306+43*k;
  label(['↓→ + A','↓← + A','↓→ ↓→ + A','↓→ ↓→ + A+C',alt+' + A'][k],744,y,20,gold,'left',163);
  label(s,917,y,19,white,'left',282)
 });
 line(744,506,1195,506,soft);
 label('Las flechas se invierten si miras a la izquierda.',744,533,18,pale);
 const notes=guideId===2?['En salto   ↓← C picada   /   ↓→ C abanico','MAX 2 con vida ≤ 25 %, MAX y una barra.','Lluvia de glicinas    D  B  C  C  ↑']:[tips[guideId].split('/')[1].trim(),'Atrás dos veces para abrir distancia.','Practica con energía infinita en el menú.'];
 notes.forEach((s,i)=>label(s,744,569+35*i,18,i===2?gold:pale,'left',457))
}
function settings(){
 bg(0,.77);pageHeader('AJUSTES',()=>go('lobby'));title('DIFICULTAD DEL RIVAL',640,167,41,white,'center');
 difficulty.forEach((s,i)=>button(193+310*i,219,274,72,s.toUpperCase(),()=>{profile.difficulty=i;save()},profile.difficulty===i));
 button(184,349,440,74,profile.sound?'SONIDO ACTIVADO':'SONIDO DESACTIVADO',()=>{profile.sound=!profile.sound;save();syncAudio()});
 button(648,349,440,74,profile.voice?'NARRADORA   /   ON':'NARRADORA   /   OFF',()=>{profile.voice=!profile.voice;save();if(profile.voice)announce('fight');else stopVoice()});
 button(184,457,440,74,'REPETIR INTRO',opening);button(648,457,440,74,'CONTROLES',openEditor,true);
 button(184,564,440,72,profile.quality?'GRÁFICOS   /   ALTA':'GRÁFICOS   /   LIGERA',()=>{
  profile.quality=profile.quality?0:1;save();resizeGame()
 });
 label(profile.quality?'Más resolución y partículas.':'Menos partículas y menor resolución interna.',660,596,20,pale);
 label('El progreso y los controles se guardan en este dispositivo.',640,675,19,pale,'center')
}
let model=0,garment=-1;
function mannequin(id,alt,x,y,height){
 const d=rects['c'+id*3][0][3],w=320*height/d;
 ctx.drawImage(img.fitting,id*320,328-d,320,d,x-w/2,y-height,w,height)
}
function closet(){
 bg([1,2,2,1,0][model],.52);pageHeader('VESTIDOR',()=>go('lobby'));wallet();
 const own=profile.closet.includes(model),worn=profile.worn[model],color=roster[model].light;
 halo(366,378,390,roster[model].color+'ac');orbit(363,363,251,color,8,now*.13);
 mannequin(model,true,360,672,558);motes();
 roster.forEach((r,i)=>{let x=648+i*110;box(x-3,141,99,99,i===model?gold:soft);avatar(i,x,144,93);area(x,138,103,109,()=>model=i)});
 title(roster[model].name.toUpperCase(),646,306,58);
 title(outfits[model],648,373,41,color);
 label(own?worn?'Equipado en combate':'Disponible para equipar':'Vista previa  ·  Consíguelo en Invocar',650,435,22);
 button(651,489,516,79,own?worn?'USAR TRAJE ORIGINAL':'EQUIPAR TRAJE':'IR A INVOCAR',()=>{
  if(!own)return go('gacha');
  profile.worn[model]=!worn;profile.hero=model;save()
 },true);
 label('Los trajes no cambian las estadísticas.',651,623,20,pale)
}
function tasks(){
 return [['play','Completa tu primer duelo',1,profile.played,100],['win','Gana dos duelos',2,profile.wins,200],['pull','Realiza tres invocaciones',3,profile.pulls,100],['veteran','Completa diez duelos',10,profile.played,300]]
}
function quests(){
 bg(1,.65);pageHeader('MISIONES',()=>go('lobby'));wallet();
 tasks().forEach(([k,n,target,v,amount],i)=>{
  const y=137+130*i,done=profile.claimed.includes(k);
  slash(72,y,1134,109,'#0b112ae6',soft);
  title(n,122,y+37,33);box(122,y+75,517,6,soft);box(122,y+75,517*Math.min(1,v/target),6,gold);
  label(Math.min(v,target)+' / '+target,675,y+65,21);label('+'+amount,823,y+54,26,gold);
  button(935,y+26,220,58,done?'COBRADA':v>=target?'COBRAR':'EN CURSO',()=>{
   if(v<target||profile.claimed.includes(k))return;
   profile.claimed.push(k);profile.coins+=amount;save();cue()
  },!done&&v>=target)
 })
}
function pull(){
 if(mode!=='gacha')return;
 if(profile.coins<100){toast('Completa un duelo para ganar monedas');return}
 profile.coins-=100;profile.pulls++;garment=-1;
 const left=roster.map((_,i)=>i).filter(i=>!profile.closet.includes(i));
 if(left.length&&(profile.pulls===1||Math.random()<.25)){
  garment=left.includes(profile.hero)?profile.hero:left[Math.floor(Math.random()*left.length)];
  profile.closet.push(garment);prize=5;prizeText=roster[garment].name+'  ·  Equípalo en el vestidor';
  save();go('reveal');cue();until=0;return
 }
 let n=Math.random();prize=n<.05?5:n<.3?3+Math.floor(Math.random()*2):Math.floor(Math.random()*3);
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
 title('VESTUARIO DEL OCASO',62,137,53,gold);
 label(!profile.pulls?'Primera invocación con traje garantizado':profile.closet.length===5?'Colección de trajes completa   ·   100 % auras':'25 % traje nuevo   ·   75 % aura',63,194,21,pale);
 button(886,481,300,68,'VESTIDOR   '+profile.closet.length+' / 5',()=>{model=profile.hero;go('closet')});
 auras.forEach(([n,c],i)=>{
  const x=62+i%3*184,y=230+Math.floor(i/3)*147,own=profile.owned.includes(i);
  slash(x,y,170,135,grad(0,y,0,y+135,eq===i?c+'ab':'#121931ef','#10132f'),eq===i?gold:c,9);
  halo(x+85,y+56,80,c+'73');emblem(i,x+85,y+51,91);
  if(own)diamond(x+144,y+18,8,eq===i?gold:white,c);
  label(n,x+85,y+114,19,white,'center');
  area(x,y,170,135,()=>{if(own){profile.equipped=i===eq?-1:i;save()}else toast('Aún no has obtenido '+n)})
 });
 label('Auras     70 % rara    /    25 % épica    /    5 % legendaria',61,540,18,pale);
 label('Toca para equipar. Si se repite, recibes 35 monedas.',61,684,17,pale);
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
  orbit(640,240,164,c,8,now*.39);if(garment>=0)mannequin(garment,true,640,402,360);else emblem(prize,640,234+6*Math.sin(now*3),284*(1+.48*Math.exp(-10*t)));
  box(-bleedX,356,W+bleedX*2,364+bleedY,grad(0,356,0,670,'#08081700','#080817ff'));
  title(garment>=0?'TRAJE EXCLUSIVO':['RARA','ÉPICA','LEGENDARIA'][tier],640,430,33,c,'center');
  title((garment>=0?outfits[garment]:auras[prize][0]).toUpperCase(),640,490,75,white,'center');label(prizeText,640,552,22,pale,'center');
  if(t>.23)button(460,604,360,72,'CONTINUAR',()=>go('gacha'),true)
 }
 motes(55+tier*29,c,4);
 alpha(Math.max(0,.86-Math.abs(t)*4));full(white);alpha(1)
}
function frame(ts){
 sampleFight(ts);
 const dt=Math.min(.08,(ts-last)*.001||.016);last=ts;
 if(!document.hidden){
  now+=dt;elapsed+=dt;heroAge+=dt;zones=[];
  if(loading){full(ink);title('RPmods',640,350,82,white,'center')}
  else if(mode==='intro'){if(elapsed>10)done()}
  else{
   let pages={closet,quests,lobby,match,select,stage:chooseStage,load:loadingScene,gacha,reveal,settings,guide,editor};
   if(pages[mode])pages[mode]();else battle(dt);
   if(now<until){slash(353,92,574,52,'#090f21ed',gold);label(notice,640,117,19,gold,'center')}
  }
 }
 requestAnimationFrame(frame)
}
// Only the two selected costumes are decoded. The wardrobe has one compact preview atlas.
let battleLoaded=true;
function loadArt(k){
 if(img[k])return Promise.resolve();
 return new Promise((res,rej)=>{
  const im=new Image();
  im.onload=()=>{img[k]=im;res()};im.onerror=()=>rej(Error(k));im.src=k+'.webp'
 })
}
function prepareMatch(){
 const names=new Set(selection.flatMap((id,i)=>[0,1,2].map(n=>(!i&&profile.worn[id]?'c':'a')+(id*3+n))));
 selection.forEach((id,i)=>{
  if(id===2)for(let j of [1,2])names.add((!i&&profile.worn[id]?'cr':'lv')+j)
 });
 if(typeof Image!=='undefined')for(const k of Object.keys(rects))if(!names.has(k))delete img[k];
 const missing=[...names].filter(k=>!img[k]);
 battleLoaded=!missing.length;
 if(!battleLoaded)Promise.all(missing.map(loadArt)).then(()=>battleLoaded=true).catch(e=>{go('lobby');toast('Error al cargar '+e.message)})
}
async function boot(){
 requestAnimationFrame(frame);
 const images=[...portraits,'frost','rift','relics','fitting','nocturne','sol'];
 try{
  await Promise.all([...images.map(loadArt),
   document.fonts.load('32px display').catch(()=>{}),document.fonts.load('32px label').catch(()=>{})]);
  loading=false;if(mode==='intro')opening()
 }catch(e){done();document.querySelector('main').textContent='No se pudo abrir el recurso '+e.message}
}
