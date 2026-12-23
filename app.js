globalThis.startQuote = function(lockApp,remembered){
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const {safe:e,money,cents,prices,date,clean}=Doc, {catalogue,fresh}=Model;
const form=$('#form'),dialog=$('#dialog'),builder=$('#builder');
const clone=v=>JSON.parse(JSON.stringify(v));
let storeOK=true,saveTimer,toastTimer,modalAction=null,afterDiscard=null;
const storageKey='alarmas.jc.v1.';
function read(key,fallback){
 try{const item=localStorage.getItem(storageKey+key);return item?JSON.parse(item):fallback}
 catch{storeOK=false;return fallback}
}
function persist(key,data){
 try{localStorage.setItem(storageKey+key,JSON.stringify(data));return true}
 catch{storeOK=false;showStorageWarning();return false}
}
function showStorageWarning(){
 $('#storageHint').textContent='El navegador no ha podido guardar los cambios. Descarga el PDF antes de salir.';
 $('#storageHint').style.color='var(--active)';
}
let records=read('quotes',[]),profile=read('profile',Model.advisor),draft=read('draft',null);
function nextRef(){
 let i=records.reduce((n,r)=>Math.max(n,Number(/^PRE-(\d+)$/i.exec(r.data.ref)?.[1])||0),0)+1;
 return 'PRE-'+String(i).padStart(3,'0')
}
let q=draft?.q||fresh(nextRef(),'business',profile,read('style','modern')),other=draft?.other||{};
if(draft&&!q.uid){
 Model.updateDraft(q);
 for(const [type,variant] of Object.entries(other))Model.updateDraft(variant,type)
}
let dirty=draft?.dirty||false,tab='base',more=false,zoom=100,pages=[],currentEdit=null,renderFrame=0;
const dataKeys=['parts','byPart','setup','base','extras','installOld','install','monthlyOld','monthly','anti','example','contactName','notes','months','terms','intro','headline','vat','rates'];
const defaultOpen={customer:true,equipment:true,offer:true,advisor:false,terms:false};
let expanded={...defaultOpen};
const getProp=(key,obj=q)=>key.split('.').reduce((value,k)=>value[k],obj);
const setProp=(key,val,obj=q)=>{
 const path=key.split('.'),last=path.pop();
 path.reduce((value,k)=>value[k],obj)[last]=val
};
function icon(name){return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(glyphs[name]||'')+'</svg>'}
$$('[data-icon]').filter(n=>!n.querySelector('svg')).forEach(n=>n.insertAdjacentHTML('afterbegin',icon(n.dataset.icon)));
const shareOK=typeof navigator.share==='function'&&typeof File==='function';
if(!shareOK)$$('.share').forEach(el=>el.hidden=true);
function toast(message,error=false){
 const el=$('#toast');clearTimeout(toastTimer);
 el.innerHTML=icon(error?'CircleAlert':'CircleCheck')+'<span>'+e(message)+'</span>';el.className=error?'show error':'show';
 toastTimer=setTimeout(()=>el.className='',3600)
}
function keep(){clearTimeout(saveTimer);saveTimer=null;persist('draft',{q,other,dirty})}
function change(){
 dirty=true;clearTimeout(saveTimer);saveTimer=setTimeout(keep,200);
 if(!renderFrame)renderFrame=requestAnimationFrame(()=>{renderFrame=0;preview()})
}
function preview(){
 pages=Doc.compose(q);
 $('#paper').innerHTML=pages.map((page,i)=>Doc.svg(page,i)).join('');
 $('#paperInfo').innerHTML='A4 &nbsp;·&nbsp; '+pages.length+(pages.length===1?' página':' páginas')+(q.example?' &nbsp;·&nbsp; <button class="link neutral" data-act="edit-price">Editar precios del ejemplo</button>':'');
 $('#style').value=q.style;
 updatePricing()
}
function field(key,label,placeholder='',opt={}){
 const type=opt.type||'text',val=opt.value!==undefined?opt.value:getProp(key);
 return '<label class="field '+(opt.cls||'')+'"><span>'+e(label)+'</span><span class="inputwrap">'+(opt.icon?icon(opt.icon):'')+
 '<input type="'+type+'" data-key="'+key+'" name="'+key+'" aria-label="'+e(opt.aria||label)+'" placeholder="'+e(placeholder)+'" value="'+e(val)+'" maxlength="'+(opt.max||110)+'" '+(opt.extra||'')+' '+(opt.currency?'inputmode="decimal" class="currency"':'')+'>'+(type==='date'?'<span class="date-display" aria-hidden="true">'+e(date(val))+'</span>':opt.currency?'<span class="suffix">€</span>':'')+'</span></label>'
}
function textarea(key,label,placeholder='',max=900,rows=3,value){
 return '<label class="field wide"><span>'+e(label)+'</span><textarea rows="'+rows+'" data-key="'+key+'" maxlength="'+max+'" placeholder="'+e(placeholder)+'" style="min-height:'+Math.max(76,rows*22+20)+'px">'+e(value!==undefined?value:getProp(key))+'</textarea></label>'
}
function selectField(key,label,opts,value,cls=''){
 return '<label class="field '+cls+'"><span>'+e(label)+'</span><span class="selectwrap"><select data-key="'+key+'">'+opts.map(([key,text])=>'<option value="'+e(key)+'" '+(String(key)===String(value)?'selected':'')+'>'+e(text)+'</option>').join('')+'</select>'+icon('ChevronDown')+'</span></label>'
}
function check(key,label){return '<label class="check wide"><input type="checkbox" data-key="'+key+'" '+(getProp(key)?'checked':'')+'><span>'+e(label)+'</span></label>'}
function action(act,txt,ic,cls='link',extra=''){
 return '<button type="button" class="'+cls+'" data-act="'+act+'" '+extra+'>'+(ic?icon(ic):'')+e(txt)+'</button>'
}
function symbol(act,ic,txt,extra='',cls=''){
 return action(act,'',ic,'iconbtn '+cls,'aria-label="'+e(txt)+'" title="'+e(txt)+'" '+extra)
}
function panel(key,title,ic,content,cls=''){
 return '<section class="panel '+cls+'" id="section-'+key+'"><button type="button" data-act="toggle" data-value="'+key+'" class="paneltitle" aria-expanded="'+expanded[key]+'" aria-controls="body-'+key+'"><span class="headtext">'+icon(ic)+e(title)+'</span>'+icon('ChevronDown')+'</button><div class="panelbody" id="body-'+key+'">'+content+'</div></section>'
}
function customer(){
 const biz=q.type==='business';
 return '<div class="grid">'+
  field('name',biz?'Nombre o razón social':'Nombre y apellidos',biz?'Ej. Talleres García, S. L.':'Ej. María García López',{cls:'wide',max:100})+
  field('phone','Teléfono','600 000 000',{type:'tel',icon:'Phone',max:32,cls:'contact-grid'})+
  field('email','Correo electrónico','cliente@ejemplo.com',{type:'email',icon:'Mail',max:115,cls:'contact-grid'})+
  field('date','Fecha de emisión','',{type:'date',icon:'CalendarDays',extra:'min="2000-01-01" max="2199-12-31"'})+
  field('until','Válido hasta','',{type:'date',icon:'CalendarDays',extra:'min="'+e(q.date)+'" max="2199-12-31"'})+
  '</div><div id="more">'+moreHTML()+'</div>'
}
function moreHTML(){
 const biz=q.type==='business';
 return action('more',more?'Ocultar datos adicionales':biz?'Añadir dirección y contacto':'Añadir dirección',more?'Minus':'Plus','link morefields','aria-expanded="'+more+'"')+
 (more?'<div class="grid">'+(biz?field('contactName','Persona de contacto','Nombre y apellidos',{cls:'wide',icon:'UserRound',max:90}):'')+field('address','Dirección de instalación','Calle, número y localidad',{icon:'MapPin',cls:'wide',max:165})+'</div>':'')
}
function tabText(name,key){
 const n=q[key].length;
 return '<button type="button" class="tab" data-act="tab" data-value="'+key+'" aria-pressed="'+(key===tab)+'">'+name+' <b>'+n+'</b></button>'
}
function equipment(){
 let html='<p id="equipmentLabel">'+e(Model.equipmentName(q))+'</p><div class="subbar"><div class="segmented" role="group" aria-label="Tipo de equipo">'+tabText('Equipo base','base')+tabText('Adicionales','extras')+'</div>'+action('add','Añadir','Plus')+'</div>';
 if(!q[tab].length)html+='<div class="empty">'+icon('PackagePlus')+'<h3>'+(tab==='extras'?'Sin elementos adicionales':'Sin dispositivos en el equipo base')+'</h3>'+action('add','Añadir dispositivo','Plus')+'</div>';
 q[tab].forEach((item,i)=>{
  const label=item.name===catalogue[item.id][2]?catalogue[item.id][1]:item.name;
  html+='<div class="row" data-index="'+i+'"><button class="rowname" type="button" data-act="edit" title="Editar '+e(item.name)+'"><span class="device">'+icon(catalogue[item.id][0])+'</span><span>'+e(label)+'</span>'+icon('Pencil')+'</button>'+
   '<div class="stepper">'+action('less','','Minus','','aria-label="Quitar una unidad de '+e(label)+'" '+(item.qty<=1?'disabled':''))+
   '<input type="number" step="1" inputmode="numeric" min="1" max="99" data-qty aria-label="Cantidad de '+e(label)+'" value="'+item.qty+'">'+
   action('moreqty','','Plus','','aria-label="Añadir una unidad de '+e(label)+'" '+(item.qty>=99?'disabled':''))+'</div>'+
   symbol('remove','Trash2','Eliminar '+label,'','trash')+'</div>'
 });
 if(tab==='base')html+='<div class="afterrows">'+check('anti',q.byPart?'Incluir el sistema Full PreSense en el precio y en el PDF':'Mostrar Full PreSense en el encabezado del PDF')+'</div>';
 html+='<div class="helper helper-line">'+icon('Info')+'<span>Pulsa en un dispositivo para editar su descripción. Los precios se ajustan en la oferta económica.</span></div>';
 return html
}
function priceRow(label,key){
 return '<span class="cost-name">'+label+'</span>'+
 field(key+'Old','Precio inicial','Opcional',{currency:true,max:14,aria:label+' · Precio inicial'})+
 field(key,'Precio final','0,00',{currency:true,max:14,cls:'final',aria:label+' · Precio final'})
}
function componentGrid(){
 const row=part=>{
  const label=Model.partName(q.type,part);
  const price=(key,title,promo=false)=>field('parts.'+part+'.'+key,title,promo?'Opcional':'0,00',{
   currency:true,max:13,aria:label+' · '+title,cls:promo?'price-offer':''
  });
  return '<section class="part-block" aria-label="'+e(label)+'">'+
   '<div class="part-heading"><h3>'+e(label)+'</h3>'+
   action('clear-offer','Quitar oferta','RotateCcw','link neutral','data-value="'+part+'" aria-label="Quitar oferta de '+e(label)+'" hidden')+'</div>'+
   '<div class="part-prices">'+price('install','Equipo')+price('monthly','Cuota mensual')+
   price('installOffer','Precio de oferta',true)+price('monthlyOffer','Cuota de oferta',true)+'</div></section>'
 };
 return Model.partKeys(q).map(row).join('')
}
function clearOffer(part){
 if(!q.byPart||!Model.partKeys(q).includes(part))return;
 for(const key of ['installOffer','monthlyOffer']){
  q.parts[part][key]='';
  form.querySelector('[data-key="parts.'+part+'.'+key+'"]').value=''
 }
 Model.syncPrices(q);change();
 form.querySelector('[data-key="parts.'+part+'.installOffer"]').focus({preventScroll:true});
}
function offer(){
 const single='<div class="prices"><span class="muted">Concepto</span><span class="muted">Precio inicial</span><span class="muted">Precio final</span>'+
  priceRow('Equipo','install')+priceRow('Cuota mensual','monthly')+'</div>';
 return '<div class="mode-menu"><div class="segmented" role="group" aria-label="Precios de la oferta base">'+
  ['Por producto','Precio global'].map((label,i)=>'<button type="button" class="tab" data-act="price-mode" data-value="'+i+'" aria-pressed="'+(Boolean(q.byPart)===(i===0))+'">'+label+'</button>').join('')+'</div></div>'+
  '<p id="baseHint" class="helper" hidden></p><p id="priceDescription" class="helper"></p>'+
  (q.byPart?componentGrid():single)+
  '<div class="setup-price"><div><strong>Instalación</strong><small>Pago único</small></div>'+
  field('setup','Instalación','Sin añadir',{currency:true,max:13,aria:'Precio de instalación · pago único'})+'</div>'+
  '<div class="base-total" id="partSum" aria-live="polite"></div><div id="savings" class="savings" hidden></div>'+
  '<div class="prices-nav plan-tools">'+action('restore-plan','Restablecer PreSense','RotateCcw')+action('reset-price','Borrar importes','Trash2','link neutral')+'</div>'+
  '<div class="grid spaced">'+field('headline','Título de la oferta','Oferta especial',{max:45})+
  selectField('vat','Impuestos',['IVA incluido','IVA no incluido','Exento de IVA','IGIC incluido','IGIC no incluido','Impuestos incluidos','Impuestos no incluidos',''].map(v=>[v,v||'Sin indicación']),q.vat)+
  field('months','Permanencia en meses','Sin indicar',{cls:'wide',type:'number',extra:'min="0" max="999" inputmode="numeric"'})+
  textarea('notes','Observaciones','Promociones, condiciones de pago u otros detalles',2200,3)+'</div>'
}
function refreshOffer(){
 $('#body-offer').innerHTML=offer();
 updateEquip();change()
}
function switchPricing(split){
 if(!!q.byPart===split)return;
 function apply(){
  if(!q.parts)q.parts=Model.partsFor(q.type);
  q.byPart=split;q.example=false;
  Model.syncPrices(q);refreshOffer()
 }
 if(!split)return apply();
 const test={...q,parts:q.parts||Model.partsFor(q.type),byPart:true};
 Model.syncPrices(test);
 if(['installOld','monthlyOld','install','monthly'].every(k=>cents(q[k])===cents(test[k])))return apply();
 modal('Usar precios por producto','<p>El desglose sustituirá los precios y descuentos globales. Se conservarán los extras y packs.</p>',{label:'Usar desglose',action:()=>{close();apply()}})
}
function restorePlan(){
 const start=fresh(q.ref,q.type);
 modal('Restablecer PreSense','<p>Se aplicarán los precios de '+e(Model.equipmentName(start))+', con '+start.months+' meses de permanencia y '+start.vat+'.</p><p>El equipo y la instalación suman '+money(Doc.basePrice(start,'install').now)+' y la cuota es de '+money(cents(start.monthly))+' al mes, antes de añadir extras y packs. Se conservarán los dispositivos y los datos del cliente.</p>',{
  label:'Restablecer',action:()=>{
   close();Model.restore(q);refreshOffer();$('#body-terms').innerHTML=termsHTML()
  }
 })
}
function updatePricing(){
 refreshRateTotals();
 const el=$('#priceDescription');if(!el)return;
 el.textContent=q.byPart?'Introduce el precio final de cada oferta. Deja el campo vacío para mantener el precio habitual.':q.example?'Importes del ejemplo de negocio.':'Indica el precio final del equipo y de la cuota. La instalación se suma aparte.';
 const [a,b]=prices(q),msg=[];
 const partSum=$('#partSum');
 if(partSum)partSum.innerHTML='<span>Total base</span><strong>'+money(Doc.basePrice(q,'install').now)+'</strong><strong>'+money(Doc.basePrice(q,'monthly').now)+'/mes</strong>';
 const setup=form.querySelector('input[data-key="setup"]');
 setup.setAttribute('aria-invalid',String(!!clean(q.setup)&&cents(q.setup)==null));
 if(q.byPart)for(const part of Model.partKeys(q)){
  const item=q.parts[part];
  const reset=form.querySelector('[data-act="clear-offer"][data-value="'+part+'"]');
  reset.hidden=!clean(item.installOffer)&&!clean(item.monthlyOffer);
  for(const key of ['install','monthly']){
   const p=Model.partPrice(item,key);
   for(const name of [key,key+'Offer']){
    const input=form.querySelector('[data-key="parts.'+part+'.'+name+'"]');
    input.setAttribute('aria-invalid',String(p.error===name));
   }
  }
 }
 const timing=q.months===''?'':Number(q.months)===0?'Sin permanencia':q.months+(Number(q.months)===1?' mes':' meses');
 const title=Model.mainName(q.type)+(q.anti?' + Full PreSense':'');
 $('#offerSummary').innerHTML='<span class="plan-lead"><strong>'+e(title)+'</strong>'+icon('Pencil')+'</span>'+
  '<span class="plan-figures"><span><small>Total inicial</small><b>'+money(a.now)+'</b></span><span><small>Cuota mensual</small><b>'+money(b.now)+'</b></span>'+
  (timing?'<span><small>Permanencia</small><b>'+e(timing)+'</b></span>':'')+'</span>'+
  '<small>'+e([q.vat,Rates.summary(q).paid?'Incluye extras y packs':''].filter(Boolean).join(' · '))+'</small>';
 if(a.old!=null)msg.push(money(a.old-a.now)+' en equipo e instalación');
 if(b.old!=null)msg.push(money(b.old-b.now)+' al mes');
 $('#savings').hidden=!msg.length;$('#savings').textContent='Ahorro de '+msg.join(' y ')+'.'
}

function advisorFields(){
 return '<div class="grid profile-grid">'+field('advisor.name','Nombre del asesor','Nombre y apellidos',{icon:'UserRound',cls:'wide',max:90})+
 field('advisor.phone','Teléfono','600 000 000',{type:'tel',icon:'Phone',max:32,cls:'contact-grid'})+
 field('advisor.email','Correo electrónico','asesor@ejemplo.com',{type:'email',icon:'Mail',max:115,cls:'contact-grid'})+
 check('advisor.qr','Incluir un QR de llamada si hay teléfono')+'</div>'
}
function termsHTML(){
 return '<div class="grid">'+
 textarea('intro','Presentación del sistema','Texto opcional al inicio del PDF',650,4)+
 textarea('terms','Condiciones de la oferta','Añade las condiciones aplicables',4200,7)+
 check('photo','Mostrar la imagen del equipo del documento de referencia')+'</div>'
}
function head(){
 $('#avatar').textContent=clean(profile.name).split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase()||'JC';
 $('#ref').textContent='N.º '+q.ref;$('#quoteTitle').textContent=q.uid?'Editar presupuesto':'Nuevo presupuesto';
 $$('.kind').forEach(el=>el.setAttribute('aria-pressed',el.dataset.value===q.type))
}
/* Catálogo de extras y packs, separado del equipo incluido. */
const groups=[['extras','Extras'],['packs','Packs']];
const priceModes=[['detail','Con precios'],['totals','Solo totales'],['none','Sin precios']];
const restrictions=[['interior3','Arlo Essential Interior 3'],['blind3','Blindaje de accesos x3'],['both','Ambos packs'],['off','Ninguno']];
const sosChoices=[['zero','0 € al mes'],['standard','2 € al mes']];
let rateGroup='extras',ruleOpen=false;
const rateFor=key=>q.rates.items.find(it=>it.key===key);
const rateIcon=p=>icon(glyphs[p.icon]?p.icon:p.group==='packs'?'Package':'ShieldCheck');
function ratePanel(){
 const cfg=q.rates,s=Rates.summary(q),full=cfg.mode==='detail';
 const options=[['off','No adjuntar'],...(full?[['priced','Con precios']]:[]),['names','Sin precios']];
 const quick=groups.map(([group,name])=>'<optgroup label="'+name+'">'+
  Rates.list.filter(p=>p.group===group).map(p=>{
   const disabled=Rates.forbidden(q,p.key),included=rateFor(p.key);
   return '<option value="'+p.key+'" '+(disabled||included?'disabled':'')+'>'+e(p.name)+(disabled?' · Solo negocio':included?' · Añadido':'')+'</option>'
  }).join('')+'</optgroup>').join('');
 const rows=s.lines.map(it=>{
  const p=it.product,k=it.key,attr='data-value="'+k+'"';
  const tiers=p.amounts.map((n,i)=>n==null?'':'<option value="'+i+'" '+(it.tier==i?'selected':'')+'>'+Rates.bands[i]+' · '+Rates.short(n)+'</option>').join('');
  return '<div class="picked" data-picked="'+k+'"><div class="picked-name"><span class="device">'+rateIcon(p)+'</span><div><b>'+e(p.name)+'</b><small>'+
   (Rates.forbidden(q,k)?'Solo negocio':it.included?'Incluido sin coste ni cuota':Rates.short(it.cost)+' de equipo · '+Rates.short(it.monthly)+'/mes')+'</small></div>'+
   symbol('rm-rate','Trash2','Eliminar '+p.name,attr,'trash')+'</div>'+
   '<div class="picked-controls"><span class="selectwrap"><select aria-label="Tarifa de '+e(p.name)+'" data-tier="'+k+'">'+tiers+
   '<option value="free" '+(it.included?'selected':'')+'>Sin precio</option></select>'+icon('ChevronDown')+'</span>'+
   '<div class="stepper">'+action('dec-rate','','Minus','',attr+' aria-label="Quitar una unidad de '+e(p.name)+'" '+(it.qty<2?'disabled':''))+
   '<input type="number" step="1" inputmode="numeric" min="1" max="99" data-rate-qty="'+k+'" aria-label="Unidades de '+e(p.name)+'" value="'+it.qty+'">'+
   action('inc-rate','','Plus','',attr+' aria-label="Añadir una unidad de '+e(p.name)+'" '+(it.qty>=99?'disabled':''))+'</div></div></div>'
 }).join('');
 const lines=s.lines.length;
 return '<div class="rate-head"><h2 class="headtext">'+icon('PackagePlus')+'Extras y packs</h2>'+action('rate-table','Tabla de precios','ClipboardList','btn tiny open-rate')+'</div>'+
 '<div class="panelbody"><span class="selectwrap rate-picker">'+icon('Plus')+'<select id="quickRate" aria-label="Añadir un extra o un pack"><option value="">Añadir un extra o un pack</option>'+quick+'</select>'+icon('ChevronDown')+'</span>'+
 (lines?'<div class="picked-list">'+rows+'</div>':'')+
 '<div id="rateHub" '+(!s.hubNeeded?'hidden':'')+'>'+check('rates.hub','El kit ya incluye el HUB Arlo')+action('rate-hub','Añadir HUB al presupuesto','Plus')+'</div>'+
 '<div class="rate-tax" id="rateTax" '+(!s.direction?'hidden':'')+'>'+field('rates.vat','IVA (%)','21',{max:6,extra:'inputmode="decimal"'})+
 '<span class="helper">'+(q.type==='business'?'Los importes de negocio van sin IVA. Se suma este porcentaje para combinarlos con la oferta con IVA.':'La tarifa de vivienda incluye IVA. Se descuenta este porcentaje para combinarla con la oferta sin IVA.')+'</span></div>'+
 '<div id="rateWarning" role="alert" hidden></div><div id="rateTotals" hidden></div>'+
 '<div id="baseExample" class="helper" hidden>El total incluye los importes de ejemplo del negocio. '+action('edit-price','Editar oferta base',null)+'</div>'+
 '<div class="grid rate-options">'+selectField('rates.mode','Precios en el PDF',priceModes,cfg.mode)+selectField('rates.appendix','Tabla completa',options,cfg.appendix)+'</div>'+
 (cfg.appendix!=='off'?'<div class="rate-annex">'+action('see-annex','Ver anexo en el PDF','Eye')+'</div>':'')+
 (!full?'<p class="helper price-hint">'+(cfg.mode==='none'?'El PDF oculta todos los importes automáticos.':'El PDF muestra solo los dos importes finales.')+' Revisa los precios escritos a mano en los textos.</p>':
 cfg.appendix==='priced'?'<p class="helper price-hint">El anexo muestra todas las tarifas disponibles, incluso las de los productos que añadas sin precio.</p>':
 lines?'<p class="helper price-hint">«Sin precio» incluye ese producto sin sumar equipo ni cuota.</p>':'')+
 '<details class="rate-rules" '+(ruleOpen?'open':'')+'><summary>'+icon('SlidersHorizontal')+'Condiciones de negocio'+icon('ChevronDown')+'</summary><div class="grid">'+
 selectField('rates.only','Pack solo para negocio',restrictions,cfg.only,'wide')+
 selectField('rates.sos','Cuota del pulsador SOS en negocio',sosChoices,cfg.sos,'wide')+
 '</div><p class="helper">En vivienda, el pulsador SOS tiene una cuota de 2 € al mes. El pack reservado se desactiva en el desplegable de vivienda.</p></details></div>'
}
function refreshRateTotals(){
 const s=Rates.summary(q),warn=Rates.warn(q),cfg=q.rates;
 $('#rateWarning').hidden=!warn;$('#rateWarning').textContent=warn;
 $('#rateHub').hidden=!s.hubNeeded;
 $('#rateTax').hidden=!s.direction;
 $('#rateTotals').hidden=!s.paid;
 $('#baseExample').hidden=!(q.example&&cfg.mode!=='none'&&(s.lines.length||cfg.appendix!=='off'));
 const [a,b]=prices(q);
 const total=(label,cost,fee)=>'<div class="rate-sum-line"><span>'+e(label)+'</span><b>'+money(cost)+'</b><b>'+money(fee)+'/mes</b></div>';
 const base=key=>Doc.basePrice(q,key).now;
 const withBase=base('install')!=null||base('monthly')!=null;
 $('#rateTotals').innerHTML=(withBase?total(q.example?'Oferta base del ejemplo':'Oferta base',base('install'),base('monthly')):'')+
 total('Extras y packs '+s.netTag,s.charge,s.feeTotal)+
 (s.direction?total('Extras y packs '+(s.direction>0?'con IVA':'sin IVA'),s.install,s.monthly):'')+
 total(withBase?'Total de la oferta':'Total de extras y packs',a.now,b.now);
 if($('#baseHint')){
  $('#baseHint').hidden=!s.paid;
  $('#baseHint').textContent='Los extras y packs se suman al precio base automáticamente.'
 }
 if($('#rateFooter')){
  const n=s.lines.reduce((a,x)=>a+x.qty,0);
  $('#rateFooter').innerHTML='<b>'+n+' '+(n===1?'unidad':'unidades')+' · '+s.netTag+'</b><span>'+money(s.charge)+' + '+money(s.feeTotal)+'/mes</span>'
 }
}
function refreshRates(focus=''){
 const section=$('#section-rates');
 ruleOpen=section.querySelector('details')?.open||false;
 Rates.init(q);
 section.innerHTML=ratePanel();
 refreshRateTotals();
 if(focus)section.querySelector(focus)?.focus({preventScroll:true});
 change()
}
function chooseRate(key,tier='free',toggle=false){
 const p=Rates.byKey[key],item=rateFor(key);
 if(item&&toggle&&item.tier===tier){q.rates.items=q.rates.items.filter(r=>r.key!==key)}
 else if(!p||Rates.forbidden(q,key)||tier!=='free'&&Rates.unit(key,tier)==null)return;
 else if(item)item.tier=tier;
 else q.rates.items.push({key,tier,qty:1});
 rateGroup=p.group;
 refreshRates(dialog.open?'':'[data-tier="'+key+'"]');
 if(!dialog.open&&tier==='free'&&!item)toast('Añadido sin precio. Elige la tarifa en el desplegable del producto.')
}
function rateTable(){
 const biz=q.type==='business';
 modal('Tabla de precios',
 '<div class="rate-tools"><div class="rate-toolbar">'+
 '<div class="segmented" role="group" aria-label="Sección de la tabla">'+groups.map(([key,label])=>action('rate-group',label,null,'tab','data-value="'+key+'" aria-pressed="'+(rateGroup===key)+'"')).join('')+'</div>'+
 '<label class="searchbox">'+icon('Search')+'<input id="rateFind" type="search" aria-label="Buscar en la tabla" placeholder="Buscar producto"></label></div>'+
 '<p class="helper"><b>'+(biz?'Negocio · IVA no incluido':'Vivienda · IVA incluido')+'</b> · Pulsa una tarifa o «Sin precio» para añadir el producto. Vuelve a pulsar para quitarlo.</p>'+
 '<div class="matrix matrix-head"><span>Producto</span><span>Bajo</span><span>Medio</span><span>Alto</span><span>Cuota/mes</span><span>Sin precio</span></div></div>'+
 '<div id="rateRows"></div><p class="helper matrix-notes">Los guiones indican tarifas no disponibles. La cámara Arlo Exterior individual requiere un HUB en el kit. «Sin precio» incluye el producto sin coste ni cuota. Ajusta las unidades en el presupuesto.</p>',
 {cls:'rate-dialog'});
 dialog.insertAdjacentHTML('beforeend','<div class="modalfoot"><div id="rateFooter" aria-live="polite"></div>'+action('close','Listo','Check','btn primary')+'</div>');
 $('#rateFind').oninput=()=>fillTable(true);
 fillTable(true)
}
function fillTable(reset=false){
 const norm=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
 const term=norm($('#rateFind').value);
 const all=Rates.list.filter(p=>term?norm(p.name).includes(term):p.group===rateGroup);
 const zone=dialog.querySelector('.dialog-body');
 const oldTop=zone.scrollTop;
 $$('.rate-toolbar .tab').forEach(el=>el.setAttribute('aria-pressed',el.dataset.value===rateGroup&&!term));
 $('#rateRows').innerHTML=all.map(p=>{
  const k=p.key,item=rateFor(k),locked=Rates.forbidden(q,k);
  function opt(id,label,val){
   const active=item?.tier===id,free=id==='free';
   const classes='cell'+(active?' active':'')+(free?' free':'');
   const scope=e(p.name+' · '+label+(val==null?'':' · '+Rates.short(val)));
   if((!free&&val==null)||locked&&!active)return '<span class="'+classes+' unavailable"><small>'+label+'</small>—</span>';
   return '<button type="button" class="'+classes+'" data-act="rate-choose" data-value="'+k+'" data-price="'+id+'" aria-pressed="'+active+'" aria-label="'+scope+'"><small>'+label+'</small>'+
      (free?icon(active?'Check':'Plus')+'<span>Sin precio</span>':Rates.short(val))+'</button>'
  }
  return '<div class="matrix matrix-row'+(item?' is-picked':'')+(locked?' locked':'')+'">'+
   '<div class="prod"><span class="device">'+rateIcon(p)+'</span><div>'+e(p.name)+
   (Rates.only(q,k)?'<small>Solo negocio</small>':k==='arloOut'?'<small>Requiere HUB</small>':k==='sos'&&q.type==='business'&&q.rates.sos==='zero'?'<small>Sin cuota en negocio</small>':'')+'</div></div>'+
   p.amounts.map((n,i)=>opt(String(i),Rates.bands[i],n)).join('')+
   '<div class="cell month">'+(locked?'—':Rates.short(Rates.fee(q,k)))+'<small>/mes</small></div>'+opt('free','Sin precio',null)+'</div>'
 }).join('')||'<div class="empty">No se han encontrado productos.</div>';
 zone.scrollTop=reset?0:oldTop;
 refreshRateTotals()
}
form.addEventListener('change',ev=>{
 const el=ev.target,{key,tier,rateQty}=el.dataset;
 if(el.id==='quickRate'&&el.value){chooseRate(el.value);return}
 if(tier){chooseRate(tier,el.value);return}
 if(rateQty){
  const it=rateFor(rateQty);if(!it)return;
  it.qty=Math.max(1,Math.min(99,Math.floor(+el.value)||1));
  el.value=it.qty;
  syncRateQty(it);change();return
 }
 if(['rates.only','rates.sos','rates.mode','rates.appendix'].includes(key)){
  setProp(key,el.value);
  refreshRates('[data-key="'+key+'"]')
 }
});
function syncRateQty(item){
 const row=$('[data-picked="'+item.key+'"]');
 row.querySelector('input').value=item.qty;
 row.querySelector('[data-act=dec-rate]').disabled=item.qty<=1;
 row.querySelector('[data-act=inc-rate]').disabled=item.qty>=99;
 if(item.tier!=='free'&&!Rates.forbidden(q,item.key)){
  const s=Rates.summary(q).lines.find(v=>v.key===item.key);
  row.querySelector('small').textContent=Rates.short(s.cost)+' de equipo · '+Rates.short(s.monthly)+'/mes'
 }
 refreshRateTotals()
}
function rateAction(act,value,btn){
 switch(act){
  case 'rate-table':rateTable();break;
  case 'rate-group':
   rateGroup=value;$('#rateFind').value='';fillTable(true);break;
  case 'rate-choose':{
   const tier=btn.dataset.price;
   chooseRate(value,tier,true);fillTable();
   $('#rateRows button[data-value="'+value+'"][data-price="'+tier+'"]')?.focus({preventScroll:true});break
  }
  case 'rate-hub':chooseRate('hub','0');break;
  case 'rm-rate':q.rates.items=q.rates.items.filter(r=>r.key!==value);refreshRates();break;
  case 'inc-rate':case 'dec-rate':{
   const it=rateFor(value);
   it.qty=Math.max(1,Math.min(99,it.qty+(act==='inc-rate'?1:-1)));
   syncRateQty(it);change();break
  }
  case 'see-annex':
   toggleView(true);
   requestAnimationFrame(()=>$('#paper').lastElementChild?.scrollIntoView({block:'start'}));break
 }
}


function render(){
 Rates.init(q);head();
 form.innerHTML='<button class="plan-summary" id="offerSummary" type="button" data-act="edit-price" title="Editar oferta económica"></button>'+
 panel('customer','Datos del cliente','UserRound',customer(),'customer')+
 '<section class="panel rates-panel" id="section-rates">'+ratePanel()+'</section>'+
 panel('equipment','Equipamiento','Package',equipment())+
 panel('offer','Oferta económica','Tag',offer())+
 panel('advisor','Datos del asesor','ContactRound',advisorFields()+action('save-profile','Usar en próximos presupuestos','Bookmark','link spaced'))+
 panel('terms','Textos y condiciones','FileText',termsHTML());
 preview();
}
function updateEquip(){ $('#body-equipment').innerHTML=equipment() }
function changeType(type){
 if(type===q.type)return;
 other[q.type]=Object.fromEntries(dataKeys.map(key=>[key,q[key]]));
 const next=other[type]||fresh(q.ref,type,profile,q.style);
 const {only,sos,vat,mode,appendix}=q.rates;
 next.rates={...Rates.fresh(),mode,appendix,...next.rates,only,sos,vat};
 for(const key of dataKeys)q[key]=next[key];
 delete other[type];q.type=type;
 tab='base';more=!!(q.contactName||q.address);
 render();change();$('#scrollPaper').scrollTop=0
}
function openSection(key,fieldName){
 if(document.body.classList.contains('bigview'))toggleView(false);
 const section=$('#section-'+key);
 expanded[key]=true;section.querySelector('.paneltitle')?.setAttribute('aria-expanded','true');
 section.scrollIntoView({block:'start',behavior:'smooth'});
 if(fieldName)form.querySelector('[data-key="'+fieldName+'"]')?.focus({preventScroll:true})
}
function refreshQty(row,item){
 row.querySelector('[data-act=less]').disabled=item.qty<=1;
 row.querySelector('[data-act=moreqty]').disabled=item.qty>=99
}
form.addEventListener('submit',ev=>ev.preventDefault());
form.addEventListener('input',ev=>{
 const el=ev.target,k=el.dataset.key;
 if(el.hasAttribute('data-qty')){
  const row=el.closest('.row'),item=q[tab][+row.dataset.index];
  if(el.value!==''){item.qty=Math.max(1,Math.min(99,Math.floor(+el.value)||1));refreshQty(row,item);change()}
  return
 }
 if(!k)return;
 setProp(k,el.type==='checkbox'?el.checked:el.value);
 if(el.classList.contains('currency'))q.example=false;
 if(k.startsWith('parts.')||k==='anti')Model.syncPrices(q);
 if(k==='anti'){
  $('#equipmentLabel').textContent=Model.equipmentName(q);
  if(q.byPart)$('#body-offer').innerHTML=offer()
 }
 if(k==='rates.mode'&&el.value!=='detail'&&q.rates.appendix==='priced')q.rates.appendix='names';
 if(el.type==='date')el.nextElementSibling.textContent=date(el.value);
 if(k==='months'&&(q.terms===Model.terms||q.terms===Model.shortTerms)){q.terms=Number(el.value)>0?Model.terms:Model.shortTerms;form.querySelector('[data-key=terms]').value=q.terms}
 if(k==='date')form.querySelector('[data-key="until"]').min=q.date;
 change()
});
form.addEventListener('change',ev=>{
 const el=ev.target,k=el.dataset.key;
 if(el.hasAttribute('data-qty'))el.value=q[tab][+el.closest('.row').dataset.index].qty;
 if(el.classList.contains('currency')&&cents(el.value)!=null){
  el.value=money(cents(el.value)).replace(' €','');setProp(k,el.value);
  if(k.startsWith('parts.'))Model.syncPrices(q);
  change()
 }
 if(k==='months'&&q.months!==''){el.value=q.months=String(Math.max(0,Math.min(999,Math.round(Number(el.value)||0))));change()}
 if(k==='date'&&q.date&&q.until&&q.date>q.until&&q.date>'2000-01-01'){
  const d=new Date(q.date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+8);q.until=d.toISOString().slice(0,10);const expiry=form.querySelector('[data-key=until]');expiry.value=q.until;expiry.nextElementSibling.textContent=date(q.until);change()
 }
});

function modal(title,content,options={}){
 modalAction=options.action||null;
 dialog.className=options.cls||'';
 dialog.innerHTML='<div class="modal-heading"><h2 id="modalTitle">'+e(title)+'</h2>'+symbol('close','X','Cerrar')+'</div>'+
 '<div class="dialog-body">'+content+'<div class="form-error" id="modalError" role="alert" hidden></div></div>'+
 (options.label?'<div class="modalfoot">'+(options.extra||'')+action('close','Cancelar',null,'btn border')+action('confirm',options.label,options.icon,'btn '+(options.danger?'danger':'primary'))+'</div>':'');
 if(!dialog.open)dialog.showModal();
 dialog.querySelector('.dialog-body').scrollTop=0;
 if(options.focus){const target=dialog.querySelector(options.focus);if(target){target.focus();if(target.tagName==='INPUT')target.select()}}
}
function problem(message){$('#modalError').hidden=false;$('#modalError').textContent=message}
function close(){if(dialog.open)dialog.close();modalAction=null}
function confirmModal(){const action=modalAction;if(action)action()}
function fieldVal(key){const el=dialog.querySelector('[data-key="'+key+'"]');return el.type==='checkbox'?el.checked:el.value.trim()}
function editRef(){
 modal('Número de presupuesto',field('ref','Referencia','PRE-001',{max:28}),{
  label:'Aplicar',focus:'input',action:()=>{
   const value=fieldVal('ref');
   if(!value)return problem('Escribe una referencia.');
   if(records.some(r=>r.uid!==q.uid&&r.data.ref.toLowerCase()===value.toLowerCase()))return problem('Ya hay un presupuesto con esta referencia.');
   q.ref=value;close();head();change()
  }
 })
}
function showProfile(){
 modal('Mis datos de asesor','<p>Estos datos aparecerán en el presupuesto actual y en los próximos que prepares.</p><div class="spaced">'+advisorFields()+'</div><div class="access-settings">'+action('lock-app','Bloquear app','LockKeyhole')+'<p>Al volver a entrar, se pedirá el PIN. Los presupuestos se conservarán.</p></div>',{
  label:'Guardar datos',icon:'Save',action:()=>{
   const info={};for(const key of ['name','phone','email','qr'])info[key]=fieldVal('advisor.'+key);
   if(info.email&&!dialog.querySelector('[type=email]').validity.valid)return problem('Revisa el correo electrónico del asesor.');
   q.advisor=info;close();saveProfile();$('#body-advisor').innerHTML=advisorFields()+action('save-profile','Usar en próximos presupuestos','Bookmark','link spaced');change()
  }
 })
}
function saveProfile(){
 profile=clone(q.advisor);const ok=persist('profile',profile);head();toast(ok?'Datos del asesor guardados':'No se han podido guardar tus datos',!ok)
}
function itemDialog(index=null){
 const editing=index!==null,blank=catalogue.length-1;
 const id=editing?q[tab][index].id:catalogue.findIndex((it,idx)=>!q[tab].some(x=>x.id===idx));
 const item=editing?q[tab][index]:Model.row(id<0?blank:id);
 const opts=catalogue.map((v,i)=>[i,v[1]]);
 const body='<div class="grid">'+
  selectField('device','Dispositivo',opts,item.id,'wide')+
  field('itemName','Nombre en el PDF','Nombre del dispositivo',{cls:'wide',max:100,value:item.name})+
  textarea('itemDetail','Descripción','Información adicional',300,3,item.desc)+
  field('qty','Unidades','1',{type:'number',extra:'min="1" max="99" inputmode="numeric"',value:item.qty})+
  selectField('group','Sección',[['base','Equipo base'],['extras','Adicionales']],tab)+'</div>';
 modal(editing?'Editar dispositivo':'Añadir dispositivo',body,{
  label:editing?'Guardar cambios':'Añadir',icon:editing?'Check':'Plus',
  extra:editing?action('del-edited','Eliminar','Trash2','link to-left'):'',
  action:()=>{
   const newTab=fieldVal('group'),qty=Number(fieldVal('qty')),name=fieldVal('itemName'),desc=fieldVal('itemDetail'),id=Number(fieldVal('device'));
   if(!name)return problem('Escribe el nombre del dispositivo.');
   if(!Number.isInteger(qty)||qty<1||qty>99)return problem('Selecciona de 1 a 99 unidades.');
   const next={id,qty,name,desc};
   if(editing&&newTab===tab)q[tab][index]=next;
   else{
    if(editing)q[tab].splice(index,1);
    const same=q[newTab].find(x=>x.name===name&&x.desc===desc);
    if(same&&same.qty+qty<=99)same.qty+=qty;else q[newTab].push(next)
   }
   tab=newTab;close();updateEquip();change();toast(editing?'Dispositivo actualizado':'Dispositivo añadido')
  }
 });
 currentEdit=index;
 dialog.querySelector('[data-key=device]').addEventListener('change',ev=>{
  const id=+ev.target.value;dialog.querySelector('[data-key=itemName]').value=catalogue[id][2];
  dialog.querySelector('[data-key=itemDetail]').value=catalogue[id][3];
  if(id===blank)dialog.querySelector('[data-key=itemName]').focus()
 })
}
function removeItem(index){
 const name=q[tab][index].name;
 modal('Quitar dispositivo','<p>Se quitará «'+e(name)+'» de '+(tab==='extras'?'los adicionales':'tu equipo base')+'. Podrás volver a añadirlo desde el catálogo.</p>',{label:'Quitar',danger:true,action:()=>{
   q[tab].splice(index,1);close();updateEquip();change()
 }})
}
function clearPrices(){
 if(!q.byPart&&!['setup','installOld','install','monthlyOld','monthly'].some(k=>q[k]))return toast('Los importes ya están vacíos');
 modal('Borrar importes','<p>Se borrarán los precios de los productos, sus ofertas y el importe de instalación. Se usará el precio global. Se conservan los extras y packs seleccionados.</p>',{label:'Borrar importes',danger:true,action:()=>{
  Object.assign(q,Model.emptyPrice,{setup:'',byPart:false,parts:null,example:false});close();refreshOffer()
 }})
}
function saveQuote(notify=true){
 const now=Date.now(),uid=q.uid||(globalThis.crypto?.randomUUID?.()||'p'+now+'-'+Math.random().toString(36).slice(2));
 const current=read('quotes',records);
 if(current.some(r=>r.uid!==uid&&r.data.ref.toLowerCase()===q.ref.toLowerCase())){
  if(dialog.open)problem('La referencia ya existe. Cancela y cambia el número del presupuesto.');else toast('Ya existe ese número. Modifica la referencia.',true);return false
 }
 const data=clone({...q,uid});
 const next=[{uid,updated:now,data},...current.filter(r=>r.uid!==uid)];
 if(!persist('quotes',next)){
  if(dialog.open)problem('El navegador no ha podido guardar el presupuesto.');else toast('No se pudo guardar en el navegador',true);return false
 }
 records=next;q.uid=uid;dirty=false;head();keep();if(notify)toast('Presupuesto guardado en el historial');
 return true
}
function protect(fn){
 if(!dirty){fn();return}
 afterDiscard=fn;
 modal('Cambios sin guardar','<p>¿Quieres guardar el presupuesto '+e(q.ref)+' antes de continuar?</p>',{
  label:'Guardar',icon:'Save',extra:action('discard','Descartar cambios',null,'link to-left'),action:()=>{
   if(!saveQuote(false))return;close();fn()
  }
 })
}
function loadQuote(data,mark=false){
 close();q=clone(data);other={};dirty=mark;tab='base';more=!!(q.contactName||q.address);expanded={...defaultOpen};zoom=100;
 if(document.body.classList.contains('bigview'))toggleView(false);
 render();setZoom(100);builder.scrollTop=0;$('#scrollPaper').scrollTop=0;keep()
}
function chooseNew(){
 modal('Nuevo presupuesto','<p>Elige el tipo de instalación. Se conservarán tus datos de asesor.</p>'+
  '<div class="grid spaced">'+selectField('template','Plantilla',[['home','Vivienda'],['business','Negocio'],['sample','Negocio con dispositivos de ejemplo']],q.type,'wide')+'</div>',{
   label:'Crear presupuesto',icon:'Plus',action:()=>{
    const template=fieldVal('template');close();
    protect(()=>loadQuote(fresh(nextRef(),template==='home'?'home':'business',profile,q.style,template==='sample')))
   }
  })
}
function historyHTML(term=''){
 const query=term.toLocaleLowerCase('es').trim();
 const list=records.filter(({data:r})=>[r.ref,r.name,r.phone,r.email,r.address,r.contactName,r.type==='home'?'vivienda':'negocio'].join(' ').toLocaleLowerCase('es').includes(query));
 if(!list.length)return '<div class="empty">'+icon(term?'Search':'FolderOpen')+'<h3>'+(term?'No hay coincidencias':'Todavía no hay presupuestos')+'</h3><span class="helper">'+(term?'Prueba con otro nombre o número.':'Pulsa Guardar para conservar un presupuesto aquí.')+'</span></div>';
 return list.map(({data:r,uid})=>{
  const key='data-uid="'+e(uid)+'"',home=r.type==='home',p=prices(r);
  return '<div class="histrow"><button class="record" type="button" data-act="open-record" '+key+'><span class="device">'+icon(home?'House':'Store')+'</span><span><b>'+e(r.name||'Sin nombre')+'</b><small>'+e(r.ref)+' · '+(home?'Vivienda':'Negocio')+' · '+e(date(r.date))+(p[1].now==null?'':' · '+money(p[1].now)+'/mes')+'</small></span></button>'+
   symbol('copy-record','Copy','Duplicar presupuesto',key)+symbol('delete-record','Trash2','Eliminar presupuesto',key,'trash')+'</div>'
 }).join('')
}
function showHistory(){
 records=read('quotes',records);
 modal('Historial de presupuestos','<div class="helper">Guardados en este navegador. Abre un presupuesto para editarlo o crea una copia.</div>'+
 '<div class="searchbox">'+icon('Search')+'<input id="find" type="search" aria-label="Buscar presupuestos" placeholder="Buscar por cliente, número o teléfono"></div><div id="list">'+historyHTML()+'</div>',{cls:'history'});
 $('#find').oninput=ev=>$('#list').innerHTML=historyHTML(ev.target.value)
}
function handleRecord(act,id){
 const record=records.find(r=>r.uid===id);if(!record)return;
 const data=record.data;
 if(act==='delete-record'){
  modal('Eliminar presupuesto','<p>Se borrará '+e(data.ref)+' del historial de este navegador.'+(q.uid===id?' El documento abierto se conservará como borrador.':'')+'</p>',{
   label:'Eliminar',danger:true,action:()=>{
    const next=read('quotes',records).filter(r=>r.uid!==id);
    if(!persist('quotes',next))return problem('No se pudo actualizar el historial.');
    records=next;
    if(q.uid===id){q.uid='';dirty=true;head();keep()}
    showHistory()
   }
  });return
 }
 close();
 protect(()=>{
  if(act==='copy-record'){
   let ref=nextRef();if(ref===q.ref&&!q.uid)ref='PRE-'+String(Number(ref.slice(4))+1).padStart(3,'0');
   loadQuote({...data,uid:'',ref,...Model.dates()},true);toast('Copia creada. Guárdala para añadirla al historial.')
  }else loadQuote(data)
 })
}
function validate(){
 const err=(section,k,msg)=>{openSection(section,k);toast(msg,true);return false};
 if(!q.date||q.date<'2000-01-01'||q.date>'2199-12-31')return err('customer','date','Revisa la fecha de emisión');
 if(!q.until||q.until<q.date||q.until>'2199-12-31')return err('customer','until','Revisa la fecha de validez de la oferta');
 for(const k of ['email','advisor.email']){
  if(getProp(k)&&!form.querySelector('[data-key="'+k+'"]').validity.valid)return err(k==='email'?'customer':'advisor',k,'Revisa el correo electrónico')
 }
 if(q.months!==''&&(!Number.isInteger(+q.months)||+q.months<0||+q.months>999))return err('offer','months','Revisa la permanencia en meses');
 const rateError=Rates.warn(q);
 if(rateError)return err('rates',null,rateError);
 const hasTable=q.rates.items.length>0||q.rates.appendix!=='off';
 if(!q.base.length&&!q.extras.length&&!hasTable)return err('equipment',null,'Añade un dispositivo al presupuesto');
 if(q.rates.mode==='none')return true;
 if(clean(q.setup)&&cents(q.setup)==null)return err('offer','setup','Revisa el importe de instalación. Usa un precio desde 0 € con un máximo de dos decimales.');
 if(q.byPart){
  for(const part of Model.partKeys(q))for(const key of ['install','monthly']){
   const bad=Model.partPrice(q.parts[part],key).error;
   if(bad)return err('offer','parts.'+part+'.'+bad,'Revisa '+(key==='install'?'el precio':'la cuota')+' de '+Model.partName(q.type,part)+'. Usa un importe desde 0 € con un máximo de dos decimales.')
  }
  return true
 }
 const tableOnly=hasTable&&['install','installOld','monthly','monthlyOld'].every(k=>!clean(q[k]));
 for(const key of ['install','monthly']){
  for(const k of [key,key+'Old'])if(clean(q[k])&&cents(q[k])==null)return err('offer',k,'Usa un importe en euros con un máximo de dos decimales');
  if(!tableOnly&&cents(q[key])==null&&cents(q[key+'Old'])==null)return err('offer',key,key==='install'?'Indica el precio del equipo':'Indica el precio de la cuota mensual');
  if(cents(q[key+'Old'])!=null&&cents(q[key])!=null&&cents(q[key+'Old'])<cents(q[key]))return err('offer',key+'Old','El precio inicial es inferior al precio final. Revísalo o déjalo vacío.')
 }
 return true
}
function download(blob,name){
 const link=document.createElement('a'),url=URL.createObjectURL(blob);
 link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),90000)
}
async function exportDoc(share=false){
 if(!validate())return;
 try{
  keep();const data=Doc.pdf(Doc.compose(q)),blob=new Blob([data],{type:'application/pdf'});
  const name=['Presupuesto',q.ref,q.type==='home'?'Vivienda':'Negocio',q.name].map(v=>clean(v).replace(/[^\p{L}\d.-]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,55)).filter(Boolean).join('_')+'.pdf';
  if(share&&shareOK){
   const file=new File([blob],name,{type:'application/pdf'});
   if(!navigator.canShare||navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:'Presupuesto '+q.ref});return}
    catch(err){if(err.name==='AbortError')return}
   }
   download(blob,name);toast('Descarga el archivo para compartirlo desde tu dispositivo.');return
  }
  download(blob,name);toast('PDF generado · '+q.ref)
 }catch(err){console.error(err);toast('No se pudo generar el PDF. Revisa los datos.',true)}
}

