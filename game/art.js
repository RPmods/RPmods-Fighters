'use strict';
// One precomposed backdrop at screen resolution. Any screen, stage, palette
// or size change invalidates the previous one. Never retain a canvas per scene.
let backdrop=null,backdropKey='';
function sceneryPlate(scene,paint,margin=0,offset=0){
 const key=[scene,canvas.width,canvas.height,zoom,bleedX,bleedY].join('/');
 if(key!==backdropKey){
  const target=ctx;
  if(!backdrop)backdrop=document.createElement('canvas');
  backdrop.width=canvas.width+margin*2;backdrop.height=canvas.height+(margin?24:0);
  try{
   ctx=backdrop.getContext('2d',{alpha:false});
   ctx.setTransform(zoom,0,0,zoom,backdrop.width/2-640*zoom,backdrop.height/2-360*zoom);
   paint();backdropKey=key
  }finally{ctx=target}
 }
 const tr=ctx.getTransform();
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 ctx.drawImage(backdrop,Math.round(offset-margin+tr.e-(canvas.width/2-640*zoom)),Math.round(tr.f-(canvas.height/2-360*zoom))-(margin?12:0));
 ctx.restore()
}
const glows=new Map();
function halo(x,y,r,color){
 let sprite=glows.get(color);
 if(!sprite){
  sprite=document.createElement('canvas');sprite.width=sprite.height=128;
  const g=sprite.getContext('2d'),ink=g.createRadialGradient(64,64,0,64,64,64);
  ink.addColorStop(0,color);ink.addColorStop(1,color.slice(0,7)+'00');
  g.fillStyle=ink;g.fillRect(0,0,128,128);
  if(glows.size>=48)glows.delete(glows.keys().next().value);
  glows.set(color,sprite)
 }
 ctx.drawImage(sprite,x-r,y-r,2*r,2*r)
}
const portraits=roster.map((_,i)=>'hero'+i);
let selectedAt=[0,0],confirmedAt=null;
// Leave the artist's eyes untouched. Dialogue uses mouth coordinates only.
const marks=[
 [[664,463,36,-.29],[282,118,604]],[[587,368,37,-.06],[206,31,593]],
 [[662,362,40,.07],[307,46,564]],[[726,329,31,.12],[312,14,600]],
 [[678,352,30,.22],[322,27,612]]
];
const faces=[];
function avatar(id,x,y,size){
 const [sx,sy,d]=marks[id][1],im=img[portraits[id]],k=im.width/1024;
 box(x,y,size,size,roster[id].color);
 box(x,y,size,size,'#0a0c2c87');
 if(!faces[id]){
  const face=faces[id]=document.createElement('canvas');face.width=face.height=144;
  face.getContext('2d').drawImage(im,sx*k,sy*k,d*k,d*k,0,0,144,144)
 }
 ctx.drawImage(faces[id],x,y,size,size)
}
function speaking(id,t,s){
 const [x,y,w,tilt]=marks[id][0],index=Math.floor(t*24);
 if(index<0||index>=s.length||!/[a-záéíóúñü]/i.test(s[index]))return;
 const vowel=/[aeiouáéíóú]/i.test(s[index]);
 const gap=(.25+.75*Math.abs(Math.sin(17*t+id)))*(vowel?.39:.17)*w;
 ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
 ctx.beginPath();ctx.moveTo(-w*.45,0);ctx.quadraticCurveTo(0,-gap*.35,w*.44,0);
 ctx.quadraticCurveTo(0,gap*1.78,-w*.45,0);ctx.fillStyle='#782638';ctx.fill();
 ctx.clip();ctx.beginPath();ctx.ellipse(0,gap*.84,w*.31,gap*.48,0,0,TAU);
 ctx.fillStyle='#ed8591';ctx.fill();box(-w/2,-gap,w,gap*1.1,'#fff7e6');ctx.restore()
}
const fitted=[{},{}];
function fittedArt(id,face,h){
 const item=fitted[face<0?1:0],key=id+'/'+face+'/'+h+'/'+zoom;
 if(item.key!==key){
  const layer=item.layer||(item.layer=document.createElement('canvas'));
  layer.width=Math.round(h*zoom*2/3);layer.height=Math.round(h*zoom);
  const c=layer.getContext('2d');
  c.setTransform(face,0,0,1,face===1?0:layer.width,0);
  c.drawImage(img[portraits[id]],0,0,layer.width,layer.height);
  c.globalCompositeOperation='destination-in';
  const fade=c.createLinearGradient(0,0,layer.width,0);
  fade.addColorStop(0,'#0000');fade.addColorStop(.105,'#000');fade.addColorStop(.93,'#000');fade.addColorStop(1,'#0000');
  c.fillStyle=fade;c.fillRect(0,0,layer.width,layer.height);
  item.key=key
 }
 return item.layer
}
function portrait(id,x,y,h,face=1,age=elapsed,text='',talkTime=0){
 const entry=1-Math.pow(1-clamp(age/.42,0,1),4);
 const wave=age*(1.96+id*.06)+id*.84,breath=Math.sin(wave);
 const scale=h/1536;
 ctx.save();
 const px=x+face*(-104*(1-entry)+4.8*Math.sin(wave*.77)),py=y+9*(1-entry)+breath*4.1;
 if(['lobby','match','select','dialog','result'].includes(mode)&&
    (mode!=='dialog'||elapsed<2.32||elapsed>2.67)){
  const im=fittedArt(id,face,h);
  const dx=Math.round(canvas.width/2+(px-640)*zoom-im.width/2),dy=Math.round(canvas.height/2+(py-360)*zoom);
  ctx.setTransform(1,0,0,1,dx,dy);ctx.drawImage(im,0,0);
  if(face<0)ctx.translate(im.width,0);
  ctx.scale(face*im.width/1024,im.height/1536)
 }else{
  ctx.translate(px,py+h);ctx.scale(face*scale,scale);ctx.translate(-512,-1536);
  ctx.drawImage(img[portraits[id]],0,0,1024,1536)
 }
 if(text)speaking(id,talkTime,text);
 ctx.restore()
}
function flourish(x,y,size,color){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);
 ctx.beginPath();ctx.moveTo(0,-1);
 for(let k=0;k<4;k++){ctx.quadraticCurveTo(.075,-.09,1,0);ctx.rotate(Math.PI/2)}
 ctx.fillStyle=color;ctx.fill();ctx.restore()
}
function fallingFlowers(count){
 for(let j=0;j<count;j++){
  const t=(j*.1161+now*(.041+j%5*.0055))%1;
  const x=((j*309+212*t+34*Math.sin(t*8+j))%(1390+2*bleedX))-56-bleedX;
  const y=(790+2*bleedY)*t-36-bleedY;
  ctx.save();ctx.translate(x,y);ctx.rotate(j+t*10);
  const size=.4+(j%6)*.173;
  ctx.scale(size,size*(.17+Math.abs(Math.cos(now*1.65+j))));
  ctx.beginPath();ctx.moveTo(-11,0);
  ctx.bezierCurveTo(-3,-7,4,-6,9,-3);ctx.lineTo(6,0);ctx.lineTo(10,2);
  ctx.bezierCurveTo(4,6,-6,4,-11,0);
  ctx.fillStyle=j%3===0?'#fff4e9da':j%3===1?'#ffacbce3':'#f6759eaf';ctx.fill();ctx.restore()
 }
}

