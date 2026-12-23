/* Instalación opcional. En Safari y en visores integrados se muestran los pasos manuales. */
(() => {
 'use strict';
 const el=id=>document.getElementById(id);
 for(const it of document.querySelectorAll('[data-icon]')){
  it.insertAdjacentHTML('afterbegin','<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(window.glyphs?.[it.dataset.icon]||'')+'</svg>');
 }
 const install=el('installApp'), dialog=el('installGuide'), done=el('installConfirm');
 const status=el('installStatus'),copy=el('copyAppLink'),manual=el('installManual');
 const standalone=matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
 const link=new URL('./',document.baseURI).href;
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(navigator.userAgent);
 let pending=null, installed=false, working=false, available=false, notice='';
 const isApp=()=>installed||standalone.matches||navigator.standalone===true;
 function refresh(){
  install.hidden=isApp();
  if(install.hidden&&dialog.open)dialog.close();
  if(el('offlineNote'))el('offlineNote').hidden=navigator.onLine;
  if(!dialog.open)return;
  done.textContent=pending?'Instalar ahora':'Entendido';
  manual.hidden=!!pending;
  status.textContent=notice||(available?'Listo para trabajar sin conexión en este navegador.':'Para usar la app sin conexión, abre la web con internet y espera a que se guarden sus recursos.');
  status.dataset.state=available&&!notice?'ready':'info';
 }
 function instructions(){
  const ua=navigator.userAgent;
  let title,steps;
  if(ios){
   title='En Safari para iPhone o iPad';
   steps=['Abre esta página en Safari. Si estás dentro de otra aplicación, copia el enlace y ábrelo allí.',
    'Toca Compartir y elige «Añadir a pantalla de inicio».',
    'Activa «Abrir como app web» si aparece y toca «Añadir».'];
  }else if(android){
   if(/SamsungBrowser/i.test(ua)){
    title='En Samsung Internet';
    steps=['Abre el menú ☰ de Samsung Internet.',
     'Elige «Añadir página a» y después «Pantalla de inicio», o pulsa «Instalar aplicación» si aparece.',
     'Confirma la instalación. También puedes abrir el enlace en Chrome.'];
   }else{
    title='En Chrome para Android';
    steps=['Abre el enlace en Chrome. Si estás en otra app, usa «Copiar enlace» y pégalo en Chrome.',
      'Toca el menú ⋮ y elige «Instalar aplicación», «Instalar y crear acceso directo» o «Añadir a pantalla de inicio».',
      'Pulsa «Instalar» y confirma. Si la opción tarda en salir, usa la web unos segundos y vuelve a intentarlo.'];
   }
  }else if(/Macintosh/.test(ua)&&/Version\/.*Safari/.test(ua)){
   title='En Safari para Mac';
   steps=['Abre esta página en Safari.','En el menú Archivo elige «Añadir al Dock» y confirma con «Añadir».'];
  }else{
   title='En Chrome o Edge';
   steps=['Abre esta web en Chrome o Edge.',
    'Pulsa el icono de instalación de la barra de direcciones o busca la opción de instalar esta página en el menú del navegador.',
    'Confirma con «Instalar». Si la app ya está instalada, ábrela desde tus aplicaciones.'];
  }
  el('installPlatform').textContent=title;
  el('installSteps').replaceChildren(...steps.map(msg=>{const li=document.createElement('li');li.textContent=msg;return li}));
 }
 function guide(message=''){
  if(isApp())return;
  notice=message;
  el('installUrlBox').hidden=true;
  instructions();
  if(!dialog.open)dialog.showModal();
  refresh();
 }
 async function start(){
  if(working||isApp())return;
  if(!pending){guide();return}
  const event=pending;
  pending=null;working=true;
  if(dialog.open)dialog.close();
  try{
   // La solicitud debe partir del toque del usuario.
   const result=await event.prompt();
   const choice=result||await event.userChoice;
   if(choice?.outcome==='accepted')installed=true;
  }catch{
   guide('El navegador no ha podido abrir la instalación automática. Puedes usar su menú.');
  }finally{working=false;refresh()}
 }
 window.addEventListener('beforeinstallprompt',event=>{
  if(isApp())return;
  event.preventDefault();
  pending=event;
  refresh();
 });
 window.addEventListener('appinstalled',()=>{installed=true;pending=null;refresh()});
 install.addEventListener('click',start);
 done.addEventListener('click',()=>pending?start():dialog.close());
 el('closeInstall').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
 copy.addEventListener('click',async()=>{
  try{
   await navigator.clipboard.writeText(link);
   notice='Enlace copiado. Ábrelo en '+(ios?'Safari.':android?'Chrome.':'tu navegador.');
  }catch{
   const input=el('installUrl');
   el('installUrlBox').hidden=false;
   input.value=link;
   input.focus();input.select();
   notice='Copia el enlace seleccionado y ábrelo en tu navegador.';
  }
  refresh()
 });
 for(const type of ['online','offline','pageshow','editor-ready'])window.addEventListener(type,refresh);
 if(standalone.addEventListener)standalone.addEventListener('change',refresh);
 else if(standalone.addListener)standalone.addListener(refresh);
 const supported=window.isSecureContext&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol);
 function unavailable(){
  if(!available){notice='No se ha podido guardar la web para usarla sin conexión. Puedes seguir utilizándola con internet.';refresh()}
 }
 function register(){
  if(!supported)return;
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
   const worker=reg.installing;
   if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!reg.active)unavailable()});
   return navigator.serviceWorker.ready;
  }).then(reg=>{
   if(reg.scope===link){available=true;notice='';refresh()}
  }).catch(unavailable)
 }
 window.addEventListener('online',()=>{if(!available)register()});
 if(supported)register();
 refresh();
})();
