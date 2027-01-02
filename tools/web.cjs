'use strict';
// Stage the playable site at its own root. Every runtime URL stays relative
// so the same build works below /RPmods-Fighters/ and on a custom domain.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'dist/web');
const game=path.join(root,'game');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const version=read('VERSION').trim();
if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Versión inválida');
const document=read('game/index.html');
const scripts=Array.from(document.matchAll(/<script src="([\w.-]+\.js)"/g),m=>m[1]);
if(!scripts.includes('battle.js')||!document.includes('</main>'))throw Error('Revisar game/index.html');
const series=(name,n)=>Array.from({length:n},(_,i)=>name+i+'.webp');
const assets=[
 ...scripts,'intro.mp4','dusk.ogg','label.ttf','title.ttf',
 'barlow-condensed-LICENSE.txt','dm-sans-LICENSE.txt',
 ...series('hero',5),...series('rig',10).slice(5),...series('introPose',5),
 ...[0,1,2,3,5].flatMap(group=>Array.from({length:5},(_,id)=>'cel'+id+group+'.webp')),
 ...['gear','winter','frost','rift','nocturne','sol','atrium','relics','splash'].map(k=>k+'.webp'),
 ...fs.readdirSync(path.join(game,'voice')).filter(k=>/^[a-z0-9_-]+\.ogg$/.test(k)).map(k=>'voice/'+k)
];
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(path.join(out,'voice'),{recursive:true});
function copy(from,to){
 if(!fs.lstatSync(from).isFile())throw Error('Recurso inválido '+from);
 fs.copyFileSync(from,path.join(out,to))
}
for(const name of assets)copy(path.join(game,name),name);
for(const name of ['launch.css','launch.js'])copy(path.join(root,'web',name),name);
copy(path.join(root,'android/res/drawable-nodpi/icon.png'),'icon.png');
const head=`<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png">
<link rel="stylesheet" href="launch.css">
<meta name="description" content="Juega RPmods Fighters Bloom en tu navegador. Elige una de cinco peleadoras y entrena o desafía a la CPU.">`;
const cover=read('web/cover.html').replaceAll('@VERSION@',version);
const html=document.replace('</head>',head+'</head>')
 .replace('</main>','</main>\n'+cover+'<script src="launch.js"></script>')
 .replace('<video ','<video hidden ').replace('<button id="skip"','<button hidden id="skip"');
fs.writeFileSync(path.join(out,'index.html'),html);
console.log('Bloom '+version+' · '+assets.length+' recursos del juego en dist/web');
