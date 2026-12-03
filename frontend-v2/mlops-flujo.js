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
  pred:'Qué estudiantes están faltando de forma repetida. PAKTY usa esas faltas como señal temprana para priorizar el acompañamiento del DECE y la tutoría.',
  usa:'Asistencia semana a semana, faltas sin justificar y el contexto de la parroquia.'},
 {k:'academico_q2',motor:'academico_q2',corto:'Reprobar 2.º quimestre',nombre:'Reprobación del segundo quimestre',obj:'y_reprobacion_q2',
  pred:'Qué estudiantes corren riesgo de terminar el 2.º quimestre con un promedio por debajo de 7, cuando todavía hay tiempo de apoyarlos.',
  usa:'Las notas del primer quimestre, la asistencia y las adaptaciones del DECE.'},
 {k:'preingreso_educativo_m1',motor:'preingreso_educativo_m1',corto:'Admisión · académico',nombre:'Riesgo académico en admisión',obj:'y_reprobacion_q2',
  pred:'Qué estudiante que acaba de entrar puede necesitar refuerzo para alcanzar las notas, antes de su primer quimestre.',
  usa:'La prueba o libreta de ingreso y las adaptaciones declaradas en la matrícula.'},
 {k:'morosidad_cronica',motor:'morosidad_cronica',corto:'Mora 2+ meses',nombre:'Mora de dos meses o más',obj:'y_dos_incumpl_futuros',
  pred:'Qué familias pueden acumular dos meses de pensión sin pagar, para ofrecerles un acuerdo antes de que la deuda crezca.',
  usa:'Cuotas vencidas, días de atraso y el historial de pago del hogar.'},
 {k:'preingreso_fin_cronica_m1',motor:'preingreso_fin_cronica_m1',corto:'Admisión · mora 2+',nombre:'Mora de dos meses o más en admisión',obj:'y_dos_incumpl_futuros',
  pred:'Qué familia que acaba de matricularse podría acumular dos meses de deuda, mirando solo cómo pagó la matrícula.',
  usa:'El pago de la matrícula de septiembre y el historial de los hermanos.'},
 {k:'morosidad_incumplimiento',motor:'morosidad_incumplimiento',corto:'Pagos tardíos',nombre:'Pagos tardíos recurrentes',obj:'y_incumplimiento_futuro',
  pred:'Qué familias van a pagar tarde las próximas cuotas, para recordárselo a tiempo en vez de cobrar después.',
  usa:'Días de atraso de los últimos pagos y cuotas pendientes del hogar.'},
 {k:'preingreso_financiero_m1',motor:'preingreso_financiero_m1',corto:'Admisión · pagos tardíos',nombre:'Pagos tardíos en admisión',obj:'y_incumplimiento_futuro',
  pred:'Qué familia recién matriculada tiende a pagar fuera de fecha, para acordar con ella un calendario desde el inicio.',
  usa:'La fecha en que pagó la matrícula y los pagos de los hermanos.'}];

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
 micro:'Micro (estudiante)',meso:'Meso (institución)',macro:'Macro (territorio)',
 pedagogico:'Pedagógico',financiero:'Financiero',admision:'Admisión',admisiones:'Admisiones',
 en_curso:'Durante el año lectivo',preingreso:'Al matricularse',
 admin:'Administración',epakti_ceo:'Dirección de E-Pakty',epakti_mlops:'Equipo MLOps',epakti_ds:'Ciencia de datos',
 rector:'Rectorado',dece:'DECE',colecturia:'Colecturía',docente:'Docentes'};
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
 {k:'in',n:'Recibe los datos',t:'La ficha del estudiante, tal como llega',tn:'Vector de entrada',ficha:m=>({tipo:'Entrada (todavía no es la red)',
   recibe:'Los datos de este estudiante tal como llegan del colegio y de las fuentes nacionales.',
   hace:'Nada: aquí solo entran los valores, sin modificarlos.',
   entrega:variablesModelo(m).length?`Las ${variablesModelo(m).length} variables de este modelo pasan a la siguiente etapa.`:SD,
   tecnica:'Vector de entrada del modelo',activacion:SD,
   dim:variablesModelo(m).length?`${variablesModelo(m).length} entradas`:SD})},
 {k:'esc',n:'Ordena los datos',t:'Los pone todos en la misma escala',tn:'Escalado robusto (RobustScaler)',ficha:()=>({tipo:'Preparación de los datos',
   recibe:'Las variables en sus unidades propias: días de atraso, notas, proporciones.',
   hace:'Pone las variables en una escala comparable antes de pasarlas a la red, y recorta los valores extremos para que un caso muy raro no arrastre el resultado.',
   entrega:'Las mismas variables, ya comparables entre sí.',
   tecnica:'RobustScaler: centra con la mediana y escala con el rango intercuartílico, más un recorte suave',activacion:SD,dim:SD})},
 {k:'film',n:'Mira el contexto',t:'Pesa cada señal según el colegio y el barrio',tn:'Condicionamiento FiLM',ficha:()=>({tipo:'Capa de la red',
   recibe:'La ficha del estudiante ya en escala comparable, junto con el contexto de su parroquia.',
   hace:'Ajusta cuánto pesa cada señal según ese contexto: faltar una semana no significa lo mismo en todos los entornos.',
   entrega:'La misma ficha, ya ajustada al contexto.',
   tecnica:'Condicionamiento FiLM (mini‑FiLM): escala y desplaza la señal según el contexto',activacion:SD,dim:SD})},
 {k:'tabm',n:'Pide varias opiniones',t:'Modelos pequeños que votan a la vez',tn:'Ensamble implícito TabM mini',ficha:m=>({tipo:'Capa de la red',
   recibe:'La ficha ajustada al contexto.',
   hace:'Consulta a la vez a muchas copias pequeñas del modelo y combina sus respuestas, como pedir varias segundas opiniones antes de decidir.',
   entrega:'Una respuesta combinada, más estable que la de un modelo solo.',
   tecnica:'TabM mini: conjunto eficiente de redes que comparten parámetros (BatchEnsemble de rango 1)',activacion:SD,
   dim:m.k==='ausentismo'?'k = 32 (documentado para este modelo)':SD})},
 {k:'mono',n:'Cuida la dirección',t:'Más faltas nunca pueden bajar el riesgo',tn:'Rama con signo restringido (Softplus monótona)',ficha:()=>({tipo:'Capa de la red',
   recibe:'La respuesta combinada del conjunto.',
   hace:'Garantiza que más faltas, peores notas o más atrasos nunca hagan bajar el riesgo.',
   entrega:'Un puntaje de riesgo coherente con lo que se observa.',
   tecnica:'Transformación Softplus con signo restringido',activacion:'Softplus (monótona)',dim:SD})},
 {k:'out',n:'Da el resultado',t:'Lo convierte en un porcentaje',tn:'Cabeza de salida',ficha:m=>({tipo:'Capa de salida',
   recibe:'El puntaje de riesgo.',
   hace:'Lo convierte en una probabilidad entre 0 y 100 % para el evento que evalúa este modelo.',
   entrega:'La probabilidad de que ocurra ese evento.',
   tecnica:m.k==='ausentismo'?'Cabeza bivariada Poisson (count‑hazard)':SD,
   activacion:m.k==='ausentismo'?'Poisson (count‑hazard)':SD,dim:'1 salida (probabilidad)'})},
 {k:'cal',n:'Afina el porcentaje',t:'Para que un 30 % quiera decir 30 %',tn:'Calibración fuera de muestra y cortes del semáforo',ficha:()=>({tipo:'Último ajuste',
   recibe:'La probabilidad que entrega la red.',
   hace:'La corrige con lo aprendido en la validación, para que un 30 % quiera decir de verdad 30 %, y la traduce al semáforo de cuatro colores.',
   entrega:'La probabilidad final y el color que ve el equipo del colegio.',
   tecnica:'Calibración fuera de muestra (OOF) y cortes del semáforo',activacion:SD,dim:SD})}];
// Columnas de neuronas del dibujo (en ese orden). 'esc' y 'cal' quedan fuera: son etapas, no capas de la red.
const CAPAS_RED=['in','film','tabm','mono','out'];
// Primero qué recibe, qué hace y qué entrega; el nombre del método y las dimensiones van en «Ver detalle».
function renderBloque(b,m){const f=b.ficha(m);
 return `<p class="mf-tag">${esc(f.tipo)}</p><dl>${dato('Qué recibe',f.recibe||SD)}${dato('Qué hace',f.hace||SD)}${dato('Qué entrega',f.entrega||SD)}</dl>
 <details><summary>Ver detalle</summary><dl>${dato('Método',f.tecnica||SD)}${dato('Función de activación',f.activacion||SD)}${dato('Dimensiones',f.dim||SD)}</dl></details>`}

const METRICAS=[
 {k:'auc',n:'AUC‑ROC',f:'n3',def:'¿El modelo pone de verdad por delante a los estudiantes en riesgo? Si se toma un caso real y uno que no lo es, mide con qué frecuencia le da más riesgo al real. 0,5 es puro azar y 1 sería perfecto.',mejor:1},
 {k:'ap',n:'AP',f:'n3',def:'¿Cuánto acierta el modelo cuando avisa, a lo largo de toda la lista? Resume en un número la precisión que mantiene a medida que amplía los avisos. Se compara con la prevalencia: ese sería el valor del azar.',mejor:1},
 {k:'brier',n:'Brier',f:'n3',def:'¿Son fiables las probabilidades que anuncia? Mide cuánto se aleja el porcentaje anunciado de lo que después ocurrió. Más bajo es mejor.',mejor:-1},
 {k:'calibracion_pp',n:'Calibración',f:'pp',def:'¿Lo que el modelo anuncia coincide con lo que pasa? Si le pone 30 % de riesgo a un grupo, debería ocurrirle al 30 % de ese grupo. Cerca de 0 significa que sí.',mejor:0},
 {k:'precision_20_global',n:'Precisión Top‑20',f:'pc',def:'¿Cuántos de los 20 estudiantes que el equipo revisaría primero tenían de verdad el problema?',mejor:1,k_:20},
 {k:'precision_40_global',n:'Precisión Top‑40',f:'pc',def:'¿Cuántos de los 40 estudiantes que el equipo revisaría primero tenían de verdad el problema?',mejor:1,k_:40},
 {k:'precision_60_global',n:'Precisión Top‑60',f:'pc',def:'¿Cuántos de los 60 estudiantes que el equipo revisaría primero tenían de verdad el problema?',mejor:1,k_:60},
 {k:'recall_40_global',n:'Captura Top‑40',f:'pc',def:'¿Qué parte de los casos reales aparece en la lista corta que el equipo alcanza a revisar? Con 40 estudiantes priorizados, cuántos de todos los casos quedan dentro.',mejor:1,k_:40}];

