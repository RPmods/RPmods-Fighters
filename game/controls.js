'use strict';
// The arena stays 1280 × 720. Expand the artwork, HUD and touch plane
// into any extra space, with the same projection for drawing and hit tests.
let viewport,projection=1,reducedDensity=false;
let bleedX=0,bleedY=0,sideInset=0,zoom=1;
function resizeGame(){
 const b=canvas.getBoundingClientRect(),w=b.width||W,h=b.height||H;
 viewport=b;
 const inset=Math.max(...(window.safeSides||[0]));
 const scale=Math.min((w-inset*2)/W,h/H);
 if(scale<=0)return;
 projection=scale;sideInset=inset/scale;
 bleedX=Math.max(0,(w/scale-W)/2);bleedY=Math.max(0,(h/scale-H)/2);
 renderDensity(false);
 resetKeys()
}
// Only the backing store changes. Preserve the projection and any fingers
// already captured by the canvas when dropping the render cost mid-fight.
function renderDensity(reduced){
 const scale=projection,w=viewport.width||W,h=viewport.height||H;
 reducedDensity=reduced;
 const limit=reduced?(profile.quality?.84:.72):(profile.quality?1.42:.88);
 zoom=Math.min(limit,scale*(window.devicePixelRatio||1),2400*scale/w,1440*scale/h);
 const width=Math.round(w*zoom/scale),height=Math.round(h*zoom/scale);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='low';
 ctx.setTransform(zoom,0,0,zoom,canvas.width/2-640*zoom,canvas.height/2-360*zoom);
}
function getXY(e){
 const b=viewport;
 return [640+(e.clientX-b.left-b.width*.5)/projection,
         360+(e.clientY-b.top-b.height*.5)/projection]
}
function full(color){box(-bleedX-2,-bleedY-2,W+2*bleedX+4,H+2*bleedY+4,color)}
function scenery(im,shift=0){
 const scale=Math.max((W+2*bleedX+40)/im.width,(H+2*bleedY+28)/im.height);
 // Keep the ground aligned with feet on tall and ultrawide devices.
 const w=im.width*scale,h=im.height*scale;
 ctx.drawImage(im,640-w/2+shift,clamp(586-h*.814,H+bleedY+10-h,-bleedY-10),w,h)
}
const bindings={
 A:'Puño rápido',B:'Patada rápida',C:'Puño fuerte',D:'Patada fuerte',
 AB:'Esquiva',BC:'Modo MAX',CD:'Derribo',AC:'Puños para MAX'
};
const defaultPad=[
 ['joy',159,548,122],['A',1016,626,53],['B',1140,603,53],['C',979,501,53],['D',1104,478,53],
 ['AC',1215,436,44],['AB',897,635,46],['CD',857,509,46],['BC',1019,377,47]
];
const keyMap={KeyJ:'A',KeyK:'B',KeyU:'C',KeyI:'D',KeyL:'AC',Space:'AB',KeyM:'BC',KeyN:'CD',ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',KeyA:'left',KeyD:'right',KeyS:'down',KeyW:'up'};
let route=[],released=5;
function recordDirection(d){
 if(route.at(-1)!==d)route.push(d);
 if(route.length>32)route.shift()
}
let touches=new Map(),keys={},taps={},draft,chosen=0,picker=false,editFrom='settings',drag=null;
function resetKeys(){released=5;route=[];keys={};touches.clear();taps={};drag=null}
function pause(){if(mode==='fight')go('pause');else if(mode==='pause')go('fight')}
function padItem(index,editing=false){
 const [name,x,y,r]=defaultPad[index],v=(editing?draft:profile.pad)?.[index]||{};
 const dx=Math.max(0,bleedX-sideInset-8),dy=Math.max(0,bleedY-8);
 const radius=clamp(v.r||r,r*.65,r*1.55);
 const k=index&&Object.hasOwnProperty.call(bindings,v.k)?v.k:name;
 return {index,k,r:radius,opacity:v.opacity??.76,
   x:clamp((v.x??x)+(x<640?-dx:dx),radius+7-dx,W+dx-radius-7),
   y:clamp((v.y??y)+dy,194+radius,H+dy-radius-7)}
}
function closestButton(x,y,edit){
 let nearest=null,dist=edit?1.05:1.19;
 for(let i=0;i<defaultPad.length;i++){
  const b=padItem(i,edit),d=Math.hypot(b.x-x,b.y-y)/b.r;
  if(d<dist||(!edit&&!i&&d<1.72)){dist=d;nearest=b}
 }
 return nearest
}
function stick(t,x,y){
 const b=t.base||(t.base=padItem(0)),dx=x-b.x,dy=y-b.y,dist=Math.hypot(dx,dy),r=Math.max(dist,b.r*.68);
 t.x=dx/r;t.y=dy/r;
 // Separate entry and release radii, and latch a sector through small thumb tremors.
 const dead=b.r*(profile.pad?.[0]?.dead??.145);
 const angle=Math.atan2(dy,dx)*4/Math.PI;
 const delta=Math.abs(angle-(t.sector??0));
 // Keep a steady heading near a boundary, but release the old sector
 // earlier on a deliberate sweep at the outer edge.
 const hold=t.sector!=null&&Math.min(delta,8-delta)<(dist>b.r*.6?.555:.59);
 const sector=hold?t.sector:Math.round(angle);
 t.sector=dist<dead*(t.sector==null?1:.68)?null:sector;
 const d=t.sector==null?5:[6,3,2,1,4,7,8,9][(sector+8)%8];
 if(d!==t.dir){
  if(d!==5){t.unread=true;t.last=d}
  recordDirection(d);t.dir=d
 }
}
function put(v,k){
 if(k.length===2&&k!=='up'){v[k[0]]=true;v[k[1]]=true}
 else v[k]=true
}
function input(clear=false){
 const v={...taps,pulses:taps,path:route};
 let direction=released;
 for(const k of Object.values(keys))put(v,k);
 for(const t of touches.values()){
  if(t.k==='joy'){
   direction=t.dir===5&&t.unread?t.last:t.dir;
   if(clear)t.unread=false
  }else put(v,t.k)
 }
 if(direction!==5&&route.at(-1)===5&&route.at(-2)===direction)v.path=route.slice(0,-1);
 if(direction!==5){
  const dx=(direction-1)%3-1;
  if(dx)v[dx<0?'left':'right']=true;
  if(direction<4)v.down=true;if(direction>6)v.up=true
 }
 if(clear){taps={};route=released!==5?[5]:[];released=5}
 v.x=(v.right?1:0)-(v.left?1:0);return v
}
canvas.onpointerdown=e=>{
 e.preventDefault();unlock();const [x,y]=getXY(e);
 if(mode==='intro'){done();return}
 for(let i=zones.length-1;i>=0;i--){const z=zones[i];if(x>=z.x&&y>=z.y&&x<=z.x+z.w&&y<=z.y+z.h){sound();z.fn();return}}
 const edit=mode==='editor';
 if(mode!=='fight'&&(!edit||picker||drag))return;
 if(!edit&&window.webLauncher?.hidePad)return;
 const b=closestButton(x,y,edit);if(!b)return;
 canvas.setPointerCapture(e.pointerId);
 if(edit){
  chosen=b.index;drag={pointer:e.pointerId,dx:b.x-x,dy:b.y-y};return
 }
 const t={k:b.k,index:b.index};
 if(t.k==='joy'){
  if([...touches.values()].some(u=>u.k==='joy'))return;
  // A real lift separates two taps even if both fit in one display frame.
  if(released!==5)recordDirection(5);
  released=5;t.base=b;stick(t,x,y)
 }
 else put(taps,t.k);
 touches.set(e.pointerId,t)
};
canvas.onpointermove=e=>{
 if(!drag&&!touches.has(e.pointerId))return;
 const [x,y]=getXY(e);
 if(drag?.pointer===e.pointerId){
  const dir=defaultPad[chosen][1]<640?-1:1;
  draft[chosen].x=x+drag.dx-dir*Math.max(0,bleedX-sideInset-8);
  draft[chosen].y=y+drag.dy-Math.max(0,bleedY-8);
  return
 }
 const t=touches.get(e.pointerId);
 if(t?.k==='joy'){
  for(const point of e.getCoalescedEvents?.()||[])stick(t,...getXY(point));
  stick(t,x,y)
 }
};
function finishPointer(e,cancel){
 const t=touches.get(e.pointerId);
 if(t?.k==='joy'){
  if(cancel){route=[];released=5}
  else{
   if(Number.isFinite(e.clientX)&&Number.isFinite(e.clientY))stick(t,...getXY(e));
   // A full gesture can fit between simulation steps. Keep its last direction
   // through the first step and inject neutral on the next one.
   if(t.unread)released=t.last;
   else recordDirection(5)
  }
 }else if(t&&cancel){
  for(const key of t.k)delete taps[key]
 }
 touches.delete(e.pointerId);if(drag?.pointer===e.pointerId)drag=null
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>finishPointer(e,true);
canvas.onpointerup=e=>finishPointer(e,false);
window.onkeydown=e=>{
 if(loading||e.repeat)return;unlock();if(mode==='intro'){done();return}
 if(e.code==='Escape'){if(mode==='editor'){if(picker)picker=false;else go(editFrom)}else pause();return}
 if(mode==='dialog'&&e.code==='Enter'){go('ready');return}
 const k=keyMap[e.code];if(k&&mode==='fight'){e.preventDefault();keys[e.code]=k;put(taps,k)}
};
window.onkeyup=e=>delete keys[e.code];
function suspend(){if(mode==='fight')go('pause');resetKeys();music.pause();stopVoice();if(mode==='intro')video.pause()}
document.addEventListener('visibilitychange',()=>{if(loading)return;if(document.hidden)suspend();else{syncAudio();if(mode==='intro')video.play().catch(done)}});
window.onblur=suspend;window.onfocus=()=>{if(loading)return;syncAudio();if(mode==='intro')video.play().catch(done)};
window.addEventListener?.('resize',resizeGame);resizeGame();
function drawPad(edit=false){
 const z=input(),joy=[...touches.values()].find(t=>t.k==='joy');
 defaultPad.forEach((_,i)=>{
  const {x,y,r,k,opacity}=padItem(i,edit),sel=edit?chosen===i:k.split('').every(c=>z[c]);
  // Keep the combatants visible behind unpressed buttons.
  const covered=!edit&&!sel&&duel?.p.some(p=>Math.abs(640+(p.x-camera)*mag-x)<128*mag+r&&
    y>596-(p.y+284)*mag-r&&y<596-p.y*mag+r);
  ctx.save();alpha(covered?opacity*.65:opacity);
  if(!i){
   circle(x,y,r,'#12162e95',sel?gold:'#f2f2ffab',sel?4:2);circle(x,y,r*.64,null,soft,2);
   for(let j=0;j<8;j++){
    ctx.save();ctx.translate(x,y);ctx.rotate(j*TAU/8);
    const lit=joy?.sector!=null&&(joy.sector+10)%8===j;
    if(lit){circle(0,0,.81*r,null,'#65dfff9e',r*.31,-1.94,-1.2);ctx.scale(1.15,1.08)}
    poly([-r*.093,-r*.75,0,-r*.88,r*.093,-r*.75],lit?gold:j%2?soft:white);ctx.restore()
   }
   circle(x+(joy?joy.x:z.x)*r*.55,y+(joy?joy.y:z.up?-1:z.down?1:0)*r*.55,r*.42,'#8493bdbb',white,3)
  }else{
   const player=edit?null:duel.p[0],lit=player&&(k==='AC'?player.max>0&&player.power>=100:k==='BC'&&player.power>=100&&!player.max);
   const c=sel&&edit?gold:lit?gold:k.length===2?'#94e7ff':white;
   if(lit)halo(x,y,r*1.55,'#ffa62c');
   circle(x,y,r,sel?c:'#0e1331d4',c,sel?4:2);circle(x,y,r-5,null,soft);
   title(k.split('').join('+'),x,y-2,r*(k.length===2?.55:.86),sel?ink:c,'center',r*1.62)
  }
  ctx.restore()
 })
}
function controls(){
 if(!window.webLauncher?.hidePad)drawPad();
 button(592,106,96,53,'',pause);box(629,120,7,24,white);box(644,120,7,24,white);
 if(hiddenReady(duel.p[0]))label('MAX 2   D  B  C  C  ↑',394,157,20,gold,'center')
}
function openEditor(){
 editFrom=mode;picker=false;chosen=0;
 draft=defaultPad.map((_,i)=>({...profile.pad?.[i]}));go('editor')
}
function editor(){
 bg(stage,.42);full('#060b2545');
 for(let x=0;x<W;x+=50)line(x,190,x,720+bleedY,'#ffffff12');
 for(let y=190;y<H+bleedY;y+=50)line(-bleedX,y,W+bleedX,y,'#ffffff12');
 box(-bleedX,-bleedY,W+bleedX*2,185+bleedY,'#090e25eb');
 const b=padItem(chosen,true),v=draft[chosen],base=defaultPad[chosen][3];
 back(()=>go(editFrom));title('CONTROLES',135,52,40);
 label('Arrastra la palanca o un botón para moverlo.',362,54,20,pale);
 button(842,24,180,58,'RESTABLECER',()=>{draft=defaultPad.map(()=>({}));chosen=0});
 button(1042,24,184,58,'GUARDAR',()=>{profile.pad=draft;save();go(editFrom)},true);
 title(chosen?bindings[b.k]:'Palanca',45,136,34,gold,'left',183);
 function adjust(x,txt,fn){
  button(x,109,65,57,'−',()=>fn(-1));label(txt,x+157,136,19,white,'center');
  button(x+246,109,65,57,'+',()=>fn(1))
 }
 adjust(240,'Tamaño  '+Math.round(b.r/base*100)+' %',d=>v.r=clamp(b.r+base*.1,base*.65,base*1.55));
 adjust(575,'Opacidad  '+Math.round(b.opacity*100)+' %',d=>v.opacity=clamp(b.opacity+d*.1,.26,1));
 if(chosen)button(914,109,311,57,'ASIGNAR   /   '+b.k.split('').join('+'),()=>picker=true);
 else adjust(914,'Zona muerta  '+Math.round((v.dead??.145)*100)+' %',d=>v.dead=clamp((v.dead??.145)+d*.025,.07,.37));
 drawPad(true);
 if(picker){
  zones=[];full('#05081bf4');pageHeader('ASIGNAR BOTÓN',()=>picker=false);
  label('Un toque envía la combinación completa.',1210,52,21,pale,'right');
  Object.entries(bindings).forEach(([k,s],i)=>{
   const x=64+i%4*292,y=142+Math.floor(i/4)*128;
   slash(x,y,274,110,b.k===k?'#5b3d48':'#19203c',b.k===k?gold:soft);
   title(k.split('').join('+'),x+137,y+34,39,gold,'center');label(s,x+137,y+80,21,white,'center');
   area(x,y,274,110,()=>{v.k=k;picker=false})
  });
  button(658,546,540,74,'CANCELAR',()=>picker=false)
 }
}