// Cache interface chrome separately from actors. Store its exact touch zones
// with the pixels, and release it before loading a match.
let panel=null;
function menuPanel(tag,paint){
 const key=[tag,canvas.width,canvas.height,zoom,bleedX,bleedY,sideInset].join('/');
 if(panel?.key!==key){
  const target=ctx,previous=zones;
  const layer=panel?.layer||document.createElement('canvas');
  layer.width=canvas.width;layer.height=canvas.height;
  try{
   ctx=layer.getContext('2d');zones=[];
   ctx.setTransform(zoom,0,0,zoom,layer.width/2-640*zoom,layer.height/2-360*zoom);
   paint();panel={key,layer,zones}
  }finally{ctx=target;zones=previous}
 }
 zones.push(...panel.zones);
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(panel.layer,0,0);ctx.restore()
}
// An analytic emitter follows the actual wrist or prop, never the face.
// No persistent particle list. Its phase is derived from presentation time.
function signature(id,s,alt,t,lock){
 const b=bindingsArt[id+(alt?5:0)],power=Math.max(s.nearFx||0,s.farFx||0,lock);
 if(power<.08)return;
 const [nx,ny]=socket(s.x,floorHip(s,b),s.lean,0,-90);
 const near=id===1||id===0||id===3;
 const [sx,sy]=socket(nx,ny,s.lean,b.shoulder[near?0:2],b.shoulder[near?1:3]);
 let [,,x,y]=armEnds(sx,sy,near?s.near:s.far);
 if(id===1)[x,y]=point(x,y,180-s.tool,106);
 if(id===2)[x,y]=point(x,y,180-s.tool[1],40);
 const ox=x,oy=y,r=roster[id],count=fullFx()?10:3;
 ctx.save();ctx.translate(x,y);
 ctx.globalCompositeOperation='lighter';
 halo(0,0,17+power*17,r.color+'9c');
 flourish(0,0,power*(id===1?10:6),white);
 for(let k=0;k<count;k++){
  const a=k*2.39996+t*(id===1?1.18:.36);
  const u=(t*(id===4?.84:1.42)+k*.382)%1,life=power*4*u*(1-u);
  const distance=7+u*(35+lock*21),x=Math.cos(a)*distance,y=Math.sin(a)*distance-u*17;
  if((nx-(x+ox))**2+(ny-22-(y+oy))**2<28**2)continue;
  const col=k%2?r.light:r.color;
  if(id===2){
   ctx.save();ctx.translate(x,y);ctx.rotate(a+u*4);ctx.scale(life,life);
   poly([-5,0,-1,-2,3,-2,2,0,3,1,-1,2],col);ctx.restore()
  }else if(id===4||id===1){
   const h=life*(id===4?5:2.9);
   poly([x,y-h,x+h*.41,y,x,y+h,x-h*.41,y],col)
  }else line(x,y,x-Math.cos(a)*4*life,y+7*life,col,life*1.6)
 }
 ctx.restore()
}