const num=v=>v==null||v===''||isNaN(+v)?null:+v;
const dec=(v,d)=>v.toFixed(d).replace('.',',');
const fmt=(f,v)=>num(v)==null?'—':f==='n3'?dec(+v,3):f==='pp'?(+v>0?'+':'')+dec(+v,2)+' pp':Math.round(+v*100)+' %';
const valor=(mt,x)=>!x||num(x[mt.k])==null?'—':mt.k.startsWith('precision_')?`${x['tp_'+mt.k_+'_global']??Math.round(x[mt.k]*mt.k_)}/${mt.k_} · ${fmt('pc',x[mt.k])}`:fmt(mt.f,x[mt.k]);
const cohorte=k=>{const d=DETALLE[k]&&DETALLE[k].cohorte_y_procedencia;
 if(d&&num(d.n_muestra)!=null&&num(d.n_positivos)!=null)return{n:+d.n_muestra,p:+d.n_positivos};
 const c=MF_CAL[k];if(!c)return null;const n=c.reduce((s,r)=>s+r.n,0),p=c.reduce((s,r)=>s+r.casos,0);return{n,p}};
const COLOR={VERDE:'#3fbf8f',AMARILLO:'#f5c84c',NARANJA:'#ff9f43',ROJO:'#ef5d6f'};

// Vistas de la sección de trabajo: al elegir un modelo se actualizan todas.
const VISTAS=[['spec','Especificación'],['vars','Variables'],['arq','Arquitectura'],['val','Validación'],['test','Pruebas']];
let M={},SUITE={},SEL='ausentismo',VERSION='',GEN='',POLITICA=null,VISTA='grafo',TAB='spec',DETALLE={},PENDIENTES=null;
let observarFlujo;
const actual=()=>MODELOS.find(x=>x.k===SEL);
// Ficha real del modelo activo publicada por el motor (modelos_detalle). Si no está, se usan los respaldos auditados.
const det=()=>DETALLE[SEL]||null;
const dato=(t,v)=>`<div><dt>${esc(t)}</dt><dd class="${v===SD?'mf-sd':''}">${esc(v)}</dd></div>`;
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

// El motor nombra sus bloques en términos técnicos («Ensamble implícito TabM_mini (K=32)»).
// Aquí cada bloque se presenta por lo que hace, en una línea; el nombre técnico del motor
// queda dentro de «Ver detalle».
const CLARO=[
 [/input|entrada|preproc|scal|suaviz|realmlp/i,'Ordena los datos','Los pone todos en la misma escala'],
 [/film|context/i,'Mira el contexto','Pesa cada señal según el colegio y el barrio'],
 [/ensemble|tabm|adaptador|adapters/i,'Pide varias opiniones','Modelos pequeños que votan a la vez'],
 [/skip|lineal|linear/i,'Vía directa','Lo evidente llega sin rodeos'],
 [/residual|oculta|hidden|mlp/i,'Cruza las señales','Combina faltas, notas y pagos entre sí'],
 [/output|salida|head|cabeza/i,'Da el resultado','Lo convierte en probabilidad y color'],
 [/calib/i,'Afina el porcentaje','Para que un 30 % quiera decir 30 %']];
function claroDe(id,nombre,k){const r=CLARO.find(x=>x[0].test(`${id||''} ${nombre||''}`));
 if(!r)return{n:nombre||id||SD,t:''};
 return{n:r[1],t:r[1]==='Pide varias opiniones'&&k?`${k} modelos pequeños que votan a la vez`:r[2]}}

// Bloques funcionales del modelo: los que publica el motor (arquitectura.bloques_arquitectura) o,
// si no los publica, los bloques documentados en el README y el informe técnico.
function bloquesActivos(m){const d=det(),a=d&&d.arquitectura,B=a&&a.bloques_arquitectura,k=a&&a.dimensiones&&a.dimensiones.k_ens;
 if(Array.isArray(B)&&B.length)return B.slice().sort((x,y)=>(x.orden||0)-(y.orden||0)).map(b=>{const c=claroDe(b.id,b.nombre,k);
  return {k:b.id,n:c.n,t:c.t,tec:b.nombre||b.id,real:b}});
 return BLOQUES.map(b=>({k:b.k,n:b.n,t:b.t,tec:b.tn||b.n,real:null,estatico:b}))}

// Cada capa del grafo apunta a su bloque de arquitectura: pulsar un nodo del grafo abre la misma
// ficha que el bloque equivalente del flujo, sin depender del orden ni del idioma de los ids.
const MAPA_CAPA={capa_entradas:'entrada_preprocesamiento',capa_film:'modulacion_film',capa_tabm:'adaptadores_tabm_mini',
 capa_oculta:'rama_oculta_residual_monotona',capa_salida:'cabeza_estocastica_salida'};
// Si el id no está en el mapa, se empareja por lo que significa (el motor usa ids en inglés).
function resolverCapa(id){if(MAPA_CAPA[id])return MAPA_CAPA[id];const B=bloquesActivos(actual());
 if(B.some(b=>b.k===id))return id;
 const c=claroDe(id,'');const e=B.find(b=>b.n===c.n);return e?e.k:id}

// Ficha de un bloque o capa: campos reales del motor cuando existen; si no, la ficha documentada.
function fichaCapa(capaId,m){const B=bloquesActivos(m),id=resolverCapa(capaId);
 const e=B.find(x=>x.k===id)||B.find(x=>x.k===capaId);
 const c=capasActivas(m).find(x=>x.key===capaId||resolverCapa(x.key)===id);
 if(!e){if(!c)return `<p class="mf-sd">${SD}</p>`;
  return `<p class="mf-tag">${esc(etiqueta(c.tipo)||'Capa de la red')}</p><dl>${dato('Qué es',c.sub||c.nombre)}${dato('Cuántos nodos tiene',c.nReal==null?SD:String(c.nReal))}</dl>
  ${c.colapsada?`<p class="mf-foot">Son ${c.nReal} nodos: en el dibujo se agrupan en uno solo para que el esquema siga siendo legible.</p>`:''}`}
 if(!e.real)return renderBloque(e.estatico,m);
 const b=e.real,d=det(),a=d&&d.arquitectura||{},eq=a.termino_estocastico_y_ecuacion||null,cab=a.cabeza_salida||null;
 const i=B.indexOf(e),ant=B[i-1],sig=B[i+1];
 const salida=(/salida/i.test(e.k)||/salida/i.test(b.tipo||''))&&(eq||cab);
 const recibe=ant?`Lo que entrega «${ant.n}».`:(variablesModelo(m).length?`Las ${variablesModelo(m).length} variables de este modelo, tal como llegan del colegio y de las fuentes nacionales.`:SD);
 const entrega=sig?`Su resultado pasa a «${sig.n}».`:'La probabilidad final del evento que evalúa este modelo.';
 return `<p class="mf-tag">${esc(e.t||b.tipo||'Paso de la red')}</p>
 <dl>${dato('Qué recibe',recibe)}${dato('Qué hace',b.explicacion_corta||SD)}${dato('Qué entrega',entrega)}</dl>
 <details><summary>Ver detalle</summary><dl>${dato('Nombre técnico',e.tec||b.id||SD)}${dato('Forma de entrada',b.forma_entrada||SD)}${dato('Forma de salida',b.forma_salida||SD)}${dato('Neuronas',b.neuronas==null?SD:String(b.neuronas))}${dato('Función de activación',b.activacion||SD)}${dato('Fórmula',b.formula||SD)}
 ${c&&c.nReal!=null?dato('Nodos en el grafo',String(c.nReal)):''}
 ${salida&&eq&&eq.proceso_estocastico?dato('Proceso estocástico',etiqueta(eq.proceso_estocastico)):''}${salida&&eq&&eq.formula_texto?dato('Ecuación',eq.formula_texto):''}${salida&&eq&&eq.restriccion_monotona?dato('Restricción monótona',eq.restriccion_monotona):''}${salida&&cab&&cab.nombre_legible?dato('Cabeza de salida',cab.nombre_legible):''}${salida&&cab&&cab.activacion_salida?dato('Activación de salida',cab.activacion_salida):''}${salida&&cab&&cab.funcion_perdida_entrenamiento?dato('Función de pérdida',cab.funcion_perdida_entrenamiento):''}${salida&&cab&&cab.calibracion_posthoc?dato('Calibración posterior',cab.calibracion_posthoc):''}</dl>
 ${c&&c.colapsada?`<p class="mf-foot">En el grafo, sus ${c.nReal} nodos se agrupan en uno solo para que el esquema siga siendo legible.</p>`:''}</details>`}

// Columnas del grafo: las capas que publica el motor (arquitectura.diagrama_capas, con su número real de
// nodos) o, si no las publica, las entradas reales y una columna por bloque funcional.
// Si una capa tiene más nodos de los que caben legibles, se dibuja como un solo bloque y su ficha
// dice cuántos nodos tiene en realidad: nunca se dibuja un número de neuronas distinto del real.
const MAX_NODOS=14;
function capasActivas(m){const d=det(),C=d&&d.arquitectura&&d.arquitectura.diagrama_capas;
 const k=d&&d.arquitectura&&d.arquitectura.dimensiones&&d.arquitectura.dimensiones.k_ens;
 if(Array.isArray(C)&&C.length)return C.map((c,i)=>{const nr=Math.max(1,+c.n_nodos||1),cl=claroDe(c.id,c.nombre,k);
  return {key:c.id,nombre:cl.n,sub:c.subtitulo||cl.t||'',tipo:c.tipo||'',nReal:nr,
   n:i===0||nr<=MAX_NODOS?nr:1,colapsada:i>0&&nr>MAX_NODOS,
   etiquetas:Array.isArray(c.etiquetas_nodos)&&c.etiquetas_nodos.length===nr?c.etiquetas_nodos:null}});
 const tam=tamCapas(m);
 return CAPAS_RED.map((k,i)=>({key:k,nombre:(BLOQUES.find(x=>x.k===k)||{}).n||k,sub:'',tipo:'',
  nReal:tam[i],n:tam[i],colapsada:i>0,etiquetas:null}))}

