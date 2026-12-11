// Plan de cobranza: convierte lo que ya entrega el motor (EP-08) en «a quién contactar, cómo y cuándo».
// La lógica (arriba) no toca la página y se prueba con node; la vista (abajo) usa las utilidades de index.html.

const COBRO_SEGMENTOS = {
  ACUERDO: {
    orden: 0, nombre: 'Acuerdo de pago', canal: 'Reunión en el colegio', plazo: 'Esta semana',
    porque: 'Deben 2 pensiones o más.',
    paso: 'Invitar a una reunión y acordar cuotas. No enviar mensajes automáticos.',
    mensaje: n => `Estimada familia de ${n}: queremos ayudarles a ponerse al día con las pensiones. ¿Qué día de esta semana pueden acercarse para acordar un plan de pagos que les sirva?`,
  },
  LLAMADA: {
    orden: 1, nombre: 'Llamada personal', canal: 'Teléfono', plazo: 'En 3 días',
    porque: 'Tienen 1 pensión vencida.',
    paso: 'Llamar, escuchar el motivo y fijar una fecha de pago.',
    mensaje: n => `Estimada familia de ${n}: registramos una pensión pendiente. Queremos conversar para encontrar una fecha de pago cómoda. ¿A qué hora podemos llamarles?`,
  },
  FECHA: {
    orden: 2, nombre: 'Ajustar la fecha', canal: 'Mensaje', plazo: 'Antes del próximo vencimiento',
    porque: 'Pagan, pero después del vencimiento.',
    paso: 'Ofrecer una fecha de vencimiento cercana al día en que suelen pagar.',
    mensaje: (n, dia) => `Estimada familia de ${n}: ${dia ? `si les resulta más cómodo pagar alrededor del día ${dia}, ` : ''}podemos revisar su fecha de vencimiento. Escríbannos y lo coordinamos.`,
  },
  PREVENIR: {
    orden: 3, nombre: 'Recordatorio preventivo', canal: 'Mensaje', plazo: '5 días antes del vencimiento',
    porque: 'No deben nada, pero el riesgo de atraso es alto.',
    paso: 'Recordar la fecha unos días antes y contar cómo pedir un plan de pago.',
    mensaje: n => `Estimada familia de ${n}: les recordamos que la pensión vence pronto. Si necesitan otra forma de pago, escríbannos antes de la fecha y la revisamos juntos.`,
  },
  SIN_CONTACTO: {
    orden: 4, nombre: 'No contactar', canal: '—', plazo: '—',
    porque: 'Van al día y su riesgo es bajo.',
    paso: 'No hacer nada especial. Un mensaje de cobro puede molestar.',
    mensaje: () => '',
  },
};

const cobroNum = v => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const cobroMax = lista => lista.filter(v => v !== null).reduce((a, b) => Math.max(a, b), 0);

// Probabilidad en % (0–100). En vivo llega «prob_*»; en el colegio de ejemplo, «prob_oof_*».
const probTarde = e => cobroNum(e.prob_incumplimiento_pago_pct) ?? cobroNum(e.prob_oof_incumplimiento_pago_pct);
const probCronica = e => cobroNum(e.prob_morosidad_cronica_2m_pct) ?? cobroNum(e.prob_oof_morosidad_cronica_2m_pct);

function segmentoDeFamilia(f) {
  if (f.vencidas >= 2) return 'ACUERDO';
  if (f.vencidas === 1) return 'LLAMADA';
  if (f.tardios > 0 && f.diaPago !== null && f.diaPago > 10) return 'FECHA';
  if (f.color === 'ROJO' || f.color === 'NARANJA') return 'PREVENIR';
  return 'SIN_CONTACTO';
}

// Dinero en juego = lo ya vencido + lo que podría sumarse (probabilidad de mora de 2 meses × 2 pensiones).
const dineroEnJuego = f => f.deuda + (f.probCronica / 100) * 2 * f.pension;

