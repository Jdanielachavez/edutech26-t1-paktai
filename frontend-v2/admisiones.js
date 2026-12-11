// Admisiones v2.6: el formulario se arma con el esquema del motor (EP-03A), muestra el resultado de un
// postulante, permite probar apoyos (EP-03B) y evaluar una lista (EP-03C). Usa los ayudantes de index.html.

const ADM_B={perfil:'perfil_postulante_y_hogar_educativo',notas:'evaluacion_diagnostica_o_libreta_previa',pago:'perfil_financiero_bancario_hogar',matricula:'comportamiento_matricula_mes1',rol:'underwriting_rol_pagos_modelo_9'};
const ADM_TITULO={[ADM_B.perfil]:'Estudiante y hogar',[ADM_B.notas]:'Notas del colegio anterior o del diagnóstico',[ADM_B.pago]:'Presupuesto y pago de la pensión',[ADM_B.matricula]:'Pago de la matrícula',[ADM_B.rol]:'Documentos de ingresos (rol de pagos, RUC, planilla)'};
// Lo que se ve de entrada; el resto queda en «Más datos».
const ADM_BASICOS=new Set(['anio_nacimiento','necesidad_educativa','colegio_procedencia_tipo','repitio_grado_anterior','nivel_educativo_representante',
 'nota_matematica_0_10','nota_lengua_0_10','prop_areas_bajo_7','n_areas_criticas_bajo_6',
 'pension_mensual_usd','beca_porcentaje','rango_ingresos_hogar_tramo','situacion_laboral_representante','n_perceptores_ingreso_hogar','medio_pago_previsto','dia_habitual_cobro_salarial','dia_vencimiento_colegio',
 'dia_pago_matricula','cuota_matricula_vencida','hermano_con_atraso_matricula',
 'sueldo_bruto_rol_usd','descuentos_rol_mensual_usd','ingreso_conyuge_o_codesosten_usd','sector_economico_ciiu','tipo_contrato_laboral']);
// Estos van arriba para todos los roles, los pone el sistema o son la casilla de consentimiento.
const ADM_APARTE=new Set(['codigo_postulante','curso_postulado','dpa_parroquia_residencia','consentimiento_lopdp_rol_pagos','parroquia_dpa_planilla','origen_datos_ocr_ia']);
const ADM_TXT={T1_menos_600:'Menos de $600',T2_600_1000:'$600 a $1.000',T3_1000_1800:'$1.000 a $1.800',T4_1800_3000:'$1.800 a $3.000',T5_mas_3000:'Más de $3.000',
 empleado_publico:'Empleado público',dependencia_formal_privada:'Empleado privado con contrato',patrono_formal:'Dueño de negocio formal',independiente_formal_ruc:'Independiente con RUC',comercio_informal_variable:'Comercio informal o ingreso variable',remesas_exterior:'Remesas del exterior',desempleado:'Sin empleo',
 iess_general_issfa:'IESS general o ISSFA',iess_voluntario:'IESS voluntario',ninguno:'Ninguno',propia_pagada:'Propia, pagada',propia_hipoteca:'Propia con hipoteca',arrendada:'Arrendada',cedida:'Prestada',
 debito_automatico:'Débito automático',tarjeta_recurrente:'Tarjeta (cobro recurrente)',transferencia:'Transferencia',efectivo:'Efectivo',variable:'Variable',
 ensenanza:'Enseñanza',finanzas_seguros:'Finanzas y seguros',salud:'Salud',admin_publica:'Administración pública',agua_electricidad_energia:'Agua, luz y energía',minas_petroleo:'Minas y petróleo',tic_comunicaciones:'Tecnología y comunicaciones',profesionales_tecnicas:'Servicios profesionales',servicios_administrativos:'Servicios administrativos',manufactura:'Manufactura',comercio:'Comercio',inmobiliarias:'Inmobiliarias',transporte_logistica:'Transporte',construccion:'Construcción',alojamiento_comida:'Alojamiento y comida',agricultura_pesca:'Agricultura y pesca',otros_servicios:'Otros servicios',
 nombramiento:'Nombramiento',indefinido:'Indefinido',temporal_ocasional:'Temporal u ocasional',independiente_con_ruc:'Independiente con RUC',por_obra_o_sin_contrato:'Por obra o sin contrato',
 grande_100_mas:'Grande (100 o más)',pyme_10_99:'Pequeña o mediana (10 a 99)',micro_menos_10:'Micro (menos de 10)',casado:'Casado/a',union_libre:'Unión libre',soltero:'Soltero/a',divorciado_separado_viudo:'Divorciado/a, separado/a o viudo/a',
 sin_deuda_certificado:'Certificado sin deuda',no_aplica_o_sin_info:'No aplica o sin información',atraso_leve:'Atraso leve',con_deuda_previa:'Con deuda previa','2_o_mas':'2 o más',
 mas_2h:'Más de 2 horas','1_a_2h':'1 a 2 horas',menos_1h:'Menos de 1 hora',ninguna:'Ninguna','1_a_2':'1 a 2','3_a_4':'3 a 4','5_o_mas':'5 o más','<15':'Menos de 15 min','15-30':'15 a 30 min','30-60':'30 a 60 min','>60':'Más de 1 hora',
 universitario:'Universitaria',tecnico:'Técnica',posgrado:'Posgrado',secundaria:'Secundaria',primaria:'Primaria',monoparental:'Monoparental',biparental:'Biparental',familia_ampliada:'Familia ampliada'};
