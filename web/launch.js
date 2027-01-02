'use strict';
// The cover owns the first gesture so browsers can start audio and video.
window.webLauncher=(()=>{
 const el=id=>document.getElementById(id);
 const cover=el('cover'),enter=el('begin'),status=el('launchStatus');
 const expand=el('expand'),guide=el('help'),rotate=el('rotate');
 const portrait=matchMedia('(orientation: portrait) and (pointer: coarse)');
 const touch=matchMedia('(pointer: coarse)').matches;
 let started=false,ready=false,begin;
 const hint=()=>portrait.matches?'Gira el dispositivo para jugar en horizontal':
  touch?'Toca para jugar con sonido':'Enter para iniciar   ·   F para pantalla completa';
 function layout(){
  rotate.hidden=!started||!portrait.matches;
  if(!rotate.hidden&&mode==='fight')pause();
  if(ready&&!started)status.textContent=hint()
 }
 portrait.addEventListener('change',layout);
 async function fullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen()
  }catch{
   if(!started)status.textContent='Pantalla completa no disponible. Puedes jugar en esta ventana.'
  }
 }
 expand.hidden=!document.fullscreenEnabled;
 expand.onclick=fullscreen;
 document.addEventListener('fullscreenchange',()=>{
  expand.setAttribute('aria-pressed',String(!!document.fullscreenElement))
 });
 el('guide').onclick=()=>guide.showModal();
 enter.onclick=()=>{
  if(!ready||started||guide.open)return;
  if(portrait.matches){rotate.hidden=false;return}
  started=true;cover.hidden=true;begin()
 };
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||guide.open)return;
  if(e.code==='KeyF'&&document.fullscreenEnabled){
   e.stopImmediatePropagation();e.preventDefault();
   if(!e.repeat)fullscreen();
   return
  }
  if(!started){
   if(e.code==='Enter'&&e.target===document.body&&!e.repeat)enter.click();
   e.stopImmediatePropagation();return
  }
  if(!rotate.hidden){e.stopImmediatePropagation();return}
  if(e.code==='KeyH'||e.code==='KeyP'){
   e.stopImmediatePropagation();e.preventDefault();
   if(e.repeat)return;
   if(e.code==='KeyP')pause();
   else{resetKeys();api.hidePad=!api.hidePad}
  }
 },true);
 window.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.pointerType==='pen')api.hidePad=false
 },true);
 const api={
  hidePad:!touch,
  progress(n,total){
   const percent=Math.floor(n*100/total);
   enter.style.setProperty('--loaded',percent+'%');
   status.textContent='Cargando recursos · '+percent+' %'
  },
  start(){
   return new Promise(resolve=>{
    begin=resolve;ready=true;
    enter.disabled=false;enter.firstElementChild.textContent='INICIAR';layout()
   })
  },
  failed(error){
   console.error(error);
   cover.hidden=false;ready=false;started=false;rotate.hidden=true;
   enter.disabled=false;enter.firstElementChild.textContent='REINTENTAR';
   status.textContent='Error de carga. Comprueba tu conexión y vuelve a intentarlo.';
   enter.onclick=()=>location.reload()
  }
 };
 return api
})();