// ---------- Tarjetas de resultado ----------
function miniCaptura(x){if(!x)return'<p class="mf-sd">Sin dato documentado</p>';const co=cohorte(SEL);
 const P=[[0,0],...[20,40,60].map(k=>[k/(co?co.n:240),num(x['recall_'+k+'_global'])||0])],X=v=>6+v/0.25*188,Y=v=>66-v*60;
 return `<svg viewBox="0 0 200 74" class="mf-mini" aria-hidden="true"><line x1="6" y1="66" x2="194" y2="${Y(0.25)}" stroke="#ffffff40" stroke-dasharray="3 3"/><path class="mf-draw" pathLength="1" d="${P.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="#a898ff" stroke-width="2.4"/>${P.slice(1).map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.2" fill="#f5c84c"/>`).join('')}</svg>`}

// Barras del semáforo: bandas reales del motor cuando están, si no la calibración auditada.
function miniCal(){const B=res('calibracion')&&res('calibracion').bandas_semaforo;
 const C=Array.isArray(B)&&B.length?B.map(b=>({c:String(b.nivel_color||'').toUpperCase(),obs:num(b.tasa_real_observada_pct)||0})):MF_CAL[SEL];
 if(!C)return'<p class="mf-sd">Sin dato documentado</p>';
 return `<div class="mf-minicol" aria-hidden="true">${C.map(r=>`<i style="height:${Math.max(4,r.obs)}%;background:${COLOR[r.c]||'var(--acc)'}"></i>`).join('')}</div>`}

function colResultados(resumen=false){const x=M[SEL],S=SUITE.pruebas||[],lig=S.filter(vinculadas),C=(det()||{}).pruebas_cientificas_modelo;
 const apro=C?['correlacion_y_vif','monotonicidad','shap_global'].filter(k=>C[k]&&/aprob|ok|pas/i.test(String(C[k].estado))).length:0;
 return `<button type="button" class="mf-card mf-res" data-met="auc"><b>Acierto al ordenar <span>${valor(METRICAS[0],x)}</span></b><small>Pone delante a quien sí tiene el problema</small><span class="mf-bar" aria-hidden="true"><i style="width:${x&&num(x.auc)!=null?Math.max(0,x.auc*100):0}%"></i><u></u></span></button>
 <button type="button" class="mf-card mf-res" data-met="recall_40_global"><b>Casos que encuentra <span>${valor(METRICAS[7],x)}</span></b>${miniCaptura(x)}<small>Revisando a los 40 de mayor riesgo</small></button>
 <button type="button" class="mf-card mf-res" data-met="calibracion_pp"><b>Porcentaje fiable <span>${valor(METRICAS[3],x)}</span></b>${miniCal()}<small>Lo que anuncia frente a lo que pasó</small></button>
 ${resumen?'':`<button type="button" class="mf-card mf-res" data-met="brier"><b>Error del porcentaje <span>${valor(METRICAS[2],x)}</span></b><small>Más bajo, mejor</small></button>`}
 <button type="button" class="mf-card mf-res" data-met="pruebas"><b>Revisiones del motor <span>${SUITE.pruebas_aprobadas??'—'}/${SUITE.total_pruebas_ejecutadas??'—'}</span></b><small>${S.length?'Automáticas, en cada arranque':'Sin dato documentado'}</small></button>
 ${C&&!resumen?`<button type="button" class="mf-card mf-res" data-met="ciencia"><b>Pruebas del modelo <span>${apro}/3</span></b><small>Variables, dirección del riesgo y explicación</small></button>`:''}`}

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

// ---------- Sección de trabajo: catálogo + encabezado + vistas ----------
// Fila de ficha que solo aparece si el motor (o una ficha auditada) publica el dato: la
// especificación no inventa filas ni rellena huecos.
const fila=(t,v)=>v==null||v===''||v===SD?'':`<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`;
const bloq=(t,filas,pie)=>{const f=filas.filter(Boolean).join('');
 return f?`<section class="mf-spec"><h4>${esc(t)}</h4><dl>${f}</dl>${pie||''}</section>`:''};
// Tipo de evidencia según la procedencia que declara el motor.
function tipoEvidencia(c){const e=String((c&&c.etiqueta_procedencia)||'');
 if(/institucional|produccion|real/.test(e))return 'Datos institucionales';
 if(/externa/.test(e))return 'Validación externa';
 if(/demo|sintet/.test(e))return 'Demo sintética OOF';
 return c&&c.procedencia_legible?c.procedencia_legible:SD}
function bloqueo(que){return `<div class="mf-lock"><span class="mf-lock-ic" aria-hidden="true">${ic('candado')}</span>
 <p>${esc(que)} es parte del detalle técnico de E‑Pakty.</p>
 <p class="mf-foot">Inicia sesión con tu usuario del equipo para abrirlo.</p>
 <button type="button" class="mf-login" data-login>Iniciar sesión</button></div>`}

function catalogo(){return `<nav class="mf-cat" aria-label="Catálogo de modelos">
 <h3 class="mf-cat-t">Modelos <span>${MODELOS.length}</span></h3>
 ${MODELOS.map(x=>{const a=M[x.k];
  return `<button type="button" class="mf-cat-i" data-mod="${x.k}" aria-current="${x.k===SEL?'true':'false'}">
   <b>${esc(x.corto)}</b><small>${esc(x.nombre)}</small>
   <em>AUC ${a&&num(a.auc)!=null?n3(a.auc):'—'}</em></button>`}).join('')}</nav>`}

// Encabezado del modelo: su nombre, qué anticipa en una frase y la línea de ficha técnica.
function encabezado(){const m=actual(),d=det()||{},co=cohorte(m.k);
 return `<header class="mf-mh">
 <div class="mf-mh-t"><h3>${esc(m.nombre)}</h3>
  <span class="mf-pill">${esc(d.id_artefacto_pytorch||m.motor)}${VERSION?' · '+esc(VERSION):''}</span></div>
 <p class="mf-mh-p">${esc(m.pred)}</p>
 <p class="mf-mh-m">${(()=>{const ev=evento(d,m,92);return ev?`<em>Cuenta como caso:</em> ${esc(ev)}`:''})()}${co?`<span>${co.n} estudiantes evaluados · ${co.p} casos</span>`:''}</p></header>`}

function pestanas(){return `<div class="mf-vt" role="tablist" aria-label="Vistas del modelo">${VISTAS.map(([k,n])=>
 `<button type="button" role="tab" data-tab="${k}" aria-selected="${TAB===k?'true':'false'}">${n}</button>`).join('')}</div>`}

// ---------- Vista «Especificación» ----------
// El motor publica cadenas largas y con fórmulas. Arriba se muestra solo la parte legible
// (lo que va antes del primer paréntesis o punto y coma) y el texto completo, las fórmulas y
// los identificadores quedan dentro de «Ver detalle».
function corto(v,max=130){if(v==null||v==='')return '';
 let s=String(v).split(/\s*[;(]/)[0].trim().replace(/ Y /g,' y ');
 if(s.length>max)s=s.slice(0,max).replace(/\s+\S*$/,'')+'…';
 return s.replace(/[.,:]$/,'')}
// La definición del evento solo aporta si dice algo más que el nombre del modelo.
function evento(d,m,max=130){const v=corto(d&&d.objetivo_legible,max);if(!v)return '';
 const n=s=>String(s).toLowerCase().replace(/[^a-záéíóúñ0-9]+/g,'');
 return n(v)===n(m.nombre)||n(v)===n(m.corto)?'':v}
// A quién mira el modelo, según el nivel al que se miden sus variables.
function aQuienMira(V){const s=V.map(v=>v.nivel||'').join(' ').toLowerCase();
 return /hogar|representante|familia/.test(s)?'A cada familia del colegio':'A cada estudiante del colegio'}

function vistaSpec(){const m=actual(),d=det()||{},a=d.arquitectura||{},di=a.dimensiones||{},c=d.cohorte_y_procedencia||{},
 eq=a.termino_estocastico_y_ecuacion||null,cab=a.cabeza_salida||null,V=variablesModelo(m),B=bloquesActivos(m);
 const cadena=B.map((b,i)=>`<button type="button" class="mf-paso" data-goblk="${esc(b.k)}"><i>${i+1}</i><b>${esc(b.n)}</b><small>${esc(b.t||'')}</small></button>`).join('');
 return `<p class="mf-vi">La ficha de este modelo en cuatro bloques. Lo técnico está en cada «Ver detalle».</p>
 ${bloq('Qué hace',[
  fila('Nombre',m.nombre),
  fila('Qué anticipa',m.pred),
  fila('Con qué datos',m.usa),
  fila('Cuándo se usa',d.momento_ciclo?corto(etiqueta(d.momento_ciclo),70):''),
  fila('Área',d.dominio?etiqueta(d.dominio):'')],
  `<details><summary>Ver detalle</summary><dl>${dato('Identificador',d.modelo_id||m.k)}${dato('Artefacto en el motor',d.id_artefacto_pytorch||m.motor)}${dato('Versión activa',VERSION||SD)}${dato('Tipo de red',a.familia||'TabM mini‑FiLM (red tabular con modulación por contexto)')}${d.momento_ciclo?dato('Momento del ciclo',etiqueta(d.momento_ciclo)):''}${Array.isArray(d.acceso_rbac)&&d.acceso_rbac.length?dato('Quién puede verlo',d.acceso_rbac.map(etiqueta).join(', ')):''}</dl></details>`)}
 ${bloq('Con qué entra y qué devuelve',[
  fila('A quién mira',V.length?aQuienMira(V):''),
  fila('Cuántos datos usa',V.length?`${V.length} variables${di.d_micro!=null&&di.d_ctx!=null?`: ${di.d_micro} del colegio y ${di.d_ctx} del entorno`:''}`:''),
  fila('Qué cuenta como caso',evento(d,m)),
  fila('Qué devuelve','Un porcentaje de 0 a 100 con la probabilidad de que ocurra')],
  `<details><summary>Ver detalle</summary><dl>${dato('Variable objetivo',d.objetivo_tecnico||m.obj)}${d.objetivo_legible?dato('Definición exacta del evento',d.objetivo_legible):''}${cab&&cab.nombre_legible?dato('Cabeza de salida',cab.nombre_legible):''}${dato('Dimensión de salida',di.output_dim_inferencia!=null?`${di.output_dim_inferencia} valor por estudiante`:SD)}</dl></details>`)}
 <section class="mf-spec"><h4>Cómo lo calcula</h4>
  <div class="mf-pasos">${cadena}</div>
  <p class="mf-foot">${demo()?'Inicia sesión para ver qué recibe, qué hace y qué entrega cada paso.':'Toca un paso para ver qué recibe, qué hace y qué entrega.'} Los pesos entrenados son privados: se quedan dentro del motor.</p>
  <details><summary>Ver detalle</summary><dl>${dato('Variables de contexto',di.film_activo?`FiLM activo${di.film_bottleneck_dim!=null?` · cuello de botella ${di.film_bottleneck_dim}`:''}`:SD)}${dato('Modelos del conjunto',di.k_ens!=null?`k = ${di.k_ens}`:SD)}${dato('Neuronas de la rama oculta',di.hidden_dim!=null?String(di.hidden_dim):SD)}${dato('Parámetros entrenables',di.parametros_entrenables_total!=null?di.parametros_entrenables_total.toLocaleString('es'):SD)}
  ${cab&&cab.activacion_salida?dato('Activación de salida',cab.activacion_salida):''}${eq&&eq.formula_texto?dato('Ecuación',eq.formula_texto):''}${eq&&eq.restriccion_monotona?dato('Restricción monótona',eq.restriccion_monotona):''}${cab&&cab.calibracion_posthoc?dato('Calibración posterior',cab.calibracion_posthoc):''}${cab&&cab.funcion_perdida_entrenamiento?dato('Función de pérdida',cab.funcion_perdida_entrenamiento):''}</dl></details></section>
 ${bloq('Cómo se comprobó',[
  fila('Con qué datos se evaluó',tipoEvidencia(c)),
  fila('Cuántos',c.n_muestra!=null?`${c.n_muestra} estudiantes${c.n_hogares!=null?` de ${c.n_hogares} hogares`:''}${c.n_positivos!=null?` · ${c.n_positivos} casos${c.prevalencia_pct!=null?` (${dec(+c.prevalencia_pct,1)} %)`:''}`:''}`:''),
  fila('Cómo','Con estudiantes que el modelo no vio al entrenar, manteniendo juntos a los hermanos del mismo hogar'),
  fila('Cuándo se entrenó',GEN?new Date(GEN).toLocaleDateString('es'):'')],
  `<details><summary>Ver detalle</summary><dl>${c.cohorte?dato('Cohorte',c.cohorte):''}${c.procedencia_legible?dato('Procedencia',c.procedencia_legible):''}${c.metodo_validacion?dato('Método de evaluación',c.metodo_validacion):''}${c.fuente_artefacto?dato('Artefacto evaluado',c.fuente_artefacto):''}</dl></details>`)}`}

// ---------- Vista «Variables» ----------
function vistaVars(){const m=actual();
 if(demo())return bloqueo('La lista de variables de cada modelo');
 const V=variablesModelo(m);
 if(!V.length)return `<p class="mf-sd">Sin dato documentado: el motor no publica las variables de «${esc(m.nombre)}».</p>`;
 const grupos={};V.forEach((nv,idx)=>{const g=grupoDe(nv);(grupos[g]=grupos[g]||[]).push({nv,idx})});
 return `<p class="mf-vi">Las ${V.length} variables que entran al cálculo, agrupadas por la fuente de la que salen. Toca una para ver su ficha completa.</p>
 ${Object.keys(grupos).map(fk=>{const t=tituloFuente(fk,grupos[fk][0].nv),L=grupos[fk];
  return `<section class="mf-grp"><h4>${t.ico?ic(t.ico):''}<span>${esc(t.n)}</span><em>${L.length} ${L.length===1?'variable':'variables'}</em></h4>
  <div class="mf-scroll"><table class="mf-t mf-tv"><thead><tr><th scope="col">Variable</th><th scope="col">Qué mide</th><th scope="col">Unidad</th><th scope="col">Transformación</th><th scope="col">Mueve el riesgo</th></tr></thead>
  <tbody>${L.map(({nv,idx})=>`<tr><th scope="row"><button type="button" data-var="${idx}">${esc(nv.nombre)}</button></th>
   <td>${esc(nv.desc||SD)}</td><td>${esc(nv.unidad)}</td><td>${esc(nv.trans)}</td><td class="mf-n">${esc(nv.efecto==null?'—':pp(nv.efecto))}</td></tr>`).join('')}</tbody></table></div></section>`}).join('')}
 <p class="mf-foot">«Mueve el riesgo» es el cambio estimado de la probabilidad cuando esa variable sube una desviación estándar, en puntos porcentuales.</p>`}

// ---------- Recorrido animado: Datos de entrada → PAKTY · red neuronal → Resultados y pruebas ----------
// Es la pantalla principal de la sección: las ocho fuentes a la izquierda (atenuadas las que este
// modelo no usa), el núcleo animado en el centro y los resultados a la derecha. Cambia con el modelo.
function recorridoVisual(){const m=actual(),V=variablesModelo(m);
 return `<div class="mf-flow">
  <svg class="mf-wires" aria-hidden="true"></svg>
  <section class="mf-col mf-in" aria-label="Datos de entrada"><h4>Datos de entrada</h4>
   ${FUENTES.map(f=>{const n=V.filter(nv=>enFuente(nv,f.k)).length;
    return `<button type="button" class="mf-card mf-src ${n?'on':'off'}" data-src="${f.k}">${ic(f.i)}<span><b>${f.n}</b><small>${V.length?(n?n+' '+(n===1?'variable':'variables'):'no usada por este modelo'):f.s}</small></span></button>`}).join('')}
  </section>
  <section class="mf-core" aria-label="Red neuronal PAKTY">
   <button type="button" class="mf-blob" data-core aria-label="Explorar la red neuronal de ${esc(m.nombre)}"><span>PAK<em>TY</em></span><small>Red neuronal</small>${ic('flecha')}</button>
   <p class="mf-core-p">Toca el núcleo para recorrer la red</p>
  </section>
  <section class="mf-col mf-out" aria-label="Resultados y pruebas"><h4>Resultados y pruebas</h4>${colResultados(true)}</section>
 </div>`}

function vistaArq(){
 return `${demo()?bloqueo('La arquitectura de la red'):`<p class="mf-vi">Toca una etapa, un nodo o una conexión para ver qué recibe, qué hace y qué entrega.</p>
 <div class="mf-arq">
  <div class="mf-w-center">
   <div class="mf-tabs" role="tablist" aria-label="Forma del diagrama">
    <button type="button" role="tab" data-view="flujo" aria-selected="${VISTA==='flujo'}">Flujo del modelo</button>
    <button type="button" role="tab" data-view="grafo" aria-selected="${VISTA==='grafo'}">Grafo de la red</button>
   </div>
   <div class="mf-w-diagram">${panelDiagrama()}</div>
  </div>
  <aside class="mf-w-right" id="mfInsp" aria-live="polite" aria-label="Ficha del elemento seleccionado"></aside>
 </div>`}`}

// ---------- Vista «Validación» ----------
function secc(t,h,sub){return h?`<section class="mf-ev"><h4>${esc(t)}</h4>${sub?`<p>${esc(sub)}</p>`:''}${h}</section>`:''}
function vistaVal(){const m=actual(),d=det(),cmp=d&&d.resultados_oof&&d.resultados_oof.comparacion_referencia_logit;
 const detalle=demo()?'':`${secc('¿Ordena bien el riesgo? · curva ROC',grafROC())}
 ${secc('¿Acierta cuando avisa? · curva de precisión y exhaustividad',grafPR())}
 ${secc('¿Qué pasa si el equipo revisa una lista corta? · captura Top‑K',grafTopK()||grafCaptura(m.k))}
 ${tablaMatrices()?`<section class="mf-ev">${tablaMatrices()}</section>`:''}
 ${secc('¿El riesgo anunciado coincide con lo que pasó? · calibración',grafCalReal()||grafCal(m.k))}
 ${secc('Error de la probabilidad · Brier',bloqueBrier(),'Mide cuánto se aleja el porcentaje anunciado de lo que después ocurrió. Más bajo es mejor.')}
 ${cmp?secc('Comparación con una referencia sencilla',`<dl>${dato('Modelo de referencia',cmp.modelo_referencia||'Regresión logística')}${dato('AUC de la referencia',n3(cmp.auc_logit))}${dato('Diferencia de AUC',num(cmp.delta_auc_vs_logit)==null?SD:(+cmp.delta_auc_vs_logit>0?'+':'')+dec(+cmp.delta_auc_vs_logit,3))}</dl>`,'Qué gana PAKTY frente a una regresión logística con las mismas variables.'):''}`;
 return `<p class="mf-vi">Resultados fuera de muestra (OOF) de este modelo. Toca una métrica para ver qué pregunta responde y cómo se calculó.</p>
 <div class="mf-res-row">${colResultados()}</div>
 ${tablaMetricas()}
 ${demo()?bloqueo('Las curvas, las matrices y la calibración'):''}
 ${detalle}
 ${figura()}
 <div class="mf-val"><div class="ok"><b>Demo sintética (OOF)</b><p>Cohorte ficticia con los hermanos en el mismo pliegue. Es la evidencia de estos siete modelos.</p></div>
  <button type="button" data-ext><b>Validación externa</b><p>Experimentos con datos de Ecuador (AMIE), Chile y Portugal, con otros algoritmos y poblaciones. Ver detalle.</p></button></div>`}

// ---------- Vista «Pruebas» ----------
function vistaTest(){const m=actual(),S=SUITE.pruebas||[];
 if(demo())return bloqueo('El detalle de las pruebas');
 const lig=S.filter(vinculadas),gen=S.filter(p=>!vinculadas(p));
 return `<p class="mf-vi">Dos niveles: las pruebas científicas de este modelo y las ${SUITE.total_pruebas_ejecutadas??'—'} pruebas automáticas que el motor ejecuta sobre sí mismo en cada arranque.</p>
 ${cienciaHTML(m)}
 <section class="mf-ev"><h4>Suite del motor · ${SUITE.pruebas_aprobadas??'—'} de ${SUITE.total_pruebas_ejecutadas??'—'} aprobadas</h4>
 ${S.length?`${tablaPruebas(lig,`Vinculadas a «${m.corto}»`)}${tablaPruebas(gen,'Generales del motor y de otros modelos')}
 <p class="mf-foot">${S.some(p=>Array.isArray(p.modelos_vinculados))?'El vínculo de cada prueba con un modelo lo declara el motor en <code>modelos_vinculados</code>.':'El motor no declara el vínculo en esta respuesta: se asigna por el nombre de la prueba.'}</p>`
 :'<p class="mf-sd">Sin dato documentado: el motor no devolvió la suite.</p>'}</section>`}

function tablaPruebas(L,t){return `<h5 class="mf-grp-t">${esc(t)} <em>${L.length}</em></h5>${L.length?
 `<div class="mf-scroll"><table class="mf-t mf-tp"><thead><tr><th scope="col">Prueba</th><th scope="col">Qué se comprobó</th><th scope="col">Alcance</th><th scope="col">Criterio</th><th scope="col">Resultado</th></tr></thead>
 <tbody>${L.map(p=>`<tr><th scope="row"><button type="button" data-test="${esc(p.id)}">${esc(p.id)}</button></th>
  <td>${esc(p.que_se_evaluo||p.nombre||SD)}</td><td>${esc(p.alcance?etiqueta(p.alcance):'General del motor')}</td><td>${esc(p.criterio_aprobacion||SD)}</td>
  <td><span class="mf-est ${p.resultado?'ok':'no'}">${ic(p.resultado?'ok':'no')}${p.resultado?'Aprobada':'Falla'}</span></td></tr>`).join('')}</tbody></table></div>`
 :'<p class="mf-sd">Ninguna prueba de la suite nombra a este modelo.</p>'}`}

function vista(){return TAB==='vars'?vistaVars():TAB==='arq'?vistaArq():TAB==='val'?vistaVal():TAB==='test'?vistaTest():vistaSpec()}

function cuerpo(){
 return `${demo()?'<p class="mf-demo">'+ic('candado')+'<span><b>Vista de demostración.</b> Puedes recorrer el catálogo, la especificación y los resultados. El detalle técnico pide iniciar sesión.</span></p>':''}
 <div class="mf-shell">${catalogo()}
  <div class="mf-main">${encabezado()}${recorridoVisual()}${pestanas()}<div class="mf-vb" id="mfVb">${vista()}</div></div>
 </div>`}

// ---------- Paneles (diálogo nativo: Esc, foco y teclado) ----------
function abrir(titulo,html,ancho){const d=document.getElementById('mfDlg');if(!d)return;
 d.classList.toggle('mf-work-dlg',!!ancho);
 d.innerHTML=`<div class="mf-dlg-h"><h3>${titulo}</h3><button type="button" data-x aria-label="Cerrar">${ic('cerrar')}</button></div><div class="mf-dlg-b">${html}</div>`;
 if(!d.open)d.showModal();d.querySelector('.mf-dlg-b').scrollTop=0}

// Ficha de una variable (se reutiliza para "ver fuente", el panel de entradas y el nodo del grafo).
// Campos siempre visibles: nombre, ID técnico, fuente, qué mide, unidad, transformación y efecto marginal.
// El resto (nivel de agregación, correlación, VIF) queda bajo «Ver detalle».
// Cómo entra la variable al cálculo, dicho sin jerga: unidad y, si la hay, transformación explicada.
function comoEntra(nv){const u=nv.unidad&&nv.unidad!==SD?nv.unidad.toLowerCase():null;
 const t=nv.trans&&nv.trans!==SD?nv.trans:'';
 const expl=/ortogonal/i.test(t)?'se le quita antes lo que ya aportan las otras variables, para no contar dos veces lo mismo':
  /bayes|suaviz/i.test(t)?'se suaviza para que un hogar con muy pocos registros no se dispare':
  /ningun/i.test(t)?'sin transformar':'';
 if(u&&expl)return `Entra como ${u}: ${expl}.`;
 if(u)return `Entra como ${u}.`;
 return expl?`Entra al cálculo y ${expl}.`:SD}

function fichaVariable(nv){const V=variablesModelo(actual()),max=Math.max(...V.map(x=>x.efecto||0),0.01);
 return `<article class="mf-var"><h5>${esc(nv.nombre)}</h5><p class="mf-desc">${esc(nv.desc||SD)}</p>
  <div class="mf-ime"><i style="width:${Math.max(0,Math.min(100,(nv.efecto||0)/max*100))}%"></i><b>${esc(pp(nv.efecto))}</b></div>
  ${nv.efecto==null?'':`<p class="mf-ayuda">Cuando esta variable sube lo que suele variar entre estudiantes, el riesgo estimado se mueve ${esc(pp(nv.efecto))}.</p>`}
  <dl>${dato('De dónde sale',nv.fuenteNombre)}${dato('Cómo entra al cálculo',comoEntra(nv))}</dl>
  <details><summary>Ver detalle</summary><dl>${dato('Identificador en el motor',nv.id)}${dato('Nivel al que se mide',nv.nivel)}${dato('Unidad',nv.unidad)}${dato('Transformación',nv.trans)}
  ${nv.tabla?dato('Tabla de origen',nv.tabla):''}
  ${dato('Correlación r',nv.r==null?SD:dec(nv.r,3)+(nv.p==null?'':nv.p<0.001?' (p < 0,001)':' (p = '+dec(nv.p,3)+')'))}${dato('VIF',nv.vif==null?SD:dec(nv.vif,2)+(nv.vif<=5.5?' · cumple ≤ 5,50':' · supera 5,50'))}
  ${nv.shapAbs!=null?dato('Importancia SHAP media',dec(nv.shapAbs,2)+' pp'+(nv.shapPct!=null?` · ${dec(nv.shapPct,1)} % del total`:'')):''}
  ${nv.signoOk!=null?dato('Coherencia de signo',(nv.signo?nv.signo+' · ':'')+(nv.signoOk?'verificada':'no verificada')):''}</dl>
  <p class="mf-foot">El valor de la barra es el cambio estimado del riesgo al aumentar esta variable una desviación estándar.</p></details></article>`}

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
   <line class="mf-syn" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col[k%col.length]}"/>
   ${viva?`<line class="mf-signal" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col[k%col.length]}" style="animation-delay:${-(k%17)/6}s"/>`:''}</g>`}
 pos.forEach((capa,i)=>capa.forEach((p,j)=>{const key=capas[i].key,esBloque=i!==0&&tam[i]===1,attr=esBloque?`data-blk="${key}"`:`data-nd="${key}|${j}"`;
  nodos+=`<g class="mf-nd${esBloque?' mf-nd-blk':''}" ${attr} tabindex="0" role="button" aria-label="${esc(esBloque&&capas[i].colapsada&&capas[i].nReal>1?capas[i].nombre+' · '+capas[i].nReal+' nodos':etiquetaNodoCapa(capas,i,j))}">
   <circle class="mf-hit" cx="${p[0]}" cy="${p[1]}" r="${esBloque?20:14}"/>
   <circle cx="${p[0]}" cy="${p[1]}" r="${esBloque?15:(i===pos.length-1?11:7)}" class="mf-neu" style="animation-delay:${i*0.25}s"/></g>`}));
 return `<svg viewBox="0 0 ${W} ${H}" class="mf-net" role="group" aria-label="Grafo interactivo de ${tam[0]} entradas y una salida. Toca una entrada, un bloque o una conexión para ver su ficha.">${conex}${nodos}</svg>`}