const admTxt=v=>ADM_TXT[v]??String(v).replace(/_/g,' ').replace(/^\p{Ll}/u,c=>c.toUpperCase());
const admOpciones=c=>(c.options||[]).map(o=>typeof o==='object'?o:{value:o,label:admTxt(o)});
const admNumerico=c=>c.type==='number'||c.type==='boolean_int'||admOpciones(c).some(o=>typeof o.value==='number');
const admEtiqueta=c=>c.name==='prop_areas_bajo_7'?'Materias con nota menor a 7 (%)':c.label;

function admCampo(c,b){
 const attrs=`data-b="${b}" data-n="${esc(c.name)}"`,rotulo=`${esc(admEtiqueta(c))}${c.tooltip?' '+ayuda(c.tooltip):''}`;
 if(c.type==='select'||c.type==='boolean_int'){
  const ops=c.type==='boolean_int'?[{value:1,label:'Sí'},{value:0,label:'No'}]:admOpciones(c);
  return `<label>${rotulo}<select ${attrs}><option value="">Sin dato</option>${ops.map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select></label>`}
 const pctj=c.name==='prop_areas_bajo_7';
 return `<label>${rotulo}<input ${attrs} type="${c.type==='number'?'number':'text'}" ${c.type==='number'?`step="any" inputmode="decimal" min="${c.min??0}"${pctj?' max="100"':c.max!=null?` max="${c.max}"`:''}`:''}></label>`}

function admBloque(bl,i,ocr){
 const cs=bl.campos.filter(c=>!ADM_APARTE.has(c.name)),bas=cs.filter(c=>ADM_BASICOS.has(c.name)),mas=cs.filter(c=>!ADM_BASICOS.has(c.name));
 const cuerpo=`<div class="grid2">${bas.map(c=>admCampo(c,bl.id)).join('')}</div>${mas.length?`<details class="adm-mas"><summary>Más datos (${mas.length})</summary><div class="grid2">${mas.map(c=>admCampo(c,bl.id)).join('')}</div></details>`:''}`;
 const rol=bl.id===ADM_B.rol;
 return `<details class="adm-bl" ${i===0?'open':''}><summary>${esc(ADM_TITULO[bl.id]||bl.titulo)}</summary>${rol?`
  <label class="chk"><input type="checkbox" id="a_cons"><span>El representante firmó el consentimiento (LOPDP) para revisar estos documentos. Solo se usan para plan de pagos o beca, nunca para negar el cupo.</span></label>
  <fieldset id="a_rolF" disabled>${ocr?`<div class="adm-ocr"><b>Leer un documento</b><div class="grid2"><label>Tipo de documento<select id="a_ocrT"><option value="rol">Rol de pagos o mecanizado IESS</option><option value="ruc">RUC o declaración de IVA</option><option value="planilla">Planilla de luz o agua</option></select></label><label>PDF o foto (hasta 4 MB)<input type="file" id="a_ocrF" accept="application/pdf,image/jpeg,image/png,image/webp"></label></div><p class="mini2" id="a_ocrM" role="status"></p></div>`:''}${cuerpo}
  <input type="hidden" data-b="${bl.id}" data-n="parroquia_dpa_planilla"><input type="hidden" data-b="${bl.id}" data-n="origen_datos_ocr_ia"></fieldset>`:cuerpo}</details>`}

// El esquema del motor; si no responde (o en el demo) se usa la copia local, recortada igual que en el servidor.
async function admEsquema(){
 if(live())try{const s=await api('GET','/api/v1/admissions/calculator-schema');if(s?.bloques?.length)return s}catch(e){if(e.message===STALE)throw e}
 const s=await (await fetch('data/admisiones_schema.json')).json();
 const oculto=ROLE==='colecturia'?[ADM_B.perfil,ADM_B.notas]:FIN_ROLES.includes(ROLE)?[]:[ADM_B.pago,ADM_B.matricula,ADM_B.rol];
 return{...s,bloques:s.bloques.filter(b=>!oculto.includes(b.id))}}

// Lee el formulario: solo se envía lo que la persona llenó.
function admLeer(form,campos){
 const body={codigo_postulante:$('#a_cod').value.trim(),curso_postulado:$('#a_cur').value,dpa_parroquia_residencia:$('#a_dpa').value};
 form.querySelectorAll('[data-n]').forEach(el=>{const n=el.dataset.n,b=el.dataset.b,v=el.value.trim(),c=campos.get(n);
  if(v===''||(b===ADM_B.rol&&!$('#a_cons')?.checked))return;
  let val=c&&admNumerico(c)?Number(v):v;if(n==='prop_areas_bajo_7')val=Math.min(1,Math.max(0,val/100));
  (body[b]??={})[n]=val});
 const m=body[ADM_B.matricula];if(m?.dia_pago_matricula)m.pago_posterior_dia_10=m.dia_pago_matricula>10?1:0;
 if(body[ADM_B.rol])body[ADM_B.rol].consentimiento_lopdp_rol_pagos=1;
 return body}
const admConFinanzas=b=>[ADM_B.pago,ADM_B.matricula,ADM_B.rol].some(k=>b[k]);

