globalThis.initQuoteModel = function({catalogue,plurals,advisor,samplePrice,presets}){
 const intro='El equipo es inalámbrico y no requiere obras ni preinstalación. Personalizamos la instalación según tus necesidades de seguridad y te enseñamos a utilizar la alarma desde el primer día.';
 const terms='La aplicación de la presente oferta está sujeta a informe de riesgos por parte de Securitas Direct. Documento sin carácter contractual. En caso de que el cliente se beneficie de una promoción de captación, vinculada o no a un plan de precios específico o a la aplicación de descuentos, se compromete a permanecer de alta durante el periodo indicado. Si el cliente causa baja anticipada, deberá abonar a Securitas Direct el importe de la promoción estipulado en las condiciones particulares, calculado en función del tiempo restante hasta la finalización del periodo inicial del contrato.';
 const shortTerms=terms.split(' En caso de')[0];
 function iso(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
 function dates(){const today=new Date(),end=new Date(today);end.setDate(end.getDate()+8);return {date:iso(today),until:iso(end)}}
 const row=(id,qty=catalogue[id][4]||1)=>({id,qty,name:catalogue[id][2],desc:catalogue[id][3]});
 const emptyPrice={installOld:'',install:'',monthlyOld:'',monthly:''};
 const mainName=type=>type==='home'?'Kit PreSense':'Alarma PreSense';
 const fullName='Sistema Anti-Inhibición Full PreSense';
 const equipmentName=q=>mainName(q.type)+(q.anti?' + '+fullName:'');
 const partKeys=q=>q.anti?['primary','full']:['primary'];
 const partName=(type,k)=>k==='primary'?mainName(type):'Full PreSense';
 const partsFor=type=>({primary:{...presets[type].primary},full:{...presets[type].full}});
 const defaults=type=>({vat:type==='home'?'IVA incluido':'IVA no incluido',months:type==='home'?'24':'36'});
 // El campo de oferta es el precio final de ese concepto. Cero es un importe válido.
 function partPrice(part,key){
  const standard=Doc.cents(part[key]),offer=part[key+'Offer'];
  const hasOffer=Boolean(Doc.clean(offer));
  const now=hasOffer?Doc.cents(offer):standard;
  const error=standard==null&&(Doc.clean(part[key])||!hasOffer)?key:now==null?key+'Offer':null;
  return {standard,now:error?null:now,old:!error&&standard!=null&&now<standard?standard:null,error}
 }
 function syncPrices(q){
  if(!q.byPart)return;
  for(const key of ['install','monthly']){
   const items=partKeys(q).map(k=>partPrice(q.parts[k],key));
   const now=items.some(p=>p.error)?null:items.reduce((sum,p)=>sum+p.now,0);
   const usual=items.reduce((sum,p)=>sum+(p.standard??p.now??0),0);
   q[key]=now==null?'':Doc.money(now).replace(' €','');
   q[key+'Old']=now!=null&&usual>now?Doc.money(usual).replace(' €',''):'';
  }
 }
 function restore(q){
  Object.assign(q,defaults(q.type),{setup:presets[q.type].setup,parts:partsFor(q.type),byPart:true,example:false,anti:true});
  if(q.terms===shortTerms)q.terms=terms;
  syncPrices(q);
 }
 function products(example=false){
  return {base:catalogue.flatMap((it,id)=>it[4]?[row(id)]:[]),extras:example?[row(2,3),row(3,2)]:[]}
 }
 function fresh(ref,type='business',profile=advisor,style='modern',example=false){
  const q={uid:'',ref,type,name:'',phone:'',email:'',address:'',contactName:'',...dates(),
   ...products(example&&type==='business'),headline:'Oferta especial',style,photo:true,notes:'',intro,terms,advisor:{...profile}};
  restore(q);
  return q
 }
 // No reescribir los presupuestos emitidos ni los importes personalizados de un borrador anterior.
 function updateDraft(q,type=q.type){
  if(q.uid)return;
  if(q.byPart&&q.setup==null)q.setup=presets[type].setup;
  if(q.byPart!=null)return;
  const matches=prices=>Object.keys(emptyPrice).every(k=>q[k]===prices[k]);
  const demo=q.example&&matches(samplePrice);
  if(!demo&&!matches(emptyPrice))return;
  if(demo&&JSON.stringify(q.extras)===JSON.stringify(products(true).extras))q.extras=[];
  const def=defaults(type);
  if(q.months==='24')q.months=def.months;
  if(q.vat==='IVA incluido')q.vat=def.vat;
  q.parts=partsFor(type);q.setup=presets[type].setup;q.byPart=true;q.example=false;
  syncPrices(q)
 }
 globalThis.Model={catalogue,plurals,shortTerms,intro,terms,advisor,dates,row,products,fresh,emptyPrice,
  mainName,fullName,equipmentName,partName,partKeys,partsFor,partPrice,syncPrices,updateDraft,restore};
};