// Grupo de medición estable (A o B) por familia, para comparar dos guiones sin que cambie entre días.
function varianteDe(representante) {
  let h = 0;
  for (const c of String(representante)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 2 === 0 ? 'A' : 'B';
}

// Una fila por familia (no por estudiante): se cobra al representante una sola vez.
function familiasDeCartera(cartera) {
  const colorOrden = { ROJO: 0, NARANJA: 1, AMARILLO: 2, VERDE: 3 };
  const hogares = new Map((cartera.hogares || []).map(h => [h.representante_codigo, h]));
  const porRep = new Map();
  for (const e of cartera.estudiantes_morosidad_shap || []) {
    if (!porRep.has(e.representante_codigo)) porRep.set(e.representante_codigo, []);
    porRep.get(e.representante_codigo).push(e);
  }
  return [...porRep].map(([rep, hijos]) => {
    const h = hogares.get(rep) || {};
    const dias = hijos.map(e => cobroNum(e.dia_pago_medio_pre)).filter(d => d !== null);
    const f = {
      rep,
      hijos,
      vencidas: cobroNum(h.cuotas_vencidas_total) ?? cobroMax(hijos.map(e => cobroNum(e.cuotas_vencidas_pre))),
      deuda: cobroNum(h.monto_total_vencido_usd) ?? 0,
      pension: cobroNum(h.pension_mensual_familiar_usd) ?? cobroNum(hijos[0].carga_mensual_hogar_usd) ?? 0,
      tardios: cobroNum(h.pagos_tardios_realizados) ?? cobroMax(hijos.map(e => cobroNum(e.pagos_tardios_pre))),
      diaPago: dias.length ? Math.round(cobroMax(dias)) : null,
      probTarde: cobroMax(hijos.map(probTarde)),
      probCronica: cobroMax(hijos.map(probCronica)),
      color: hijos.map(e => e.semaforo_pagos_color).sort((a, b) => colorOrden[a] - colorOrden[b])[0],
    };
    f.segmento = segmentoDeFamilia(f);
    f.enJuego = dineroEnJuego(f);
    f.variante = varianteDe(rep);
    return f;
  }).sort((a, b) => COBRO_SEGMENTOS[a.segmento].orden - COBRO_SEGMENTOS[b.segmento].orden || b.enJuego - a.enJuego);
}

// Reparte la deuda en cuotas iguales que se suman a la pensión de cada mes.
function planDePagos(deuda, pension, meses) {
  const abono = Math.ceil((deuda / meses) * 100) / 100;
  return { abono, total: Math.round((pension + abono) * 100) / 100, meses };
}

// Hoja de seguimiento: las columnas vacías las llena Colecturía y son lo que luego aprende el modelo.
function hojaDeSeguimiento(familias) {
  const cab = ['representante', 'segmento', 'grupo_guion', 'cuotas_vencidas', 'deuda_usd', 'prob_atraso_pct', 'prob_mora_2m_pct',
    'fecha_contacto', 'canal', 'resultado', 'fecha_pago', 'monto_recuperado_usd', 'observacion'];
  const celda = v => {
    const t = String(v ?? '');
    const seguro = /^[=+\-@]/.test(t) ? `'${t}` : t; // evita fórmulas al abrir en Excel
    return `"${seguro.replace(/"/g, '""')}"`;
  };
  const filas = familias.filter(f => f.segmento !== 'SIN_CONTACTO').map(f => [
    f.rep, COBRO_SEGMENTOS[f.segmento].nombre, f.variante, f.vencidas, f.deuda.toFixed(2),
    Math.round(f.probTarde), Math.round(f.probCronica), '', '', '', '', '', '']);
  return [cab, ...filas].map(r => r.map(celda).join(',')).join('\n');
}

// ───────────────────────────── Vista (usa las utilidades globales de index.html) ─────────────────────────────

const COBRO_FILTRO = { segmento: '' };

function descargarTexto(nombre, texto) {
  const url = URL.createObjectURL(new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

function detalleCobranza(f, nombre) {
  const s = COBRO_SEGMENTOS[f.segmento];
  const dato = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
  const mensaje = s.mensaje(nombre, f.diaPago);
  const plan = f.deuda > 0
    ? `<div class="rk-reco"><b>Plan de pagos de la deuda</b><p><label>Repartir en <select data-meses>${[2, 3, 4, 6].map(m => `<option value="${m}">${m} meses</option>`).join('')}</select></label></p><p data-plan></p></div>`
    : '';
  return `<div class="cdet-g">${dato('Hijos en el colegio', f.hijos.length)}${dato('Pensión mensual', usd(f.pension))}${dato('Cuotas vencidas', f.vencidas)}${dato('Deuda vencida', usd(f.deuda))}${dato('Pagos tardíos', f.tardios)}${dato('Suele pagar', f.diaPago === null ? '—' : 'día ' + f.diaPago)}${dato('Riesgo de pagar tarde', r0(f.probTarde))}${dato('Riesgo de deber 2 meses', r0(f.probCronica))}</div>
  <div class="rk-reco"><b>${esc(s.nombre)} · ${esc(s.canal)} · ${esc(s.plazo)}</b><p>${esc(s.paso)}</p></div>
  ${mensaje ? `<div class="rk-reco"><b>Guion sugerido (grupo ${f.variante})</b><p data-msg>${esc(mensaje)}</p><button class="btn sec" data-copiar>Copiar mensaje</button></div>` : ''}
  ${plan}
  ${can('casos') ? `<div style="margin-top:12px"><button class="btn" data-caso="${esc(f.hijos[0].codigo_estudiante)}">Abrir caso y registrar</button></div>` : ''}`;
}

async function cobranza() {
  const [cartera, NOM] = await Promise.all([getCol(), nombresMap()]);
  const familias = familiasDeCartera(cartera);
  const porContactar = familias.filter(f => f.segmento !== 'SIN_CONTACTO');
  const total = campo => porContactar.reduce((a, f) => a + f[campo], 0);
  const cuenta = k => familias.filter(f => f.segmento === k).length;
  const nombreFam = f => f.hijos.map(e => nombreDe(NOM, e)).join(' y ');
  let busqueda = '';

  $('#app').innerHTML = `<span class="badge">Colecturía · uso exclusivo</span><h1>Plan de <em>cobranza</em></h1>
  <p class="sub">A quién contactar primero, por qué canal y con qué mensaje. Una fila por familia.</p>
  <div class="k4b">
    <div class="kc"><span>Familias por contactar</span><b>${porContactar.length}</b><small>de ${familias.length}</small></div>
    <div class="kc"><span>Deuda vencida hoy</span><b style="color:var(--ROJO)">${usd(Math.round(total('deuda')))}</b><small>ya debería estar pagada</small></div>
    <div class="kc"><span>Dinero en juego ${ayuda('Deuda vencida más lo que podría sumarse: probabilidad de deber 2 meses, por 2 pensiones. Sirve para ordenar a quién atender primero.')}</span><b>${usd(Math.round(total('enJuego')))}</b><small>sirve para ordenar</small></div>
    <div class="kc"><span>No contactar</span><b>${cuenta('SIN_CONTACTO')}</b><small>van al día</small></div>
  </div>
  <div class="filt" style="margin-top:16px"><button class="chipf ${!COBRO_FILTRO.segmento ? 'on' : ''}" data-seg="">Por contactar · ${porContactar.length}</button>${Object.entries(COBRO_SEGMENTOS).map(([k, s]) => `<button class="chipf ${COBRO_FILTRO.segmento === k ? 'on' : ''}" data-seg="${k}">${s.nombre} · ${cuenta(k)}</button>`).join('')}</div>
  <div class="card"><div class="tbar"><h3 style="margin:0">Familias, en orden de atención</h3>${buscador('qcob', 'Buscar por estudiante o representante')}<button class="btn sec" id="cobCsv">Descargar hoja de seguimiento</button></div><div id="cobTb"></div>
  <details class="note"><summary>Ver detalle</summary><p>El orden es: primero acuerdos de pago, luego llamadas, fechas y recordatorios; dentro de cada grupo, por dinero en juego. El grupo A o B de cada familia sirve para comparar dos guiones: anota en la hoja qué se envió y qué pasó.</p></details></div>`;

  const visibles = () => familias.filter(f => (COBRO_FILTRO.segmento ? f.segmento === COBRO_FILTRO.segmento : f.segmento !== 'SIN_CONTACTO')
    && coincide(busqueda, nombreFam(f), f.rep, ...f.hijos.map(e => e.codigo_estudiante)));

  const dibujar = () => {
    const lista = visibles().slice(0, 80);
    $('#cobTb').innerHTML = `<table class="tt"><tr><th>Qué hacer</th><th>Familia</th><th>Deuda vencida</th><th>En juego</th><th>Cuándo</th></tr>${lista.map(f => {
      const s = COBRO_SEGMENTOS[f.segmento];
      return `<tr class="go" data-rep="${esc(f.rep)}" tabindex="0" aria-expanded="false"><td><b>${esc(s.nombre)}</b><div class="mini2">${esc(s.porque)}</div></td><td><b>${esc(nombreFam(f))}</b><div class="mini2">${esc(f.rep)} · ${f.hijos.length} ${f.hijos.length === 1 ? 'hijo' : 'hijos'}</div></td><td>${f.deuda ? usd(f.deuda) : '—'}</td><td>${usd(Math.round(f.enJuego))}</td><td class="mini2">${esc(s.plazo)}<br>${esc(s.canal)}</td></tr>`;
    }).join('') || '<tr><td colspan="5" class="mini2">No hay familias en este grupo.</td></tr>'}</table>`;
  };

  const abrir = fila => {
    const yaAbierta = fila.nextElementSibling?.classList.contains('cdet');
    document.querySelectorAll('#cobTb tr.cdet').forEach(x => x.remove());
    document.querySelectorAll('#cobTb tr.go').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-expanded', 'false'); });
    if (yaAbierta) return;
    const f = familias.find(x => x.rep === fila.dataset.rep);
    fila.classList.add('on');
    fila.setAttribute('aria-expanded', 'true');
    fila.insertAdjacentHTML('afterend', `<tr class="cdet"><td colspan="5">${detalleCobranza(f, nombreFam(f))}</td></tr>`);
    const det = fila.nextElementSibling;
    const meses = det.querySelector('[data-meses]');
    if (meses) {
      const pintar = () => {
        const p = planDePagos(f.deuda, f.pension, Number(meses.value));
        det.querySelector('[data-plan]').textContent = `${usd(p.abono)} de abono + ${usd(f.pension)} de pensión = ${usd(p.total)} al mes, durante ${p.meses} meses.`;
      };
      meses.onchange = pintar;
      pintar();
    }
    det.querySelector('[data-copiar]')?.addEventListener('click', guard(async () => {
      await navigator.clipboard.writeText(det.querySelector('[data-msg]').textContent);
      toast('Mensaje copiado');
    }));
    det.querySelector('[data-caso]')?.addEventListener('click', guard(() => casoPagos(det.querySelector('[data-caso]').dataset.caso)));
  };

  $('#cobTb').addEventListener('click', ev => { const fila = ev.target.closest('tr.go'); if (fila) abrir(fila); });
  $('#cobTb').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('tr.go')) abrir(ev.target); });
  $('#qcob').oninput = ev => { busqueda = normq(ev.target.value); dibujar(); };
  $('#cobCsv').onclick = () => descargarTexto('seguimiento_cobranza.csv', hojaDeSeguimiento(familias));
  document.querySelectorAll('[data-seg]').forEach(b => { b.onclick = guard(() => { COBRO_FILTRO.segmento = b.dataset.seg; return show('cobranza'); }); });
  dibujar();
}

if (typeof module !== 'undefined') {
  module.exports = { COBRO_SEGMENTOS, familiasDeCartera, segmentoDeFamilia, dineroEnJuego, varianteDe, planDePagos, hojaDeSeguimiento };
}
