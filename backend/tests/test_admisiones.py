"""Reglas de admisiones: qué sale al motor, qué vuelve a cada rol y qué se acepta de un documento leído."""
import json

import pytest
from fastapi import HTTPException

from backend.production import admisiones as adm

EVAL = '/api/v1/admissions/evaluate-applicant'
SIM = '/api/v1/admissions/simulate-support'
LOTE = '/api/v1/admissions/evaluate-batch'
ROL = {'sueldo_bruto_rol_usd': 1600, 'descuentos_rol_mensual_usd': 300}
PEDIDO = {'codigo_postulante': 'POST-1', 'curso_postulado': '1 BGU',
          'perfil_postulante_y_hogar_educativo': {'necesidad_educativa': 'TDAH'},
          'perfil_financiero_bancario_hogar': {'pension_mensual_usd': 220},
          'underwriting_rol_pagos_modelo_9': {**ROL, 'consentimiento_lopdp_rol_pagos': 1}}


@pytest.mark.parametrize('consentimiento', [{}, {'consentimiento_lopdp_rol_pagos': 0}, {'consentimiento_lopdp_rol_pagos': None}])
def test_payroll_data_never_leaves_without_consent(consentimiento):
    for body in ({'underwriting_rol_pagos_modelo_9': {**ROL, **consentimiento}}, {**ROL, **consentimiento}):
        out = adm.limpiar_pedido('colecturia', EVAL, {'codigo_postulante': 'POST-1', **body})
        assert 'sueldo' not in json.dumps(out)
    assert 'sueldo' in json.dumps(adm.limpiar_pedido('colecturia', EVAL, PEDIDO))


def test_explicit_refusal_also_drops_declared_income():
    body = {'codigo_postulante': 'POST-1', 'ingreso_hogar_mensual_usd': 900}
    assert 'ingreso_hogar' in json.dumps(adm.limpiar_pedido('colecturia', EVAL, body))
    for no in (0, False):
        out = adm.limpiar_pedido('colecturia', EVAL, {**body, 'consentimiento_lopdp_rol_pagos': no})
        assert 'ingreso_hogar' not in json.dumps(out)


def test_names_and_ids_are_never_forwarded():
    out = adm.limpiar_pedido('rectoria', EVAL, {**PEDIDO, 'nombre': 'Ana Pérez', 'cedula': '0102030405', 'correo': 'a@b.com',
                                                'perfil_postulante_y_hogar_educativo': {'nombre_completo': 'Ana Pérez'}})
    assert not any(x in json.dumps(out, ensure_ascii=False) for x in ('Ana', '0102030405', '@'))
    for codigo in ('0102030405', 'Ana Pérez', '0102030405001'):
        with pytest.raises(HTTPException) as e:
            adm.limpiar_pedido('rectoria', EVAL, {'codigo_postulante': codigo})
        assert e.value.status_code == 422


def test_each_role_sends_only_its_data():
    dece = adm.limpiar_pedido('dece', EVAL, PEDIDO)
    assert 'pension_mensual_usd' not in json.dumps(dece) and 'sueldo' not in json.dumps(dece) and 'TDAH' in json.dumps(dece)
    col = adm.limpiar_pedido('colecturia', EVAL, PEDIDO)
    assert 'TDAH' not in json.dumps(col) and 'pension_mensual_usd' in json.dumps(col) and col['codigo_postulante'] == 'POST-1'


def test_simulation_and_batch_follow_the_same_rules():
    apoyo = {'beca_porcentaje': 20, 'mejora_notas_nivelacion_pts': 1, 'descuentos_rol_mensual_usd': 100}
    sin = adm.limpiar_pedido('rectoria', SIM, {'postulante': {'codigo_postulante': 'POST-1', **ROL}, 'escenario_apoyo': apoyo})
    assert sin['escenario_apoyo'] == {'beca_porcentaje': 20, 'mejora_notas_nivelacion_pts': 1}
    assert adm.limpiar_pedido('dece', SIM, {'postulante': PEDIDO, 'escenario_apoyo': apoyo})['escenario_apoyo'] == {'mejora_notas_nivelacion_pts': 1}
    lote = adm.limpiar_pedido('rectoria', LOTE, {'postulantes': [PEDIDO, {'codigo_postulante': 'POST-2', **ROL}]})
    assert 'sueldo' in json.dumps(lote['postulantes'][0]) and 'sueldo' not in json.dumps(lote['postulantes'][1])
    for lista in ([], [PEDIDO] * 501):
        with pytest.raises(HTTPException):
            adm.limpiar_pedido('rectoria', LOTE, {'postulantes': lista})


def test_colecturia_never_receives_pedagogical_data_even_nested():
    body = {'despues': {'vista_admision_pedagogica_dece': {'x': 1}, 'vista_admision_financiera_solo_colecturia': {'y': 2}},
            'impacto_comparativo': {'pedagogico': {'delta': 1}, 'financiero_solo_colecturia': {'delta': 2}},
            'resumen_lote': {'distribucion_academico_dia_1': {}, 'distribucion_permanencia_anio_1': {}}}
    out = json.dumps(adm.recortar_respuesta('colecturia', SIM, body))
    assert not any(x in out for x in ('pedagog', 'academico', 'permanencia')) and 'financiera' in out


def test_schema_blocks_by_role(monkeypatch):
    monkeypatch.delenv('OCR_ENABLED', raising=False)
    monkeypatch.delenv('OCR_AWS_ACCESS_KEY_ID', raising=False)
    schema = {'bloques': [{'id': b} for b in adm.CAMPOS], 'ocr_documentos_soportados': [1]}
    ids = lambda role: [b['id'] for b in adm.recortar_respuesta(role, '/api/v1/admissions/calculator-schema', schema)['bloques']]
    assert ids('dece') == ids('admisiones') == [adm.BLOQUE_PERFIL, adm.BLOQUE_NOTAS]
    assert ids('colecturia') == [adm.BLOQUE_PAGO, adm.BLOQUE_MATRICULA, adm.BLOQUE_ROL]
    assert len(ids('rectoria')) == 5


class FakeNova:
    def __init__(self, texto): self.texto, self.llamada = texto, None
    def converse(self, **kw):
        self.llamada = kw
        return {'output': {'message': {'content': [{'text': self.texto}]}}}


def test_document_reading_keeps_only_expected_valid_indicators():
    nova = FakeNova('```json\n{"campos":{"sueldo_bruto_rol_usd":1450.5,"descuentos_rol_mensual_usd":-3,'
                    '"sector_economico_ciiu":"salud","tipo_contrato_laboral":"inventado","nombre":"Ana","cedula":"0102030405",'
                    '"recibe_decimos_13_14":true},"confianza":0.6}\n```')
    out = adm.leer_documento('rol', b'%PDF-1.4 x', client=nova)
    assert out == {'campos': {'sueldo_bruto_rol_usd': 1450.5, 'sector_economico_ciiu': 'salud', 'recibe_decimos_13_14': 1},
                   'confianza': 0.6, 'origen_datos_ocr_ia': 'ocr_rol_pagos'}
    assert 'document' in nova.llamada['messages'][0]['content'][0]
    for tipo, contenido in (('rol', b'MZ ejecutable'), ('otro', b'%PDF-1.4')):
        with pytest.raises(HTTPException) as e:
            adm.leer_documento(tipo, contenido, client=nova)
        assert e.value.status_code == 422
    with pytest.raises(HTTPException) as e:
        adm.leer_documento('rol', b'\xff\xd8\xff', client=FakeNova('no hay json'))
    assert e.value.status_code == 502
