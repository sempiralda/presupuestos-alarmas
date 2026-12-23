/* El PIN permanece en este navegador. Solo se conserva una clave no exportable tras autenticar el contenido. */
(() => {
 'use strict';
 const el=id=>document.getElementById(id);
 const area=el('access'),gate=el('gate'),form=el('unlockForm'),pin=el('passcode');
 const submit=el('submitCode'),error=el('unlockError'),digits=Array.from(form.querySelectorAll('.pin-cells i'));
 const namespace='presupuestos-alarmas:acceso:'+new URL('./',document.baseURI).pathname;
 const bundle=globalThis.quoteBundle;
 const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 let unlocked=false,remembered=false,working=false,channel;
 try{channel=new BroadcastChannel(namespace)}catch{}
 const current=()=>bundle.salt;
 // Esperar al commit de la transacción permite cerrar la pestaña en cuanto se ve el editor.
 function deviceKey(action,key){
  return new Promise((resolve,reject)=>{
   const open=indexedDB.open(namespace,1);
   open.onupgradeneeded=()=>open.result.createObjectStore('access');
   open.onerror=()=>reject(open.error);
   open.onblocked=()=>reject(new Error('Almacenamiento bloqueado'));
   open.onsuccess=()=>{
    const db=open.result;
    try{
     const tx=db.transaction('access',action==='get'?'readonly':'readwrite');
     const store=tx.objectStore('access');
     const request=action==='get'?store.get(current()):action==='put'?store.put(key,current()):store.clear();
     tx.oncomplete=()=>resolve(request.result);
     tx.onabort=()=>reject(tx.error);
    }catch(err){reject(err)}finally{db.close()}
   };
  });
 }
 async function derive(code){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(bundle.salt),iterations:600000},
   base,{name:'AES-GCM',length:256},false,['decrypt']);
 }
 async function decrypt(key){
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(bundle.iv)},key,bytes(bundle.data));
  return JSON.parse(new TextDecoder().decode(raw));
 }
 function resetPage(){
  document.body.style.visibility='hidden';
  location.reload();
 }
 async function lockApp(){
  if(remembered)await deviceKey('clear');
  try{channel?.postMessage('lock')}catch{}
  resetPage();
 }
 if(channel)channel.onmessage=event=>{if(event.data==='lock'&&(unlocked||working))resetPage()};
 // Volver con el botón Atrás tampoco debe recuperar una sesión cerrada desde otra pestaña.
 async function checkSession(){
  if(!unlocked||!remembered)return;
  try{if(!await deviceKey('get'))return resetPage()}catch{return resetPage()}
  document.body.style.visibility='';
 }
 addEventListener('pagehide',ev=>{
  if(unlocked&&ev.persisted)document.body.style.visibility='hidden';
  else if(!unlocked)pin.value='';
 });
 addEventListener('pageshow',ev=>{
  if(ev.persisted){
   if(unlocked&&!remembered)return resetPage();
   if(unlocked)checkSession();else redraw();
  }
 });
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkSession()});
 function mount(data){
  initQuoteModel(data);
  initQuoteRates(data.entries);
  const template=el('editorTemplate');
  template.content.querySelector('.actions').prepend(el('installApp'));
  pin.value='';
  area.replaceWith(template.content);
  template.remove();
  startQuote(lockApp,remembered);
  unlocked=true;
  window.dispatchEvent(new Event('editor-ready'));
 }
 function failure(){
  if(!area.isConnected){
   document.body.replaceChildren(area);
   document.body.style.visibility='';
  }
  el('boot').hidden=true;
  gate.hidden=true;
  el('bootIssue').hidden=false;
 }
 el('retryAccess').addEventListener('click',()=>location.reload());
 function redraw(){
  pin.value=pin.value.replace(/[^0-9]/g,'').slice(0,6);
  digits.forEach((slot,i)=>{
   slot.classList.toggle('filled',i<pin.value.length);
   slot.classList.toggle('active',i===Math.min(pin.value.length,5));
  });
 }
 function pending(value){
  working=value;
  submit.disabled=value;
  pin.readOnly=value;
  submit.querySelector('span').textContent=value?'Comprobando…':'Desbloquear';
  form.setAttribute('aria-busy',String(value));
 }
 function warn(text){
  pin.setAttribute('aria-invalid','true');
  error.textContent=text;
  pin.focus();
 }
 pin.addEventListener('input',()=>{
  error.textContent='';
  pin.removeAttribute('aria-invalid');
  redraw();
 });
 pin.addEventListener('click',()=>pin.setSelectionRange(pin.value.length,pin.value.length));
 form.addEventListener('submit',async ev=>{
  ev.preventDefault();
  if(working||unlocked)return;
  redraw();
  if(pin.value.length!==6)return warn('Introduce los 6 dígitos del PIN.');
  error.textContent='';
  pending(true);
  let key,data;
  try{
   key=await derive(pin.value);
   data=await decrypt(key);
  }catch(err){
   pin.value='';
   redraw();pending(false);
   if(err.name==='OperationError')warn('PIN incorrecto. Inténtalo de nuevo.');
   else failure();
   return;
  }
  pin.value='';
  pin.blur();
  try{await deviceKey('put',key);remembered=true}catch{remembered=false}
  try{mount(data)}catch{failure()}
 });
 async function boot(){
  if(!window.isSecureContext||!globalThis.crypto?.subtle||!bundle?.data||
   !globalThis.startQuote||!globalThis.initQuoteModel||!globalThis.initQuoteRates||!globalThis.Doc)return failure();
  let key,data;
  try{key=await deviceKey('get')}catch{
   el('rememberNote').textContent='El navegador ha bloqueado el almacenamiento. El acceso solo durará esta sesión.';
  }
  if(key){
   try{data=await decrypt(key)}catch{}
   if(data){remembered=true;mount(data);return}
  }
  pin.value='';redraw();
  el('boot').hidden=true;
  gate.hidden=false;
 }
 boot().catch(failure);
})();
