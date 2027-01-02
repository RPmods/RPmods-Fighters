const {test}=require('node:test'),assert=require('node:assert/strict'),{Fight,moves,WORLD,SPAN,motion}=require('../game/engine.js'),fs=require('node:fs');
function close(id=0,dx=133){let f=new Fight(id,1-id);f.p[0].x=444;f.p[1].x=444+dx;return f}
function advance(f,n,a={},b={}){for(let i=0;i<n;i++)f.step(a,b)}
test('recursos instalables',()=>{
 for(let name of ['index.html','intro.mp4','stance2.webp','nocturne.webp','sol.webp','dusk.ogg','a0.webp','a1.webp','a2.webp','a3.webp','title.ttf','label.ttf','engine.js','rects.js','app.js','battle.js']){
  assert.ok(fs.statSync('game/'+name).size>100)
 }
});
test('un toque solo da un golpe, con alcance limitado',()=>{
 const f=close();advance(f,60,{A:true});assert.equal(f.p[1].hp,957);
 const g=close(0,320);advance(g,60,{D:true});assert.equal(g.p[1].hp,1000)
});
test('guardia alta, guardia baja, barrido y agarre',()=>{
 for(const [dist,a,b,damage] of [[116,{D:true},{x:1},0],[156,{down:true,D:true},{x:1,down:true},0],[156,{down:true,D:true},{x:1},94],[97,{x:1,C:true},{x:1},126]]){
  const f=close(0,dist);advance(f,21,a,b);assert.equal(f.p[1].hp,1000-damage)
 }
});
test('cancelaciones y escala de daño',()=>{
 let f=close(0,118);
 for(let k of ['A','B','C','S']){
  const prev=f.p[1].hp;f.step({[k]:true},{});let n=36;while(n--&&f.p[1].hp===prev)f.step({},{});
  assert.ok(f.p[1].hp<prev,k)
 }
 assert.equal(f.p[0].combo,4);assert.ok(f.p[1].hp>1000-43-55-101-138)
});
test('especial por cuarto de círculo mirando en ambas direcciones',()=>{
 let f=close();for(let a of [{down:true},{x:1,down:true},{x:1,A:true}])f.step(a,{...a,x:-(a.x||0)});
 assert.equal(f.p[0].key,'wS');assert.equal(f.p[1].key,'gS')
});
test('Wizz avanza y lanza. Gizz dispara a distancia o cruza',()=>{
 let f=close(0,244);advance(f,25,{S:true});assert.equal(f.p[1].hp,862);
 f=close();advance(f,9,{R:true});assert.ok(f.p[1].vy>0);
 f=close(1,470);advance(f,60,{S:true});assert.equal(f.p[1].hp,896);
 f=close(1,126);advance(f,19,{R:true});assert.ok(f.p[0].x>f.p[1].x);assert.equal(f.p[1].hp,894)
});
test('súper requiere y consume una barra, nunca energía negativa',()=>{
 let f=close();advance(f,10,{U:true});assert.equal(f.p[0].attack,null);
 f=close();f.p[0].power=100;advance(f,90,{U:true});assert.equal(f.p[0].power,0);assert.equal(f.p[1].hp,693);assert.equal(f.p[0].combo,3)
});
test('esquiva invulnerable al inicio y salto con desplazamiento',()=>{
 let f=close();advance(f,10,{roll:true},{A:true});assert.equal(f.p[0].hp,1000);
 f=close(0,455);advance(f,12,{up:true,x:1});assert.ok(f.p[0].y>120);advance(f,70);assert.equal(f.p[0].y,0)
});
test('tiempo, KO, empate, energía entre rondas y puntuación única',()=>{
 const f=close();f.clock=1;f.step({},{});assert.equal(f.winner,2);f.reset();
 f.p[1].x=f.p[0].x+130;f.p[1].hp=1;advance(f,23,{A:true});assert.equal(f.winner,0);assert.equal(f.score[0],1);f.reset();
 assert.equal(f.p[1].hp,1000);assert.ok(f.p[0].power>0);f.clock=1;f.p[0].hp=896;f.step({},{});assert.equal(f.winner,1)
});
test('CPU en las tres dificultades y 60 duelos reproducibles',()=>{
 let seed=123,r=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<60;i++){
  let f=new Fight(i%5,Math.floor(i/5)%5,Math.floor(i/20)%3,r);
  for(let k=0;k<5100&&f.winner===null;k++){
   f.step({x:k%40<35?f.p[0].facing:0,...(k%17===0?{[['S','D','A','R','U','C'][Math.floor(r()*6)]]:true}:{})});
   for(let p of f.p)assert.ok(p.hp>=0&&p.hp<=1000&&p.x>=81&&p.x<=WORLD-81&&p.power>=0&&p.power<=300&&p.y>=0)
  }
  assert.notEqual(f.winner,null);assert.ok(f.p.some(p=>p.hp<1000))
 }
});
test('Ladyfuyu dispara, asciende y se lanza en picada desde el aire',()=>{
 const f=new Fight(2,0);
 advance(f,59,{S:true});assert.equal(f.p[1].hp,902);
 const g=new Fight(2,1);g.p[1].x=g.p[0].x+125;
 advance(g,10,{R:true});assert.equal(g.p[1].hp,866);assert.ok(g.p[1].vy>0);
 const h=new Fight(2,0);h.p[1].x=h.p[0].x+210;
 advance(h,9,{up:true});advance(h,7,{S:true});
 assert.equal(h.p[0].key,'airFan');assert.ok(h.p[0].vy<0);
 advance(h,34);assert.equal(h.p[1].hp,884);assert.equal(h.p[0].y,0)
});
test('combinaciones sin botones de poderes y tolerancia a toques en fotogramas adyacentes',()=>{
 for(const [pair,key] of Object.entries({AB:'roll',BC:'max',CD:'blow'})){
  for(let delay=0;delay<=2;delay++){
   const f=close(),p=f.p[0];p.power=200;
   advance(f,delay,{[pair[0]]:true});f.step({[pair[0]]:true,[pair[1]]:true},{});
   if(pair==='AB'||pair==='BC')assert.ok(p[key],pair);
   else assert.equal(p.key,key,pair)
  }
 }
});
test('MAX dura 480 pasos, consume una barra y no puede activarse dos veces',()=>{
 const f=close(),p=f.p[0];p.power=200;
 f.step({B:true,C:true},{});assert.equal(p.max,480);assert.equal(p.power,100);
 advance(f,10);f.step({B:true,C:true},{});assert.equal(p.power,100);
 advance(f,478);assert.equal(p.max,0)
});
test('MAX 2 solo con Ladyfuyu, vida crítica, MAX y barra. Comando manual y acción de CPU',()=>{
 for(const [id,hp,max,power] of [[1,250,200,100],[2,251,240,100],[2,200,0,100],[2,200,120,99]]){
  let f=new Fight(id,0);Object.assign(f.p[0],{hp,max,power});f.step({H:true},{});
  assert.equal(f.p[0].attack,null)
 }
 for(const manual of [true,false]){
  const f=new Fight(2,1),[p,q]=f.p;
  p.hp=250;p.power=200;q.x=p.x+343;f.step({B:true,C:true},{});advance(f,11);
  const inputs=manual?[{D:true},{},{B:true},{},{C:true},{},{C:true},{},{up:true}]:[{H:true}];
  for(const i of inputs)f.step(i,{block:true});
  assert.equal(p.key,'fH');assert.equal(p.power,0);assert.equal(p.max,0);
  advance(f,85,{}, {block:true});assert.equal(q.hp,592);assert.equal(p.y,0)
 }
});
test('derribo con caída, recuperación e invulnerabilidad mientras está en el suelo',()=>{
 const f=close();advance(f,16,{C:true,D:true});const q=f.p[1];
 assert.ok(q.fall);const life=q.hp,poses=new Set();
 for(let i=0;i<64;i++){f.step({},{});poses.add(q.pose);if(q.fall)f.impact(f.p[0],q,moves.A,false)}
 assert.equal(q.hp,life);assert.equal(q.y,0);assert.equal(q.fall,0);
 for(const n of [25,26,39,27])assert.ok(poses.has(n))
});
test('escape de guardia consume una barra y el contraataque castiga la preparación',()=>{
 const f=close();advance(f,6,{A:true},{block:true});let q=f.p[1];q.power=100;advance(f,8,{}, {A:true,B:true});assert.ok(q.roll);assert.equal(q.power,0);
 const g=close();advance(g,6,{A:true},{D:true});assert.equal(g.p[1].hp,952)
});
test('archivos de voz, 544 cuadros de Duels, 240 de Bloom y retratos',()=>{
 for(const kind of ['hero','idle','walk','strike'])for(let i=0;i<5;i++){
  const file=fs.readFileSync('game/'+kind+i+'.webp');
  assert.equal(file.toString('ascii',8,12),'WEBP');
  assert.ok(file.length>60000)
 }
 const rects=JSON.parse(fs.readFileSync('game/rects.js','utf8').match(/\{[\s\S]*\}/)[0]);
 const sheets=[...Array.from({length:30},(_,i)=>i>=15?'c'+(i-15):'a'+i),'lv1','lv2','cr1','cr2'];
 for(const key of sheets){
  assert.equal(rects[key].length,16);assert.ok(fs.statSync('game/'+key+'.webp').size>100000);
  for(const [x,y,w,h] of rects[key]){
   assert.ok(x>=0&&y>=0&&w>70&&h>70&&x+w<=(key==='c7'?1600:1440)&&y+h<=1360)
  }
 }
 for(const file of ['stance0.webp','stance1.webp','stance2.webp','stance3.webp','stance4.webp','relics.webp','fitting.webp','controls.js','frost.webp','rift.webp'])assert.ok(fs.statSync('game/'+file).size>1000);
 for(const call of 'select stage one two final fight ko time win lose draw max hidden legend'.split(' ')){
  assert.equal(fs.readFileSync('game/voice/'+call+'.ogg').toString('ascii',0,4),'OggS')
 }
});

