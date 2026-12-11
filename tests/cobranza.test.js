// node --test tests/cobranza.test.js
const test = require('node:test');
const assert = require('node:assert');
const C = require('../frontend-v2/cobranza.js');
const demo = require('../frontend-v2/data/demo-bundle.json').colecturia;

const fam = extra => ({ vencidas: 0, tardios: 0, diaPago: null, color: 'VERDE', deuda: 0, pension: 100, probCronica: 0, ...extra });

test('cada familia cae en un solo segmento, por prioridad', () => {
  assert.equal(C.segmentoDeFamilia(fam({ vencidas: 3, color: 'ROJO' })), 'ACUERDO');
  assert.equal(C.segmentoDeFamilia(fam({ vencidas: 1 })), 'LLAMADA');
  assert.equal(C.segmentoDeFamilia(fam({ tardios: 2, diaPago: 22 })), 'FECHA');
  assert.equal(C.segmentoDeFamilia(fam({ color: 'NARANJA' })), 'PREVENIR');
  assert.equal(C.segmentoDeFamilia(fam({ color: 'AMARILLO' })), 'SIN_CONTACTO');
});

test('dinero en juego = deuda + probabilidad de mora × 2 pensiones', () => {
  assert.equal(C.dineroEnJuego(fam({ deuda: 50, pension: 200, probCronica: 25 })), 150);
});

test('plan de pagos reparte la deuda y la suma a la pensión', () => {
  assert.deepEqual(C.planDePagos(555, 323.75, 3), { abono: 185, total: 508.75, meses: 3 });
});

test('el grupo de guion no cambia entre ejecuciones', () => {
  assert.equal(C.varianteDe('REP-102'), C.varianteDe('REP-102'));
  assert.match(C.varianteDe('REP-001'), /^[AB]$/);
});

test('con el colegio de ejemplo: una fila por representante y deuda que cuadra', () => {
  const F = C.familiasDeCartera(demo);
  assert.equal(F.length, new Set(demo.estudiantes_morosidad_shap.map(e => e.representante_codigo)).size);
  assert.equal(F.reduce((a, f) => a + f.hijos.length, 0), demo.estudiantes_morosidad_shap.length);
  const deudaHogares = demo.hogares.reduce((a, h) => a + Number(h.monto_total_vencido_usd || 0), 0);
  assert.ok(Math.abs(F.reduce((a, f) => a + f.deuda, 0) - deudaHogares) < 0.01);
});

test('la hoja de seguimiento no deja fórmulas y no incluye a quien no se contacta', () => {
  const F = C.familiasDeCartera({ hogares: [], estudiantes_morosidad_shap: [
    { representante_codigo: '=cmd', codigo_estudiante: 'E1', semaforo_pagos_color: 'ROJO' },
    { representante_codigo: 'R2', codigo_estudiante: 'E2', semaforo_pagos_color: 'VERDE' }] });
  const csv = C.hojaDeSeguimiento(F);
  assert.ok(csv.includes('"\'=cmd"'));
  assert.ok(!csv.includes('"R2"'));
});