// Quita el resaltado anterior del dibujo (nodo, bloque, conexión o columna) antes de marcar uno nuevo.
function limpiarResaltado(){document.querySelectorAll('.mf-netw .on,.mf-netw .on-edge,.mf-netw .on-col').forEach(x=>x.classList.remove('on','on-edge','on-col'))}
function resaltarNodo(key,idx){limpiarResaltado();const h=document.querySelector('.mf-netw');if(!h)return;
 h.querySelector(`[data-nd="${key}|${idx}"]`)?.classList.add('on');
 h.querySelectorAll(`[data-cx^="${key}|${idx}>"],[data-cx$=">${key}|${idx}"]`).forEach(x=>x.classList.add('on-edge'))}
function resaltarConexion(cx){limpiarResaltado();const h=document.querySelector('.mf-netw');if(!h)return;
 h.querySelector(`[data-cx="${cx}"]`)?.classList.add('on');
 const[o,d]=cx.split('>');elementoExtremo(h,o)?.classList.add('on-edge');elementoExtremo(h,d)?.classList.add('on-edge')}
function resaltarColumna(key){limpiarResaltado();const h=document.querySelector('.mf-netw');if(!h)return;
 h.querySelectorAll(`[data-nd^="${key}|"],[data-blk="${key}"]`).forEach(x=>x.classList.add('on-col'))}

