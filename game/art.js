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
const stances=roster.map((_,i)=>'idle'+i);
let selectedAt=[0,0];
// Landmarks on the 1024 × 1536 master illustrations. Mouth corners and
// lash lines are local to the portrait, including when facing left.
const marks=[
 [[664,463,36,-.29],[613,378,528,376],[697,369,678,375],[282,118,604],'#ffc9b9'],
 [[587,368,37,-.06],[542,280,491,266],[625,291,616,294],[206,31,593],'#ffcec8'],
 [[662,362,40,.07],[629,284,558,272],[701,301,686,299],[307,46,564],'#ffd4ca'],
 [[726,329,31,.12],[681,235,630,223],[761,270,742,262],[312,14,600],'#dd8975'],
 [[678,352,30,.22],[649,261,606,244],[711,300,699,294],[322,27,612],'#e6ccd0']
];
const faces=[];
function avatar(id,x,y,size){
 const [sx,sy,d]=marks[id][3],im=img[portraits[id]],k=im.width/1024;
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
function gaze(id,t){
 const mask=marks[id],phase=(t+id*.53)%(3.76+id*.11);
 const close=clamp(1-Math.abs(phase-1.77)/.099,0,1);
 for(let j=1;j<=2;j++){
  const [x,y,outer,ly]=mask[j],w=j===1?1:.69;
  if(close>0){
   // Trace a descending lid over each iris inside the eye contour.
   const left=j===1?outer:x-18,right=j===1?x+20:x+15;
   ctx.save();ctx.translate(x,y);
   if(j===1)ctx.rotate(Math.atan2(y-ly,x-outer)*.53);
   ctx.beginPath();ctx.moveTo(left-x,-16*w);
   ctx.quadraticCurveTo(-14,-29*w,right-x,-4*w);
   ctx.quadraticCurveTo(2,42*w,left-x,-16*w);ctx.clip();
   const edge=(-23+46*close)*w;
   ctx.fillStyle=mask[4];ctx.fillRect(left-x,-42,right-left,42+edge);
   ctx.strokeStyle='#341623';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(left-x,-15*w);
   ctx.quadraticCurveTo(-8,edge*1.73,right-x,edge*.32);ctx.stroke();ctx.restore()
  }else if(profile.quality){
   circle(x+5+1.7*Math.sin(t*2),y-4,2.8*w,white)
  }
 }
}
// Reuse the fitted illustration once the entrance zoom has settled. Keep the
// eyelids, mouth and the two independent breathing phases live at display rate.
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
 gaze(id,age);if(text)speaking(id,talkTime,text);
 ctx.restore()
}
const footX=[161,157,167,178,183],footY=[306,311,304,305,306];
const walkLine=[
 [307,306,307,304,309,308,308,308],[306,306,307,307,304,306,307,305],
 [301,300,302,301,297,300,301,301],[305,304,305,305,304,303,305,305],
 [306,306,306,306,305,303,307,305]
];
function stance(id,dressed,x,y,scale,facing,phase,kind='idle'){
 const k=(Math.floor(phase)%8+8)%8+(dressed?8:0),col=k%4,row=k>>2;
 // Fractional source edges keep all feet registered on a common ground line.
 ctx.save();ctx.translate(x,y);ctx.scale(scale*facing,scale);
 const ground=kind==='walk'?walkLine[id][k%8]:footY[id];
 const pad=id===2&&kind==='strike'&&k%8===5?9:0;
 ctx.drawImage(img[kind+id],col*313.5+.75+pad,row*313.5+.75,312-pad,312,-footX[id]+pad,-ground,312-pad,312);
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