test('doble atrás, recuperación y límites del escenario panorámico',()=>{
 const f=new Fight(3,4),[p,q]=f.p;
 const start=p.x;
 advance(f,1,{x:-1});advance(f,2);advance(f,8,{x:-1});
 assert.ok(p.hop&&p.y>12&&p.x<start-50);advance(f,16);
 assert.ok(!p.y&&!p.hop);
 advance(f,220,{x:-1},{x:1});assert.equal(q.x-p.x,SPAN);
 advance(f,420,{x:1},{x:1});assert.ok(q.x>WORLD-90);
});
test('gestos rápidos, ráfaga de abanicos y MAX con ambos lados y dos distancias',()=>{
 for(const face of [-1,1])for(const dist of [135,482])for(const kind of ['A','AC','split']){
  const f=new Fight(2,4),[p,q]=f.p;
  p.facing=face;q.facing=-face;q.x=p.x+dist*face;p.power=200;
  if(kind!=='A'){f.step({B:true,C:true},{});advance(f,11)}
  const path=face===1?[2,3,6,3,2,6]:[2,1,4,5,2,4];
  f.step({x:face,path,A:true,C:kind==='AC'},{});
  if(kind==='split')f.step({x:face,A:true,C:true},{});
  advance(f,170);
  assert.equal(p.combo,kind==='A'?5:8);assert.equal(p.max,0);
  assert.equal(p.power,kind==='A'?100:0);assert.equal(q.y,0)
 }
});
test('segunda desesperación por personaje, sin reutilizar el comando',()=>{
 for(const [id,path] of [[0,[2,6,2,4,2,6]],[1,[2,4,2,4]],[2,[2,6,2,4,2,6]],[3,[2,4,2,6]],[4,[2,4,2,4,2,6]]]){
  const f=new Fight(id,0),[p,q]=f.p;p.power=200;q.x=p.x+150;
  f.step({path,A:true},{});assert.equal(p.key,'wgfvi'[id]+'V');
  advance(f,170);assert.ok(q.hp<1000);assert.equal(p.power,100);
  f.step({A:true},{});assert.equal(p.key,'A')
 }
});
test('Akira ralentiza y el efecto caduca. Wizz con capa atraviesa en corto',()=>{
 let f=new Fight(4,0);f.step({path:[2,3,6],A:true},{});advance(f,55);
 assert.ok(f.p[1].chill);advance(f,120);assert.equal(f.p[1].chill,0);
 f=new Fight(3,0);f.p[1].x=f.p[0].x+134;f.step({path:[2,6],A:true},{});advance(f,18);
 assert.ok(f.p[0].x>f.p[1].x&&f.p[1].hp<1000)
});

