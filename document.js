/* A single set of A4 drawing instructions is used for the live SVG and the PDF. */
(function(){
'use strict';
const {fonts,pics}=PrintAssets, W=595.28,H=841.89;
const ink='#1c2028', red='#e3002b',muted='#555c67',gray='#70757f',rule='#dadee4';
const safe=v=>String(v??'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=v=>String(v??'').normalize('NFC').replace(/[\u0000-\u0008\u000b-\u001f]/g,'').trim();
const date=value=>value?value.split('-').reverse().join('/'):'—';
function cents(v){
  let s=String(v??'').replace(/[€\s]/g,''); if(!s)return null;
  if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s))s=s.replaceAll('.','');
  if(!/^\d{1,7}([.,]\d{0,2})?$/.test(s))return null;
  const [whole,decimal='']=s.replace(',','.').split('.');
  return Number(whole)*100+Number(decimal.padEnd(2,'0'));
}
function money(n){return n==null?'Por definir':Math.floor(n/100).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+String(n%100).padStart(2,'0')+' €'}
const fields=['install','monthly'];
// La instalación se suma una vez al pago inicial, sin cambiar la cuota ni el ahorro.
function basePrice(q,key,withSetup=true){
 const before=cents(q[key+'Old']),current=cents(q[key]),base=current??before;
 const setup=key==='install'&&withSetup&&clean(q.setup)?cents(q.setup):0;
 const invalid=setup==null||(q.byPart&&base==null);
 return {invalid,old:!invalid&&before!=null&&current!=null&&before>current?before+setup:null,
  now:invalid||base==null&&!setup?null:(base??0)+setup}
}
function prices(q){
 const extra=Rates.summary(q);
 return fields.map((key,i)=>{
  const {old,now,invalid}=basePrice(q,key),add=extra[key];
  return {key,label:i?'Cuota mensual':'Equipo e instalación',
   old:old!=null&&add!=null?old+add:null,
   now:add==null||invalid||now==null&&!extra.paid?null:(now??0)+add}
 })
}
function normalize(str,f){return Array.from(str.normalize('NFC'),c=>fonts[f].map[c]!=null?c:(c==='\t'?' ':'?')).join('')}
function measure(str,font,size){
 let sum=0;const face=fonts[font];for(const c of str)sum+=face.widths[face.map[c]??face.map['?']];return sum*size/1000;
}
function lines(v,max,font,size){
 const all=[];for(const par of clean(v).split('\n')){
  let building='';for(const word of par.trim().split(/\s+/)){
   const trial=building?building+' '+word:word;
   if(measure(trial,font,size)<=max){building=trial;continue}
   if(building){all.push(building);building=''}
   if(measure(word,font,size)<=max)building=word;
   else for(const c of word){if(measure(building+c,font,size)>max){all.push(building);building=''}building+=c}
  }
  all.push(building)
 }return all;
}
function compose(q){
 const pages=[[]],classic=q.style==='classic',m=classic?49:37,right=W-m,wide=right-m,foot=793;
 const house=q.type==='home',title=house?'Alarma para vivienda':'Alarma para negocio',ref='N.º '+clean(q.ref);
 const settings=Rates.get(q),extra=Rates.summary(q),detail=settings.mode==='detail';
 const compact=!classic&&extra.lines.length>0;
 const pricing=prices(q),advisor=q.advisor,number=String(advisor.phone).replace(/[^+\d]/g,'');
 const contact=[clean(advisor.phone),clean(advisor.email)].filter(Boolean).join('   |   ');
 let qr=null;if(advisor.qr && number.replace(/\D/g,'').length>=6){
  const code=new QRCode(0,0);code.addData('tel:'+number);code.make();qr=code.modules;
 }
 let page=pages[0],y=0;
 function text(str,x,yy,size,f='R',c=ink,align='left',max=0){
  if(str==null||str==='')return 0;
  let value=normalize(String(str),f),w=measure(value,f,size);
  if(max&&w>max){size*=max/w;w=max}
  if(align==='right')x-=w;else if(align==='center')x-=w/2;
  page.push({t:'text',x,y:yy,f,c,size,value,w});return w
 }
 function rect(x,y,w,h,fill,stroke=null,bw=1,r=0){page.push({t:'box',x,y,w,h,fill,stroke,bw,r})}
 function line(x1,yy,x2,c=rule,bw=1){rect(x1,yy,x2-x1,bw,c)}
 function pic(key,x,y,w){page.push({t:'img',key,x,y,w,h:w*pics[key].h/pics[key].w})}
 function drawQR(x,yy,w){if(!qr)return;const u=w/qr.length;
  qr.forEach((row,i)=>{for(let j=0;j<row.length;j++){if(!row[j])continue;let end=j+1;while(row[end])end++;rect(x+j*u,yy+i*u,(end-j)*u+.03,u+.03,'#1a1d22');j=end-1}})
 }
 function next(){
  page=[];pages.push(page);
  pic('marca',m,24,71);
  text(title,right,38,12,'B',ink,'right');text(ref,right,53,9.5,'R',muted,'right',300);
  line(m,67,right,red,1.3);y=86
 }
 function ensure(n){if(y+n>foot){next();return true}return false}
 function block(v,size,f,leading,c,align='left',x=m,width=wide){
  if(!clean(v))return;
  const arr=lines(v,width,f,size);
  arr.forEach((s,i)=>{ensure(leading*(arr.length-i===2?2:1));text(s,x+(align==='center'?width/2:0),y+size,size,f,c,align);y+=leading})
 }
 function heading(v,need=25){
  ensure(26+need);
  if(classic){
   const tw=text(v,m,y+13,13.4,'U','#151515','left',wide);line(m,y+14.6,m+tw,'#151515',.65);y+=20
  }else{
   rect(m,y+2,3.8,15.2,red,null,1,1.8);text(v,m+12,y+15,14.4,'B',ink,'left',wide-12);y+=compact?21:27
  }
 }
 if(classic){
  const fit=extra.lines.length>0;
  if(qr)drawQR(m,fit?44:72,56);
  pic('marca',qr?m+75:m,fit?48:qr?76:65,qr?95:108);
  if(q.photo)pic('equipo',right-(fit?247:303),10,fit?247:303);
  y=fit?114:139;
  block(q.intro,7.3,'R',9.4,ink,'center');y+=10;
  text('Nombre:',m,y+13,13,'U');line(m,y+14,m+48,ink,.6);
  block(clean(q.name)||'_______________________',12,'R',16,ink,'left',m+55,wide-55);
  const aux=[q.contactName,q.phone,q.email,q.address].map(clean).filter(Boolean).join('  ·  ');
  if(aux){y+=3;block(aux,10,'R',14,muted)}
  y+=15
 }else{
  if(q.photo&&compact){pic('marca',m,27,92);pic('equipo',right-216,8,216);y=98}
  else if(q.photo){pic('marca',m,36,103);pic('equipo',right-265,11,265);y=119}
  else {pic('marca',m,24,88);y=78}
  text(title,m,y+21,23.5,'B',ink);text(ref,right,y+20,10.4,'B',muted,'right',225);
  line(m,y+33,right,red,1.6);y+=compact?44:48;
  const col2=right-191,col3=right-86;
  text('Cliente',m,y+8,9.4,'B',gray);text('Fecha',col2,y+8,9.4,'B',gray);text('Válido hasta',col3,y+8,9.4,'B',gray);
  text(date(q.date),col2,y+26,11.3,'B');text(date(q.until),col3,y+26,11.3,'B');
  y+=14;
  const nm=clean(q.name);
  if(nm)block(nm,12.1,'B',15,ink,'left',m,col2-m-12);
  else{line(m,y+12,m+166,'#bfc4cc',.8);y+=15}
  const aux=[q.contactName,q.phone,q.email,q.address].map(clean).filter(Boolean).join('   ·   ');
  if(aux){y+=4;block(aux,9.8,'R',13,muted)}
  y+=compact?9:12;if(clean(q.intro)){block(q.intro,9.6,'R',compact?12:13,muted);y+=compact?10:14}
 }
 const base=q.base.filter(i=>i.qty>0),additional=q.extras.filter(i=>i.qty>0);
 function items(arr,more){
  if(!arr.length)return;
  let label=more?'Elementos adicionales incluidos':Model.equipmentName(q);
  if(classic)label+=':';
  const face=classic?'T':'R',size=classic?12.5:10.7,leading=classic?15.7:compact?13:14.3;
  const row=i=>{
   const known=Model.catalogue[i.id]?.[2]===i.name&&Model.plurals[i.id];
   const name=known&&i.qty>1?Model.plurals[i.id]:i.name;
   const amount=classic?i.qty+(!known&&i.qty>1?' × ':' '):'';
   return lines(amount+name+(clean(i.desc)?' · '+clean(i.desc):''),wide-(classic?0:30),face,size)
  };
  heading(label,leading*row(arr[0]).length+6);
  for(const item of arr){
   const ls=row(item),rh=ls.length*leading+(classic?2.3:compact?3:6);
   if(ensure(rh))heading(label,rh);
   if(!classic){
    rect(m,y-1,21,16.3,more?'#ffebef':'#f0f2f5',null,1,4);
    text(String(item.qty),m+10.5,y+10.8,10.25,'B',more?red:ink,'center',18)
   }
   for(const s of ls){text(s,m+(classic?0:30),y+size,size,face,more?(classic?'#ee0014':'#c40026'):ink);y+=leading}
   y+=classic?2.3:compact?3:6
  }
  y+=7
 }
 items(base,false);items(additional,true);
 /* Tarifa elegida. Los tramos internos no figuran junto a las líneas del cliente. */
 function chosenTable(){
  const show=detail&&extra.paid,rows=extra.lines;
  if(!rows.length)return;
  const title='Extras y packs',rowH=compact?16.8:17.2;
  const start=()=>{
   heading(title,(show?17:0)+rowH+(rows.length===1&&show?43:0));
   if(show){
    rect(m,y,wide,16.3,'#f1f3f6',null,1,2.4);
    text('Uds.',m+5,y+11.5,8.5,'B',muted);
    text('Producto',m+36,y+11.5,8.5,'B',muted);
    text('Precio/ud.',right-164,y+11.5,8.5,'B',muted,'right');
    text('Equipo',right-83,y+11.5,8.5,'B',muted,'right');
    text('Cuota/mes',right-5,y+11.5,8.5,'B',muted,'right');
    y+=16.3
   }
  };
  start();
  for(const [index,row] of rows.entries()){
   if(ensure(rowH+(index===rows.length-1&&show?43:1)))start();
   const yy=y+rowH*.695;
   text(String(row.qty),m+15,yy,10,'B',red,'center');
   text(row.product.name,m+36,yy,classic?11.2:10,classic?'T':'R',ink,'left',wide-(show?275:44));
   if(show){
    if(row.included)text('Incluido',right-5,yy,9,'B',muted,'right');
    else{
     text(money(row.each),right-164,yy,9,'R',muted,'right',62);
     text(money(row.cost),right-83,yy,9.3,'B',ink,'right',71);
     text(money(row.monthly),right-5,yy,9.3,'B',ink,'right',68)
    }
   }
   line(m,y+rowH-.4,right,'#e1e4e9',.5);y+=rowH
  }
  if(show){
   function subtotal(label,cost,fee,strong){
    const c=strong?ink:muted,f=strong?'B':'R';
    text(label,m+6,y+12,9.2,f,c,'left',wide-185);
    text(money(cost),right-83,y+12,9.25,f,c,'right',72);
    text(money(fee),right-5,y+12,9.25,f,c,'right',72);
    y+=16.2
   }
   const convert=extra.direction&&extra.validTax;
   subtotal('Subtotal de extras y packs '+extra.netTag,extra.charge,extra.feeTotal,!convert);
   if(convert)subtotal((extra.direction>0?'Con IVA':'Sin IVA')+' ('+String(extra.tax/100).replace('.',',')+' %)',extra.install,extra.monthly,true)
  }
  y+=compact?7:9
 }
 chosenTable();


 if(clean(q.notes)){
  heading('Observaciones',31);block(q.notes,classic?11.8:10.45,classic?'T':'R',14.6,ink);y+=13
 }
 const legal=[q.months!==''&&Number(q.months)>0?'Compromiso de permanencia de '+Number(q.months)+' '+(Number(q.months)===1?'mes.':'meses.'):q.months!==''?'Sin compromiso de permanencia.':'',clean(q.terms)].filter(Boolean).join(' ');
 function offer(){
  const hasSetup=!!clean(q.setup);
  const noBase=!hasSetup&&fields.every(k=>cents(q[k])==null&&cents(q[k+'Old'])==null);
  if(settings.mode==='none'||(noBase&&!extra.paid&&(extra.lines.length||settings.appendix!=='off')))return;
  const hl=noBase&&extra.paid?'Total de extras y packs':clean(q.headline)||'Oferta especial',tax=q.vat;
  // Solo el modo detallado desglosa los dos productos. Los extras ya están incluidos en pricing.
  const breakdown=detail&&(q.byPart||hasSetup);
  const rows=breakdown&&q.byPart?Model.partKeys(q).map(k=>[
   k==='primary'?Model.mainName(q.type):Model.fullName,Model.partPrice(q.parts[k],'install'),Model.partPrice(q.parts[k],'monthly')
  ]):[];
  if(breakdown&&!q.byPart)rows.push(['Equipo',basePrice(q,'install',false),basePrice(q,'monthly',false)]);
  if(breakdown&&hasSetup)rows.push(['Instalación · pago único',{now:cents(q.setup)},null]);
  if(breakdown&&extra.paid)rows.push(['Extras y packs',{now:extra.install},{now:extra.monthly}]);
  const rowHeight=compact?15.6:17.2;
  const cardH=(compact?74:81)+rowHeight*rows.length;
  const boxH=breakdown?cardH+12:classic?103:compact?101:118;
  const legalLines=legal?lines(legal,wide,'R',classic?8:7.9).length:0;
  const contactH=classic?45+(contact?lines(contact,wide,'R',10.2).length*13:0):
    (clean(advisor.name)||contact?Math.max(qr?51:30,18+(contact?lines(contact,wide-(qr?68:0),'R',10.3).length*14:0))+(compact?6:10):0);
  const reserve=boxH+contactH+(legal?Math.min(185,legalLines*10.2+12):0);
  if(y+reserve>foot&&y>foot-370)next();
  if(breakdown){
   ensure(boxH);
   const left=m+14,end=right-14,equipment=end-120;
   const boxLine=classic?'#b8bbc0':'#f1c5cb';
   rect(m,y,wide,cardH,classic?'#ffffff':'#fff5f6',classic?'#191c25':'#f5aeba',classic?1.15:.9,classic?0:9);
   text(hl,left,y+20,classic?15:13.6,classic?'U':'B',classic?ink:red,'left',wide-155);
   text(tax,end,y+19,9.5,'B',classic?red:muted,'right',115);
   const header=y+(compact?35:38);
   text('Concepto',left,header,9,'B',muted);
   text('Equipo e instalación',equipment,header,9,'B',muted,'right');
   text('Cuota mensual',end,header,9,'B',muted,'right');
   line(left,header+5,end,boxLine,.65);
   function productPrice(amount,x,yy){
    if(amount.old==null){
     text(money(amount.now),x,yy,10.4,'R',ink,'right',105);
     return
    }
    const before=money(amount.old),after=money(amount.now);
    const scale=Math.min(1,105/(measure(before,'R',9.1)+measure(after,'B',10.4)));
    const currentWidth=text(after,x,yy,10.4*scale,'B',red,'right');
    const leftOfPrice=x-currentWidth-6;
    const prevWidth=text(before,leftOfPrice,yy,9.1*scale,'R',muted,'right');
    line(leftOfPrice-prevWidth-.6,yy-3.1*scale,leftOfPrice+.6,muted,.75)
   }
   rows.forEach(([name,initial,fee],i)=>{
    const yy=header+2+(i+1)*rowHeight;
    text(name,left,yy,classic?11.2:10.1,classic?'T':'R',ink,'left',wide-258);
    productPrice(initial,equipment,yy);
    if(fee)productPrice(fee,end,yy);
    else text('—',end,yy,10.4,'R',muted,'right');
   });
   const total=y+cardH-(compact?10:12);
   line(left,total-16,end,boxLine,.85);
   text('Total',left,total,12.4,classic?'U':'B',ink);
   text(money(pricing[0].now),equipment,total,14.4,classic?'U':'B',red,'right',109);
   text(money(pricing[1].now),end,total,14.4,classic?'U':'B',red,'right',109);
   y+=boxH;return
  }
  if(classic){
   ensure(100);rect(m,y,wide,88,'#ffffff','#161616',1.25);
   const tw=text(hl+':',m+12,y+21,15.75,'U',ink,'left',wide-145);line(m+12,y+23,m+tw+12,ink,.85);
   text(tax,right-12,y+20,10.3,'B',red,'right');
   pricing.forEach((p,i)=>{
    const yy=y+48+i*25,ending=money(p.now);
    text(i?'Cuota de servicio mensual:':'Total equipo + instalación:',m+12,yy,14.3,'U',ink,'left',202);
    const nw=text(ending,right-13,yy,16.5,'U',red,'right',134);
    if(detail&&p.old!=null){const x=right-26-nw;const ow=text(money(p.old),x,yy,14.7,'U',ink,'right',112);line(x-ow,yy-5.8,x,ink,1.1)}
   });y+=103
  }else{
   ensure(compact?105:120);rect(m,y,wide,compact?91:104,'#fff5f6','#f5aeba',.9,9);
   text(hl,m+16,y+24,14,'B',red,'left',wide-148);text(tax,right-16,y+23,9.4,'B',muted,'right');
   line(m+16,y+35,right-16,'#f1ccd3',.75);
   pricing.forEach((p,i)=>{
    const yy=y+(compact?55:59)+i*(compact?24:29);
    text(p.label,m+16,yy,11.8,'B',ink);
    text(money(p.now),right-16,yy+1,17.2,'B',red,'right',151);
    if(detail&&p.old!=null){
      const x=right-173,tw=text(money(p.old),x,yy,11,'R',gray,'right',112);
      line(x-tw-1,yy-4.1,x+1,gray,.94)
    }
   });y+=compact?101:118
  }
 }
 offer();
 if(classic){
  const who=clean(advisor.name)?'Asesor de seguridad: '+clean(advisor.name):'';
  const count=contact?lines(contact,wide,'R',10.2).length:0;ensure(52+count*13+Math.min(legal?32:0,32));
  y+=7;if(who){text(who,W/2,y+10,10.6,'B',ink,'center',wide);y+=15}
  if(contact)block(contact,10.2,'R',13,muted,'center');
  text('Fecha: '+date(q.date)+'    |    Validez de la oferta: '+date(q.until),W/2,y+12,10.2,'R',ink,'center',wide);y+=23
 }else if(clean(advisor.name)||contact){
  const who=clean(advisor.name),cw=wide-(qr?68:0),ch=Math.max(qr?51:30,18+(contact?lines(contact,cw,'R',10.3).length*14:0));
  ensure(ch+14+(legal?34:0));
  if(qr)drawQR(right-45,y+1,43);
  const top=y;
  const prefix='Asesor de seguridad'+(who?'  ·  ':'');
  let pw=text(prefix,m,y+13,11.1,'B',ink);
  text(who,m+pw,y+13,11.1,'R',ink,'left',cw-pw);y+=19;
  if(contact)block(contact,10.3,'R',14,muted,'left',m,cw);
  y=Math.max(y,top+ch)+(compact?6:10)
 }
 if(legal){
  const ls=classic?8:7.9,lg=10.2,needed=lines(legal,wide,'R',ls).length*lg;
  if(needed<185)ensure(needed+12);else ensure(45);
  line(m,y,right,rule,.8);y+=10;block(legal,ls,'R',lg,muted)
 }
 /* El anexo se compone con texto seleccionable. No se incrusta la foto de la tarifa. */
 function appendix(){
  if(!['priced','names'].includes(settings.appendix))return;
  next();
  const show=detail&&settings.appendix==='priced';
  text(show?'Tarifas de extras y packs':'Catálogo de extras y packs',m,y+15,19,'B',ink);
  text('ANEXO',right,y+14,9.3,'B',red,'right');
  y+=26;
  const desc=show?(house?'Vivienda. Precios por unidad con IVA incluido.':'Negocio. El IVA se añade a los importes de esta tabla.')+
   ' La cuota es mensual.':'Listado informativo de productos disponibles para '+(house?'vivienda.':'negocio.');
  text(desc,m,y+9,9.4,'R',muted,'left',wide);y+=19;
  const restricted=Rates.list.some(p=>Rates.only(q,p.key));
  const parts=[['extras','Extras'],['packs','Packs']];
  if(show){
   for(const [key,label] of parts){
    const positions=[right-202,right-141,right-80,right-8];
    const category=Rates.list.filter(p=>p.group===key);
    rect(m,y,wide,20.2,'#262c37',null,1,3.8);rect(m,y,4,20.2,red,null,1,2);
    text(label,m+10,y+13.8,11,'B','#ffffff');
    ['Bajo','Medio','Alto','Cuota/mes'].forEach((value,i)=>text(value,positions[i],y+13.5,9,'B','#ffffff','right'));
    y+=20.2;
    category.forEach((p,index)=>{
     const h=15.45,yy=y+10.9,flag=Rates.only(q,p.key),disabled=Rates.forbidden(q,p.key);
     if(index%2===0)rect(m,y,wide,h,'#f3f5f8');
     rect(right-69,y,69,h,index%2?'#fff5f6':'#ffebef');
     const nm=p.name+(flag?' · Solo negocio':p.key==='arloOut'?' *':'');
     text(nm,m+9,yy,9.3,'R',disabled?gray:ink,'left',wide-257);
     const values=[...p.amounts,Rates.fee(q,p.key)];
     values.forEach((amt,i)=>text(disabled?'—':Rates.short(amt),positions[i],yy,9.1,i===3?'B':'R',amt==null||disabled?gray:i===3?red:ink,'right'));
     y+=h
    });
    y+=8
   }
   block('* La cámara Arlo Essential Exterior individual requiere un HUB en el kit.'+
    (house?'':' La cuota se aplica por unidad.')+' Un guion indica que la tarifa no está disponible.',8.65,'R',11,muted);
   if(settings.sos==='zero'){y+=2;block('Pulsador SOS. Cuota de 2 € en vivienda y 0 € en negocio.',8.65,'R',11,muted)}
  }else{
   const yy=y+4,box=(wide-15)/2;
   parts.forEach(([key,label],col)=>{
    const x=m+col*(box+15);
    rect(x,yy,box,27,'#252b36',null,1,4);
    text(label,x+12,yy+18,12.5,'B','#ffffff');
    const arr=Rates.list.filter(p=>p.group===key&&!Rates.forbidden(q,p.key));
    arr.forEach((p,i)=>{
     const y0=yy+27+i*30;
     if(i%2===0)rect(x,y0,box,30,'#f4f5f8');
     rect(x+10,y0+13,4,4,red,null,1,2);
     text(p.name+(p.key==='arloOut'?' *':Rates.only(q,p.key)?' **':''),x+21,y0+18.6,10.05,'R',ink,'left',box-27)
    })
   });
   y=yy+27+17*30+20;
   block('* La cámara Arlo Essential Exterior individual requiere un HUB en el kit.',9.3,'R',13,muted);
   if(restricted&&!house)block('** Disponible solo para negocios.',9.3,'R',13,muted)
  }
 }
 appendix();

 pages.forEach((p,i)=>{page=p;line(m,808,right,rule,.75);text('Verisure   /   '+ref,m,824,8.5,'B',gray,'left',wide-110);text((i+1)+' / '+pages.length,right,824,8.5,'R',gray,'right')});
 return pages
}
const round=n=>+n.toFixed(3);
function svg(page,idx=0){
 return '<svg class="sheet" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Página '+(idx+1)+' del presupuesto">'+page.map(o=>{
  const x=round(o.x),y=round(o.y);
  if(o.t==='img')return '<image x="'+x+'" y="'+y+'" href="assets/'+o.key+'.png" width="'+o.w+'" height="'+o.h+'"/>';
  if(o.t==='box')return '<rect x="'+x+'" y="'+y+'" rx="'+o.r+'" width="'+round(o.w)+'" height="'+round(o.h)+'" fill="'+o.fill+'"'+(o.stroke?' stroke="'+o.stroke+'" stroke-width="'+o.bw+'"':'')+'/>';
  return '<text x="'+x+'" y="'+y+'" fill="'+o.c+'" font-family="'+('TU'.includes(o.f)?'SerifDoc':'Inter')+'" font-size="'+round(o.size)+'" font-weight="'+('BU'.includes(o.f)?700:400)+'" xml:space="preserve" textLength="'+round(o.w)+'" lengthAdjust="spacingAndGlyphs">'+safe(o.value)+'</text>';
 }).join('')+'</svg>'
}

/* Embedded TrueType fonts, Unicode text and lossless original artwork. */
function pdf(pages){
 const encoder=new TextEncoder(),ascii=str=>encoder.encode(str);
 const bin=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 const join=chunks=>{const out=new Uint8Array(chunks.reduce((n,a)=>n+a.length,0));let at=0;for(const c of chunks){out.set(c,at);at+=c.length}return out};
 const objs=[null],reserve=()=>objs.push(null)-1,add=v=>objs.push(typeof v==='string'?ascii(v):v)-1;
 function stream(dict,data){return add(join([ascii('<< '+dict+' /Length '+data.length+' >>\nstream\n'),data,ascii('\nendstream')]))}
 const cat=reserve(),tree=reserve(),used={},images={},fontRefs={},imageRefs={};
 for(const o of pages.flat()){
  if(o.t==='img')images[o.key]=pics[o.key];
  if(o.t==='text'){const chars=used[o.f]??=new Set();for(const c of o.value)chars.add(c)}
 }
 const hex=n=>n.toString(16).padStart(4,'0').toUpperCase();
 for(const [tag,chars] of Object.entries(used)){
  const f=fonts[tag],name=f.name;
  const file=stream('/Filter /FlateDecode /Length1 '+f.size,bin(f.data));
  const fd=add('<< /Type /FontDescriptor /FontName /'+name+' /Flags '+('TU'.includes(tag)?6:4)+' /FontBBox ['+f.bbox.join(' ')+'] /ItalicAngle 0 /Ascent '+f.ascent+' /Descent '+f.descent+' /CapHeight '+f.cap+' /StemV 90 /FontFile2 '+file+' 0 R >>');
  const cid=add('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /'+name+' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+fd+' 0 R /CIDToGIDMap /Identity /W [0 ['+f.widths.join(' ')+']] >>');
  const cmap=new Map();for(const c of chars)cmap.set(f.map[c],c.codePointAt(0));
  const arr=[...cmap].map(([g,u])=>'<'+hex(g)+'> <'+hex(u)+'>');
  let map='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
  while(arr.length){const part=arr.splice(0,90);map+=part.length+' beginbfchar\n'+part.join('\n')+'\nendbfchar\n'}
  map+='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  const uni=stream('',ascii(map));
  fontRefs[tag]=add('<< /Type /Font /Subtype /Type0 /BaseFont /'+name+' /Encoding /Identity-H /DescendantFonts ['+cid+' 0 R] /ToUnicode '+uni+' 0 R >>')
 }
 for(const [k,p] of Object.entries(images))imageRefs[k]=stream('/Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode',bin(p.data));
 const refs=obj=>Object.entries(obj).map(([k,v])=>'/'+k+' '+v+' 0 R').join(' ');
 const res=add('<< /Font << '+refs(fontRefs)+' >> /XObject << '+refs(imageRefs)+' >> >>');
 const color=c=>c.slice(1).match(/../g).map(s=>round(parseInt(s,16)/255)).join(' ');
 function path(o){
  const x=o.x,y=H-o.y-o.h,w=o.w,h=o.h,a=x+w,b=y+h,r=o.r,j=.55228475*r;
  const m=(...v)=>v.map(round).join(' ');
  if(!r)return m(x,y,w,h)+' re';
  return [m(x+r,y)+' m',m(a-r,y)+' l',m(a-r+j,y,a,y+r-j,a,y+r)+' c',m(a,b-r)+' l',m(a,b-r+j,a-r+j,b,a-r,b)+' c',m(x+r,b)+' l',m(x+r-j,b,x,b-r+j,x,b-r)+' c',m(x,y+r)+' l',m(x,y+r-j,x+r-j,y,x+r,y)+' c h'].join(' ')
 }
 const ids=[];
 for(const page of pages){
  let code='';
  for(const o of page){
   const x=round(o.x),y=round(H-o.y);
   if(o.t==='text'){
    const encoded=Array.from(o.value,c=>hex(fonts[o.f].map[c])).join('');
    code+=color(o.c)+' rg BT /'+o.f+' '+round(o.size)+' Tf 1 0 0 1 '+x+' '+y+' Tm <'+encoded+'> Tj ET\n'
   }else if(o.t==='img')code+='q '+round(o.w)+' 0 0 '+round(o.h)+' '+x+' '+round(H-o.y-o.h)+' cm /'+o.key+' Do Q\n';
   else code+=color(o.fill)+' rg '+(o.stroke?color(o.stroke)+' RG '+o.bw+' w ':'')+path(o)+(o.stroke?' B\n':' f\n')
  }
  const contents=stream('',ascii(code));
  ids.push(add('<< /Type /Page /Parent '+tree+' 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources '+res+' 0 R /Contents '+contents+' 0 R >>'))
 }
 objs[cat]=ascii('<< /Type /Catalog /Pages '+tree+' 0 R /Lang (es-ES) >>');
 objs[tree]=ascii('<< /Type /Pages /Count '+ids.length+' /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] >>');
 const chunks=[ascii('%PDF-1.7\n%âãÏÓ\n')];let size=chunks[0].length;
 const offsets=['0000000000 65535 f '];
 for(let i=1;i<objs.length;i++){
  offsets.push(String(size).padStart(10,'0')+' 00000 n ');const b=join([ascii(i+' 0 obj\n'),objs[i],ascii('\nendobj\n')]);size+=b.length;chunks.push(b)
 }
 chunks.push(ascii('xref\n0 '+objs.length+'\n'+offsets.join('\n')+'\ntrailer\n<< /Size '+objs.length+' /Root 1 0 R >>\nstartxref\n'+size+'\n%%EOF\n'));
 return join(chunks)
}
globalThis.Doc={compose,svg,pdf,prices,basePrice,date,money,cents,safe,clean};
})();
