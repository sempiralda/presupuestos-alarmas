/* Catálogo de la tabla aportada. Precios en céntimos. Un hueco nunca se interpreta como 0 €. */
globalThis.initQuoteRates = function(entries){
'use strict';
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
};
