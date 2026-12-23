/* Catálogo de la tabla aportada. Precios en céntimos. Un hueco nunca se interpreta como 0 €. */
(function(){
'use strict';
const entries=[
 // Clave, descripción, bajo, medio, alto, cuota, pictograma.
 ['sentinel','Alarma Sentinel',79,109,129,2.50,'Shield'],
 ['arloOut','Cámara Arlo Essential Exterior',129,149,199,5,'Cctv'],
 ['arloIn','Cámara Arlo Essential Interior',69,99,129,4,'Camera'],
 ['lock','Cerradura',149,199,null,4,'LockKeyhole'],
 ['smoke','Detector de humo',39,59,79,2,'AlarmSmoke'],
 ['shock','Detector Shocksensor',39,49,59,1.50,'DoorOpen'],
 ['hub','Estación base Arlo (HUB)',39,null,null,0,'Router'],
 ['photo','Fotodetector',79,109,129,3,'Scan'],
 ['reader','Lector de entrada',59,79,99,2,'Tablet'],
 ['keys','Llaves inteligentes',2,5,10,0,'KeyRound'],
 ['remotes','Mandos a distancia',35,45,69,0,'Radio'],
 ['outside','Panel de control exterior',49,null,null,0,'PanelTop'],
 ['solar','Panel Solar Arlo Essential',29,null,null,0,'Zap'],
 ['perimeter','Perimetral',139,159,199,4,'Scan'],
 ['sos','Pulsador SOS',39,59,79,2,'Bell'],
 ['nfc','Stickers (Etiqueta NFC)',2,5,10,0,'Tag'],
 ['zero','Zerovisión',129,149,199,3,'Shield'],
 ['lockPanel','Cerradura + Panel exterior',149,199,null,4,'LockKeyhole'],
 ['lockFull','Cerradura, Panel y stickers',149,null,null,4,'KeySquare'],
 ['exterior1','Pack Arlo Essential Exterior',129,149,199,5,'Cctv'],
 ['exterior2','Pack Arlo Essential Exterior 2',199,249,299,9,'Cctv'],
 ['exterior3','Pack Arlo Essential Exterior 3',269,299,349,12,'Cctv'],
 ['exterior4','Pack Arlo Essential Exterior 4',329,349,399,15,'Cctv'],
 ['exterior5','Pack Arlo Essential Exterior 5',419,449,499,18,'Cctv'],
 ['exterior6','Pack Arlo Essential Exterior 6',499,529,549,21,'Cctv'],
 ['interior3','Pack Arlo Essential Interior 3',159,199,249,10,'Camera'],
 ['blind3','Pack Blindaje de accesos x3',99,129,null,4,'DoorOpen'],
 ['blind4','Pack Blindaje de accesos x4',99,129,null,4,'DoorOpen'],
 ['blind5','Pack Blindaje de accesos x5',99,129,null,4,'DoorOpen'],
 ['blind6','Pack Blindaje de accesos x6',99,129,null,4,'DoorOpen'],
 ['protection','Pack Protección Exterior',239,279,329,9,'ShieldCheck'],
 ['perimeter2','Pack Perimetral x2',269,299,349,7,'Scan'],
 ['photo2','Pack Fotodetector x2',149,179,199,5,'Scan'],
 ['panelNfc','Panel exterior y stickers',49,null,null,0,'PanelTop']
];
const list=entries.map(([key,name,l,m,h,fee,icon],i)=>({
 key,name,icon,group:i<17?'extras':'packs',amounts:[l,m,h].map(n=>n==null?null:Math.round(n*100)),fee:Math.round(fee*100)
}));
const byKey=Object.fromEntries(list.map(row=>[row.key,row]));
const bands=['Bajo','Medio','Alto'];
const rules={only:'interior3',sos:'zero',vat:'21'};
const fresh=()=>({...rules,items:[],mode:'detail',appendix:'off',hub:false});
const get=q=>q.rates||fresh();
function init(q){
 const r=q.rates={...fresh(),...q.rates};
 if(!Array.isArray(r.items))r.items=[];
 if(r.mode!=='detail'&&r.appendix==='priced')r.appendix='names';
 return r
}
function only(q,key){
 return ['interior3','blind3'].includes(key)&&[key,'both'].includes(get(q).only)
}
const forbidden=(q,key)=>q.type==='home'&&only(q,key);
const fee=(q,key)=>key==='sos'&&q.type==='business'&&get(q).sos==='zero'?0:byKey[key].fee;
const unit=(key,tier)=>tier==='free'?null:byKey[key]?.amounts[Number(tier)]??null;
const short=n=>n==null?'—':(n/100).toFixed(2).replace(/0+$/,'').replace(/\.$/,'').replace('.',',')+' €';
function rateValue(q){
 const value=String(get(q).vat).trim().replace(',','.');
 return /^\d{1,3}(\.\d{0,2})?$/.test(value)&&Number(value)<=100?Math.round(Number(value)*100):null
}
function summary(q){
 const cfg=get(q),biz=q.type==='business';
 let charge=0,feeTotal=0;
 const lines=cfg.items.map(item=>{
  const product=byKey[item.key],qty=item.qty,each=unit(item.key,item.tier),included=item.tier==='free';
  const cost=each==null?0:each*qty,monthly=included?0:fee(q,item.key)*qty;
  charge+=cost;feeTotal+=monthly;
  return {...item,product,each,included,cost,monthly}
 });
 const paid=lines.some(i=>!i.included),tax=rateValue(q);
 const direction=paid?(biz&&q.vat==='IVA incluido'?1:!biz&&q.vat==='IVA no incluido'?-1:0):0;
 const validTax=!direction||tax!=null;
 const toOffer=n=>!validTax?null:direction===1?Math.round(n*(10000+tax)/10000):direction===-1?Math.round(n*10000/(10000+tax)):n;
 const netTag=biz?'sin IVA':'con IVA';
 return {lines,paid,charge,feeTotal,install:toOffer(charge),monthly:toOffer(feeTotal),direction,tax,validTax,netTag,
   hubNeeded:lines.some(i=>i.key==='arloOut')&&!lines.some(i=>i.key==='hub')&&
    ![...(q.base||[]),...(q.extras||[])].some(x=>/\bHUB\b|estación base arlo/i.test(x.name)),
   blocked:lines.some(i=>forbidden(q,i.key)),
   invalid:lines.some(i=>!i.included&&i.each==null||!Number.isInteger(i.qty)||i.qty<1||i.qty>99)}
}
function warn(q){
 const r=get(q),s=summary(q);
 if(s.blocked)return 'Hay un pack reservado a negocios. Quítalo o revisa las condiciones de la tabla.';
 if(s.invalid)return 'Selecciona una tarifa disponible y entre 1 y 99 unidades por producto.';
 if(s.hubNeeded&&!r.hub)return 'La cámara Arlo Exterior individual requiere un HUB en el kit. Añádelo o confirma que ya está incluido.';
 if(r.mode!=='none'&&!s.validTax)return 'Indica el porcentaje de IVA para convertir los precios de la tabla.';
 if(r.mode!=='none'&&s.paid&&!['IVA incluido','IVA no incluido','Exento de IVA'].includes(q.vat))
  return 'Elige IVA incluido o IVA no incluido en la oferta para combinar sus importes con los de la tabla.';
 return ''
}
globalThis.Rates={list,byKey,bands,fresh,init,get,only,forbidden,fee,unit,short,summary,warn};
})();