// Ficha de un nodo: la entrada real (variable auditada) si es la primera columna. Si la capa es una
// neurona real publicada por el motor (hoy no ocurre: tamCapas la colapsaría a bloque), se documentan
// sus campos cuando el motor los exponga; si no, quedan en SD. Siempre dentro del inspector, sin cerrar el panel.
function verNodo(key,idx){const m=actual(),capas=capasActivas(m),i=capas.findIndex(c=>c.key===key);
 if(i===0){const nv=variablesModelo(m)[idx];
  if(!nv)return insp('Entrada',`<p class="mf-sd">Sin dato documentado: el motor no publica esta variable para «${esc(m.nombre)}».</p>`);
  return insp(`${esc(nv.nombre)} · ${esc(m.corto)}`,fichaVariable(nv))}
 const c=capas[i]||{nombre:key,nReal:null,sub:'',tipo:''},et=c.etiquetas?c.etiquetas[idx]:`${idx+1}`;
 insp(`${esc(c.nombre)} · nodo ${esc(String(et))}`,`<dl>${dato('Qué es',c.sub||`Una de las unidades de la capa «${c.nombre}»`)}${dato('Capa a la que pertenece',c.nombre)}${dato('Nodos de esa capa',c.nReal==null?SD:String(c.nReal))}${dato('Pesos y sesgos','Privado (protegido en el motor)')}</dl>
 <details><summary>Ver detalle</summary><dl>${dato('Identificador del nodo',`${key}-${et}`)}${dato('Tipo de capa',c.tipo?etiqueta(c.tipo):SD)}</dl></details>`)}

