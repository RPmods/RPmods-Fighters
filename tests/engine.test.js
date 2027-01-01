const {test}=require('node:test'),assert=require('node:assert/strict'),{Fight,moves}=require('../game/engine.js'),fs=require('node:fs');
function close(id=0,dx=133){let f=new Fight(id,1-id);f.p[0].x=444;f.p[1].x=444+dx;return f}
function advance(f,n,a={},b={}){for(let i=0;i<n;i++)f.step(a,b)}
test('recursos instalables',()=>{
 for(let name of ['index.html','intro.mp4','duo.webp','nocturne.webp','sol.webp','dusk.ogg','a0.webp','a1.webp','a2.webp','a3.webp','title.ttf','label.ttf','engine.js','rects.js','app.js','battle.js']){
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
 f=close();f.p[0].power=100;advance(f,45,{U:true});assert.equal(f.p[0].power,0);assert.equal(f.p[1].hp,718)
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
  let f=new Fight(i%2,(i>>1)%2,i%3,r);
  for(let k=0;k<5100&&f.winner===null;k++){
   f.step({x:k%40<35?f.p[0].facing:0,...(k%17===0?{[['S','D','A','R','U','C'][Math.floor(r()*6)]]:true}:{})});
   for(let p of f.p)assert.ok(p.hp>=0&&p.hp<=1000&&p.x>=81&&p.x<=1199&&p.power>=0&&p.power<=300&&p.y>=0)
  }
  assert.notEqual(f.winner,null);assert.ok(f.p.some(p=>p.hp<1000))
 }
});
