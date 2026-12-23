globalThis.initQuoteModel = function({catalogue,plurals,advisor,samplePrice}){
 const intro='El equipo es inalámbrico y no requiere obras ni preinstalación. Personalizamos la instalación según tus necesidades de seguridad y te enseñamos a utilizar la alarma desde el primer día.';
 const terms='La aplicación de la presente oferta está sujeta a informe de riesgos por parte de Securitas Direct. Documento sin carácter contractual. En caso de que el cliente se beneficie de una promoción de captación, vinculada o no a un plan de precios específico o a la aplicación de descuentos, se compromete a permanecer de alta durante el periodo indicado. Si el cliente causa baja anticipada, deberá abonar a Securitas Direct el importe de la promoción estipulado en las condiciones particulares, calculado en función del tiempo restante hasta la finalización del periodo inicial del contrato.';
 const shortTerms=terms.split(' En caso de')[0];
 function iso(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
 function dates(){const today=new Date(),end=new Date(today);end.setDate(end.getDate()+8);return {date:iso(today),until:iso(end)}}
 const row=(id,qty=catalogue[id][4]||1)=>({id,qty,name:catalogue[id][2],desc:catalogue[id][3]});
 const emptyPrice={installOld:'',install:'',monthlyOld:'',monthly:''};
 function products(example=false){
  return {base:catalogue.flatMap((it,id)=>it[4]?[row(id)]:[]),extras:example?[row(2,3),row(3,2)]:[],...(example?samplePrice:emptyPrice),example,anti:true}
 }
 function fresh(ref,type='business',profile=advisor,style='modern',example=false){
  return {uid:'',ref,type,name:'',phone:'',email:'',address:'',contactName:'',...dates(),
   ...products(example&&type==='business'),headline:'Oferta especial',vat:'IVA incluido',style,photo:true,notes:'',intro,terms,months:'24',advisor:{...profile}};
 }
 globalThis.Model={catalogue,plurals,shortTerms,intro,terms,advisor,dates,row,products,fresh,samplePrice,emptyPrice};
};