// Ficha de una conexión: origen, destino y peso publicado cuando esté disponible para la versión activa.
function verConexion(cxId){const[o,d]=cxId.split('>'),[ok,oiS]=o.split('|'),[dk,diS]=d.split('|'),oi=+oiS,di=+diS;
 const m=actual(),capas=capasActivas(m),iO=capas.findIndex(c=>c.key===ok),iD=capas.findIndex(c=>c.key===dk),
 origenVar=iO===0?variablesModelo(m)[oi]:null;
 insp('Conexión',`<dl>${dato('Sale de',etiquetaNodoCapa(capas,iO,oi))}${dato('Llega a',etiquetaNodoCapa(capas,iD,di))}
 ${dato('Peso de la conexión','Privado (protegido en el motor)')}
 ${origenVar&&origenVar.efecto!=null?dato('Lo que mueve esa variable en el riesgo',pp(origenVar.efecto)):''}</dl>`)}

// ---------- Inspector (panel derecho de la consola: se actualiza sin cerrar el diálogo) ----------
function insp(titulo,html){const el=document.getElementById('mfInsp');if(!el)return;
 el.innerHTML=`<h4>${esc(titulo)}</h4>${html}`;el.scrollTop=0}
function mostrarBloque(e){const m=actual();if(!e)return;insp(`${e.n} · ${m.corto}`,fichaCapa(e.k,m))}

// ---------- Columna izquierda: variables de entrada agrupadas por fuente ----------
// El grupo visual se forma con la fuente específica de la variable; el nombre del grupo lo manda el
// catálogo de fuentes del motor (fuentes_entrada) y, si no está, el catálogo propio.
const grupoDe=nv=>fuentesDe(nv.id)[0]||nv.fuenteId;
function tituloFuente(k,nv){const f=FUENTES.find(x=>x.k===k);if(f)return{ico:f.i,n:f.n};
 const d=det(),F=d&&Array.isArray(d.fuentes_entrada)?d.fuentes_entrada.find(x=>x.id===k):null;
 return{ico:'',n:(F&&F.nombre)||(nv&&nv.fuenteNombre)||etiqueta(k)}}
// ---------- Centro: "Flujo del modelo" (bloques) o "Grafo de la red" (entradas, bloques y conexiones) ----------
function flujoBloques(){const B=bloquesActivos(actual());
 return `<div class="mf-flowchart" role="list">${B.map((b,i)=>`<button type="button" class="mf-fb" role="listitem" data-blk="${esc(b.k)}" aria-pressed="${i===0}"><b>${esc(b.n)}</b><small>${esc(b.t||'')}</small></button>${i<B.length-1?'<span class="mf-fb-arrow" aria-hidden="true">'+ic('flecha')+'</span>':''}`).join('')}</div>`}
function panelDiagrama(){return VISTA==='grafo'?`<div class="mf-netw">${red()}</div>`:flujoBloques()}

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
 return `${curva(P,'Tasa de falsos positivos (1 − especificidad)','Tasa de verdaderos positivos (exhaustividad)',[0,1],'Dónde mirar: cuanto más se despega la curva de la línea discontinua hacia la esquina superior izquierda, mejor ordena el modelo. La línea discontinua es lo que daría el azar (AUC 0,500).')}
 <dl>${dato('AUC',n3(c.auc))}${i?dato('IC 95 % (bootstrap)',i):''}${dato('Puntos de la curva',String(c.n_puntos??P.length))}${c.interpretacion_auc?dato('Interpretación',c.interpretacion_auc):''}</dl>
 ${tablaPuntos(c.puntos,[['umbral','Umbral',3],['fpr','Falsos positivos',3],['tpr','Verdaderos positivos',3]])}`}

function grafPR(){const c=res('curva_pr');if(!c||!Array.isArray(c.puntos)||!c.puntos.length)return'';
 const P=c.puntos.map(p=>[num(p.recall),num(p.precision)]).filter(p=>p[0]!=null&&p[1]!=null).sort((a,b)=>a[0]-b[0]);
 const pr=num(c.prevalencia_azar);
 return `${curva(P,'Exhaustividad (casos reales encontrados)','Precisión (aciertos entre los alertados)',pr!=null?[pr,pr]:null,pr!=null?`Dónde mirar: la línea discontinua es lo que acertaría avisando al azar (${fmt('pc',pr)}). Cuanto más alta vaya la curva sobre esa línea, más acierta el modelo cuando avisa.`:'')}
 <dl>${dato('AP (área bajo la curva)',n3(c.ap))}${pr!=null?dato('Prevalencia (azar)',fmt('pc',pr)):''}${dato('Puntos de la curva',String(c.n_puntos??P.length))}</dl>
 ${tablaPuntos(c.puntos,[['umbral','Umbral',3],['recall','Exhaustividad',3],['precision','Precisión',3]])}`}

function grafTopK(){const c=res('curva_captura_topk');if(!c||!Array.isArray(c.puntos)||!c.puntos.length)return'';
 const P=c.puntos.map(p=>[num(p.pct_cohorte)>1?num(p.pct_cohorte)/100:num(p.pct_cohorte),num(p.recall)]).filter(p=>p[0]!=null&&p[1]!=null).sort((a,b)=>a[0]-b[0]);
 const cu=c.cupos_operativos||{},K=Object.keys(cu);
 return `${curva([[0,0],...P],'Parte del colegio revisada, de mayor a menor riesgo','Casos reales encontrados',[0,1],'Dónde mirar: la parte izquierda de la curva. Lo que sube ahí es lo que se gana revisando primero a los de más riesgo, en vez de revisar al azar (línea discontinua).')}
 ${K.length?`<div class="mf-lineas">${K.map(k=>{const r=cu[k]||{};if(r.tp==null||r.k==null)return'';
  return `<p>De los <b>${r.k}</b> estudiantes priorizados, <b>${r.tp}</b> presentaron el evento evaluado${num(r.precision)!=null?` (${fmt('pc',r.precision)})`:''}${num(r.exhaustividad_recall)!=null&&c.positivos_totales!=null?`: ${fmt('pc',r.exhaustividad_recall)} de los ${c.positivos_totales} casos de la cohorte`:''}.</p>`}).join('')}</div>
 <div class="mf-scroll"><table class="mf-t"><tr><th scope="col">Cupo</th><th scope="col">Estudiantes priorizados</th><th scope="col">Con el evento</th><th scope="col">Precisión</th><th scope="col">Parte de todos los casos</th><th scope="col">Veces mejor que al azar</th></tr>
 ${K.map(k=>{const r=cu[k]||{};return `<tr><td>${esc(etiqueta(k))}</td><td>${r.k??'—'}</td><td>${r.tp??'—'}</td><td>${fmt('pc',r.precision)}</td><td>${fmt('pc',r.exhaustividad_recall)}</td><td>${num(r.lift)==null?'—':dec(+r.lift,2)+'×'}</td></tr>`}).join('')}</table></div>`:''}
 <details><summary>Ver detalle</summary><dl>${dato('Tamaño de la cohorte',c.n_muestra==null?SD:String(c.n_muestra)+' estudiantes')}${dato('Casos reales en la cohorte',c.positivos_totales==null?SD:String(c.positivos_totales))}</dl>
 ${tablaPuntos(c.puntos,[['k','Top‑k',0],['precision','Precisión',3],['recall','Exhaustividad',3],['lift','Lift',2]])}</details>`}