test('Ladyfuyu en salto · picada fuerte y abanico oblicuo en ambas orientaciones',()=>{
 for(const face of [1,-1])for(const dive of [true,false]){
  const f=new Fight(2,4),[p,q]=f.p;
  q.x=p.x+face*(dive?228:432);advance(f,11,{up:true});
  const x=face*(dive?-1:1);
  f.step({path:[2,x>0?3:1,x>0?6:4],C:true,x},{});
  assert.equal(p.key,dive?'airDive':'airPetal');advance(f,11);
  if(dive)assert.ok(p.vy<0);
  else assert.ok(f.shots[0].dy<0&&f.shots[0].y>150);
  advance(f,68);assert.equal(p.y,0);assert.equal(q.hp,dive?868:924)
 }
});

test('guardia precisa premia el último instante, conserva la guardia y reduce el bloqueo',()=>{
 for(const delay of [0,5,6,8,9]){
  const f=close(0,126);
  advance(f,delay,{S:true},{});
  advance(f,10-delay,{S:true},{x:1});
  const q=f.p[1],precise=delay>=6;
  assert.equal(f.events.at(-1).type,precise?'perfect':'guard');
  assert.equal(q.hp,precise?1000:987);
  assert.equal(q.guard,precise?10:14);
  assert.equal(q.guardGauge,precise?100:73);
  assert.equal(q.power,precise?15:5)
 }
});
test('la guardia precisa también requiere la altura correcta y no evita agarres',()=>{
 const f=close(0,128);
 advance(f,moves.lowD.start-1,{D:true,down:true});
 f.step({D:true,down:true},{x:1});
 assert.equal(f.events.at(-1).type,'strike');
 const g=close(0,96);
 advance(g,moves.grab.start-1,{C:true,x:1});
 g.step({C:true,x:1},{x:1});
 assert.equal(g.events.at(-1).type,'strike')
});
test('un botón mantenido no transforma un golpe posterior en una combinación',()=>{
 const f=close(0,440);
 advance(f,30,{A:true});f.step({A:true,B:true},{});
 assert.equal(f.p[0].key,'B');assert.equal(f.p[0].roll,0);
 const g=close(0,410);advance(g,2,{A:true});g.step({A:true,B:true},{});
 assert.ok(g.p[0].roll);
});
test('un cuarto de círculo admite soltar antes del botón y caduca tras la ventana',()=>{
 for(const delay of [1,9,11,12,17]){
  const f=close();
  f.step({path:[2,3,6,5]},{});
  advance(f,delay-1);f.step({A:true},{});
  assert.equal(f.p[0].key,delay<=11?'wS':'A')
 }
});

