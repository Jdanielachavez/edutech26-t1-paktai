// Recorrido «Datos de entrada → PAKTY · red neuronal → Resultados y pruebas» (MLOps · Calidad del modelo).
// Usa los ayudantes globales de index.html (esc, N, MODELO_INFO) y los datos de mlops-fichas.js.
// Regla: solo se muestra lo que publica el motor o sus informes; lo demás dice «Sin dato documentado».
(function(){
const SD='Sin dato documentado';
// En el demo público (sin sesión) el recorrido y los números se ven, pero el detalle técnico
// (variables, arquitectura, métricas y pruebas) queda reservado al equipo de E-Pakty.
const demo=()=>typeof live==='function'&&!live();
function pedirSesion(){const d=document.getElementById('mfDlg');if(!d)return;
 d.innerHTML=`<div class="mf-dlg-h"><h3>Detalle técnico del equipo</h3><button type="button" data-x aria-label="Cerrar">${ic('cerrar')}</button></div>
 <div class="mf-dlg-b"><div class="mf-lock"><span class="mf-lock-ic" aria-hidden="true">${ic('candado')}</span>
  <p>Estás en la vista de demostración. El detalle técnico de los modelos —variables con su identificador, arquitectura de la red, métricas y pruebas— está reservado al equipo de E‑Pakty.</p>
  <p class="mf-foot">Inicia sesión con tu usuario y contraseña para abrirlo.</p>
  <button type="button" class="mf-login" data-login>Iniciar sesión</button></div></div>`;
 if(!d.open)d.showModal();d.querySelector('.mf-login').focus()}

// Identificadores reales del motor (/health: modelos_pytorch_cargados) y etiqueta evaluada.
const MODELOS=[
 {k:'ausentismo',motor:'permanencia',corto:'Faltas a clase',nombre:'Ausentismo recurrente',obj:'y_falta_en_ambos_meses',
  pred:'Qué estudiantes volverán a faltar de forma recurrente en los dos meses posteriores al corte.'},
 {k:'academico_q2',motor:'academico_q2',corto:'Reprobar 2.º quimestre',nombre:'Reprobación del segundo quimestre',obj:'y_reprobacion_q2',
  pred:'Quién terminará el 2.º quimestre con nota media menor a 7,0.'},
 {k:'preingreso_educativo_m1',motor:'preingreso_educativo_m1',corto:'Admisión · académico',nombre:'Riesgo académico en admisión',obj:'y_reprobacion_q2',
  pred:'A qué estudiante nuevo le costará alcanzar las notas, usando su libreta o prueba previa.'},
 {k:'morosidad_cronica',motor:'morosidad_cronica',corto:'Mora 2+ meses',nombre:'Mora de dos meses o más',obj:'y_dos_incumpl_futuros',
  pred:'Qué familias llegarán a deber dos meses de pensión o más.'},
 {k:'preingreso_fin_cronica_m1',motor:'preingreso_fin_cronica_m1',corto:'Admisión · mora 2+',nombre:'Mora de dos meses o más en admisión',obj:'y_dos_incumpl_futuros',
  pred:'Desde la matrícula, qué familia nueva podría llegar a deber dos meses o más.'},
 {k:'morosidad_incumplimiento',motor:'morosidad_incumplimiento',corto:'Pagos tardíos',nombre:'Pagos tardíos recurrentes',obj:'y_incumplimiento_futuro',
  pred:'Qué familias tendrán cuotas tardías o impagas después del corte.'},
 {k:'preingreso_financiero_m1',motor:'preingreso_financiero_m1',corto:'Admisión · pagos tardíos',nombre:'Pagos tardíos en admisión',obj:'y_incumplimiento_futuro',
  pred:'Desde la matrícula, qué familia nueva podría pagar tarde.'}];

// Iconos lineales del sistema (sin emojis): trazo de 1,6 px que hereda el color del texto.
const TRAZO={
 calendario:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 libro:'<path d="M5 4a1 1 0 0 1 1-1h13v18H6a1 1 0 0 1-1-1z"/><path d="M9 8h6"/>',
 apoyo:'<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 5.5"/><path d="M18.5 20a5.5 5.5 0 0 0-2.5-4.3"/>',
 pago:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
 barrio:'<path d="M3 11 12 4l9 7"/><path d="M5.5 10v10h13V10"/><path d="M10.5 20v-5h3v5"/>',
 barras:'<path d="M3 20h18"/><path d="M6.5 20v-6M11.5 20V6M16.5 20v-9"/>',
 escuela:'<path d="m12 4 9 4.5-9 4.5-9-4.5z"/><path d="M6.5 11v5.5c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3V11"/>',
 ensayo:'<path d="M9.5 3h5M10.5 3v6L5.6 18.4A1.8 1.8 0 0 0 7.2 21h9.6a1.8 1.8 0 0 0 1.6-2.6L13.5 9V3"/><path d="M8 15h8"/>',
 candado:'<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 ok:'<path d="m5 12.5 4.5 4.5L19 7"/>',
 no:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
 flecha:'<path d="M4 12h15M13.5 6.5 20 12l-6.5 5.5"/>',
 cerrar:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'};
const ic=(k,cls='')=>TRAZO[k]?`<svg class="mf-i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZO[k]}</svg>`:'';
// Etiqueta legible a partir de un identificador del motor (demo_sintetica_oof → Demo sintética OOF).
const LEGIBLE={demo_sintetica_oof:'Demo sintética OOF',validacion_externa_nacional:'Validación externa nacional',
 demo_sintetica:'Demo sintética',oof:'OOF',general_motor:'General del motor',modelo:'Vinculada a un modelo',
 umbral_operativo_semaforo:'Umbral operativo del semáforo',cupo_top_40:'Cupo operativo Top‑40',umbral_youden_optimo:'Umbral óptimo de Youden',
 micro:'Micro (estudiante)',meso:'Meso (institución)',macro:'Macro (territorio)'};
const etiqueta=v=>{if(v==null||v==='')return SD;const s=String(v);if(LEGIBLE[s])return LEGIBLE[s];
 const t=s.replace(/_/g,' ').trim();return t.charAt(0).toUpperCase()+t.slice(1)};

const FUENTES=[
 {k:'asistencia',n:'Asistencia',s:'Datos internos del colegio',i:'calendario'},
 {k:'notas',n:'Calificaciones',s:'Datos internos del colegio',i:'libro'},
 {k:'nee',n:'DECE · NEE',s:'Datos internos del colegio',i:'apoyo'},
 {k:'pagos',n:'Pagos y pensiones',s:'Datos internos del colegio',i:'pago'},
 {k:'censo',n:'INEC · Censo 2022',s:'Contexto de la parroquia',i:'barrio'},
 {k:'enemdu',n:'INEC · ENEMDU',s:'Contexto socioeconómico',i:'barras'},
 {k:'amie',n:'MINEDUC · AMIE',s:'Registro nacional de instituciones',i:'escuela'},
 {k:'otras',n:'Otras: INEVAL',s:'Evaluación nacional',i:'ensayo'}];

const NOMBRE={frac_semanas_ausencia_total:'Semanas con al menos una falta',tasa_injustificada_historica:'Faltas sin justificar (historial)',
 persistencia_injust_sep_oct:'Faltas sin justificar en septiembre y octubre',prop_materias_bajo_7_corte:'Materias bajo 7 al corte',
 brecha_materia_critica_nee:'Brecha en la materia crítica por NEE',inter_ausencia_x_bajo7_ort:'Faltas combinadas con materias bajo 7',
 inter_bajo7_x_brecha_digital_ort:'Materias bajo 7 × brecha digital',prior_macro_ortogonal:'Contexto territorial y socioeconómico',
 cuotas_vencidas_pre:'Cuotas vencidas sin pagar',exceso_dia_pago_sobre_vencimiento:'Días de pago después del vencimiento',
 hogar_tardios_hermanos_extra:'Pagos tardíos de hermanos',hogar_tasa_incumpl_eb:'Tasa de incumplimiento del hogar',
 inter_friccion_pago_x_nbi_ort:'Pago tardío × pobreza de la parroquia (NBI)',n_materias_criticas_bajo_6_corte:'Materias críticas bajo 6',
 deficit_mat_vs_umbral_7:'Déficit en Matemática bajo 7',deficit_len_vs_umbral_7:'Déficit en Lengua bajo 7',
 tasa_ausencia_total_historica:'Ausencias totales acumuladas',prop_bajo7_diagnostico_p1:'Áreas bajo 7 en el diagnóstico de ingreso',
 n_criticas_bajo6_diagnostico_p1:'Áreas críticas bajo 6 en el diagnóstico',brecha_mat_diagnostico_p1:'Déficit en Matemática al ingresar',
 brecha_len_diagnostico_p1:'Déficit en Lengua al ingresar',brecha_nee_diagnostico_p1:'Brecha por NEE al ingresar',
 inter_diag_x_brecha_digital_ort:'Diagnóstico bajo 7 × brecha digital',cuota_vencida_matricula_sep:'Matrícula vencida en septiembre',
 pago_tardio_matricula_sep:'Matrícula pagada después del día 10',exceso_dia_pago_sep:'Días de atraso en septiembre',
 hermanos_incumpl_sep_puro:'Hermanos que no pagaron la matrícula',inter_matricula_sep_x_nbi_ort:'Atraso de matrícula × pobreza (NBI)'};

function fuentesDe(id){const f=[];
 if(/ausencia|injustificada|persistencia_injust/.test(id))f.push('asistencia');
 if(/materias|bajo7|bajo_7|deficit|diagnostico|inter_diag/.test(id)&&!/nee/.test(id))f.push('notas');
 if(/nee/.test(id))f.push('nee');
 if(/pago|cuota|hogar|hermanos|matricula|friccion/.test(id))f.push('pagos');
 if(/brecha_digital|nbi/.test(id))f.push('censo');
 if(id==='prior_macro_ortogonal')f.push('enemdu','otras');
 return f}
const nivelDe=id=>id==='prior_macro_ortogonal'?'Territorio (nivel exacto sin documentar)':/nbi/.test(id)?'Estudiante u hogar × parroquia':/brecha_digital/.test(id)?'Estudiante × zona (Censo)':/^hogar|hermanos/.test(id)?'Hogar (representante)':'Estudiante';
const unidadDe=id=>/^(frac|tasa|prop)_|hogar_tasa/.test(id)?'Proporción':/^n_/.test(id)?'Número de materias o áreas':/deficit|brecha_(mat|len)_diag/.test(id)?'Puntos bajo 7,0 (escala 0–10)':/exceso_dia/.test(id)?'Días':/^cuotas_/.test(id)?'Número de cuotas':SD;
const transDe=id=>/_ort$|ortogonal$/.test(id)?'Ortogonalizada (Aiken & West)':/_eb$/.test(id)?'Suavizado Empirical Bayes':SD;

// Pruebas del motor cuyo nombre menciona expresamente un modelo o semáforo. El resto son generales.
const VINCULO={'TEST-08':['ausentismo'],'TEST-22':['ausentismo'],'TEST-09':['academico_q2'],'TEST-10':['morosidad_cronica','morosidad_incumplimiento'],'TEST-11':['preingreso_educativo_m1','preingreso_financiero_m1']};

// 'tipo' distingue entrada / preprocesamiento / capa de la red / salida / calibración (lo pide el detalle de "capa o bloque").
// 'ficha' trae lo que documentan el README y el informe técnico del motor; lo no publicado queda en SD.
const BLOQUES=[
 {k:'in',n:'Entradas',t:'Variables del modelo',ficha:m=>({tipo:'Entrada (no es una capa de la red)',
   recibe:'Los valores crudos de las variables auditadas de este modelo.',
   opera:'Ninguna: son los datos tal como llegan del colegio o de las fuentes nacionales.',
   entrega:variablesModelo(m).length?`${variablesModelo(m).length} valores a la capa de preprocesamiento.`:SD,
   activacion:SD,dim:variablesModelo(m).length?`${variablesModelo(m).length} entradas`:SD})},
 {k:'esc',n:'Escalado robusto',t:'RobustScaler + recorte suave',ficha:()=>({tipo:'Preprocesamiento (no es una capa de la red)',
   recibe:'Las variables de entrada en su escala original.',
   opera:'RobustScaler (centra con la mediana y escala con el rango intercuartílico) y recorte suave de valores extremos.',
   entrega:'Las mismas variables en una escala comparable, sin valores extremos.',activacion:SD,dim:SD})},
 {k:'film',n:'FiLM',t:'Condicionamiento por contexto',ficha:()=>({tipo:'Capa de la red',
   recibe:'La representación preprocesada del estudiante y el contexto territorial.',
   opera:'Condicionamiento FiLM (mini‑FiLM): ajusta escala y sesgo de la señal según el contexto.',
   entrega:'Una representación condicionada por el contexto.',activacion:SD,dim:SD})},
 {k:'tabm',n:'TabM mini',t:'Conjunto eficiente',ficha:m=>({tipo:'Capa de la red',
   recibe:'La representación condicionada por FiLM.',
   opera:'Conjunto eficiente de redes pequeñas que comparten parámetros (BatchEnsemble de rango 1).',
   entrega:'La combinación de las respuestas del conjunto.',activacion:SD,
   dim:m.k==='ausentismo'?'k = 32 (documentado para este modelo)':SD})},
 {k:'mono',n:'Signo restringido',t:'Softplus monótono',ficha:()=>({tipo:'Capa de la red',
   recibe:'La salida del conjunto TabM.',
   opera:'Transformación Softplus con signo restringido: impide que más faltas, peores notas o más atrasos bajen el riesgo.',
   entrega:'Un puntaje de riesgo con signo garantizado.',activacion:'Softplus (monótona)',dim:SD})},
 {k:'out',n:'Salida',t:'Probabilidad',ficha:m=>({tipo:'Capa de salida',
   recibe:'El puntaje de riesgo con signo garantizado.',
   opera:m.k==='ausentismo'?'Cabeza bivariada Poisson (count‑hazard), según el informe del motor.':'El tipo exacto de cabeza de salida de este modelo no está documentado.',
   entrega:'La probabilidad del evento evaluado.',activacion:m.k==='ausentismo'?'Poisson (count‑hazard)':SD,dim:'1 salida (probabilidad)'})},
 {k:'cal',n:'Calibración',t:'Fuera de muestra y semáforo',ficha:()=>({tipo:'Calibración (no es una capa de la red)',
   recibe:'La probabilidad cruda que entrega la red.',
   opera:'Calibración fuera de muestra (OOF) y conversión a semáforo de 4 colores.',
   entrega:'La probabilidad calibrada y su color de semáforo.',activacion:SD,dim:SD})}];
// Columnas de neuronas del dibujo (en ese orden). 'esc' y 'cal' quedan fuera: son etapas, no capas de la red.
const CAPAS_RED=['in','film','tabm','mono','out'];
function renderBloque(b,m){const f=b.ficha(m);
 return `<p class="mf-tag">${esc(f.tipo)}</p><dl>${dato('Recibe',f.recibe||SD)}${dato('Operación',f.opera||SD)}${dato('Entrega',f.entrega||SD)}${dato('Función de activación',f.activacion||SD)}${dato('Dimensiones',f.dim||SD)}</dl>`}

const METRICAS=[
 {k:'auc',n:'AUC‑ROC',f:'n3',def:'Capacidad de ordenar los casos por riesgo: probabilidad de que un caso real quede por encima de uno que no lo es. 0,5 es azar y 1 es perfecto.',mejor:1},
 {k:'ap',n:'AP',f:'n3',def:'Área bajo la curva precisión‑exhaustividad. Útil cuando los casos son pocos; compárala con la prevalencia.',mejor:1},
 {k:'brier',n:'Brier',f:'n3',def:'Error cuadrático medio de la probabilidad. Más bajo es mejor.',mejor:-1},
 {k:'calibracion_pp',n:'Calibración',f:'pp',def:'Diferencia entre lo que el modelo dice y lo que ocurre, en puntos porcentuales. Cerca de 0 es mejor.',mejor:0},
 {k:'precision_20_global',n:'Precisión Top‑20',f:'pc',def:'De los 20 con más riesgo, cuántos de verdad tenían el problema.',mejor:1,k_:20},
 {k:'precision_40_global',n:'Precisión Top‑40',f:'pc',def:'De los 40 con más riesgo, cuántos de verdad tenían el problema.',mejor:1,k_:40},
 {k:'precision_60_global',n:'Precisión Top‑60',f:'pc',def:'De los 60 con más riesgo, cuántos de verdad tenían el problema.',mejor:1,k_:60},
 {k:'recall_40_global',n:'Captura Top‑40',f:'pc',def:'Exhaustividad: de todos los casos reales, qué parte aparece entre los 40 primeros.',mejor:1,k_:40}];

const num=v=>v==null||v===''||isNaN(+v)?null:+v;
const dec=(v,d)=>v.toFixed(d).replace('.',',');
const fmt=(f,v)=>num(v)==null?'—':f==='n3'?dec(+v,3):f==='pp'?(+v>0?'+':'')+dec(+v,2)+' pp':Math.round(+v*100)+' %';
const valor=(mt,x)=>!x||num(x[mt.k])==null?'—':mt.k.startsWith('precision_')?`${x['tp_'+mt.k_+'_global']??Math.round(x[mt.k]*mt.k_)}/${mt.k_} · ${fmt('pc',x[mt.k])}`:fmt(mt.f,x[mt.k]);
const cohorte=k=>{const d=DETALLE[k]&&DETALLE[k].cohorte_y_procedencia;
 if(d&&num(d.n_muestra)!=null&&num(d.n_positivos)!=null)return{n:+d.n_muestra,p:+d.n_positivos};
 const c=MF_CAL[k];if(!c)return null;const n=c.reduce((s,r)=>s+r.n,0),p=c.reduce((s,r)=>s+r.casos,0);return{n,p}};
const COLOR={VERDE:'#3fbf8f',AMARILLO:'#f5c84c',NARANJA:'#ff9f43',ROJO:'#ef5d6f'};

let M={},SUITE={},SEL='ausentismo',RO=null,VERSION='',VISTA='flujo',WORK=false,DETALLE={},PENDIENTES=null;
const actual=()=>MODELOS.find(x=>x.k===SEL);
// Ficha real del modelo activo publicada por el motor (modelos_detalle). Si no está, se usan los respaldos auditados.
const det=()=>DETALLE[SEL]||null;
const dato=(t,v)=>`<div><dt>${esc(t)}</dt><dd class="${v===SD?'mf-sd':''}">${esc(v)}</dd></div>`;
// Nota breve del modelo: la que publica el motor (nota_permanencia_proxy) o la documentada.
const notaModelo=m=>{const d=det();return(d&&d.nota_permanencia_proxy)||m.nota||''};
// Una prueba es de este modelo si el motor lo dice (modelos_vinculados); si no, por el nombre de la prueba.
const vinculadas=p=>Array.isArray(p.modelos_vinculados)?p.modelos_vinculados.includes(SEL):(VINCULO[p.id]||[]).includes(SEL);

// Misma forma para una variable venga del motor (variables_entrada, con su auditoría) o del respaldo auditado
// (MF_VARS + heurísticas). Lo que el motor no publica queda en SD; nunca se inventa un valor.
function normVar(v){
 if(v&&v.auditoria_estadistica){const a=v.auditoria_estadistica;
  return {id:v.id,nombre:v.nombre_legible||NOMBRE[v.id]||v.id,desc:v.descripcion||'',
   fuenteId:v.fuente_id||'otras',fuenteNombre:v.fuente_nombre||v.fuente_id||SD,
   unidad:v.unidad||SD,trans:v.transformacion||SD,nivel:v.nivel_agregacion||SD,
   efecto:num(a.efecto_marginal_1sd_pp),r:num(a.r_bivariado),p:num(a.p_value_bivariado),vif:num(a.vif_multicolinealidad),
   shapAbs:num(a.shap_importancia_media_abs_pp),shapPct:num(a.shap_contribucion_relativa_pct),
   signo:v.signo_teorico||null,signoOk:a.coherencia_signo_verificada,tabla:v.tabla_origen||null,real:true}}
 const ks=fuentesDe(v.id),nom=ks.map(s=>(FUENTES.find(x=>x.k===s)||{}).n).filter(Boolean).join(' + ')||SD;
 return {id:v.id,nombre:NOMBRE[v.id]||v.id,desc:v.d,fuenteId:ks[0]||'otras',fuenteNombre:nom,
  unidad:unidadDe(v.id),trans:transDe(v.id),nivel:nivelDe(v.id),
  efecto:num(v.ime),r:num(v.r),p:num(v.p),vif:num(v.vif),
  shapAbs:null,shapPct:null,signo:null,signoOk:null,tabla:null,real:false}}
const variablesModelo=m=>{const d=det(),V=d&&Array.isArray(d.variables_entrada)&&d.variables_entrada.length?d.variables_entrada:(MF_VARS[m.k]||[]);
 return V.map(normVar)};
const pp=v=>v==null?SD:(v>0?'+':'')+dec(v,2)+' pp';
// Una variable pertenece a una de las ocho fuentes de la portada por su fuente real o por su identificador.
const enFuente=(nv,k)=>nv.fuenteId===k||fuentesDe(nv.id).includes(k);
// Tamaño de cada columna de la red. Si el motor autenticado publica la topología real de este modelo
// y versión (m.topologia_red[modelo].capas), se usa tal cual; si no, cada capa oculta se colapsa a un
// solo nodo (representa el bloque funcional completo) y solo las entradas y la salida son reales.
function tamCapas(m){const n=variablesModelo(m).length||6;return [n,1,1,1,1]}

// Bloques funcionales del modelo: los que publica el motor (arquitectura.bloques_arquitectura) o,
// si no los publica, los bloques documentados en el README y el informe técnico.
function bloquesActivos(m){const d=det(),B=d&&d.arquitectura&&d.arquitectura.bloques_arquitectura;
 if(Array.isArray(B)&&B.length)return B.slice().sort((a,b)=>(a.orden||0)-(b.orden||0)).map(b=>({k:b.id,n:b.nombre||b.id,t:b.tipo||'',real:b}));
 return BLOQUES.map(b=>({k:b.k,n:b.n,t:b.t,real:null,estatico:b}))}

// Cada capa del grafo apunta a su bloque de arquitectura: pulsar un nodo del grafo abre la misma
// ficha técnica que el bloque equivalente del flujo, sin depender del orden de los bloques.
const MAPA_CAPA={capa_entradas:'entrada_preprocesamiento',capa_film:'modulacion_film',capa_tabm:'adaptadores_tabm_mini',
 capa_oculta:'rama_oculta_residual_monotona',capa_salida:'cabeza_estocastica_salida'};
const resolverCapa=id=>MAPA_CAPA[id]||id;

// Ficha de un bloque o capa: campos reales del motor cuando existen; si no, la ficha documentada.
function fichaCapa(capaId,m){const B=bloquesActivos(m),id=resolverCapa(capaId);
 const e=B.find(x=>x.k===id)||B.find(x=>x.k===capaId);
 const c=capasActivas(m).find(x=>x.key===capaId||resolverCapa(x.key)===id);
 const extra=c?`<dl>${dato('Nodos de la capa',c.nReal==null?SD:String(c.nReal))}${c.sub?dato('En el grafo',c.sub):''}</dl>
  ${c.colapsada?`<p class="mf-foot">Esta capa tiene ${c.nReal} nodos: en el dibujo se muestra como un solo bloque para que siga siendo legible.</p>`:''}`:'';
 if(!e){if(!c)return `<p class="mf-sd">${SD}</p>`;
  return `<p class="mf-tag">${esc(etiqueta(c.tipo)||'Capa de la red')}</p><dl>${dato('Capa',c.nombre)}${dato('Nodos',c.nReal==null?SD:String(c.nReal))}${dato('Descripción',c.sub||SD)}</dl>
  ${c.colapsada?`<p class="mf-foot">Esta capa tiene ${c.nReal} nodos: en el dibujo se muestra como un solo bloque para que siga siendo legible.</p>`:''}`}
 if(!e.real)return renderBloque(e.estatico,m)+extra;
 const b=e.real,d=det(),a=d&&d.arquitectura||{},eq=a.termino_estocastico_y_ecuacion||null,cab=a.cabeza_salida||null;
 const salida=(/salida/i.test(e.k)||/salida/i.test(b.tipo||''))&&(eq||cab);
 return `<p class="mf-tag">${esc(b.tipo||'Bloque de la arquitectura')}</p>
 <dl>${dato('Recibe',b.forma_entrada||SD)}${dato('Entrega',b.forma_salida||SD)}${dato('Neuronas',b.neuronas==null?SD:String(b.neuronas))}${dato('Función de activación',b.activacion||SD)}${dato('Fórmula',b.formula||SD)}</dl>
 ${b.explicacion_corta?`<p>${esc(b.explicacion_corta)}</p>`:''}
 ${b.activo_en_modelo===false?'<p class="mf-foot">Este bloque no está activo en este modelo.</p>':''}
 ${extra}
 ${salida?`<details><summary>Ver detalle</summary><dl>${eq&&eq.proceso_estocastico?dato('Proceso estocástico',etiqueta(eq.proceso_estocastico)):''}${eq&&eq.formula_texto?dato('Ecuación',eq.formula_texto):''}${eq&&eq.restriccion_monotona?dato('Restricción monótona',eq.restriccion_monotona):''}${cab&&cab.nombre_legible?dato('Cabeza de salida',cab.nombre_legible):''}${cab&&cab.activacion_salida?dato('Activación de salida',cab.activacion_salida):''}${cab&&cab.funcion_perdida_entrenamiento?dato('Función de pérdida',cab.funcion_perdida_entrenamiento):''}${cab&&cab.calibracion_posthoc?dato('Calibración posterior',cab.calibracion_posthoc):''}</dl></details>`:''}`}

// Columnas del grafo: las capas que publica el motor (arquitectura.diagrama_capas, con su número real de
// nodos) o, si no las publica, las entradas reales y una columna por bloque funcional.
// Si una capa tiene más nodos de los que caben legibles, se dibuja como un solo bloque y su ficha
// dice cuántos nodos tiene en realidad: nunca se dibuja un número de neuronas distinto del real.
const MAX_NODOS=14;
function capasActivas(m){const d=det(),C=d&&d.arquitectura&&d.arquitectura.diagrama_capas;
 if(Array.isArray(C)&&C.length)return C.map((c,i)=>{const nr=Math.max(1,+c.n_nodos||1);
  return {key:c.id,nombre:c.nombre||c.id,sub:c.subtitulo||'',tipo:c.tipo||'',nReal:nr,
   n:i===0||nr<=MAX_NODOS?nr:1,colapsada:i>0&&nr>MAX_NODOS,
   etiquetas:Array.isArray(c.etiquetas_nodos)&&c.etiquetas_nodos.length===nr?c.etiquetas_nodos:null}});
 const tam=tamCapas(m);
 return CAPAS_RED.map((k,i)=>({key:k,nombre:(BLOQUES.find(x=>x.k===k)||{}).n||k,sub:'',tipo:'',
  nReal:tam[i],n:tam[i],colapsada:i>0,etiquetas:null}))}

// ---------- Columnas ----------
function colFuentes(){const V=variablesModelo(actual());
 return FUENTES.map(f=>{const n=V.filter(nv=>enFuente(nv,f.k)).length;
  return `<button type="button" class="mf-card mf-src ${n?'on':'off'}" data-src="${f.k}"><span class="mf-ic" aria-hidden="true">${ic(f.i)}</span><span><b>${f.n}</b><small>${f.s}</small></span><em>${V.length?(n?n+(n>1?' variables':' variable'):'no usada'):'sin dato'}</em></button>`}).join('')}

function miniCaptura(x){if(!x)return'<p class="mf-sd">Sin dato documentado</p>';const co=cohorte(SEL);
 const P=[[0,0],...[20,40,60].map(k=>[k/(co?co.n:240),num(x['recall_'+k+'_global'])||0])],X=v=>6+v/0.25*188,Y=v=>66-v*60;
 return `<svg viewBox="0 0 200 74" class="mf-mini" aria-hidden="true"><line x1="6" y1="66" x2="194" y2="${Y(0.25)}" stroke="#ffffff40" stroke-dasharray="3 3"/><path class="mf-draw" pathLength="1" d="${P.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="#a898ff" stroke-width="2.4"/>${P.slice(1).map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.2" fill="#f5c84c"/>`).join('')}</svg>`}

// Barras del semáforo: bandas reales del motor cuando están, si no la calibración auditada.
function miniCal(){const B=res('calibracion')&&res('calibracion').bandas_semaforo;
 const C=Array.isArray(B)&&B.length?B.map(b=>({c:String(b.nivel_color||'').toUpperCase(),obs:num(b.tasa_real_observada_pct)||0})):MF_CAL[SEL];
 if(!C)return'<p class="mf-sd">Sin dato documentado</p>';
 return `<div class="mf-minicol" aria-hidden="true">${C.map(r=>`<i style="height:${Math.max(4,r.obs)}%;background:${COLOR[r.c]||'var(--acc)'}"></i>`).join('')}</div>`}

function colResultados(){const x=M[SEL],S=SUITE.pruebas||[],lig=S.filter(vinculadas),C=(det()||{}).pruebas_cientificas_modelo;
 const apro=C?['correlacion_y_vif','monotonicidad','shap_global'].filter(k=>C[k]&&/aprob|ok|pas/i.test(String(C[k].estado))).length:0;
 return `<button type="button" class="mf-card mf-res" data-met="auc"><b>AUC‑ROC <span>${valor(METRICAS[0],x)}</span></b><small>Capacidad de ordenar los casos por riesgo</small><span class="mf-bar" aria-hidden="true"><i style="width:${x&&num(x.auc)!=null?Math.max(0,x.auc*100):0}%"></i><u></u></span></button>
 <button type="button" class="mf-card mf-res" data-met="recall_40_global"><b>Captura Top‑20/40/60 <span>${valor(METRICAS[7],x)}</span></b>${miniCaptura(x)}<small>Línea de referencia: revisar al azar</small></button>
 <button type="button" class="mf-card mf-res" data-met="calibracion_pp"><b>Calibración <span>${valor(METRICAS[3],x)}</span></b>${miniCal()}<small>Frecuencia observada por banda del semáforo</small></button>
 <button type="button" class="mf-card mf-res" data-met="brier"><b>Brier <span>${valor(METRICAS[2],x)}</span></b><small>Error de la probabilidad; más bajo es mejor</small></button>
 <button type="button" class="mf-card mf-res" data-met="pruebas"><b>Pruebas del motor <span>${SUITE.pruebas_aprobadas??'—'}/${SUITE.total_pruebas_ejecutadas??'—'}</span></b><small>${S.length?lig.length+' vinculadas a este modelo; el resto son generales':'Sin dato documentado'}</small></button>
 ${C?`<button type="button" class="mf-card mf-res" data-met="ciencia"><b>Pruebas científicas <span>${apro}/3</span></b><small>Correlación y VIF, monotonicidad y SHAP de este modelo</small></button>`:''}`}

function tablaMetricas(){const x=M[SEL];
 return `<div class="mf-chips">${METRICAS.map(mt=>`<button type="button" data-met="${mt.k}"><small>${mt.n}</small><b>${valor(mt,x)}</b></button>`).join('')}</div>`}

// ---------- Figura comparativa de los siete modelos ----------
function figura(){
 const celda=(mt,mo)=>{const x=M[mo.k],v=x?num(x[mt.k]):null;if(v==null)return `<td class="mf-na" title="${SD}">—</td>`;
  const vals=MODELOS.map(a=>M[a.k]?num(M[a.k][mt.k]):null).filter(a=>a!=null),score=a=>mt.mejor===0?-Math.abs(a):a*mt.mejor;
  const s=vals.map(score),mn=Math.min(...s),mx=Math.max(...s),t=mx>mn?(score(v)-mn)/(mx-mn):1;
  return `<td><button type="button" data-cell="${mo.k}|${mt.k}" style="background:rgba(130,104,255,${(0.12+t*0.78).toFixed(2)});color:${t>0.5?'#fff':'#e9e6ff'}">${mt.k.startsWith('precision_')||mt.f==='pc'?fmt('pc',v):fmt(mt.f,v)}</button></td>`};
 return `<div class="mf-fig"><div class="mf-h"><h3>Los siete modelos, lado a lado</h3><p>Cada columna es un modelo; el color más intenso es el mejor valor de esa fila. Toca una celda.</p></div>
 <div class="mf-scroll"><table><thead><tr><th scope="col">Métrica</th>${MODELOS.map(m=>`<th scope="col" class="${m.k===SEL?'on':''}">${m.corto}</th>`).join('')}</tr></thead>
 <tbody>${METRICAS.map(mt=>`<tr><th scope="row">${mt.n}</th>${MODELOS.map(mo=>celda(mt,mo)).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="mf-foot">Demo sintética, validación fuera de muestra (OOF). Fuente: motor E‑Pakti, endpoint de MLOps.</p></div>`}

function cuerpo(){const m=actual(),co=cohorte(m.k);
 return `${demo()?'<p class="mf-demo">'+ic('candado')+'<span><b>Vista de demostración.</b> Puedes recorrer los modelos y ver los resultados. El detalle técnico (variables, arquitectura y pruebas) pide iniciar sesión.</span></p>':''}
 <div class="mf-sel" role="group" aria-label="Elegir modelo">${MODELOS.map(x=>`<button type="button" data-mod="${x.k}" aria-pressed="${x.k===SEL}">${x.corto}</button>`).join('')}</div>
 <div class="mf-info"><div><h3>${esc(m.nombre)}</h3><p>${esc(m.pred)}</p></div>
  <div><dl>${dato('Identificador en el motor',m.motor)}${dato('Variable objetivo',m.obj)}${dato('Cohorte',co?`${co.n} estudiantes sintéticos · ${co.p} casos (${Math.round(co.p/co.n*100)} %)`:SD)}${dato('Evidencia',(det()&&det().cohorte_y_procedencia&&det().cohorte_y_procedencia.procedencia_legible)||'Demo sintética · OOF')}</dl>
  ${notaModelo(m)?`<p class="mf-nota">${esc(notaModelo(m))}</p>`:''}</div></div>
 <div class="mf-flow">
  <svg class="mf-wires" aria-hidden="true"></svg>
  <section class="mf-col mf-in" aria-label="Datos y variables de entrada"><h4>Datos de entrada</h4>${colFuentes()}</section>
  <section class="mf-core" aria-label="PAKTY, red neuronal"><h4>PAKTY · red neuronal</h4>
   <button type="button" class="mf-blob" data-core aria-label="Abrir la arquitectura del modelo ${esc(m.nombre)}"><span>PAK<em>TY</em></span><small>TabM mini‑FiLM v2.4</small></button>
   <p>Toca el núcleo para recorrer la red</p></section>
  <section class="mf-col mf-out" aria-label="Resultados y pruebas"><h4>Resultados y pruebas</h4>${colResultados()}</section>
 </div>
 <div class="mf-h"><h3>Todas las métricas de este modelo</h3></div>${tablaMetricas()}
 ${figura()}
 <div class="mf-val"><div class="ok"><b>Demo sintética (OOF)</b><p>240 estudiantes ficticios, 204 hogares. Los hermanos quedan en el mismo pliegue. Es la evidencia de estos siete modelos.</p></div>
  <button type="button" data-ext><b>Validación externa</b><p>Experimentos con datos de Ecuador (AMIE), Chile y Portugal, con otros algoritmos y poblaciones. Ver detalle.</p></button>
  <div class="no"><b>Datos institucionales · pendiente</b>${pendientesHTML()}</div></div>`}

// Lo que falta antes de usar el motor con estudiantes reales: la lista que publica el motor si está,
// y si no, el resumen documentado.
function pendientesHTML(){const L=PENDIENTES&&PENDIENTES.pendientes_estudiantes_reales;
 if(!Array.isArray(L)||!L.length)return '<p>Faltan notas fechadas, retiros reales y validación prospectiva antes de usarlo con estudiantes reales.</p>';
 return `<ul class="mf-pend">${L.map(x=>`<li>${esc(typeof x==='string'?x:(x.descripcion||x.texto||x.pendiente||x.nombre||''))}</li>`).join('')}</ul>`}

// ---------- Paneles (diálogo nativo: Esc, foco y teclado) ----------
function abrir(titulo,html,ancho){const d=document.getElementById('mfDlg');if(!d)return;
 d.classList.toggle('mf-work-dlg',!!ancho);
 d.innerHTML=`<div class="mf-dlg-h"><h3>${titulo}</h3><button type="button" data-x aria-label="Cerrar">${ic('cerrar')}</button></div><div class="mf-dlg-b">${html}</div>`;
 if(!d.open)d.showModal();d.querySelector('.mf-dlg-b').scrollTop=0}

// Ficha de una variable (se reutiliza para "ver fuente", el panel de entradas y el nodo del grafo).
// Campos siempre visibles: nombre, ID técnico, fuente, qué mide, unidad, transformación y efecto marginal.
// El resto (nivel de agregación, correlación, VIF) queda bajo «Ver detalle».
function fichaVariable(nv){const V=variablesModelo(actual()),max=Math.max(...V.map(x=>x.efecto||0),0.01);
 return `<article class="mf-var"><h5>${esc(nv.nombre)} <code>${esc(nv.id)}</code></h5><div class="mf-ime"><i style="width:${Math.max(0,Math.min(100,(nv.efecto||0)/max*100))}%"></i><b>${esc(pp(nv.efecto))}</b></div><p class="mf-desc">${esc(nv.desc||SD)}</p>
  <dl>${dato('Fuente',nv.fuenteNombre)}${dato('Unidad',nv.unidad)}${dato('Transformación',nv.trans)}
  ${dato('Cambio estimado del riesgo al aumentar esta variable una desviación estándar',pp(nv.efecto))}</dl>
  <details><summary>Ver detalle</summary><dl>${dato('Nivel de agregación',nv.nivel)}
  ${dato('Correlación r',nv.r==null?SD:dec(nv.r,3)+(nv.p==null?'':nv.p<0.001?' (p < 0,001)':' (p = '+dec(nv.p,3)+')'))}${dato('VIF',nv.vif==null?SD:dec(nv.vif,2)+(nv.vif<=5.5?' · cumple ≤ 5,50':' · supera 5,50'))}
  ${nv.shapAbs!=null?dato('Importancia SHAP media',dec(nv.shapAbs,2)+' pp'+(nv.shapPct!=null?` · ${dec(nv.shapPct,1)} % del total`:'')):''}
  ${nv.signoOk!=null?dato('Coherencia de signo',(nv.signo?nv.signo+' · ':'')+(nv.signoOk?'verificada':'no verificada')):''}
  ${nv.tabla?dato('Tabla de origen',nv.tabla):''}</dl></details></article>`}

function verFuente(k,mostrar=abrir){const f=FUENTES.find(x=>x.k===k),m=actual(),V=variablesModelo(m);
 if(!V.length)return mostrar(f.n,`<p class="mf-sd">Sin dato documentado: el motor no publica las variables de «${esc(m.nombre)}».</p><details><summary>Ver detalle</summary><p>Campo que debe publicar el motor: <code>modelos_detalle.${m.k}.variables_entrada</code>.</p></details>`);
 const L=V.filter(nv=>enFuente(nv,k)).sort((a,b)=>(b.efecto||0)-(a.efecto||0));
 if(!L.length)return mostrar(f.n,`<p>Este modelo no usa variables de esta fuente.</p>${k==='amie'?'<p class="mf-nota">Ninguna de las 36 variables auditadas viene directamente de AMIE. AMIE aparece en la validación nacional, que es un experimento aparte.</p>':''}`);
 mostrar(`${f.n} · ${esc(m.corto)}`,`${L.map(fichaVariable).join('')}
 <p class="mf-foot">Fuente: auditoría de variables del motor v2.4 (25‑nov‑2026), cohorte sintética.</p>`)}

// Nombre legible de un extremo, para su aria-label y sus fichas: la entrada real si está documentada,
// el bloque completo cuando esa capa se colapsa a un solo nodo (hoy, salvo que el motor publique más),
// o "capa · neurona N" cuando el motor sí publica varias neuronas reales para esa capa.
function etiquetaNodoCapa(capas,i,idx){const c=capas[i];if(!c)return SD;
 if(i===0){const nv=variablesModelo(actual())[idx];return nv?nv.nombre:`Entrada ${idx+1} (sin dato documentado)`}
 if(c.etiquetas)return `${c.nombre} · ${c.etiquetas[idx]}`;
 return c.n>1?`${c.nombre} · neurona ${idx+1}`:c.nombre}

// Busca el elemento del dibujo para un extremo "clave|índice": puede ser una entrada/neurona real (data-nd)
// o, cuando esa capa se colapsa a un solo nodo, el bloque entero (data-blk).
function elementoExtremo(h,ext){const[key]=ext.split('|');return h.querySelector(`[data-nd="${ext}"]`)||h.querySelector(`[data-blk="${key}"]`)}

// Dibuja la red con cada entrada, bloque (o neurona real) y conexión como elemento interactivo
// (data-nd / data-blk / data-cx), accesible por ratón, toque y teclado. Las entradas y la salida
// siempre corresponden a datos reales; las capas intermedias se colapsan a un nodo por bloque mientras
// el motor no publique su topología real (tamCapas usa esa topología en cuanto esté disponible).
function red(){const m=actual(),capas=capasActivas(m),tam=capas.map(c=>c.n),W=640,H=270,col=['#a898ff','#5fd8c3','#f5c84c','#ef7fb0','#6fb7ff'];
 const pos=tam.map((c,i)=>Array.from({length:c},(_,j)=>[46+i*(W-92)/(tam.length-1),H/2+(j-(c-1)/2)*Math.min(32,(H-34)/c)]));
 let conex='',nodos='',k=0;
 for(let i=0;i<pos.length-1;i++)for(let ai=0;ai<pos[i].length;ai++)for(let bi=0;bi<pos[i+1].length;bi++){k++;
  const a=pos[i][ai],b=pos[i+1][bi],cxId=`${capas[i].key}|${ai}>${capas[i+1].key}|${bi}`,viva=k%5===0;
  conex+=`<g class="mf-cx" tabindex="0" role="button" data-cx="${cxId}" aria-label="Conexión de ${esc(etiquetaNodoCapa(capas,i,ai))} a ${esc(etiquetaNodoCapa(capas,i+1,bi))}">
   <line class="mf-hit" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>
   <line class="mf-syn${viva?' live':''}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col[k%col.length]}" style="animation-delay:${-(k%17)/6}s"/></g>`}
 pos.forEach((capa,i)=>capa.forEach((p,j)=>{const key=capas[i].key,esBloque=i!==0&&tam[i]===1,attr=esBloque?`data-blk="${key}"`:`data-nd="${key}|${j}"`;
  nodos+=`<g class="mf-nd${esBloque?' mf-nd-blk':''}" ${attr} tabindex="0" role="button" aria-label="${esc(esBloque&&capas[i].colapsada&&capas[i].nReal>1?capas[i].nombre+' · '+capas[i].nReal+' nodos':etiquetaNodoCapa(capas,i,j))}">
   <circle class="mf-hit" cx="${p[0]}" cy="${p[1]}" r="${esBloque?20:14}"/>
   <circle cx="${p[0]}" cy="${p[1]}" r="${esBloque?15:(i===pos.length-1?11:7)}" class="mf-neu" style="animation-delay:${i*0.25}s"/></g>`}));
 return `<svg viewBox="0 0 ${W} ${H}" class="mf-net" role="group" aria-label="Grafo interactivo de ${tam[0]} entradas y una salida. Toca una entrada, un bloque o una conexión para ver su ficha.">${conex}${nodos}</svg>`}

// Quita el resaltado anterior del dibujo (nodo, bloque, conexión o columna) antes de marcar uno nuevo.
function limpiarResaltado(){document.querySelectorAll('#mfDlg .mf-netw .on,#mfDlg .mf-netw .on-edge,#mfDlg .mf-netw .on-col').forEach(x=>x.classList.remove('on','on-edge','on-col'))}
function resaltarNodo(key,idx){limpiarResaltado();const h=document.querySelector('#mfDlg .mf-netw');if(!h)return;
 h.querySelector(`[data-nd="${key}|${idx}"]`)?.classList.add('on');
 h.querySelectorAll(`[data-cx^="${key}|${idx}>"],[data-cx$=">${key}|${idx}"]`).forEach(x=>x.classList.add('on-edge'))}
function resaltarConexion(cx){limpiarResaltado();const h=document.querySelector('#mfDlg .mf-netw');if(!h)return;
 h.querySelector(`[data-cx="${cx}"]`)?.classList.add('on');
 const[o,d]=cx.split('>');elementoExtremo(h,o)?.classList.add('on-edge');elementoExtremo(h,d)?.classList.add('on-edge')}
function resaltarColumna(key){limpiarResaltado();const h=document.querySelector('#mfDlg .mf-netw');if(!h)return;
 h.querySelectorAll(`[data-nd^="${key}|"],[data-blk="${key}"]`).forEach(x=>x.classList.add('on-col'))}

// Ficha de un nodo: la entrada real (variable auditada) si es la primera columna. Si la capa es una
// neurona real publicada por el motor (hoy no ocurre: tamCapas la colapsaría a bloque), se documentan
// sus campos cuando el motor los exponga; si no, quedan en SD. Siempre dentro del inspector, sin cerrar el panel.
function verNodo(key,idx){const m=actual(),capas=capasActivas(m),i=capas.findIndex(c=>c.key===key);
 if(i===0){const nv=variablesModelo(m)[idx];
  if(!nv)return insp('Entrada',`<p class="mf-sd">Sin dato documentado: el motor no publica esta variable para «${esc(m.nombre)}».</p>`);
  return insp(`${esc(nv.nombre)} · ${esc(m.corto)}`,fichaVariable(nv))}
 const c=capas[i]||{nombre:key,nReal:null,sub:'',tipo:''},et=c.etiquetas?c.etiquetas[idx]:`${idx+1}`;
 insp(`${esc(c.nombre)} · nodo ${esc(String(et))}`,`<dl>${dato('ID del nodo',`${key}-${et}`)}${dato('Capa',c.nombre)}${dato('Nodos de la capa',c.nReal==null?SD:String(c.nReal))}${dato('Tipo',c.tipo?etiqueta(c.tipo):SD)}${dato('Descripción',c.sub||SD)}${dato('Pesos y sesgos','Privado (protegido en el motor)')}</dl>
 <details><summary>Ver detalle</summary><p class="mf-foot">El motor no publica los pesos ni los sesgos de nodos individuales: protege la propiedad intelectual del modelo entrenado. Sí publica la arquitectura, las dimensiones y la evidencia científica de ${esc(m.motor)}${VERSION?' '+esc(VERSION):''}.</p></details>`)}

// Ficha de una conexión: origen, destino y peso publicado cuando esté disponible para la versión activa.
function verConexion(cxId){const[o,d]=cxId.split('>'),[ok,oiS]=o.split('|'),[dk,diS]=d.split('|'),oi=+oiS,di=+diS;
 const m=actual(),capas=capasActivas(m),iO=capas.findIndex(c=>c.key===ok),iD=capas.findIndex(c=>c.key===dk),
 origenVar=iO===0?variablesModelo(m)[oi]:null;
 insp('Conexión',`<dl>${dato('Origen',etiquetaNodoCapa(capas,iO,oi))}${dato('Destino',etiquetaNodoCapa(capas,iD,di))}
 ${dato('Peso de la conexión','Privado (protegido en el motor)')}
 ${origenVar?dato('Cambio estimado del riesgo al aumentar esta variable una desviación estándar',pp(origenVar.efecto)):''}</dl>
 <details><summary>Ver detalle</summary><p class="mf-foot">El motor no publica los pesos de las conexiones de ${esc(m.motor)}${VERSION?' '+esc(VERSION):''}: protege la propiedad intelectual del modelo entrenado. Lo que sí publica es la arquitectura, las dimensiones y la evidencia científica de cada variable.</p></details>`)}

// ---------- Inspector (panel derecho de la consola: se actualiza sin cerrar el diálogo) ----------
function insp(titulo,html){const el=document.getElementById('mfInsp');if(!el)return;
 el.innerHTML=`<h4>${esc(titulo)}</h4>${html}`;el.scrollTop=0}
function mostrarBloque(e){const m=actual();if(!e)return;insp(`${e.n} · ${m.corto}`,fichaCapa(e.k,m))}
// Marca como activa la entrada tocada en la lista de la izquierda (si está visible) para que el usuario
// vea qué entrada corresponde a la ficha abierta en el inspector.
function marcarEntradaIzq(key,idx){document.querySelectorAll('#mfDlg .mf-w-var').forEach(z=>z.classList.toggle('on',z.dataset.nd===`${key}|${idx}`))}

// ---------- Columna izquierda: variables de entrada agrupadas por fuente ----------
// El grupo visual se forma con la fuente específica de la variable; el nombre del grupo lo manda el
// catálogo de fuentes del motor (fuentes_entrada) y, si no está, el catálogo propio.
const grupoDe=nv=>fuentesDe(nv.id)[0]||nv.fuenteId;
function tituloFuente(k,nv){const f=FUENTES.find(x=>x.k===k);if(f)return{ico:f.i,n:f.n};
 const d=det(),F=d&&Array.isArray(d.fuentes_entrada)?d.fuentes_entrada.find(x=>x.id===k):null;
 return{ico:'',n:(F&&F.nombre)||(nv&&nv.fuenteNombre)||etiqueta(k)}}
function panelEntradas(m){const V=variablesModelo(m);
 if(!V.length)return `<p class="mf-sd">Sin dato documentado: el motor no publica las variables de «${esc(m.nombre)}».</p>`;
 const grupos={};V.forEach((nv,idx)=>{const g=grupoDe(nv);(grupos[g]=grupos[g]||[]).push({nv,idx})});
 const ent=capasActivas(m)[0];
 return Object.keys(grupos).map(fk=>{const t=tituloFuente(fk,grupos[fk][0].nv);
  return `<div class="mf-w-grp"><h5>${t.ico?ic(t.ico):''}<span>${esc(t.n)}</span></h5>${grupos[fk].map(({nv,idx})=>`<button type="button" class="mf-w-var" data-nd="${ent.key}|${idx}" title="${esc(nv.desc||'')}"><b>${esc(nv.nombre)}</b><small>${esc(nv.fuenteNombre&&nv.fuenteNombre!==SD?nv.fuenteNombre:(nv.desc||''))}</small></button>`).join('')}</div>`}).join('')}

// ---------- Centro: "Flujo del modelo" (bloques) o "Grafo de la red" (entradas, bloques y conexiones) ----------
function flujoBloques(){const B=bloquesActivos(actual());
 return `<div class="mf-flowchart" role="list">${B.map((b,i)=>`<button type="button" class="mf-fb" role="listitem" data-blk="${esc(b.k)}" aria-pressed="${i===0}"><b>${esc(b.n)}</b><small>${esc(b.t||'')}</small></button>${i<B.length-1?'<span class="mf-fb-arrow" aria-hidden="true">'+ic('flecha')+'</span>':''}`).join('')}</div>`}
function panelDiagrama(){return VISTA==='grafo'?`<div class="mf-netw">${red()}</div>`:flujoBloques()}

function verNucleo(){const m=actual();WORK=true;VISTA='flujo';
 abrir(`PAKTY por dentro · ${esc(m.corto)}`,`<p class="mf-w-intro">Explora cómo PAKTY transforma los datos en una predicción.</p>
 <div class="mf-sel" role="group" aria-label="Elegir modelo">${MODELOS.map(x=>`<button type="button" data-mod="${x.k}" aria-pressed="${x.k===SEL}">${x.corto}</button>`).join('')}</div>
 <div class="mf-w-meta"><b>${esc(m.nombre)}</b><span>${esc(m.motor)}${VERSION?' · '+esc(VERSION):''}</span><p>${esc(m.pred)}</p>
  <p class="mf-w-obj"><span>Variable objetivo</span> <code>${esc(m.obj)}</code></p>
  ${notaModelo(m)?`<p class="mf-nota">${esc(notaModelo(m))}</p>`:''}</div>
 <div class="mf-w-body">
  <aside class="mf-w-left" aria-label="Variables de entrada">${panelEntradas(m)}</aside>
  <div class="mf-w-center">
   <div class="mf-tabs" role="tablist">
    <button type="button" role="tab" data-view="flujo" aria-selected="${VISTA==='flujo'}">Flujo del modelo</button>
    <button type="button" role="tab" data-view="grafo" aria-selected="${VISTA==='grafo'}">Grafo de la red</button>
   </div>
   <div class="mf-w-diagram">${panelDiagrama()}</div>
  </div>
  <aside class="mf-w-right" id="mfInsp" aria-live="polite" aria-label="Ficha del elemento seleccionado"></aside>
 </div>
 <div class="mf-w-bottom" aria-label="Resultados y pruebas">${colResultados()}</div>`,true);
 mostrarBloque(bloquesActivos(m)[0])}

function grafCal(k){const C=MF_CAL[k];if(!C)return'';const W=420,H=250,P=42,X=i=>P+(i+0.5)*(W-P-10)/C.length,Y=v=>H-38-v/100*(H-58);
 return `<svg viewBox="0 0 ${W} ${H}" class="mf-chart" role="img" aria-label="Probabilidad predicha frente a tasa observada por color">${[0,25,50,75,100].map(g=>`<line x1="${P}" x2="${W-10}" y1="${Y(g)}" y2="${Y(g)}" stroke="#ffffff1f"/><text x="${P-6}" y="${Y(g)+4}" text-anchor="end">${g}%</text>`).join('')}
 ${C.map((r,i)=>`<line x1="${X(i)}" x2="${X(i)}" y1="${Y(r.lo)}" y2="${Y(r.hi)}" stroke="${COLOR[r.c]}" stroke-width="2"/><circle cx="${X(i)-6}" cy="${Y(r.obs)}" r="6" fill="${COLOR[r.c]}"/><rect x="${X(i)+2}" y="${Y(r.pred)-5}" width="10" height="10" fill="none" stroke="#fff" stroke-width="2"/><text x="${X(i)}" y="${H-22}" text-anchor="middle">${r.c.toLowerCase()}</text><text x="${X(i)}" y="${H-8}" text-anchor="middle">n=${r.n}</text>`).join('')}</svg>
 <p class="mf-leg"><svg class="mf-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="currentColor"/></svg> frecuencia observada (barra: IC 95 % de Wilson) · <svg class="mf-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="6" y="6" width="12" height="12"/></svg> probabilidad media predicha</p>
 <div class="mf-scroll"><table class="mf-t"><tr><th>Color</th><th>Estudiantes</th><th>Casos</th><th>Predicho</th><th>Observado</th><th>IC 95 %</th></tr>${C.map(r=>`<tr><td>${r.c}</td><td>${r.n}</td><td>${r.casos}</td><td>${dec(r.pred,1)} %</td><td>${dec(r.obs,1)} %</td><td>${dec(r.lo,1)}–${dec(r.hi,1)}</td></tr>`).join('')}</table></div>`}

function grafCaptura(k){const x=M[k],co=cohorte(k);if(!x||!co)return'';const W=420,H=240,P=42,X=v=>P+v/0.3*(W-P-12),Y=v=>H-34-v*(H-52);
 const pts=[20,40,60].map(q=>({q,f:q/co.n,r:num(x['recall_'+q+'_global'])||0}));
 return `<svg viewBox="0 0 ${W} ${H}" class="mf-chart" role="img" aria-label="Curva de captura">${[0,0.25,0.5,0.75,1].map(g=>`<line x1="${P}" x2="${W-12}" y1="${Y(g)}" y2="${Y(g)}" stroke="#ffffff1f"/><text x="${P-6}" y="${Y(g)+4}" text-anchor="end">${g*100}%</text>`).join('')}
 <line x1="${X(0)}" y1="${Y(0)}" x2="${X(0.3)}" y2="${Y(0.3)}" stroke="#ffffff66" stroke-dasharray="4 4"/>
 <path class="mf-draw" pathLength="1" d="M${X(0)},${Y(0)} ${pts.map(p=>'L'+X(p.f)+','+Y(p.r)).join(' ')}" fill="none" stroke="#a898ff" stroke-width="2.6"/>
 ${pts.map(p=>`<circle cx="${X(p.f)}" cy="${Y(p.r)}" r="5" fill="#f5c84c"/><text x="${X(p.f)}" y="${Y(p.r)-10}" text-anchor="middle">${Math.round(p.r*100)}%</text><text x="${X(p.f)}" y="${H-18}" text-anchor="middle">Top‑${p.q}</text>`).join('')}
 <text x="${W/2}" y="${H-3}" text-anchor="middle">Parte del colegio revisada (de mayor a menor riesgo)</text></svg>
 <div class="mf-scroll"><table class="mf-t"><tr><th>Corte</th><th>Aciertos / revisados</th><th>Precisión</th><th>Captura (de ${co.p} casos)</th></tr>${pts.map(p=>`<tr><td>Top‑${p.q}</td><td>${x['tp_'+p.q+'_global']??'—'}/${p.q}</td><td>${fmt('pc',x['precision_'+p.q+'_global'])}</td><td>${fmt('pc',p.r)}</td></tr>`).join('')}</table></div>`}

// ---------- Evidencia científica publicada por el motor (resultados_oof) ----------
const res=c=>{const d=det();return d&&d.resultados_oof?d.resultados_oof[c]:null};
const pct=v=>num(v)==null?SD:dec(+v,1)+' %';
const n3=v=>num(v)==null?SD:dec(+v,3);
const ic95=v=>Array.isArray(v)&&v.length===2?`${n3(v[0])} – ${n3(v[1])}`:(v==null?null:String(v));

// Curva genérica en el cuadrado 0–1 con ejes, unidades y línea de referencia.
function curva(P,etX,etY,ref,etRef){const W=460,H=268,PX=46,X=v=>PX+v*(W-PX-16),Y=v=>H-44-v*(H-70),G=[0,0.25,0.5,0.75,1];
 if(!P.length)return '';
 return `<svg viewBox="0 0 ${W} ${H}" class="mf-chart" role="img" aria-label="${esc(etY)} frente a ${esc(etX)}">
 ${G.map(v=>`<line x1="${PX}" x2="${W-16}" y1="${Y(v)}" y2="${Y(v)}" class="mf-grid"/><text x="${PX-7}" y="${Y(v)+4}" text-anchor="end">${Math.round(v*100)}%</text>`).join('')}
 ${G.map(v=>`<text x="${X(v)}" y="${H-26}" text-anchor="middle">${Math.round(v*100)}%</text>`).join('')}
 ${ref?`<line x1="${X(0)}" y1="${Y(ref[0])}" x2="${X(1)}" y2="${Y(ref[1])}" class="mf-ref"/>`:''}
 <path d="${P.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}" fill="none" class="mf-line"/>
 <text x="${(PX+W-16)/2}" y="${H-8}" text-anchor="middle" class="mf-ax">${esc(etX)}</text>
 <text x="13" y="${(H-44)/2}" text-anchor="middle" transform="rotate(-90 13 ${(H-44)/2})" class="mf-ax">${esc(etY)}</text></svg>
 ${etRef?`<p class="mf-leg">${esc(etRef)}</p>`:''}`}

// Tabla con los valores del gráfico (muestreada si hay muchos puntos) bajo «Ver valores».
function tablaPuntos(P,cols,max=14){if(!Array.isArray(P)||!P.length)return'';
 const paso=Math.max(1,Math.ceil(P.length/max)),R=P.filter((_,i)=>i%paso===0||i===P.length-1);
 return `<details><summary>Ver valores (${P.length} puntos)</summary><div class="mf-scroll"><table class="mf-t"><tr>${cols.map(c=>`<th scope="col">${esc(c[1])}</th>`).join('')}</tr>
 ${R.map(p=>`<tr>${cols.map(c=>`<td>${c[2]==='pc'?fmt('pc',p[c[0]]):num(p[c[0]])==null?'—':dec(+p[c[0]],c[2])}</td>`).join('')}</tr>`).join('')}</table></div></details>`}

function grafROC(){const c=res('curva_roc');if(!c||!Array.isArray(c.puntos)||!c.puntos.length)return'';
 const P=c.puntos.map(p=>[num(p.fpr),num(p.tpr)]).filter(p=>p[0]!=null&&p[1]!=null).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const i=ic95(c.auc_ic95_bootstrap);
 return `${curva(P,'Tasa de falsos positivos (1 − especificidad)','Tasa de verdaderos positivos (exhaustividad)',[0,1],'Línea discontinua: orden al azar (AUC 0,500).')}
 <dl>${dato('AUC',n3(c.auc))}${i?dato('IC 95 % (bootstrap)',i):''}${dato('Puntos de la curva',String(c.n_puntos??P.length))}${c.interpretacion_auc?dato('Interpretación',c.interpretacion_auc):''}</dl>
 ${tablaPuntos(c.puntos,[['umbral','Umbral',3],['fpr','Falsos positivos',3],['tpr','Verdaderos positivos',3]])}`}

function grafPR(){const c=res('curva_pr');if(!c||!Array.isArray(c.puntos)||!c.puntos.length)return'';
 const P=c.puntos.map(p=>[num(p.recall),num(p.precision)]).filter(p=>p[0]!=null&&p[1]!=null).sort((a,b)=>a[0]-b[0]);
 const pr=num(c.prevalencia_azar);
 return `${curva(P,'Exhaustividad (casos reales encontrados)','Precisión (aciertos entre los alertados)',pr!=null?[pr,pr]:null,pr!=null?`Línea discontinua: precisión al azar, igual a la prevalencia (${fmt('pc',pr)}).`:'')}
 <dl>${dato('AP (área bajo la curva)',n3(c.ap))}${pr!=null?dato('Prevalencia (azar)',fmt('pc',pr)):''}${dato('Puntos de la curva',String(c.n_puntos??P.length))}</dl>
 ${tablaPuntos(c.puntos,[['umbral','Umbral',3],['recall','Exhaustividad',3],['precision','Precisión',3]])}`}

function grafTopK(){const c=res('curva_captura_topk');if(!c||!Array.isArray(c.puntos)||!c.puntos.length)return'';
 const P=c.puntos.map(p=>[num(p.pct_cohorte)>1?num(p.pct_cohorte)/100:num(p.pct_cohorte),num(p.recall)]).filter(p=>p[0]!=null&&p[1]!=null).sort((a,b)=>a[0]-b[0]);
 const cu=c.cupos_operativos||{},K=Object.keys(cu);
 return `${curva([[0,0],...P],'Parte del colegio revisada, de mayor a menor riesgo','Casos reales encontrados',[0,1],'Línea discontinua: revisar al azar.')}
 <dl>${dato('Tamaño de muestra',c.n_muestra==null?SD:String(c.n_muestra))}${dato('Casos reales',c.positivos_totales==null?SD:String(c.positivos_totales))}</dl>
 ${K.length?`<div class="mf-scroll"><table class="mf-t"><tr><th scope="col">Cupo</th><th scope="col">Aciertos</th><th scope="col">Revisados</th><th scope="col">Precisión</th><th scope="col">Exhaustividad</th><th scope="col">Lift</th></tr>
 ${K.map(k=>{const r=cu[k]||{};return `<tr><td>${esc(etiqueta(k))}</td><td>${r.tp??'—'}</td><td>${r.k??'—'}</td><td>${fmt('pc',r.precision)}</td><td>${fmt('pc',r.exhaustividad_recall)}</td><td>${num(r.lift)==null?'—':dec(+r.lift,2)+'×'}</td></tr>`}).join('')}</table></div>`:''}
 ${tablaPuntos(c.puntos,[['k','Top‑k',0],['precision','Precisión',3],['recall','Exhaustividad',3],['lift','Lift',2]])}`}

// Matrices de confusión: clases observadas frente a predichas, con su umbral y sus conteos.
function tablaMatrices(){const MC=res('matrices_confusion');if(!MC||typeof MC!=='object')return'';
 const K=Object.keys(MC).filter(k=>MC[k]&&typeof MC[k]==='object');if(!K.length)return'';
 return `<h4>Matrices de confusión</h4>${K.map(k=>{const c=MC[k];
  return `<div class="mf-mx"><h5>${esc(etiqueta(k))}</h5>
  <dl>${dato('Criterio',c.criterio||etiqueta(k))}${dato('Umbral',num(c.umbral)==null?SD:n3(c.umbral))}${dato('Alertados',c.alertados==null?SD:String(c.alertados))}${dato('Casos reales',c.positivos_reales==null?SD:String(c.positivos_reales))}</dl>
  <div class="mf-scroll"><table class="mf-t mf-mxt"><tr><th></th><th scope="col">Predicho: alerta</th><th scope="col">Predicho: sin alerta</th></tr>
  <tr><th scope="row">Observado: caso</th><td class="ok">${c.tp??'—'}</td><td>${c.fn??'—'}</td></tr>
  <tr><th scope="row">Observado: no caso</th><td>${c.fp??'—'}</td><td class="ok">${c.tn??'—'}</td></tr></table></div>
  <p class="mf-leg">Precisión ${fmt('pc',c.precision)} · Exhaustividad ${fmt('pc',c.exhaustividad_recall)} · Especificidad ${fmt('pc',c.especificidad)} · F1 ${n3(c.f1)} · Alerta sobre ${pct(c.tasa_alerta_pct)} de la cohorte.</p></div>`}).join('')}`}

// Calibración real: bandas del semáforo (predicho frente a observado) y quintiles.
function grafCalReal(){const cal=res('calibracion');const B=cal&&cal.bandas_semaforo;
 if(!Array.isArray(B)||!B.length)return'';
 const W=460,H=268,PX=46,X=i=>PX+(i+0.5)*(W-PX-16)/B.length,Y=v=>H-44-v/100*(H-70);
 const col=b=>COLOR[String(b.nivel_color||'').toUpperCase()]||'var(--acc)';
 const barras=B.map((b,i)=>{const lo=num(b.ic95_wilson_inf_pct),hi=num(b.ic95_wilson_sup_pct),ob=num(b.tasa_real_observada_pct),pr=num(b.prob_media_predicha_oof_pct);
  return `${lo!=null&&hi!=null?`<line x1="${X(i)}" x2="${X(i)}" y1="${Y(lo)}" y2="${Y(hi)}" stroke="${col(b)}" stroke-width="2"/>`:''}
  ${ob!=null?`<circle cx="${X(i)-6}" cy="${Y(ob)}" r="5.5" fill="${col(b)}"/>`:''}
  ${pr!=null?`<rect x="${X(i)+1}" y="${Y(pr)-5}" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8"/>`:''}
  <text x="${X(i)}" y="${H-26}" text-anchor="middle">${esc(String(b.nivel_color||'').toLowerCase())}</text>
  <text x="${X(i)}" y="${H-12}" text-anchor="middle">n=${b.n_estudiantes??'—'}</text>`}).join('');
 const Q=cal.bins_calibracion_quintiles;
 return `<svg viewBox="0 0 ${W} ${H}" class="mf-chart" role="img" aria-label="Probabilidad predicha frente a frecuencia observada por banda del semáforo">
 ${[0,25,50,75,100].map(g=>`<line x1="${PX}" x2="${W-16}" y1="${Y(g)}" y2="${Y(g)}" class="mf-grid"/><text x="${PX-7}" y="${Y(g)+4}" text-anchor="end">${g}%</text>`).join('')}
 ${barras}<text x="13" y="${(H-44)/2}" text-anchor="middle" transform="rotate(-90 13 ${(H-44)/2})" class="mf-ax">Probabilidad (%)</text></svg>
 <p class="mf-leg"><svg class="mf-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="currentColor"/></svg> frecuencia observada (barra: IC 95 % de Wilson) · <svg class="mf-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="6" y="6" width="12" height="12"/></svg> probabilidad media predicha</p>
 <div class="mf-scroll"><table class="mf-t"><tr><th scope="col">Banda</th><th scope="col">Estudiantes</th><th scope="col">Casos</th><th scope="col">Predicho</th><th scope="col">Observado</th><th scope="col">IC 95 %</th><th scope="col">Error</th></tr>
 ${B.map(b=>`<tr><td>${esc(etiqueta(b.nivel_color))}</td><td>${b.n_estudiantes??'—'}</td><td>${b.casos_reales_observados??'—'}</td><td>${pct(b.prob_media_predicha_oof_pct)}</td><td>${pct(b.tasa_real_observada_pct)}</td><td>${num(b.ic95_wilson_inf_pct)==null?'—':dec(+b.ic95_wilson_inf_pct,1)+'–'+dec(+b.ic95_wilson_sup_pct,1)}</td><td>${num(b.error_calibracion_abs_pp)==null?'—':dec(+b.error_calibracion_abs_pp,2)+' pp'}</td></tr>`).join('')}</table></div>
 ${Array.isArray(Q)&&Q.length?`<details><summary>Ver quintiles de calibración</summary><div class="mf-scroll"><table class="mf-t"><tr><th scope="col">Quintil</th><th scope="col">Estudiantes</th><th scope="col">Predicho</th><th scope="col">Observado</th><th scope="col">IC 95 %</th></tr>
 ${Q.map((q,i)=>`<tr><td>Q${i+1}</td><td>${q.n_estudiantes??'—'}</td><td>${pct(q.prob_media_predicha_oof_pct)}</td><td>${pct(q.tasa_real_observada_pct)}</td><td>${num(q.ic95_wilson_inf_pct)==null?'—':dec(+q.ic95_wilson_inf_pct,1)+'–'+dec(+q.ic95_wilson_sup_pct,1)}</td></tr>`).join('')}</table></div></details>`:''}
 ${cal.lift_rojo_vs_prevalencia!=null||cal.spearman_tendencia_semaforo!=null?`<details><summary>Ver detalle</summary><dl>${dato('Tendencia (Spearman)',n3(cal.spearman_tendencia_semaforo))}${dato('p del contraste',num(cal.p_value_tendencia)==null?SD:(+cal.p_value_tendencia<0.001?'p < 0,001':'p = '+dec(+cal.p_value_tendencia,3)))}${dato('Monotonía verde→rojo',cal.monotonia_estricta_verde_a_rojo==null?SD:(cal.monotonia_estricta_verde_a_rojo?'Estricta':'No estricta'))}${dato('Lift rojo frente a prevalencia',num(cal.lift_rojo_vs_prevalencia)==null?SD:dec(+cal.lift_rojo_vs_prevalencia,2)+'×')}</dl></details>`:''}`}

// Brier y su descomposición frente a la climatología.
function bloqueBrier(){const cal=res('calibracion');if(!cal)return'';
 return `<dl>${dato('Brier (OOF)',n3(cal.brier_oof))}${dato('Brier climatológico',n3(cal.brier_climatologico))}${dato('Brier skill score',n3(cal.brier_skill_score))}${dato('Sesgo de calibración',num(cal.sesgo_calibracion_medio_pp)==null?SD:pp(+cal.sesgo_calibracion_medio_pp))}${dato('ECE del semáforo',num(cal.ece_semaforo_pp)==null?SD:dec(+cal.ece_semaforo_pp,2)+' pp')}</dl>`}

// Pruebas científicas del propio modelo (distintas de la suite de integridad del motor).
const hayCiencia=()=>{const d=det();return !!(d&&d.pruebas_cientificas_modelo)};
function verCiencia(mostrar=abrir){const m=actual(),C=(det()||{}).pruebas_cientificas_modelo;
 if(!C)return mostrar(`Pruebas científicas · ${esc(m.corto)}`,`<p class="mf-sd">Sin dato documentado: el motor no publica las pruebas científicas de este modelo.</p>`);
 const estado=e=>`<span class="mf-est ${/aprob|ok|pas/i.test(String(e))?'ok':'no'}">${ic(/aprob|ok|pas/i.test(String(e))?'ok':'no')}${esc(etiqueta(e))}</span>`;
 const ficha=(t,p,filas)=>!p?'':`<section class="mf-ciencia"><h4>${esc(t)} ${estado(p.estado)}</h4>
  ${p.que_se_evaluo?`<p>${esc(p.que_se_evaluo)}</p>`:''}
  <dl>${filas.map(f=>dato(f[0],f[1])).join('')}</dl>
  <details><summary>Ver detalle</summary><dl>${dato('Método',p.metodo||SD)}${dato('Criterio de aprobación',p.criterio_aprobacion||SD)}</dl></details></section>`;
 const cv=C.correlacion_y_vif,mo=C.monotonicidad,sh=C.shap_global;
 const rank=sh&&Array.isArray(sh.ranking_variables)?sh.ranking_variables:[];
 const max=Math.max(...rank.map(r=>Math.abs(num(r.shap_importancia_media_abs_pp)||num(r.importancia)||0)),0.01);
 mostrar(`Pruebas científicas · ${esc(m.corto)}`,`
 ${ficha('Correlación y multicolinealidad',cv,[['Variables',cv&&cv.n_variables!=null?String(cv.n_variables):SD],['VIF máximo',cv&&num(cv.vif_maximo)!=null?dec(+cv.vif_maximo,2):SD],['Signos coherentes',cv?(cv.coherencia_signos_100pct?'100 %':'No'):SD]])}
 ${ficha('Monotonicidad',mo,[['Efecto marginal mínimo',mo?pp(num(mo.ime_min_pp)):SD],['Efecto marginal máximo',mo?pp(num(mo.ime_max_pp)):SD]])}
 ${ficha('SHAP global',sh,[['Probabilidad base de la cohorte',sh?pct(sh.prob_base_cohorte_pct):SD],['Error de cierre máximo',sh&&num(sh.error_cierre_max_pp)!=null?dec(+sh.error_cierre_max_pp,2)+' pp':SD],['Unidad',sh?(sh.unidad||SD):SD]])}
 ${rank.length?`<h4>Importancia SHAP por variable</h4><div class="mf-rank">${rank.map(r=>{const v=num(r.shap_importancia_media_abs_pp)??num(r.importancia);
   return `<div class="mf-rk"><b>${esc(r.nombre_legible||NOMBRE[r.id]||r.id||SD)}</b><span class="mf-rkb"><i style="width:${Math.max(2,Math.abs(v||0)/max*100)}%"></i></span><em>${v==null?SD:dec(Math.abs(v),2)+' pp'}</em></div>`}).join('')}</div>`:''}
 <p class="mf-foot">Estas pruebas son del modelo. La suite de integridad del motor (${SUITE.total_pruebas_ejecutadas??'—'} pruebas) se revisa aparte.</p>`)}

function verMetrica(k,mostrar=abrir){if(k==='pruebas')return verPruebas(mostrar);if(k==='ciencia')return verCiencia(mostrar);
 const mt=METRICAS.find(a=>a.k===k),m=actual(),x=M[m.k],co=cohorte(m.k),d=det();
 const graf=k==='auc'?grafROC():k==='ap'?grafPR():k==='brier'?bloqueBrier():
  k==='calibracion_pp'?(grafCalReal()||grafCal(m.k)):/^(precision|recall)/.test(k)?(grafTopK()||grafCaptura(m.k)):'';
 const matrices=/^(precision|recall)/.test(k)?tablaMatrices():'';
 const cmp=d&&d.resultados_oof&&d.resultados_oof.comparacion_referencia_logit;
 const proc=(d&&d.cohorte_y_procedencia&&(d.cohorte_y_procedencia.procedencia_legible||etiqueta(d.cohorte_y_procedencia.etiqueta_procedencia)))||'Demo sintética OOF';
 mostrar(`${mt.n} · ${esc(m.corto)}`,`<p class="mf-big">${valor(mt,x)}</p><p>${mt.def}</p>${graf}${matrices}
 <details><summary>Ver detalle</summary><dl>${dato('Cohorte',(d&&d.cohorte_y_procedencia&&d.cohorte_y_procedencia.cohorte)||(co?'Sintética (UE ficticia)':SD))}${dato('Tamaño de muestra',co?`${co.n} estudiantes · ${co.p} casos`:SD)}${dato('Método',(d&&d.cohorte_y_procedencia&&d.cohorte_y_procedencia.metodo_validacion)||(x?'Fuera de muestra (OOF), pliegues agrupados por representante':SD))}${dato('Fuente',x?'Motor E‑Pakti · MLOps':SD)}${dato('Variable objetivo',m.obj)}${dato('Evidencia',proc)}${k==='ap'?dato('Prevalencia (referencia)',co?Math.round(co.p/co.n*100)+' %':SD):''}</dl>
 ${cmp?`<dl>${dato('Referencia',cmp.modelo_referencia||'Regresión logística')}${dato('AUC de la referencia',n3(cmp.auc_logit))}${dato('Diferencia de AUC',num(cmp.delta_auc_vs_logit)==null?SD:(+cmp.delta_auc_vs_logit>0?'+':'')+dec(+cmp.delta_auc_vs_logit,3))}</dl>`:''}
 ${!x?`<p>Campo que debe publicar el motor: <code>metricas_validacion_oof_modelos.${m.k}.${k}</code></p>`:''}</details>`)}

function verPruebas(mostrar=abrir){const S=SUITE.pruebas||[],m=actual();
 const lista=(L,t)=>`<h4>${t} (${L.length})</h4>${L.length?`<div class="mf-tests">${L.map(p=>`<button type="button" data-test="${esc(p.id)}" class="${p.resultado?'ok':'no'}"><span class="mf-est">${ic(p.resultado?'ok':'no')}<i>${p.resultado?'Aprobada':'Falla'}</i></span><b>${esc(p.id)}</b> ${esc(p.nombre)}</button>`).join('')}</div>`:'<p class="mf-sd">Ninguna prueba nombra a este modelo.</p>'}`;
 mostrar(`Pruebas del motor · ${SUITE.pruebas_aprobadas??'—'}/${SUITE.total_pruebas_ejecutadas??'—'}`,S.length?`${lista(S.filter(vinculadas),'Vinculadas a «'+esc(m.corto)+'»')}${lista(S.filter(p=>!vinculadas(p)),'Generales del motor y de otros modelos')}
 <details><summary>Ver detalle</summary><p class="mf-foot">La suite pertenece al motor completo. ${S.some(p=>Array.isArray(p.modelos_vinculados))?'El vínculo con cada modelo lo declara el motor en <code>modelos_vinculados</code>.':'El motor no declara el vínculo en esta respuesta: se asigna por el nombre de la prueba.'} ${esc(SUITE.nota_alcance_cientifico||'')}</p></details>`:'<p class="mf-sd">Sin dato documentado: el motor no devolvió la suite.</p>')}

function verPrueba(id,mostrar=abrir){const p=(SUITE.pruebas||[]).find(a=>a.id===id);if(!p)return;
 const crit=p.criterio_aprobacion||(p.nombre.match(/\(([^()]*(?:<=|>=|<|>|Error|0 )[^()]*)\)/)||[])[1]||SD;
 const met=p.metodo||(/GroupKFold/.test(p.nombre)?'GroupKFold por representante':/SHAP/.test(p.nombre)?'Cierre de aditividad SHAP':/VIF/.test(p.nombre)?'Factor de inflación de varianza tras ortogonalización':SD);
 const v=Array.isArray(p.modelos_vinculados)&&p.modelos_vinculados.length?p.modelos_vinculados:VINCULO[p.id];
 const nombres=k=>(MODELOS.find(a=>a.k===k)||{}).corto||k;
 mostrar(`${esc(p.id)}`,`<button type="button" class="mf-volver" data-met="pruebas">← Todas las pruebas</button><p class="mf-big ${p.resultado?'ok':'no'}">${p.resultado?'Aprobada':'Falla'}</p><p>${esc(p.nombre)}</p>
 ${p.que_se_evaluo?`<p class="mf-desc">${esc(p.que_se_evaluo)}</p>`:''}
 <details><summary>Ver detalle</summary><dl>${dato('Valor observado',p.valor_observado!=null?String(p.valor_observado):(p.detalle||SD))}${dato('Criterio de aprobación',crit)}${dato('Método',met)}
 ${dato('Alcance',v&&v.length?'Vinculada a: '+v.map(nombres).join(', '):(p.alcance?etiqueta(p.alcance):'General del motor'))}${dato('Evidencia',p.procedencia_evidencia?etiqueta(p.procedencia_evidencia):'Demo sintética (verificación automática del motor)')}${p.evidencia_fuente?dato('Fuente de la evidencia',p.evidencia_fuente):''}${p.categoria?dato('Categoría',etiqueta(p.categoria)):''}${dato('Pendiente','Repetir con datos institucionales reales')}</dl></details>`)}

function verExterna(mostrar=abrir){mostrar('Validación externa',`<div class="mf-scroll"><table class="mf-t"><tr><th>Conjunto</th><th>Tamaño de prueba</th><th>AUC‑ROC</th></tr><tr><td>Ecuador · AMIE 2025 (planteles)</td><td>1.616.492 estudiantes</td><td>0,736</td></tr><tr><td>Chile · MINEDUC 2025</td><td>1.299.423</td><td>0,834</td></tr><tr><td>Portugal · UCI (universidad)</td><td>4.424</td><td>0,902</td></tr></table></div>
 <details><summary>Ver detalle</summary><p class="mf-foot">Son experimentos de investigación con otros algoritmos (CatBoost, LightGBM) y otras poblaciones. No validan los siete modelos PAKTY. Fuente: informe «Mejora de modelos SOTA GPU 2026» del motor. Cifras reportadas por el equipo del motor; no reproducidas aquí.</p></details>`)}

// ---------- Conexiones animadas entre tarjetas y núcleo ----------
function cables(){const flow=document.querySelector('.mf-flow'),svg=flow&&flow.querySelector('.mf-wires');if(!svg)return;
 const R=flow.getBoundingClientRect(),B=flow.querySelector('.mf-blob').getBoundingClientRect();
 if(getComputedStyle(svg).display==='none'||!R.width){svg.innerHTML='';return}
 const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cx=B.left-R.left+B.width/2,cy=B.top-R.top+B.height/2,r=B.width/2-4;svg.setAttribute('viewBox',`0 0 ${R.width} ${R.height}`);
 let h='';const linea=(el,izq,i)=>{const c=el.getBoundingClientRect(),x=(izq?c.right:c.left)-R.left,y=c.top-R.top+c.height/2,ex=cx+(izq?-r:r),ey=cy+(y-cy)*0.16,mx=(x+ex)/2;
  const d=izq?`M${x},${y} C${mx},${y} ${mx},${ey} ${ex},${ey}`:`M${ex},${ey} C${mx},${ey} ${mx},${y} ${x},${y}`,on=!el.classList.contains('off'),col=izq?'#6fb7ff':'#a898ff';
  h+=`<path d="${d}" fill="none" stroke="${on?col:'#ffffff'}" stroke-opacity="${on?0.5:0.1}" stroke-width="1.4"/>`;
  if(on&&!quieto)for(let j=0;j<3;j++)h+=`<circle r="${j?2:3}" fill="${j===1?'#ffd9a8':col}"><animateMotion dur="${2.6+(i%3)*0.4}s" begin="${-(j*0.9+i*0.23)}s" repeatCount="indefinite" path="${d}"/></circle>`};
 flow.querySelectorAll('.mf-src').forEach((e,i)=>linea(e,true,i));flow.querySelectorAll('.mf-res').forEach((e,i)=>linea(e,false,i));
 svg.innerHTML=h}

function pintar(foco){const host=document.getElementById('mfBody');if(!host)return;host.innerHTML=cuerpo();
 if(foco){const b=host.querySelector(`[data-mod="${SEL}"]`);if(b)b.focus({preventScroll:true})}
 if(RO)RO.disconnect();RO=new ResizeObserver(()=>cables());RO.observe(host.querySelector('.mf-flow'));cables()}

// ---------- API pública ----------
window.mfHTML=function(){return '<div class="mf" id="mf"><div id="mfBody"></div><dialog id="mfDlg" class="mf-dlg" aria-label="Detalle del modelo"></dialog></div>'};
window.mfMontar=function(m){const root=document.getElementById('mf');if(!root)return;M=m.metricas_validacion_oof_modelos||{};SUITE=m.suite_integridad||{};VERSION=m.version_motor_activo||'';
 DETALLE=m.modelos_detalle||{};PENDIENTES=m.resumen_validacion_pendiente_produccion||null;
 function activar(t,d){const a=t.dataset;
  // Acciones libres: cerrar, ir a login, cambiar de modelo, cambiar de vista y los bloques del diagrama.
  if('x' in a){WORK=false;return d.close()}
  if('login' in a){WORK=false;d.close();if(typeof login==='function')login();return}
  if(a.mod){SEL=a.mod;if(WORK)verNucleo();else pintar(true);return}
  if(a.view){VISTA=a.view;const dg=d.querySelector('.mf-w-diagram');if(dg)dg.innerHTML=panelDiagrama();
   d.querySelectorAll('[data-view]').forEach(z=>z.setAttribute('aria-selected',z===t?'true':'false'));return}
  if(a.blk){const m2=actual(),B=bloquesActivos(m2),id=resolverCapa(a.blk),
   b=B.find(z=>z.k===id)||B.find(z=>z.k===a.blk)||{k:a.blk,n:(capasActivas(m2).find(z=>z.key===a.blk)||{}).nombre||a.blk};
   d.querySelectorAll('.mf-fb').forEach(z=>z.setAttribute('aria-pressed',z===t||z.dataset.blk===b.k?'true':'false'));
   if(VISTA==='grafo')resaltarColumna(a.blk);
   mostrarBloque(b);return}
  // De aquí en adelante es detalle técnico: protegido en el demo (conserva los permisos actuales de MLOps).
  if(demo())return pedirSesion();
  const mostrar=WORK?insp:abrir;
  if(a.nd){const[k,idx]=a.nd.split('|');resaltarNodo(k,+idx);marcarEntradaIzq(k,+idx);verNodo(k,+idx);return}
  if(a.cx){resaltarConexion(a.cx);verConexion(a.cx);return}
  if(a.src)verFuente(a.src,mostrar);else if('core' in a)verNucleo();
  else if(a.test)verPrueba(a.test,mostrar);else if(a.met)verMetrica(a.met,mostrar);else if('ext' in a)verExterna(mostrar);
  else if(a.cell){const[k,mt]=a.cell.split('|');SEL=k;pintar();verMetrica(mt)}}
 root.addEventListener('click',e=>{const t=e.target.closest('button,[data-nd],[data-cx],[data-blk]');const d=document.getElementById('mfDlg');
  if(e.target===d)return d.close();if(!t)return;activar(t,d)});
 root.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target.closest('[data-nd],[data-cx],[data-blk]');
  if(!t||t.tagName==='BUTTON')return;e.preventDefault();const d=document.getElementById('mfDlg');activar(t,d)});
 document.getElementById('mfDlg')?.addEventListener('close',()=>{WORK=false});
 pintar()};
})();