// ---------------------------------------------------------------- Resultado
const admBanda=s=>s>=780?['Muy sólida','var(--VERDE)']:s>=700?['Sólida','var(--low)']:s>=610?['Media','var(--AMARILLO)']:s>=510?['Frágil','var(--NARANJA)']:['Muy frágil','var(--ROJO)'];
function admMedidor(s){const [etq,col]=admBanda(s),f=Math.min(1,Math.max(0,(s-300)/650));
 return `<figure class="adm-gauge"><svg viewBox="0 0 200 112" role="img" aria-label="Índice de solidez de pago ${s} de 950: ${etq}"><path d="M16 100a84 84 0 0 1 168 0" fill="none" stroke="var(--line)" stroke-width="16" stroke-linecap="round"/><path d="M16 100a84 84 0 0 1 168 0" fill="none" stroke="${col}" stroke-width="16" stroke-linecap="round" pathLength="100" stroke-dasharray="${f*100} 100"/><text x="100" y="92" text-anchor="middle" font-size="34" font-weight="700" fill="var(--ink)">${Math.round(s)}</text></svg><figcaption><b style="color:${col}">${etq}</b><br><span class="mini2">Índice de solidez de pago (300 a 950)</span></figcaption></figure>`}
const admDato=(rotulo,valor,color)=>`<div class="adm-dato"><span class="mini2">${rotulo}</span><b${color?` style="color:var(--${color})"`:''}>${valor}</b></div>`;
const admPct=v=>N(v)==null?'—':Math.round(N(v))+' %';
const admUSD=v=>N(v)==null?'—':'$'+N(v).toLocaleString('es',{useGrouping:'always',maximumFractionDigits:0});
const admFactores=l=>l?.length?`<table class="tt"><tr><th>Qué pesa</th><th>Efecto</th></tr>${l.map(x=>`<tr><td>${esc(x.etiqueta)}</td><td class="${x.aporte_pp>0?'posv':'neg'}">${x.aporte_pp>0?'sube':'baja'} ${Math.abs(x.aporte_pp).toLocaleString('es',{maximumFractionDigits:1})} puntos</td></tr>`).join('')}</table>`:'';
const admLista=l=>`<ul class="adm-ul">${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;

function admTarjetaPago(F,body){
 const m=F.modelo_9_underwriting_rol_pagos,m9=!!(body[ADM_B.rol]&&m?.activo),r=F.ratios_bancarios_hogar||{},rol=m9?m.resumen_rol_de_pagos||{}:{},fuga=m9?N(m.riesgo_fuga_colegio_particular_12m_pct):null;
 const opciones=F.opciones_mitigacion_colecturia?.length?F.opciones_mitigacion_colecturia:F.protocolo_matricula?[F.protocolo_matricula]:[];
 const pti=N(r.pti_educacion_pct),cfb=N(r.cobertura_canasta_basica_x),alertas=m9?m.alertas_patrones_ocultos_detectados||[]:[],docs=m9?m.checklist_documentos_matriculacion_lopdp||[]:[];
 return `<div class="card adm-r"><div class="adm-cab"><h3>Pagos de la familia</h3>${sem(F.semaforo_ingreso_financiero,PRIORIDAD[F.semaforo_ingreso_financiero])}</div>
 ${m9&&N(m.score_bancario_m9_300_950)!=null?admMedidor(N(m.score_bancario_m9_300_950)):''}
 <div class="adm-datos">${admDato('Riesgo de atraso ocasional (1 mes)',admPct(F.prob_incumplimiento_pago_pct),F.semaforo_ingreso_financiero)}${admDato('Riesgo de deber 2 meses o más',admPct(F.prob_morosidad_cronica_2m_pct))}
 ${pti!=null?admDato('Pensión sobre el ingreso',pct(pti),pti<=15?'VERDE':pti<=22?'AMARILLO':pti<=30?'NARANJA':'ROJO'):''}${cfb!=null?admDato('Cubre la canasta básica',cfb.toLocaleString('es',{maximumFractionDigits:2})+' veces',cfb>=1.5?'VERDE':cfb>=1?'AMARILLO':'ROJO'):''}
 ${N(rol.sueldo_liquido_real_usd)!=null?admDato(`Sueldo líquido${N(rol.tasa_compromiso_rol_pct)!=null?` · ${pct(rol.tasa_compromiso_rol_pct)} descontado`:''}`,admUSD(rol.sueldo_liquido_real_usd),N(rol.tasa_compromiso_rol_pct)>=25?'NARANJA':null):''}</div>
 ${fuga>20?`<p class="adm-aviso">Riesgo de cambio a un colegio fiscal en 12 meses: ${admPct(fuga)}</p>`:''}
 ${m9&&m.riesgo_sectorial_ciiu?`<p class="mini2">Sector ${esc(m.riesgo_sectorial_ciiu.nombre_sector)}: riesgo ${esc(String(m.riesgo_sectorial_ciiu.nivel_riesgo||'').toLowerCase())}</p>`:''}
 ${F.diagnostico_causa_principal?`<p><b>Causa principal:</b> ${esc(F.diagnostico_causa_principal)}</p>`:''}
 ${opciones.length?`<div class="rk-reco"><b>Qué hacer</b>${admLista(opciones)}</div>`:''}
 ${alertas.length?`<h4>Señales a revisar</h4>${admLista(alertas.slice(0,4))}${alertas.length>4?`<details><summary>Ver todas</summary>${admLista(alertas.slice(4))}</details>`:''}`:''}
 ${docs.length?`<h4>Documentos para la matrícula</h4>${docs.map(d=>`<label class="chk"><input type="checkbox"><span>${esc(d)}</span></label>`).join('')}`:''}
 ${F.explicacion_factores_financieros_pp?.length?`<details><summary>Ver detalle</summary>${admFactores(F.explicacion_factores_financieros_pp)}</details>`:''}</div>`}

function admTarjetaEstudiante(E){
 const plan=E.plan_acompanamiento_dia_1?.length?E.plan_acompanamiento_dia_1:E.protocolo_dia_1?[E.protocolo_dia_1]:[];
 const fa=E.explicacion_factores_academico_pp,fp=E.explicacion_factores_permanencia_pp;
 const una=(t,c,v)=>`<div class="adm-dato"><span class="mini2">${t}</span><b${c?` style="color:var(--${c})"`:''}>${admPct(v)}</b>${c?sem(c,PRIORIDAD[c]):''}</div>`;
 return `<div class="card adm-r"><div class="adm-cab"><h3>Acompañamiento al estudiante</h3></div>
 <div class="adm-datos">${una('Riesgo de que le cueste alcanzar las notas',E.semaforo_ingreso_educativo,E.prob_riesgo_academico_pct)}${E.prob_riesgo_permanencia_anio1_pct!=null?una('Riesgo de no terminar el primer año',E.semaforo_permanencia_ingreso,E.prob_riesgo_permanencia_anio1_pct):''}</div>
 ${plan.length?`<div class="rk-reco"><b>Qué hacer desde el día 1</b>${admLista(plan)}</div>`:''}
 ${fa?.length||fp?.length?`<details><summary>Ver detalle</summary>${admFactores(fa)}${admFactores(fp)}</details>`:''}</div>`}

// ---------------------------------------------------------------- Simulador de apoyos
function admSimulador(body,campos,abierto){
 const fin=admConFinanzas(body),ped=ROLE!=='colecturia';
 const palancas=[...(fin?['beca_porcentaje','pension_mensual_usd','medio_pago_previsto','dia_vencimiento_colegio']:[]),...(body[ADM_B.rol]?['ingreso_conyuge_o_codesosten_usd','descuentos_rol_mensual_usd','tiene_garante_o_codeudor']:[]),...(ped?['tiene_internet_fijo_hogar','tiene_computadora_hogar','horas_estudio_diario','faltas_previas_mes']:[])].map(n=>campos.get(n)).filter(Boolean);
 if(ped)palancas.push({name:'mejora_notas_nivelacion_pts',label:'Puntos que subiría con nivelación',type:'number',max:3});
 if(!palancas.length)return'';
 return `<details class="card adm-sim" id="adSim" ${abierto?'open':''}><summary>Probar un apoyo antes de decidir</summary><form id="adSimF" novalidate><div class="grid2">${palancas.map(c=>admCampo(c,'sim')).join('')}</div><button class="btn" type="submit">Comparar</button></form><div id="adSimR"></div></details>`}
function admComparar(r,apoyo={}){
 const A=r.antes||{},D=r.despues||{},F=x=>x.vista_admision_financiera_solo_colecturia||{},E=x=>x.vista_admision_pedagogica_dece||{};
 const filas=[['Riesgo académico',x=>E(x).prob_riesgo_academico_pct,admPct],['Riesgo de no terminar el año',x=>E(x).prob_riesgo_permanencia_anio1_pct,admPct],['Riesgo de atraso (1 mes)',x=>F(x).prob_incumplimiento_pago_pct,admPct],['Riesgo de deber 2 meses o más',x=>F(x).prob_morosidad_cronica_2m_pct,admPct],
  ['Solidez de pago',x=>F(x).score_bancario_sostenibilidad_0_1000,v=>N(v)==null?'—':Math.round(N(v))],['Pensión sobre el ingreso',x=>F(x).ratios_bancarios_hogar?.pti_educacion_pct,pct]].filter(([,g])=>g(A)!=null);
 return `<table class="tt"><tr><th></th><th>Hoy</th><th>Con el apoyo</th></tr>${filas.map(([t,g,f])=>`<tr><td>${t}</td><td>${f(g(A))}</td><td><b>${f(g(D))}</b></td></tr>`).join('')}</table>${('beca_porcentaje' in apoyo||'pension_mensual_usd' in apoyo)&&F(A).prob_incumplimiento_pago_pct!=null&&F(A).ratios_bancarios_hogar?.pti_educacion_pct==null?'<p class="mini2">Para ver cuánto ayuda una beca, completa el tramo de ingresos del hogar y vuelve a evaluar.</p>':''}${r.nota_metodologica?`<details><summary>Ver detalle</summary><p class="mini2">${esc(r.nota_metodologica)}</p></details>`:''}`}

// ---------------------------------------------------------------- Lista completa (CSV)
function admCSV(texto){
 const t=texto.replace(/^﻿/,''),cab=t.split(/\r?\n/)[0],sep=(cab.split(';').length>cab.split(',').length)?';':',';
 const filas=[];let f=[],v='',q=false;
 for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c==='"'&&t[i+1]==='"'){v+='"';i++}else if(c==='"')q=false;else v+=c}
  else if(c==='"')q=true;else if(c===sep){f.push(v);v=''}else if(c==='\n'){f.push(v);filas.push(f);f=[];v=''}else if(c!=='\r')v+=c}
 if(v||f.length){f.push(v);filas.push(f)}
 return filas.filter(x=>x.some(y=>y.trim()!==''))}
function admFilas(texto,campos){
 const [cab,...resto]=admCSV(texto);if(!cab)return{filas:[],ignoradas:[]};
 const cols=cab.map(c=>c.trim()),ignoradas=cols.filter(c=>c&&!campos.has(c));
 const filas=resto.map(r=>{const o={};cols.forEach((n,i)=>{const c=campos.get(n);let v=(r[i]??'').trim();if(!c||v==='')return;
   if(admNumerico(c)){if(/^s[ií]$/i.test(v))v=1;else if(/^no$/i.test(v))v=0;else v=Number(v.replace(',','.'));if(Number.isNaN(v))return}
   o[n]=v});
  if(String(o.consentimiento_lopdp_rol_pagos)!=='1')campos.forEach((c,n)=>{if(c.bloque===ADM_B.rol)delete o[n]});
  return o}).filter(o=>Object.keys(o).length);
 return{filas,ignoradas}}
const admFilaFin=f=>Object.keys(f).some(n=>f[n]!==''&&['pension_mensual_usd','rango_ingresos_hogar_tramo','ingreso_hogar_mensual_usd','situacion_laboral_representante','sueldo_bruto_rol_usd','dia_pago_matricula','cuota_matricula_vencida','beca_porcentaje'].includes(n));

function admLote(campos,verFin,verPed,abrir){
 const caja=$('#adP2');
 if(!live()){caja.innerHTML='<div class="card adm-vacio"><b>Evaluar una lista completa</b><p class="mini2">Inicia sesión para subir tu archivo.</p></div>';return}
 const cols=[...campos.values()].filter(c=>c.name!=='origen_datos_ocr_ia');
 caja.innerHTML=`<div class="card adm"><h3>Evaluar varios postulantes</h3><p class="mini2">Descarga la plantilla, llénala (una fila por postulante, con código interno, sin nombres ni cédulas) y súbela como CSV. Hasta 500.</p>
  <p><button class="lk" type="button" id="adPl">Descargar plantilla</button></p><label>Archivo CSV<input type="file" id="adCsv" accept=".csv,text/csv"></label>
  <details><summary>Qué va en cada columna</summary><table class="tt"><tr><th>Columna</th><th>Qué es</th><th>Valores</th></tr>${cols.map(c=>`<tr><td><code>${esc(c.name)}</code></td><td>${esc(c.label)}</td><td class="mini2">${esc(c.type==='boolean_int'?'1 (sí) o 0 (no)':admOpciones(c).map(o=>o.value).join(', ')||(c.type==='number'?'número':'texto'))}</td></tr>`).join('')}</table></details></div><div id="adLr"></div>`;
 $('#adPl').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+cols.map(c=>c.name).join(',')+'\n'],{type:'text/csv'}));a.download='plantilla_postulantes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
 $('#adCsv').onchange=guard(async ev=>{const file=ev.target.files[0];if(!file)return;
  const {filas,ignoradas}=admFilas(await file.text(),campos);ev.target.value='';
  if(!filas.length)throw new Error('El archivo no tiene filas con las columnas de la plantilla');
  if(filas.length>500)throw new Error('Sube hasta 500 postulantes por archivo');
  $('#adLr').innerHTML='<p class="mini2" role="status">Evaluando…</p>';
  let r;try{r=await api('POST','/api/v1/admissions/evaluate-batch',{postulantes:filas})}catch(e){$('#adLr').innerHTML='';throw e}
  const R=r.resumen_lote||{},nivel=R.distribucion_academico_dia_1;
  const datos=r.postulantes.map((p,i)=>{const E=p.vista_admision_pedagogica_dece,F=admFilaFin(filas[i])?p.vista_admision_financiera_solo_colecturia:null;
   return{i,cod:p.codigo_postulante||filas[i].codigo_postulante||'Fila '+(i+1),curso:filas[i].curso_postulado||'',aca:E?N(E.prob_riesgo_academico_pct):null,acaC:E?.semaforo_ingreso_educativo,fin:F?N(F.prob_incumplimiento_pago_pct):null,finC:F?.semaforo_ingreso_financiero,causa:F?.diagnostico_causa_principal||''}});
  const columnas=[['cod','Código'],['curso','Curso'],...(verPed?[['aca','Académico']]:[]),...(verFin?[['fin','Atraso en pagos'],['causa','Causa principal']]:[])];
  let orden=verFin?'fin':'aca',dir=-1;
  const pintaTabla=()=>{const o=[...datos].sort((a,b)=>{const x=a[orden]??-1,y=b[orden]??-1;return (typeof x==='number'?x-y:String(x).localeCompare(String(y),'es'))*dir});
   $('#adTb').innerHTML=`<table class="tt"><tr>${columnas.map(([k,t])=>`<th><button type="button" class="lk" data-o="${k}">${t}</button></th>`).join('')}</tr>${o.map(d=>`<tr class="go" tabindex="0" data-i="${d.i}">${columnas.map(([k])=>`<td>${k==='aca'?(d.aca==null?'—':chip(d.acaC)+' '+admPct(d.aca)):k==='fin'?(d.fin==null?'—':chip(d.finC)+' '+admPct(d.fin)):k==='cod'?`<b>${esc(d.cod)}</b>`:esc(d[k])}</td>`).join('')}</tr>`).join('')}</table>`;
   $('#adTb').querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{dir=orden===b.dataset.o?-dir:-1;orden=b.dataset.o;pintaTabla()});
   $('#adTb').querySelectorAll('tr[data-i]').forEach(tr=>{tr.onclick=()=>abrir(filas[+tr.dataset.i]);tr.onkeydown=e=>{if(e.key==='Enter')tr.onclick()}})};
  $('#adLr').innerHTML=`<div class="card" style="margin-top:14px"><div class="adm-datos">${admDato('Postulantes evaluados',R.total_postulantes_evaluados??datos.length)}${verPed&&nivel?admDato('Necesitan nivelación desde el día 1',(nivel.ROJO||0)+(nivel.NARANJA||0),'NARANJA'):''}${verFin&&R.cartera_mensual_nueva_proyectada_usd!=null&&filas.every(f=>f.pension_mensual_usd!=null)?admDato('Pensiones nuevas al mes',admUSD(R.cartera_mensual_nueva_proyectada_usd)):''}${verFin&&R.cartera_mensual_con_convenio_sugerido_usd!=null?admDato('De eso, conviene ofrecer convenio',admUSD(R.cartera_mensual_con_convenio_sugerido_usd)):''}</div>
   ${ignoradas.length?`<p class="mini2">No se enviaron las columnas: ${esc(ignoradas.join(', '))}.</p>`:''}<p class="mini2">Toca una fila para abrirla y probar apoyos.</p><div id="adTb" class="adm-tabla"></div></div>`;
  pintaTabla()})}

// ---------------------------------------------------------------- Evidencia
async function admEvidencia(el){
 const e=await api('GET','/api/v1/admissions/models-evidence'),m=Object.entries(e.evidencia_modelos_oot||{});
 const auc=v=>{const k=Object.keys(v.metricas_torneo||{}).find(x=>x.startsWith('champion')&&!x.includes('subgrupo'));return N(v.metricas_torneo?.[k]?.auc_roc??v.auc_roc)};
 el.innerHTML=`<p class="mini2">${esc(e.resumen_cientifico||'')}</p><table class="tt"><tr><th>Modelo</th><th>Probado con</th><th>AUC</th></tr>${m.map(([k,v])=>`<tr><td>${esc(admTxt(k.replace(/^adm_/,'')))}</td><td class="mini2">${esc(v.fuente_test||'')}</td><td>${auc(v)?.toLocaleString('es',{maximumFractionDigits:3})??'—'}</td></tr>`).join('')}</table>
  <h4>Estudios de referencia</h4><ul class="adm-ul">${(e.papers_cientificos_verificados||[]).map(p=>`<li>${esc(p.autores_anio)}. ${esc(p.titulo)}. <span class="mini2">${esc(p.revista)} · DOI ${esc(p.doi)}</span></li>`).join('')}</ul>`}

// ---------------------------------------------------------------- Vista
async function admisiones(){
 const verFin=FIN_ROLES.includes(ROLE),verPed=ROLE!=='colecturia';
 const S=await admEsquema(),DPA=await dpaCatalogo();
 const campos=new Map(S.bloques.flatMap(b=>b.campos.map(c=>[c.name,{...c,bloque:b.id}])));
 const cursos=S.bloques.flatMap(b=>b.campos).find(c=>c.name==='curso_postulado')?.options||['8 EGB','9 EGB','10 EGB','1 BGU','2 BGU','3 BGU'];
 if(!campos.has('codigo_postulante')){campos.set('codigo_postulante',{name:'codigo_postulante',label:'Código del postulante',type:'string'});campos.set('curso_postulado',{name:'curso_postulado',label:'Curso',type:'select',options:cursos});campos.set('dpa_parroquia_residencia',{name:'dpa_parroquia_residencia',label:'Código de parroquia',type:'string'})}
 const opt=(val,txt,sel)=>`<option value="${esc(val)}" ${sel?'selected':''}>${esc(txt)}</option>`;
 $('#app').innerHTML=`<span class="badge">Admisiones</span><h1>Evaluación de <em>postulantes</em></h1><p class="sub">Antes de que entre, anticipa ${verPed?'si el estudiante necesitará apoyo':''}${verPed&&verFin?' y ':''}${verFin?'si la familia podría atrasarse con la pensión':''}, y qué apoyo ofrecer. Los datos viajan al motor sin nombres.</p>
 <div class="tabs" role="tablist"><button type="button" role="tab" class="on" aria-selected="true" data-p="adP1">Un postulante</button><button type="button" role="tab" aria-selected="false" data-p="adP2">Varios a la vez</button></div>
 <div id="adP1" class="adm-wrap"><form class="card adm" id="admF" novalidate>
  <div class="grid2"><label>Código del postulante ${ayuda('Un código interno, nunca el nombre ni la cédula.')}<input id="a_cod" value="POST-2026-001" maxlength="40"></label><label>Curso al que postula<select id="a_cur">${cursos.map(x=>opt(x,x)).join('')}</select></label>
   <label>Provincia<select id="a_prov">${DPA_PROV.map(([pp,n])=>opt(pp,n,pp==='01')).join('')}</select></label><label>Cantón<select id="a_can"></select></label><label>Parroquia<select id="a_par"></select></label><label id="a_dpaL" hidden>Código de la parroquia (6 dígitos)<input id="a_dpa" maxlength="6" inputmode="numeric" value="010150"></label></div>
  ${S.bloques.map((b,i)=>admBloque(b,i,S.lectura_automatica&&live())).join('')}
  <button class="btn" id="ab" type="submit">Evaluar postulante</button>
 </form><div class="adm-res"><div id="ar"><div class="card adm-vacio"><b>El resultado aparece aquí</b><p class="mini2">Completa lo que tengas y pulsa Evaluar.</p></div></div><div id="adSimBox"></div><div id="ah"></div></div></div>
 <div id="adP2" hidden></div>
 ${verFin&&live()&&['admin','rectoria','colecturia'].includes(ROLE)?'<details class="card adm-ev" id="adEv"><summary>Ver detalle: cómo se validan estos cálculos</summary><div></div></details>':''}`;
 const form=$('#admF'),v=id=>$('#'+id)?.value;

 const pinta=nivel=>{const pp=v('a_prov')||'01';
  if(nivel<1){const cs=[...new Set(DPA.filter(x=>x.pp===pp).map(x=>x.canton))];$('#a_can').innerHTML=cs.map((c,i)=>opt(c,c,!i)).join('')+opt('__otro','Otro cantón')}
  const ps=DPA.filter(x=>x.pp===pp&&x.canton===v('a_can'));
  if(nivel<2)$('#a_par').innerHTML=ps.map((x,i)=>opt(x.dpa,x.parroquia,!i)).join('')+opt('__otro','Otra parroquia (escribir código)');
  const otro=v('a_par')==='__otro';$('#a_dpaL').hidden=!otro;
  if(otro){if(!/^\d{6}$/.test(v('a_dpa'))||v('a_dpa').slice(0,2)!==pp)$('#a_dpa').value=pp}else $('#a_dpa').value=v('a_par')};
 $('#a_prov').onchange=()=>pinta(0);$('#a_can').onchange=()=>pinta(1);$('#a_par').onchange=()=>pinta(2);pinta(0);

 // Consentimiento: sin la casilla no se puede escribir ni leer documentos, y nada de ese bloque se envía.
 const cons=$('#a_cons');if(cons)cons.onchange=()=>{$('#a_rolF').disabled=!cons.checked};
 form.addEventListener('input',e=>e.target.closest('label.ia')?.classList.remove('ia','duda'));
 const leidos=new Set();
 const archivo=$('#a_ocrF');if(archivo)archivo.onchange=guard(async()=>{const file=archivo.files[0];if(!file)return;
  if(file.size>4*1024*1024){archivo.value='';throw new Error('El archivo no puede pasar de 4 MB')}
  const fd=new FormData();fd.append('tipo',v('a_ocrT'));fd.append('consentimiento',cons.checked?'1':'');fd.append('file',file);
  const msg=$('#a_ocrM');msg.textContent='Leyendo el documento…';
  let r;try{r=await apiForm('/api/v1/admissions/ocr',fd)}catch(e){msg.textContent='';throw e}finally{archivo.value=''}
  const duda=r.confianza<0.75;let n=0;
  Object.entries(r.campos).forEach(([k,val])=>{const el=form.querySelector(`[data-n="${k}"]`);if(!el)return;el.value=val;if(el.type==='hidden')return;n++;
   const l=el.closest('label');l.classList.add('ia');l.classList.toggle('duda',duda);const d=el.closest('details.adm-mas');if(d)d.open=true});
  if(n){leidos.add(r.origen_datos_ocr_ia);form.querySelector('[data-n="origen_datos_ocr_ia"]').value=leidos.size>1?'ocr_paquete_completo':r.origen_datos_ocr_ia}
  msg.textContent=n?`Leído por IA: revisa ${n} ${n===1?'dato':'datos'} antes de calcular${duda?' (el documento no se ve bien)':''}.`:'No se encontraron datos en el documento; escríbelos a mano.'});

 const dibujaHist=()=>{const H=admHist();$('#ah').innerHTML=H.length?`<div class="card" style="margin-top:14px"><div class="adm-cab"><h3>Evaluados en este equipo</h3><button class="lk" id="ahDel" type="button">Borrar historial</button></div><div class="adm-tabla"><table class="tt"><tr><th>Fecha</th><th>Código</th><th>Curso</th>${verPed?'<th>Académico</th>':''}${verFin?'<th>Atraso</th>':''}</tr>${H.map(h=>`<tr><td class="mini2">${esc(fmtF(h.cuando))}</td><td><b>${esc(h.cod)}</b></td><td>${esc(h.curso)}</td>${verPed?`<td>${h.aca==null?'—':chip(h.acaC)+' '+Math.round(h.aca)+' %'}</td>`:''}${verFin?`<td>${h.fin==null?'—':chip(h.finC)+' '+Math.round(h.fin)+' %'}</td>`:''}</tr>`).join('')}</table></div></div>`:'';
  $('#ahDel')&&($('#ahDel').onclick=()=>{localStorage.removeItem(ADM_HIST_K);dibujaHist()})};
 dibujaHist();

 const evaluar=guard(async body=>{
  if(!body.codigo_postulante)throw new Error('Escribe el código del postulante');
  if(!/^\d{6}$/.test(body.dpa_parroquia_residencia||''))throw new Error('El código de la parroquia debe tener 6 dígitos');
  const b=$('#ab');b.disabled=true;b.textContent='Evaluando…';$('#adSimBox').innerHTML='';
  try{const a=await api('POST','/api/v1/admissions/evaluate-applicant',body);
   const E=verPed?a.vista_admision_pedagogica_dece:null,F=verFin?a.vista_admision_financiera_solo_colecturia:null,hayFin=F&&(!live()||admConFinanzas(body));
   safeSet(localStorage,ADM_HIST_K,JSON.stringify([{cuando:new Date().toISOString(),cod:body.codigo_postulante,curso:body.curso_postulado,aca:E?N(E.prob_riesgo_academico_pct):null,acaC:E?.semaforo_ingreso_educativo,fin:hayFin?N(F.prob_incumplimiento_pago_pct):null,finC:F?.semaforo_ingreso_financiero},...admHist().filter(h=>h.cod!==body.codigo_postulante)].slice(0,20)));dibujaHist();
   const aviso=a.nota_uso_etico_lopdp&&!a.nota_uso_etico_lopdp.startsWith('[')?a.nota_uso_etico_lopdp:'';
   $('#ar').innerHTML=`${hayFin?admTarjetaPago(F,body):''}${E?admTarjetaEstudiante(E):''}${F&&!hayFin?'<div class="card adm-vacio"><b>Pagos de la familia</b><p class="mini2">Completa «Presupuesto y pago de la pensión» para verlo.</p></div>':''}${aviso?`<p class="mini2 adm-nota">${esc(aviso)}</p>`:''}`;
   if(matchMedia('(max-width:1180px)').matches)$('#ar').scrollIntoView({block:'start',behavior:'smooth'});
   if(!live())return;
   const malo=c=>c==='ROJO'||c==='NARANJA';
   $('#adSimBox').innerHTML=admSimulador(hayFin?body:{...body,[ADM_B.pago]:undefined,[ADM_B.matricula]:undefined,[ADM_B.rol]:undefined},campos,malo(E?.semaforo_ingreso_educativo)||(hayFin&&malo(F?.semaforo_ingreso_financiero)));
   if($('#adSimF'))$('#adSimF').onsubmit=guard(async ev=>{ev.preventDefault();const apoyo={};
    ev.target.querySelectorAll('[data-n]').forEach(el=>{if(el.value==='')return;const c=campos.get(el.dataset.n)||{type:'number'};apoyo[el.dataset.n]=admNumerico(c)?Number(el.value):el.value});
    if(!Object.keys(apoyo).length)throw new Error('Elige al menos un apoyo para comparar');
    $('#adSimR').innerHTML=admComparar(await api('POST','/api/v1/admissions/simulate-support',{postulante:body,escenario_apoyo:apoyo}),apoyo)})}
  finally{b.disabled=false;b.textContent='Evaluar postulante'}});
 form.onsubmit=ev=>{ev.preventDefault();evaluar(admLeer(form,campos))};

 const pestana=id=>{document.querySelectorAll('#app .tabs [data-p]').forEach(b=>{const on=b.dataset.p===id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});$('#adP1').hidden=id!=='adP1';$('#adP2').hidden=id!=='adP2'};
 document.querySelectorAll('#app .tabs [data-p]').forEach(b=>b.onclick=()=>pestana(b.dataset.p));
 // Abrir una fila del lote: se copia al formulario y se evalúa igual que un postulante suelto.
 admLote(campos,verFin,verPed,fila=>{
  form.querySelectorAll('[data-n]').forEach(el=>{const n=el.dataset.n,x=fila[n];el.value=x==null?'':n==='prop_areas_bajo_7'?x*100:x});
  $('#a_cod').value=fila.codigo_postulante||'';if(fila.curso_postulado)$('#a_cur').value=fila.curso_postulado;
  const d=String(fila.dpa_parroquia_residencia||'').padStart(6,'0'),z=DPA.find(y=>y.dpa===d);
  if(z){$('#a_prov').value=z.pp;pinta(0);$('#a_can').value=z.canton;pinta(1);$('#a_par').value=z.dpa;pinta(2)}else if(/^\d{6}$/.test(d)&&d!=='000000'){$('#a_par').value='__otro';$('#a_dpa').value=d;$('#a_dpaL').hidden=false}
  if(cons){cons.checked=String(fila.consentimiento_lopdp_rol_pagos)==='1';cons.onchange()}
  pestana('adP1');evaluar(admLeer(form,campos));$('#ar').scrollIntoView({block:'start',behavior:'smooth'})});

 const ev=$('#adEv');if(ev)ev.ontoggle=guard(async()=>{const d=ev.querySelector('div');if(ev.open&&!d.childElementCount){d.innerHTML='<p class="mini2">Cargando…</p>';try{await admEvidencia(d)}catch(e){d.innerHTML='';ev.open=false;throw e}}})}