test('plancha con diagonal, barrido parcial y C hasta tres pasos antes del giro',()=>{
 for(const side of [-1,1])for(const late of [-1,0,1,2,3,4]){
  const f=new Fight(2,1),[p,q]=f.p;
  q.x=p.x+side*224;advance(f,10,{up:true});
  if(late===-1)f.step({down:true,x:-side,C:true},{});
  else if(!late)f.step({path:[2,side===1?1:3],C:true},{});
  else{
   f.step({down:true,C:true},{});
   advance(f,late-1,{down:true});
   f.step({x:-side},{})
  }
  assert.equal(p.key,late===4?'airC':'airDive');
  if(late<4){advance(f,62);assert.equal(q.hp,868)}
 }
});
test('C solo, C+D y patadas no se convierten en plancha',()=>{
 for(const [z,k] of [[{C:true},'airC'],[{x:-1,down:true,D:true,C:true},'airBlow'],[{x:-1,down:true,D:true},'airD']]){
  const f=new Fight(2,1);advance(f,12,{up:true});f.step(z,{});assert.equal(f.p[0].key,k)
 }
});
test('la plancha distingue altura, rival detrás y distancia horizontal',()=>{
 for(const [dx,y,duck,touch] of [[146,158,false,true],[146,158,true,false],[146,110,true,true],[197,104,false,false],[-160,107,false,false]]){
  const f=new Fight(2,1),[p,q]=f.p;
  Object.assign(p,{y:y+13,vy:-13,key:'airDive',attack:moves.airDive,t:moves.airDive.start-1});
  q.x=p.x+dx;f.step({},{down:duck});
  assert.equal(q.hp,touch?868:1000)
 }
});
test('escape al recibir un agarre por ambos lados y agarre simultáneo',()=>{
 for(const i of [0,1]){
  const f=close(0,100),keys=[{},{}];
  keys[i]={x:i?-1:1,C:true};f.step(...keys);advance(f,2);
  keys[i]={};keys[1-i]={D:true};f.step(...keys);
  assert.equal(f.events.filter(e=>e.type==='tech').length,1);
  assert.equal(f.freeze,7);assert.ok(f.p[0].vx<0&&f.p[1].vx>0);
  assert.ok(f.p.every(p=>p.hp===1000&&!p.attack&&p.recovery===11))
 }
 const f=close(0,100);f.step({x:1,C:true},{x:-1,C:true});advance(f,3);
 assert.equal(f.events.filter(e=>e.type==='tech').length,1);
 assert.ok(f.p.every(p=>p.hp===1000&&!p.attack))
});
test('C+D durante la guardia gasta una barra y derriba sin reembolsar energía',()=>{
 for(const i of [0,1]){
  const f=close(0,155),p=f.p[i],keys=[{},{}];
  p.guard=10;p.power=100;keys[i]={C:true,D:true};
  f.step(...keys);
  assert.equal(p.key,'repel');assert.equal(p.power,0);
  assert.ok(f.events.some(e=>e.type==='reversal'));
  advance(f,5);assert.equal(f.p[1-i].hp,935);
  assert.ok(f.p[1-i].fall);assert.equal(p.power,0)
 }
 const f=close();f.p[0].guard=10;f.p[0].power=99;f.step({C:true,D:true},{});
 assert.ok(!f.p[0].attack&&f.p[0].guard>0);assert.equal(f.p[0].power,99)
});
test('solo se castiga la recuperación de un ataque que falló',()=>{
 for(const hit of [false,true]){
  const f=close(),q=f.p[1];
  Object.assign(q,{attack:moves.D,key:'D',t:21,hit});
  f.step({A:true},{});advance(f,5);
  assert.equal(q.hp,hit?957:954);
  assert.equal(!!f.events.find(e=>e.type==='strike')?.punish,!hit)
 }
});