function setZoom(value){
 zoom=Math.max(50,Math.min(220,value));$('#zoomLevel').textContent=zoom+' %';$('#paper').style.setProperty('--zoom',zoom+'%');
 $('[data-act=out]').disabled=zoom<=50;$('[data-act=in]').disabled=zoom>=220;
 if(zoom<=100)$('#scrollPaper').scrollLeft=0
}
let beforeView=0;
function toggleView(value){
 const scroll=$('#scrollPaper');if(value)beforeView=builder.scrollTop;
 document.body.classList.toggle('bigview',value);setZoom(100);
 if(value){scroll.scrollTop=0;$('#closePreview').focus({preventScroll:true})}
 else{builder.scrollTop=beforeView;$('#expand').focus({preventScroll:true})}
}
$('#style').addEventListener('change',ev=>{q.style=ev.target.value;persist('style',q.style);preview();change()});
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button[data-act]');if(!btn||btn.disabled)return;
 const {act,value,uid}=btn.dataset;
 const row=btn.closest('.row'),index=+(row?.dataset.index??-1);
 switch(act){
  case 'close':close();break;
  case 'confirm':confirmModal();break;
  case 'discard':{const fn=afterDiscard;close();if(fn)fn();break}
  case 'history':showHistory();break;
  case 'new':chooseNew();break;
  case 'save':saveQuote();break;
  case 'profile':showProfile();break;
  case 'lock-app':
   btn.disabled=true;
   if(saveTimer)keep();
   lockApp().catch(()=>{
    btn.disabled=false;
    problem('No se pudo borrar el acceso guardado. Vuelve a intentarlo.');
   });
   break;
  case 'save-profile':saveProfile();break;
  case 'ref':editRef();break;
  case 'type':changeType(value);break;
  case 'more':more=!more;$('#more').innerHTML=moreHTML();break;
  case 'toggle':expanded[value]=!expanded[value];btn.setAttribute('aria-expanded',expanded[value]);break;
  case 'tab':tab=value;updateEquip();break;
  case 'add':itemDialog();break;
  case 'edit':itemDialog(index);break;
  case 'del-edited':removeItem(currentEdit);break;
  case 'remove':removeItem(index);break;
  case 'less':case 'moreqty':{
   const item=q[tab][index];
   item.qty=Math.max(1,Math.min(99,item.qty+(act==='less'?-1:1)));
   row.querySelector('input').value=item.qty;refreshQty(row,item);change();break
  }
  case 'reset-price':clearPrices();break;
  case 'edit-price':openSection('offer');break;
  case 'price-mode':switchPricing(value==='0');break;
  case 'restore-plan':restorePlan();break;
  case 'clear-offer':clearOffer(value);break;
  case 'open-record':case 'delete-record':case 'copy-record':handleRecord(act,uid);break;
  case 'download':exportDoc(false);break;
  case 'share':exportDoc(true);break;
  case 'in':setZoom(zoom+10);break;
  case 'out':setZoom(zoom-10);break;
  case 'fit':setZoom(100);break;
  case 'full':toggleView(true);break;
  case 'closeview':toggleView(false);break;
  default:rateAction(act,value,btn)
 }
});
dialog.addEventListener('click',ev=>{
 if(ev.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)close()
});
document.addEventListener('keydown',ev=>{
 if(dialog.open){
  if(ev.key==='Enter'&&ev.target.tagName==='INPUT'&&modalAction){ev.preventDefault();confirmModal()}
  return
 }
 if(ev.key==='Escape'&&document.body.classList.contains('bigview'))toggleView(false);
 if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='s'){ev.preventDefault();saveQuote()}
});
window.addEventListener('pagehide',()=>{if(saveTimer)keep()});
window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&saveTimer)keep()});
more=!!(q.address||q.contactName);
render();
if(!storeOK)showStorageWarning();
if(!remembered)toast('Este navegador no ha podido guardar el acceso. Tendrás que introducir el PIN la próxima vez.',true);
};