// Matrices de confusión: clases observadas frente a predichas, con su umbral y sus conteos.
function tablaMatrices(){const MC=res('matrices_confusion');if(!MC||typeof MC!=='object')return'';
 const K=Object.keys(MC).filter(k=>MC[k]&&typeof MC[k]==='object');if(!K.length)return'';
 return `<h4>En qué acierta y en qué se equivoca</h4>
 <p>Cada recuadro reparte a los estudiantes según si el modelo avisó y si el evento ocurrió de verdad.</p>
 ${K.map(k=>{const c=MC[k];
  return `<div class="mf-mx"><h5>${esc(etiqueta(k))}</h5>
  <div class="mf-cuadro">
   <div class="ok"><b>${c.tp??'—'}</b><span>Alertas confirmadas</span><small>Avisó y ocurrió</small></div>
   <div><b>${c.fp??'—'}</b><span>Alertas sin caso</span><small>Avisó y no ocurrió</small></div>
   <div class="no"><b>${c.fn??'—'}</b><span>Casos que el modelo pasó por alto</span><small>No avisó y ocurrió</small></div>
   <div><b>${c.tn??'—'}</b><span>Descartados correctamente</span><small>No avisó y no ocurrió</small></div></div>
  ${c.alertados!=null&&c.positivos_reales!=null?`<p>Con este corte, el equipo revisaría <b>${c.alertados}</b> estudiantes y encontraría <b>${c.tp??'—'}</b> de los <b>${c.positivos_reales}</b> casos.</p>`:''}
  <details><summary>Ver detalle</summary><dl>${dato('Criterio',c.criterio||etiqueta(k))}${dato('Umbral',num(c.umbral)==null?SD:n3(c.umbral))}${dato('Precisión',fmt('pc',c.precision))}${dato('Exhaustividad',fmt('pc',c.exhaustividad_recall))}${dato('Especificidad',fmt('pc',c.especificidad))}${dato('F1',n3(c.f1))}${dato('Parte de la cohorte alertada',pct(c.tasa_alerta_pct))}</dl></details></div>`}).join('')}`}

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
 <p class="mf-leg"><svg class="mf-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="currentColor"/></svg> lo que ocurrió de verdad (la barra es el margen de error) · <svg class="mf-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="6" y="6" width="12" height="12"/></svg> lo que el modelo había estimado</p>
 <p>Dónde mirar: cuanto más cerca estén el círculo y el cuadrado de cada color, más se parece el riesgo anunciado a lo que acabó pasando.</p>
 <div class="mf-lineas">${B.map(b=>num(b.prob_media_predicha_oof_pct)==null||num(b.tasa_real_observada_pct)==null?'':
  `<p>En el grupo <b>${esc(String(b.nivel_color||'').toLowerCase())}</b> PAKTY estimaba <b>${pct(b.prob_media_predicha_oof_pct)}</b> de riesgo y ocurrió en el <b>${pct(b.tasa_real_observada_pct)}</b>${b.casos_reales_observados!=null&&b.n_estudiantes!=null?` (${b.casos_reales_observados} de ${b.n_estudiantes} estudiantes)`:''}.</p>`).join('')}</div>
 <div class="mf-scroll"><table class="mf-t"><tr><th scope="col">Grupo</th><th scope="col">Estudiantes</th><th scope="col">Casos</th><th scope="col">Riesgo estimado</th><th scope="col">Frecuencia observada</th><th scope="col">Margen de error</th><th scope="col">Diferencia</th></tr>
 ${B.map(b=>`<tr><td>${esc(etiqueta(b.nivel_color))}</td><td>${b.n_estudiantes??'—'}</td><td>${b.casos_reales_observados??'—'}</td><td>${pct(b.prob_media_predicha_oof_pct)}</td><td>${pct(b.tasa_real_observada_pct)}</td><td>${num(b.ic95_wilson_inf_pct)==null?'—':dec(+b.ic95_wilson_inf_pct,1)+'–'+dec(+b.ic95_wilson_sup_pct,1)}</td><td>${num(b.error_calibracion_abs_pp)==null?'—':dec(+b.error_calibracion_abs_pp,2)+' pp'}</td></tr>`).join('')}</table></div>
 ${Array.isArray(Q)&&Q.length?`<details><summary>Ver quintiles de calibración</summary><div class="mf-scroll"><table class="mf-t"><tr><th scope="col">Quintil</th><th scope="col">Estudiantes</th><th scope="col">Predicho</th><th scope="col">Observado</th><th scope="col">IC 95 %</th></tr>
 ${Q.map((q,i)=>`<tr><td>Q${i+1}</td><td>${q.n_estudiantes??'—'}</td><td>${pct(q.prob_media_predicha_oof_pct)}</td><td>${pct(q.tasa_real_observada_pct)}</td><td>${num(q.ic95_wilson_inf_pct)==null?'—':dec(+q.ic95_wilson_inf_pct,1)+'–'+dec(+q.ic95_wilson_sup_pct,1)}</td></tr>`).join('')}</table></div></details>`:''}
 ${cal.lift_rojo_vs_prevalencia!=null||cal.spearman_tendencia_semaforo!=null?`<details><summary>Ver detalle</summary><dl>${dato('Tendencia (Spearman)',n3(cal.spearman_tendencia_semaforo))}${dato('p del contraste',num(cal.p_value_tendencia)==null?SD:(+cal.p_value_tendencia<0.001?'p < 0,001':'p = '+dec(+cal.p_value_tendencia,3)))}${dato('Monotonía verde→rojo',cal.monotonia_estricta_verde_a_rojo==null?SD:(cal.monotonia_estricta_verde_a_rojo?'Estricta':'No estricta'))}${dato('Lift rojo frente a prevalencia',num(cal.lift_rojo_vs_prevalencia)==null?SD:dec(+cal.lift_rojo_vs_prevalencia,2)+'×')}</dl></details>`:''}`}

// Brier y su descomposición frente a la climatología.
function bloqueBrier(){const cal=res('calibracion');if(!cal)return'';
 return `<dl>${dato('Brier (OOF)',n3(cal.brier_oof))}${dato('Brier climatológico',n3(cal.brier_climatologico))}${dato('Brier skill score',n3(cal.brier_skill_score))}${dato('Sesgo de calibración',num(cal.sesgo_calibracion_medio_pp)==null?SD:pp(+cal.sesgo_calibracion_medio_pp))}${dato('ECE del semáforo',num(cal.ece_semaforo_pp)==null?SD:dec(+cal.ece_semaforo_pp,2)+' pp')}</dl>`}

// Pruebas científicas del propio modelo (distintas de la suite de integridad del motor).
const hayCiencia=()=>{const d=det();return !!(d&&d.pruebas_cientificas_modelo)};
function verCiencia(mostrar=abrir){const m=actual();
 mostrar(`Pruebas científicas · ${esc(m.corto)}`,cienciaHTML(m))}
function cienciaHTML(m){const C=(det()||{}).pruebas_cientificas_modelo;
 if(!C)return `<section class="mf-ev"><h4>Pruebas científicas del modelo</h4><p class="mf-sd">Sin dato documentado: el motor no publica las pruebas científicas de este modelo.</p></section>`;
 const estado=e=>`<span class="mf-est ${/aprob|ok|pas/i.test(String(e))?'ok':'no'}">${ic(/aprob|ok|pas/i.test(String(e))?'ok':'no')}${esc(etiqueta(e))}</span>`;
 const ficha=(t,p,filas,sig)=>!p?'':`<section class="mf-ciencia"><h4>${esc(t)} ${estado(p.estado)}</h4>
  <dl>${dato('Qué se comprobó',p.que_se_evaluo||SD)}${filas.map(f=>dato(f[0],f[1])).join('')}${dato('Qué significa para el modelo',sig)}</dl>
  <details><summary>Ver detalle</summary><dl>${dato('Método',p.metodo||SD)}${dato('Criterio de aprobación',p.criterio_aprobacion||SD)}</dl></details></section>`;
 const cv=C.correlacion_y_vif,mo=C.monotonicidad,sh=C.shap_global;
 const rank=sh&&Array.isArray(sh.ranking_variables)?sh.ranking_variables:[];
 const max=Math.max(...rank.map(r=>Math.abs(num(r.shap_importancia_media_abs_pp)||num(r.importancia)||0)),0.01);
 return `<section class="mf-ev"><h4>Pruebas científicas de este modelo</h4>
 <p>Tres comprobaciones sobre el modelo entrenado: que sus variables no midan lo mismo, que el riesgo nunca baje cuando el problema empeora y que las contribuciones de cada variable sumen la probabilidad que anuncia.</p>
 ${ficha('Correlación y multicolinealidad',cv,[['Variables revisadas',cv&&cv.n_variables!=null?String(cv.n_variables):SD],['VIF máximo observado',cv&&num(cv.vif_maximo)!=null?dec(+cv.vif_maximo,2):SD],['Signos coherentes',cv?(cv.coherencia_signos_100pct?'Sí, en el 100 % de las variables':'No'):SD]],
  'Ninguna variable está midiendo lo mismo que otra, así que el efecto que se atribuye a cada una es suyo.')}
 ${ficha('Monotonicidad',mo,[['Movimiento mínimo del riesgo',mo?pp(num(mo.ime_min_pp)):SD],['Movimiento máximo del riesgo',mo?pp(num(mo.ime_max_pp)):SD]],
  'Más faltas, peores notas o más atrasos nunca hacen bajar el riesgo estimado: el modelo no puede premiar un empeoramiento.')}
 ${ficha('SHAP global',sh,[['Riesgo medio de la cohorte',sh?pct(sh.prob_base_cohorte_pct):SD],['Error de cierre máximo',sh&&num(sh.error_cierre_max_pp)!=null?dec(+sh.error_cierre_max_pp,2)+' pp':SD],['Unidad',sh?(sh.unidad||SD):SD]],
  'Se puede explicar caso por caso cuánto aporta cada variable, porque esos aportes suman la probabilidad final.')}
 ${rank.length?`<h5 class="mf-grp-t">Cuánto pesa cada variable <em>${rank.length}</em></h5><div class="mf-rank">${rank.map(r=>{const v=num(r.shap_importancia_media_abs_pp)??num(r.importancia);
   return `<div class="mf-rk"><b>${esc(r.nombre_legible||NOMBRE[r.id]||r.id||SD)}</b><span class="mf-rkb"><i style="width:${Math.max(2,Math.abs(v||0)/max*100)}%"></i></span><em>${v==null?SD:dec(Math.abs(v),2)+' pp'}</em></div>`}).join('')}</div>
 <p class="mf-foot">Aporte medio de cada variable a la probabilidad, en puntos porcentuales.</p>`:''}</section>`}

function verMetrica(k,mostrar=abrir){if(k==='pruebas'||k==='ciencia'){TAB='test';return pintar()}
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

// Qué comprueba cada familia de pruebas y por qué importa, dicho sin jerga.
const PRUEBA_TXT=[
 [/hogar|group.?k.?fold|representante|pliegue/i,'Se comprobó que estudiantes del mismo hogar quedaran juntos al separar los datos para entrenar y evaluar.',
  'Si dos hermanos acabaran en lados distintos, el modelo podría reconocerlos y parecer mejor de lo que es.'],
 [/shap|aditiv/i,'Se comprobó que los aportes de cada variable sumen la probabilidad que anuncia el modelo.',
  'Permite explicar caso por caso de dónde sale el riesgo de un estudiante.'],
 [/vif|multicolineal|correlaci/i,'Se comprobó que dos variables no estén midiendo lo mismo.',
  'Así el efecto que se atribuye a cada variable es suyo y no el reflejo de otra.'],
 [/monoton|signo/i,'Se comprobó que el riesgo nunca baje cuando el problema empeora.',
  'Más faltas, peores notas o más atrasos no pueden reducir la alerta.'],
 [/calibraci|semaforo|semáforo|brier/i,'Se comprobó que el porcentaje anunciado se parezca a lo que después ocurrió.',
  'Un 30 % de riesgo debe cumplirse en alrededor de 30 de cada 100 estudiantes de ese grupo.'],
 [/drift|deriva|distribuci/i,'Se comprobó que los datos que llegan hoy se parezcan a los que se usaron para entrenar.',
  'Si el colegio cambia mucho, el modelo deja de ser válido y hay que reentrenarlo.'],
 [/rbac|permiso|rol|acceso/i,'Se comprobó que cada rol solo pueda ver lo que le corresponde.',
  'Protege los datos de los estudiantes y la propiedad intelectual del motor.'],
 [/latencia|tiempo|p9[05]/i,'Se comprobó que la respuesta llegue en el tiempo previsto.',
  'El colegio necesita el semáforo mientras está trabajando, no minutos después.'],
 [/contrato|schema|esquema|campo/i,'Se comprobó que el motor responda con la estructura de datos que la plataforma espera.',
  'Si faltara un campo, la pantalla mostraría huecos en lugar de información.'],
 [/carga_artefactos|artefacto|modelo.?cargad/i,'Se comprobó que el motor cargue los modelos entrenados correctos y completos.',
  'Garantiza que lo que responde el motor viene de la versión aprobada, no de un modelo a medio cargar.']];
const pruebaTxt=p=>{const s=`${p.categoria||''} ${p.nombre||''} ${p.que_se_evaluo||''}`;
 const r=PRUEBA_TXT.find(x=>x[0].test(s));return r?{q:r[1],s:r[2]}:{q:p.que_se_evaluo||p.nombre||SD,s:SD}};

function verPrueba(id,mostrar=abrir){const p=(SUITE.pruebas||[]).find(a=>a.id===id);if(!p)return;
 const t=pruebaTxt(p);
 const crit=p.criterio_aprobacion||(p.nombre.match(/\(([^()]*(?:<=|>=|<|>|Error|0 )[^()]*)\)/)||[])[1]||SD;
 const met=p.metodo||(/GroupKFold/.test(p.nombre)?'GroupKFold por representante':/SHAP/.test(p.nombre)?'Cierre de aditividad SHAP':/VIF/.test(p.nombre)?'Factor de inflación de varianza tras ortogonalización':SD);
 const v=Array.isArray(p.modelos_vinculados)&&p.modelos_vinculados.length?p.modelos_vinculados:VINCULO[p.id];
 const nombres=k=>(MODELOS.find(a=>a.k===k)||{}).corto||k;
 const obs=p.valor_observado!=null?String(p.valor_observado):(p.detalle||null);
 mostrar(`${esc(p.id)} · ${p.resultado?'aprobada':'falla'}`,`<p class="mf-big ${p.resultado?'ok':'no'}">${p.resultado?'Aprobada':'Falla'}</p>
 <dl>${dato('Qué se comprobó',t.q)}${dato('Qué se observó',(obs?obs+' · ':'')+(p.resultado?'cumple el criterio':'no cumple el criterio'))}${dato('Qué significa para el modelo',t.s)}</dl>
 <details><summary>Ver detalle</summary><dl>${dato('Nombre técnico',p.nombre||SD)}${dato('Método',met)}${dato('Criterio de aprobación',crit)}
 ${dato('Alcance',v&&v.length?'Vinculada a: '+v.map(nombres).join(', '):(p.alcance?etiqueta(p.alcance):'General del motor'))}${dato('Evidencia',p.procedencia_evidencia?etiqueta(p.procedencia_evidencia):'Demo sintética (verificación automática del motor)')}${p.evidencia_fuente?dato('Fuente de la evidencia',p.evidencia_fuente):''}${p.categoria?dato('Categoría',etiqueta(p.categoria)):''}</dl></details>`)}

function verExterna(mostrar=abrir){mostrar('Validación externa',`<div class="mf-scroll"><table class="mf-t"><tr><th>Conjunto</th><th>Tamaño de prueba</th><th>AUC‑ROC</th></tr><tr><td>Ecuador · AMIE 2025 (planteles)</td><td>1.616.492 estudiantes</td><td>0,736</td></tr><tr><td>Chile · MINEDUC 2025</td><td>1.299.423</td><td>0,834</td></tr><tr><td>Portugal · UCI (universidad)</td><td>4.424</td><td>0,902</td></tr></table></div>
 <details><summary>Ver detalle</summary><p class="mf-foot">Experimentos con otros algoritmos (CatBoost, LightGBM) sobre poblaciones nacionales. Fuente: informe «Mejora de modelos SOTA GPU 2026» del motor.</p></details>`)}

function dibujarFlujo(flujo){
 const svg=flujo.querySelector('.mf-wires'),R=flujo.getBoundingClientRect();
 if(!R.width||getComputedStyle(svg).display==='none'){svg.replaceChildren();return}
 const B=flujo.querySelector('.mf-blob').getBoundingClientRect(),cy=B.top-R.top+B.height/2;
 const reducir=matchMedia('(prefers-reduced-motion: reduce)').matches;
 svg.setAttribute('viewBox',`0 0 ${R.width} ${R.height}`);
 svg.innerHTML=[...flujo.querySelectorAll('.mf-src,.mf-res')].map((tarjeta,i)=>{
  const entrada=tarjeta.classList.contains('mf-src'),C=tarjeta.getBoundingClientRect();
  const x=(entrada?C.right:C.left)-R.left,y=C.top-R.top+C.height/2;
  const bx=(entrada?B.left:B.right)-R.left,by=cy+(y-cy)*.15,mx=(x+bx)/2;
  const d=entrada?`M${x},${y} C${mx},${y} ${mx},${by} ${bx},${by}`:`M${bx},${by} C${mx},${by} ${mx},${y} ${x},${y}`;
  // Una fuente que este modelo no usa deja el cable apagado y sin partículas.
  const apagada=tarjeta.classList.contains('off'),color=entrada?'#6fb7ff':'#b8a0ff';
  return `<path d="${d}" fill="none" stroke="${apagada?'#ffffff':color}" stroke-opacity="${apagada?'.12':'.52'}" stroke-width="1.4"/>
   ${reducir||apagada?'':`<circle class="mf-particula" r="2.7" fill="${color}"><animateMotion dur="${2.4+i%3*.45}s" begin="${-i*.37}s" repeatCount="indefinite" path="${d}"/></circle>`}`;
 }).join('');
}

function pintar(foco){const host=document.getElementById('mfBody');if(!host)return;
 observarFlujo?.disconnect();host.innerHTML=cuerpo();
 const flujo=host.querySelector('.mf-flow');
 if(flujo){dibujarFlujo(flujo);observarFlujo=new ResizeObserver(()=>dibujarFlujo(flujo));observarFlujo.observe(flujo)}
 // La vista de arquitectura abre siempre con el primer bloque en el inspector.
 if(TAB==='arq'&&!demo())mostrarBloque(bloquesActivos(actual())[0]);
 if(foco){const b=host.querySelector(`[data-mod="${SEL}"]`);if(b)b.focus({preventScroll:true})}}

// ---------- API pública ----------
window.mfHTML=function(){return '<div class="mf" id="mf"><div id="mfBody"></div><dialog id="mfDlg" class="mf-dlg" aria-label="Detalle del modelo"></dialog></div>'};
window.mfMontar=function(m){const root=document.getElementById('mf');if(!root)return;M=m.metricas_validacion_oof_modelos||{};SUITE=m.suite_integridad||{};VERSION=m.version_motor_activo||'';
 DETALLE=m.modelos_detalle||{};PENDIENTES=m.resumen_validacion_pendiente_produccion||null;
 GEN=m.generado_artefactos_utc||'';POLITICA=m.politica_propiedad_intelectual||null;
 function activar(t,d){const a=t.dataset;
  // Acciones libres: cerrar, ir a login, cambiar de modelo, cambiar de vista y los bloques del diagrama.
  if('x' in a)return d.close();
  if('login' in a){d.close();if(typeof login==='function')login();return}
  if(a.mod){SEL=a.mod;pintar(true);return}
  if(a.tab){TAB=a.tab;pintar();const b=document.querySelector(`[data-tab="${TAB}"]`);if(b)b.focus({preventScroll:true});return}
  // Enlace de la especificación a su elemento del diagrama.
  if(a.goblk){TAB='arq';VISTA='flujo';pintar();
   const B=bloquesActivos(actual()),id=resolverCapa(a.goblk),b=B.find(z=>z.k===id)||B.find(z=>z.k===a.goblk);
   document.querySelectorAll('.mf-fb').forEach(z=>z.setAttribute('aria-pressed',b&&z.dataset.blk===b.k?'true':'false'));
   if(b)mostrarBloque(b);return}
  if(a.view){VISTA=a.view;const dg=document.querySelector('.mf-w-diagram');if(dg)dg.innerHTML=panelDiagrama();
   document.querySelectorAll('[data-view]').forEach(z=>z.setAttribute('aria-selected',z===t?'true':'false'));return}
  if(a.blk){const m2=actual(),B=bloquesActivos(m2),id=resolverCapa(a.blk),
   b=B.find(z=>z.k===id)||B.find(z=>z.k===a.blk)||{k:a.blk,n:(capasActivas(m2).find(z=>z.key===a.blk)||{}).nombre||a.blk};
   document.querySelectorAll('.mf-fb').forEach(z=>z.setAttribute('aria-pressed',z===t||z.dataset.blk===b.k?'true':'false'));
   if(VISTA==='grafo')resaltarColumna(a.blk);
   mostrarBloque(b);return}
  // De aquí en adelante es detalle técnico: protegido en el demo (conserva los permisos actuales de MLOps).
  if(demo())return pedirSesion();
  // El núcleo abre la red: lleva a la vista de arquitectura en modo grafo y marca la primera entrada.
  if('core' in a){if(TAB!=='arq'||VISTA!=='grafo'){TAB='arq';VISTA='grafo';pintar()}
   const dg=root.querySelector('.mf-w-diagram');if(dg)dg.scrollIntoView({block:'nearest',behavior:'smooth'});
   const entrada=root.querySelector('.mf-net [data-nd]');if(entrada){entrada.focus({preventScroll:true});activar(entrada,d)}return}
  if(a.nd){const[k,idx]=a.nd.split('|');resaltarNodo(k,+idx);verNodo(k,+idx);return}
  if(a.cx){resaltarConexion(a.cx);verConexion(a.cx);return}
  if(a.var!=null){const m2=actual(),nv=variablesModelo(m2)[+a.var];
   if(nv)abrir(`${esc(nv.nombre)} · ${esc(m2.corto)}`,fichaVariable(nv));return}
  if(a.src)verFuente(a.src);
  else if(a.test)verPrueba(a.test);else if(a.met)verMetrica(a.met);else if('ext' in a)verExterna();
  else if(a.cell){const[k,mt]=a.cell.split('|');SEL=k;TAB='val';pintar();verMetrica(mt)}}
 root.addEventListener('click',e=>{const t=e.target.closest('button,[data-nd],[data-cx],[data-blk]');const d=document.getElementById('mfDlg');
  if(e.target===d)return d.close();if(!t)return;activar(t,d)});
 root.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target.closest('[data-nd],[data-cx],[data-blk]');
  if(!t||t.tagName==='BUTTON')return;e.preventDefault();const d=document.getElementById('mfDlg');activar(t,d)});
 pintar()};
})();
