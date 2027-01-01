// Run from project root with @napi-rs/canvas installed. Pipe stdout to ffmpeg.
const {loadImage,GlobalFonts,createCanvas}=require('@napi-rs/canvas');
GlobalFonts.registerFromPath('game/title.ttf','display');
GlobalFonts.registerFromPath('game/label.ttf','label');
(async()=>{
const v=createCanvas(1920,1080),c=v.getContext('2d'),art=await Promise.all([0,1].map(i=>loadImage('game/stance'+i+'.webp')));
const rand=n=>Math.abs(Math.sin(n*135.753)*32154)%1;
function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function draw(f){
 let j=f/30,who=f>=66?1:0,t=j-2.2*who,hue=who?'#b349ff':'#ff1239';
 c.fillStyle='#040409';c.fillRect(0,0,1920,1080);
 if(f<135){
  c.save();const sc=who?3.5+.11*t:2.95+.055*t,tx=1070-(who?330:321)*sc,ty=(who?531:654)-(who?134:202)*sc-10*t;
  if(who){c.translate(1920,0);c.scale(-1,1)}
  c.filter='grayscale(1) brightness(0.78) contrast(1.38)';
  c.drawImage(art[who],0,0,576,576,tx,ty,576*sc,576*sc);
  c.filter='none';let g=c.createRadialGradient(960,500,235,960,508,1040);
  g.addColorStop(0,'#00000000');g.addColorStop(1,'#010106f7');c.fillStyle=g;c.fillRect(0,0,1920,1080);
  let a=Math.min(1,.12+t*1.55);
  for(let [x,y,r] of (who?[[328,134,7],[375,142,5]]:[[321,202,7],[367,200,5]])){
   x=x*sc+tx;y=y*sc+ty;r*=sc;
   c.globalCompositeOperation='screen';c.globalAlpha=a;glow(x,y,r*5.2,hue+'b4');glow(x,y,r*1.4,hue);glow(x,y,r*.76,'#ffffff');
   c.save();c.translate(x,y);c.rotate(who?-.13:.09);c.scale(12,.1);glow(0,0,r,hue+'ac');c.restore()
  }
  c.globalAlpha=.45;glow(who?1780:112,950,900,hue+'88');c.restore();
 }else{
  let q=Math.max(0,j-4.5);glow(628,530,650,'#ba0e361c');glow(1290,535,650,'#702cff20');
  c.save();c.translate(960,535);let s=1+.095*Math.exp(-q*5)+.018*q;c.scale(s,s);
  c.font='266px display';c.textAlign='center';
  let word='RPmods',w=c.measureText(word).width;
  c.fillStyle='#ffffff';c.fillText(word,0,30);
  c.font='61px label';c.fillText('G  A  M  E  S',0,131);
  for(let k of [-1,1]){c.fillStyle=k<0?'#ff3153':'#b077ff';c.fillRect(k*212,103,k*(w/2-221),5)}
  c.restore();
 }
 for(let n=0;n<95;n++){
  const x=(rand(n*3)*1920+30*j)%1920,y=(rand(n+29)*1080+1080-((j*44*(rand(n+5)+1))%1080))%1080;
  c.fillStyle=n%3?'#ffffff66':hue;c.fillRect(x,y,1+rand(n)*3,2)
 }
 const glitch=(f>=60&&f<=68)||(f>=126&&f<=139);
 if(glitch){
  for(let i=0;i<42;i++){let y=rand(i+f*53)*1079,h=rand(i+f*27)*89;
   c.drawImage(v,0,y,1920,h,(rand(i+76*f)-.5)*522,y,1920,h);
   if(i%4===0){c.fillStyle=i%8?'#ff164177':'#9d44ff80';c.fillRect(rand(i+f)*1570,y,500,rand(i+f*2)*25)}
  }
  if([62,128,135].includes(f)){c.fillStyle='#ffffffcf';c.fillRect(0,0,1920,1080)}
 }
 c.fillStyle='#0000001f';for(let n=0;n<1080;n+=4)c.fillRect(0,n,1920,1);

 c.globalAlpha=Math.max(0,1-f/6,(f-206)/15);c.fillRect(0,0,1920,1080);c.globalAlpha=1;
 return v.toBuffer("image/jpeg",96)
}

for(let f=0;f<222;f++){
 const jpg=draw(f);
 if(!process.stdout.write(jpg))await new Promise(r=>process.stdout.once('drain',r))
}
})();
