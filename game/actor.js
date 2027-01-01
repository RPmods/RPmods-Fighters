'use strict';
// Art registration and the rig use world pixels, with the floor at y = 0.
// Joint data stays in local texture coordinates, independent of resolution.
const DEG=Math.PI/180;
const actorSheets=Array.from({length:10},(_,i)=>'rig'+i);
const ease=u=>(u=clamp(u,0,1),u*u*(3-2*u));
const lerp=(a,b,t)=>a+(b-a)*t;
// Sample from prefiltered parts, keeping the master textures for close-ups.
// The cache is bounded to avoid retaining every costume at multiple scales.
const pieceCache=new Map();
let mirrorTint=false;
function combatTexture(){
 return typeof mode!=='undefined'&&['load','ready','fight','ko','pause'].includes(mode)
}
function piece(sheet,idx){
 const scale=profile.quality?.46:.32;
 const key=sheet+'-'+idx+'-'+scale+'-'+mirrorTint;
 const prev=pieceCache.get(key);if(prev)return prev;
 const [sx,sy,w,h]=atlas[sheet][idx];
 const tile=document.createElement('canvas');
 tile.width=Math.ceil(w*scale);tile.height=Math.ceil(h*scale);
 const g=tile.getContext('2d');g.imageSmoothingQuality='high';
 if(mirrorTint)g.filter="hue-rotate(153deg)";
 g.drawImage(img[sheet],sx,sy,w,h,0,0,tile.width,tile.height);
 if(pieceCache.size>32)pieceCache.delete(pieceCache.keys().next().value);
 pieceCache.set(key,tile);return tile
}
function stamp(sheet,idx,x,y,u,v,h,angle=0,wide=1){
 const [sx,sy,w,sh]=atlas[sheet][idx],width=w*h/sh*wide;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*DEG);
 if(combatTexture())ctx.drawImage(piece(sheet,idx),-u*width,-v*h,width,h);
 else ctx.drawImage(img[sheet],sx,sy,w,sh,-u*width,-v*h,width,h);
 ctx.restore()
}
// Register a painted link to its two attachment points. Art remains rigid
// in motion. Only the rotation and position vary for a fixed length link.
function link(sheet,reg,x,y,tx,ty,end=1){
 const [idx,u,v,a,b,thickness=1]=reg,[sx,sy,w,h]=atlas[sheet][idx];
 const dx=(a-u)*w,dy=(b-v)*h,len=dx*dx+dy*dy;
 const X=(tx-x)/len,Y=(ty-y)/len;
 ctx.save();
 ctx.transform(X*dx+Y*dy*thickness,Y*dx-X*dy*thickness,
               X*dy-Y*dx*thickness,Y*dy+X*dx*thickness,x,y);
 if(combatTexture()){
  const tile=piece(sheet,idx);
  ctx.drawImage(tile,0,0,tile.width,tile.height*end,-w*u,-h*v,w,h*end)
 }else ctx.drawImage(img[sheet],sx,sy,w,h*end,-w*u,-h*v,w,h*end);
 ctx.restore()
}
function point(x,y,angle,length){
 return [x+Math.sin(angle*DEG)*length,y+Math.cos(angle*DEG)*length]
}
function socket(x,y,angle,u,v){
 const c=Math.cos(angle*DEG),s=Math.sin(angle*DEG);
 return [x+u*c-v*s,y+u*s+v*c]
}
function kneeOf(x,y,tx,ty,l1=84,l2=80){
 const dx=tx-x,dy=ty-y,d=Math.max(.01,Math.hypot(dx,dy));
 const r=clamp(d,Math.abs(l1-l2)+.01,l1+l2);
 const q=(r*r+l1*l1-l2*l2)/(2*r),bend=Math.sqrt(Math.max(0,l1*l1-q*q));
 return [x+(dx*q+dy*bend)/d,y+(dy*q-dx*bend)/d]
}
function leg(sheet,b,x,y,foot,lift,tilt){
 const [idx,,v,ax,ay,width=1]=b.calf;
 const [sx,sy,w,h]=atlas[sheet][idx];
 const heelHeight=74*(1-ay)/(ay-v);
 const ankle=-lift-heelHeight;
 const [kx,ky]=kneeOf(x,y,foot,ankle);
 link(sheet,b.calf,kx,ky,foot,ankle,ay+.058);
 link(sheet,b.thigh,x,y,kx,ky);
 // Boots pivot separately from the calf at the ankle. A planted sole
 // remains horizontal even while the knee bends above it.
 const line=ay-.064,H=heelHeight/(1-ay),W=H*w/h*width;
 ctx.save();ctx.translate(foot,ankle);ctx.rotate(tilt*DEG);
 if(combatTexture()){
  const tile=piece(sheet,idx);
  ctx.drawImage(tile,0,line*tile.height,tile.width,(1-line)*tile.height,-ax*W,(line-ay)*H,W,(1-line)*H)
 }else ctx.drawImage(img[sheet],sx,sy+line*h,w,(1-line)*h,-ax*W,(line-ay)*H,W,(1-line)*H);
 ctx.restore()
}
function arm(sheet,b,id,front,sx,sy,angles,tool,fx){
 const [ex,ey]=point(sx,sy,angles[0],47);
 const [hx,hy]=point(ex,ey,angles[1],56);
 link(sheet,b.upper,sx,sy,ex,ey);
 if(id===1&&!front)stamp('gear',3,hx,hy,.50,.54,225,tool);
 if(id===2){
  const left=sheet==='rig7'?1:2;
  stamp('gear',left,hx,hy,.5,.755,78,front?tool[1]:tool[0],tool[2])
 }
 link(sheet,b.lower,ex,ey,hx,hy);
 if(fx>0&&profile.quality){
  ctx.save();ctx.globalCompositeOperation='lighter';
  const col=roster[id].color;
  halo(hx,hy,38*fx,col+'9c');
  for(let i=0;i<5;i++){
   const rad=now*6+i*1.257;
   flourish(hx+Math.cos(rad)*fx*27,hy+Math.sin(rad)*fx*27,(3+i%3)*fx,roster[id].light)
  }
  ctx.restore()
 }
}
function paintActor(id,alt,s){
 const n=id+(alt?5:0),sheet=actorSheets[n],b=bindingsArt[n];
 const x=s.x,y=s.y;
 const [nx,ny]=socket(x,y,s.lean,0,-90);
 const [nearX,nearY]=socket(nx,ny,s.lean,b.shoulder[0],b.shoulder[1]);
 const [farX,farY]=socket(nx,ny,s.lean,b.shoulder[2],b.shoulder[3]);
 const [head,hu,hv,hh,hw=1,ox=0,oy=0]=b.head;
 const [body,u,v,bx,by,bw=1]=b.body;
 ctx.save();
 if(s.spin){ctx.translate(s.pivotX||0,s.center??-146);ctx.rotate(s.spin*DEG);ctx.translate(0,146)}
 if(id===3)stamp(alt?'winter':'gear',0,nx,ny+12,.89,.074,178,s.cape||0,.91);
 leg(sheet,b,x+6,y,s.front,s.fl,s.ft);
 leg(sheet,b,x-12,y,s.rear,s.rl,s.rt);
 arm(sheet,b,id,true,farX,farY,s.far,s.tool,s.farFx);
 link(sheet,[body,u,v,bx,by,bw],nx,ny,x,y);
 stamp(sheet,head,nx+ox,ny+oy,hu,hv,hh,s.head,hw);
 arm(sheet,b,id,false,nearX,nearY,s.near,s.tool,s.nearFx);
 ctx.restore()
}
function restPose(id,t){
 const w=Math.sin(t*3.65+id*.78),u=Math.sin(t*3.65+id*.78-.54);
 const arms=[
  [-25,129,38,154],[-24,100,41,155],[-36,94,47,146],
  [-31,105,46,138],[-18,107,25,149]
 ][id];
 return {x:-3+w*1.6,y:-165+w*2.1,lean:6+w*1.5,head:1-u*1.6,
  near:[arms[0]+w*3,arms[1]+u*3],far:[arms[2]-u*3,arms[3]-w*2],
  front:75,fl:0,ft:0,rear:-76,rl:0,rt:0,cape:12+u*4,
  tool:id===2?[-82+u*6,28+w*6,.85]:53+w*3}
}
function showActor(id,alt,s,x,y,scale,side){
 ctx.save();ctx.translate(x,y);ctx.scale(side*scale,scale);
 paintActor(id,alt,s);ctx.restore()
}

// Pre-filter each selected costume once during the versus screen.
function warmDuel(){
 pieceCache.clear();
 for(let i=0;i<2;i++){
  const id=selection[i],alt=!i&&profile.worn[id],sheet=actorSheets[id+(alt?5:0)];
  mirrorTint=!!i&&selection[0]===id&&!profile.worn[id];
  for(let j=0;j<atlas[sheet].length;j++)piece(sheet,j);
  if(id===3)piece(alt?'winter':'gear',0);
  if(id===2)piece('gear',alt?1:2);
  if(id===1)piece('gear',3)
 }
 mirrorTint=false
}
