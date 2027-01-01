'use strict';
// Art registration and the rig use world pixels, with the floor at y = 0.
// Joint data stays in local texture coordinates, independent of resolution.
const DEG=Math.PI/180;
const actorSheets=Array.from({length:10},(_,i)=>'rig'+i);
const ease=u=>(u=clamp(u,0,1),u*u*(3-2*u));
const lerp=(a,b,t)=>a+(b-a)*t;
// Prepare soft seams only once. The game never rescales a segment to reach
// a moving target. The introduction uses a higher resolution than combat.
const pieceCache=new Map();
let mirrorTint=false;
function combatTexture(){
 return typeof mode!=='undefined'&&(mode==='load'||mode==='ready'||mode==='fight'||mode==='ko'||mode==='pause')
}
function piece(sheet,idx){
 const combat=combatTexture();
 const scale=combat?(profile.quality?.44:.32):(profile.quality?.8:.55);
 const key=sheet+'-'+idx+'-'+scale+'-'+mirrorTint;
 const prev=pieceCache.get(key);if(prev)return prev;
 const [sx,sy,w,h]=atlas[sheet][idx];
 const width=Math.ceil(w*scale),height=Math.ceil(h*scale);
 const bitmap=typeof OffscreenCanvas!=='undefined'&&OffscreenCanvas.prototype.transferToImageBitmap;
 const tile=bitmap?new OffscreenCanvas(width,height):document.createElement('canvas');
 if(!bitmap){tile.width=width;tile.height=height}
 const g=tile.getContext('2d');g.imageSmoothingQuality='high';
 if(mirrorTint)g.filter="hue-rotate(153deg)";
 g.drawImage(img[sheet],sx,sy,w,h,0,0,tile.width,tile.height);
 g.filter='none';
 const b=bindingsArt[Number(sheet.slice(3))];
 if(sheet.startsWith('rig')&&b){
  // Feather the painted cut instead of showing a square cuff across the knee.
  const thigh=idx===b.thigh[0],upper=idx===b.upper[0];
  if(thigh||upper||idx===b.calf[0]||idx===b.lower[0]){
   const mask=g.createLinearGradient(0,0,0,tile.height);
   mask.addColorStop(0,'#0000');mask.addColorStop(thigh?.085:.067,'#000');
   if(upper||thigh){
    mask.addColorStop(thigh?.822:.81,'#000');mask.addColorStop(thigh?.952:.97,'#0000')
   }
   g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,tile.width,tile.height)
  }
 }
 const image=bitmap?tile.transferToImageBitmap():tile;
 if(pieceCache.size>=24){
  const oldest=pieceCache.keys().next().value;
  pieceCache.get(oldest).close?.();pieceCache.delete(oldest)
 }
 pieceCache.set(key,image);return image
}
function clearPieces(){
 for(const image of pieceCache.values())image.close?.();
 pieceCache.clear()
}
function stamp(sheet,idx,x,y,u,v,h,angle=0,wide=1){
 const [,,w,sh]=atlas[sheet][idx],width=w*h/sh*wide;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*DEG);
 ctx.drawImage(piece(sheet,idx),-u*width,-v*h,width,h);
 ctx.restore()
}
// Register a painted link to its two attachment points. Art remains rigid
// in motion. Only the rotation and position vary for a fixed length link.
function link(sheet,reg,x,y,tx,ty,end=1){
 const [idx,u,v,a,b,thickness=1]=reg,[,,w,h]=atlas[sheet][idx];
 const dx=(a-u)*w,dy=(b-v)*h,len=dx*dx+dy*dy;
 const X=(tx-x)/len,Y=(ty-y)/len;
 ctx.save();
 ctx.transform(X*dx+Y*dy*thickness,Y*dx-X*dy*thickness,
               X*dy-Y*dx*thickness,Y*dy+X*dx*thickness,x,y);
 {
  const tile=piece(sheet,idx);
  ctx.drawImage(tile,0,0,tile.width,tile.height*end,-w*u,-h*v,w,h*end)
 }
 ctx.restore()
}
function point(x,y,angle,length){
 return [x+Math.sin(angle*DEG)*length,y+Math.cos(angle*DEG)*length]
}
function socket(x,y,angle,u,v){
 const c=Math.cos(angle*DEG),s=Math.sin(angle*DEG);
 return [x+u*c-v*s,y+u*s+v*c]
}
// Both links have a constant length. Solve the hip height before the
// ankle, so an impossible target cannot stretch a shin or move a planted foot.
const THIGH=84,SHIN=80,REACH=THIGH+SHIN-.15;
function heelOf(b){return SHIN*(1-b.calf[4])/(b.calf[4]-b.calf[2])}
function floorHip(s,b,walking=false){
 let y=s.y;
 for(const lead of [false,true]){
  const lift=lead?s.fl:s.rl,dx=lead?s.front-s.x-6:s.rear-s.x+12;
  if(!walking&&lift>3)continue;
  const limit=-lift-heelOf(b)-Math.sqrt(Math.max(1,REACH*REACH-dx*dx));
  if(limit>y-3)y+=limit>=y+3?limit-y:((limit-y+3)**2)/12
 }
 return y
}
function limb(x,y,u,v,l1=THIGH,l2=SHIN,sign=1){
 const dx=u-x,dy=dx===0&&v===y?1:v-y,d=Math.hypot(dx,dy);
 const r=clamp(d,Math.abs(l1-l2)+.15,l1+l2-.15);
 const a=x+dx*r/d,b=y+dy*r/d;
 const q=(r*r+l1*l1-l2*l2)/(2*r),bend=sign*Math.sqrt(Math.max(0,l1*l1-q*q));
 return [x+(dx*q+dy*bend)/d,y+(dy*q-dx*bend)/d,a,b]
}
function leg(sheet,b,x,y,foot,lift,tilt){
 const [idx,,,ax,ay,width=1]=b.calf;
 const [,,w,h]=atlas[sheet][idx];
 const heel=heelOf(b);
 // The ankle carries the boot. Tilt only while the sole clears the ground.
 tilt*=ease(lift/8);
 const [kx,ky,px,py]=limb(x,y,foot,-lift-heel,THIGH,SHIN,1);
 link(sheet,b.calf,kx,ky,px,py,ay+.055);
 link(sheet,b.thigh,x,y,kx,ky);
 const line=ay-.073,H=heel/(1-ay),W=H*w/h*width;
 const tile=piece(sheet,idx);
 ctx.save();ctx.translate(px,py);ctx.rotate(tilt*DEG);
 ctx.drawImage(tile,0,line*tile.height,tile.width,(1-line)*tile.height,-ax*W,(line-ay)*H,W,(1-line)*H);
 ctx.restore()
}
// Gizz's rear hand is the staff pivot. The other hand slides along the
// same shaft, releasing it during the flourishes and one-handed swings.
function armEnds(x,y,angles){
 const [ex,ey]=point(x,y,angles[0],47);
 return [ex,ey,...point(ex,ey,angles[1],56)]
}
function staffGrip(x,y,rear,angle,distance){
 const dx=Math.sin(angle*DEG),dy=-Math.cos(angle*DEG);
 const rx=rear[2]-x,ry=rear[3]-y,along=rx*dx+ry*dy;
 const room=Math.sqrt(Math.max(0,102**2-(rx*dy-ry*dx)**2));
 const span=clamp(distance,-along-room,-along+room);
 return limb(x,y,rear[2]+span*dx,rear[3]+span*dy,47,56,-1)
}
function arm(sheet,b,id,front,sx,sy,angles,tool,fx,solved){
 const [ex,ey,hx,hy]=solved||armEnds(sx,sy,angles);
 if(!(front&&id===1))link(sheet,b.upper,sx,sy,ex,ey);
 if(id===2){
  const left=sheet==='rig7'?1:2;
  stamp('gear',left,hx,hy,.5,.755,78,front?tool[1]:tool[0],tool[2])
 }
 link(sheet,b.lower,ex,ey,hx,hy);
 if(fx>0&&fullFx()&&combatTexture()&&ctx.globalAlpha===1){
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
 const x=s.x,y=floorHip(s,b);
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
 const staff=id===1,hand=staff?armEnds(nearX,nearY,s.near):null;
 let grip;
 if(staff){
  grip=armEnds(farX,farY,s.far);
  if(s.grip>0){
   const held=staffGrip(farX,farY,hand,s.tool,67);
   grip=s.grip>=1?held:limb(farX,farY,lerp(grip[2],held[2],s.grip),lerp(grip[3],held[3],s.grip),47,56,-1)
  }
  link(sheet,b.upper,farX,farY,grip[0],grip[1])
 }else arm(sheet,b,id,true,farX,farY,s.far,s.tool,s.farFx);
 link(sheet,[body,u,v,bx,by,bw],nx,ny,x,y);
 stamp(sheet,head,nx+ox,ny+oy,hu,hv,hh,s.head,hw);
 if(staff){
  stamp('gear',3,hand[2],hand[3],.5,.545,246,s.tool);
  arm(sheet,b,id,true,farX,farY,s.far,s.tool,s.farFx,grip)
 }
 arm(sheet,b,id,false,nearX,nearY,s.near,s.tool,s.nearFx,hand);
 ctx.restore()
}
// Lead foot, rear foot, pelvis, lean, gaze and wrist lines for each stance.
const guards=[
 [70,-61,-4,-166,7,-3,-22,138,37,153],
 [54,-52,-10,-176,4,-5,-9,81,38,147],
 [64,-54,-7,-170,4,-5,-39,93,46,145],
 [72,-67,-2,-164,9,-3,-30,111,47,140],
 [57,-54,-7,-174,1,-4,-13,116,36,154]
];
function restPose(id,t){
 const [front,rear,cx,cy,lean,head,a,b,c,d]=guards[id];
 const phase=t*[4.55,3.5,3.27,3.85,2.9][id]+id*.78;
 const w=Math.sin(phase),u=Math.sin(phase-.55);
 return {x:cx+w*1.45,y:cy+w*1.72,lean:lean+w*1.14,head:head-u*1.5,
  near:[a+w*2.8,b+u*2],far:[c-u*2.5,d-w*2.2],
  front,fl:0,ft:0,rear,rl:0,rt:0,cape:9+u*3.6,grip:id===1?1:0,
  tool:id===2?[-68+u*5,26+w*6,.89]:id===1?27+w*2.5:0}
}
function showActor(id,alt,s,x,y,scale,side){
 ctx.save();ctx.translate(x,y);ctx.scale(side*scale,scale);
 paintActor(id,alt,s);ctx.restore()
}

// Pre-filter each selected costume once during the versus screen.
function warmDuel(){
 clearPieces();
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
