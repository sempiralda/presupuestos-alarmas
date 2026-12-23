(function(){
 const catalogue=[
  ['RadioTower','Unidad central','Unidad central con inteligencia artificial','Detector anti-inhibición con Red ATN de Securitas Direct y comunicaciones GSM, GPRS, 3G, 4G, wifi y Ethernet.',1],
  ['PanelTop','Panel de entrada','Panel de entrada','Verificación por voz, sirena y botón SOS (SVK).',1],
  ['DoorOpen','Detector de accesos','Detector de accesos con sistema PRESENCE','Shock Sensor.',1],
  ['Cctv','Videodetector','Videodetector','Infrarrojos PIR y óptica de alta definición.',2],
  ['KeyRound','Llave magnética','Llave magnética inteligente encriptada','',4],
  ['Smartphone','App My Verisure','App My Verisure','6 licencias del servicio Guardián Verisure.',1],
  ['ShieldCheck','Placas y pegatinas','Juego de placas disuasorias y pegatinas','',1],
  ['Camera','Cámara interior','Cámara interior','',0],
  ['Video','Cámara exterior','Cámara exterior','',0],
  ['AlarmSmoke','Detector de humo','Detector de humo','',0],
  ['Siren','Sirena','Sirena de alta potencia','',0],
  ['Bell','Pulsador SOS','Pulsador SOS','',0],
  ['Shield','ZeroVision','Dispositivo de niebla ZeroVision','',0],
  ['Scan','Detector de movimiento','Detector de movimiento','',0],
  ['Wifi','Repetidor de señal','Repetidor de señal','',0],
  ['KeySquare','Cerradura inteligente','Cerradura inteligente','',0],
  ['Box','Personalizado','','',0]
 ];
 const intro='El equipo es inalámbrico y no requiere obras ni preinstalación. Personalizamos la instalación según tus necesidades de seguridad y te enseñamos a utilizar la alarma desde el primer día.';
 const terms='La aplicación de la presente oferta está sujeta a informe de riesgos por parte de Securitas Direct. Documento sin carácter contractual. En caso de que el cliente se beneficie de una promoción de captación, vinculada o no a un plan de precios específico o a la aplicación de descuentos, se compromete a permanecer de alta durante el periodo indicado. Si el cliente causa baja anticipada, deberá abonar a Securitas Direct el importe de la promoción estipulado en las condiciones particulares, calculado en función del tiempo restante hasta la finalización del periodo inicial del contrato.';
 const shortTerms=terms.split(' En caso de')[0];
 const plurals=['Unidades centrales con inteligencia artificial','Paneles de entrada','Detectores de accesos con sistema PRESENCE','Videodetectores','Llaves magnéticas inteligentes encriptadas','Licencias de la app My Verisure','Juegos de placas disuasorias y pegatinas','Cámaras interiores','Cámaras exteriores','Detectores de humo','Sirenas de alta potencia','Pulsadores SOS','Dispositivos de niebla ZeroVision','Detectores de movimiento','Repetidores de señal','Cerraduras inteligentes'];
 const advisor={name:'Juan Carlos',phone:'',email:'',qr:true};
 function iso(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
 function dates(){const today=new Date(),end=new Date(today);end.setDate(end.getDate()+8);return {date:iso(today),until:iso(end)}}
 const row=(id,qty=catalogue[id][4]||1)=>({id,qty,name:catalogue[id][2],desc:catalogue[id][3]});
 const emptyPrice={installOld:'',install:'',monthlyOld:'',monthly:''};
 const samplePrice={installOld:'1.241,00',install:'300,08',monthlyOld:'83,24',monthly:'61,71'};
 function products(example=false){
  return {base:catalogue.flatMap((it,id)=>it[4]?[row(id)]:[]),extras:example?[row(2,3),row(3,2)]:[],...(example?samplePrice:emptyPrice),example,anti:true}
 }
 function fresh(ref,type='business',profile=advisor,style='modern',example=false){
  return {uid:'',ref,type,name:'',phone:'',email:'',address:'',contactName:'',...dates(),
   ...products(example&&type==='business'),headline:'Oferta especial',vat:'IVA incluido',style,photo:true,notes:'',intro,terms,months:'24',advisor:{...profile}};
 }
 globalThis.Model={catalogue,plurals,shortTerms,intro,terms,advisor,dates,row,products,fresh,samplePrice,emptyPrice};
})();
