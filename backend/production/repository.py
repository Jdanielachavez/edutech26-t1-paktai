from contextlib import contextmanager
from contextvars import ContextVar
from uuid import uuid4
from psycopg import errors as pg_errors
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

# Datos personales que salen de las tablas analíticas y solo viven en la bóveda con fecha de vencimiento.
PII_COLUMNS = {'estudiantes': ('nombre_ficticio',), 'docentes': ('nombre_ficticio',)}
REDACTED = 'REDACTED_LOPDP'


def _without(row, keys):
    return {k: v for k, v in row.items() if k not in keys}


# Colegio de la petición en curso: lo fija la sesión de la persona. Sin valor, se usa el colegio del servidor.
_COLEGIO = ContextVar('paktai_colegio', default=None)


class Repository:
    @property
    def inst(self):
        return _COLEGIO.get() or self.settings.institution

    def use_institution(self, colegio):
        _COLEGIO.set(colegio or None)

    def __init__(self, settings):
        self.settings = settings
        if settings.database_url:
            self.pool = ConnectionPool(settings.database_url, min_size=1, max_size=8, open=False,
                                       kwargs={'row_factory': dict_row, 'connect_timeout': 8, 'prepare_threshold': None})
        else:
            self.pool = None

    def open(self):
        if self.pool: self.pool.open(wait=True, timeout=15)
    def close(self):
        if self.pool: self.pool.close()

    @contextmanager
    def transaction(self, colegio=None):
        with self.pool.connection() as c, c.transaction():
            c.execute('SET LOCAL ROLE paktai_service')
            c.execute("SELECT set_config('paktai.institution_id',%s,true)", (colegio or self.inst,))
            c.execute("SET LOCAL statement_timeout='15s'")
            yield c

    def health(self):
        # El TLS se consulta ANTES de cambiar de rol: tras SET ROLE paktai_service, pg_stat_ssl oculta la fila
        # de la propia sesión (pertenece al login) y el estado salía siempre como "sin cifrado" (503 permanente).
        with self.pool.connection() as c:
            ssl = c.execute('SELECT ssl,version FROM pg_stat_ssl WHERE pid=pg_backend_pid()').fetchone()
            # Los poolers (Supabase) ocultan esa fila: se le pregunta a la propia conexión (libpq) si usa TLS.
            in_use = bool(ssl and ssl['ssl']) or bool(c.pgconn.ssl_in_use)
            version = (ssl['version'] if ssl and ssl['ssl'] else None) or ('TLS (pooler)' if in_use else None)
        with self.transaction() as c:
            c.execute('SELECT count(*) FROM paktai_edu.gold_estudiantes').fetchone()
        return {'ssl': in_use, 'tls_version': version}

    def audit(self, c, event, details):
        # El colegio es el de la transacción en curso (puede no ser el de la petición, p. ej. al crear una cuenta en otro colegio).
        c.execute("INSERT INTO paktai_edu.audit_events(institution_id,event,details) VALUES(current_setting('paktai.institution_id',true),%s,%s)",
                  (event, Jsonb(details)))

    def enqueue(self, c, key, kind, payload):
        return c.execute('''INSERT INTO paktai_edu.outbox(id,institution_id,event_key,kind,payload)
            VALUES(%s,%s,%s,%s,%s) ON CONFLICT(institution_id,event_key) DO NOTHING RETURNING id''',
                         (uuid4(), self.inst, key, kind, Jsonb(payload))).fetchone()

    # ================= Carga del colegio =================
    def save_pipeline(self, run_id, hashes, tables, silver, gold, model, data_mode='synthetic_official', abrir_casos=True):
        tenant = self.inst
        days = self.settings.pii_retention_days
        # LOPDP: los nombres van a la bóveda; Bronze, Silver y Gold quedan seudonimizados (código EST-xxx).
        vault = [(tenant, r['codigo'], r.get('representante_codigo') or '', r.get('nombre_ficticio'), days)
                 for r in tables['estudiantes']]
        bronze = [(tenant, run_id, t, i, Jsonb(_without(row, PII_COLUMNS.get(t, ()))))
                  for t, rows in tables.items() for i, row in enumerate(rows, 1)]
        silver_rows = [_without(r, ('name',)) for r in silver['students']]
        gold_rows = [_without(r, ('name',)) for r in gold['students']]
        with self.transaction() as c:
            # Serialize a tenant's batch loads so an older batch cannot partially overwrite a newer one.
            c.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))', (tenant,))
            inserted = c.execute('''INSERT INTO paktai_edu.pipeline_runs(institution_id,run_id,data_mode,model,source_hashes,summary)
                VALUES(%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING RETURNING run_id''',
                                 (tenant, run_id, data_mode, Jsonb(model), Jsonb(hashes), Jsonb(gold['summary']))).fetchone()
            if not inserted:
                return {'run_id': run_id, 'replayed': True, 'students': len(gold_rows)}
            with c.cursor() as cur:
                cur.executemany('''INSERT INTO paktai_edu.student_pii_vault(institution_id,student_pseudonym_id,
                    representative_pseudonym_id,full_name,retention_policy_days,pii_retention_expires_at)
                    VALUES(%s,%s,%s,%s,%s,now()+make_interval(days=>%s))
                    ON CONFLICT(institution_id,student_pseudonym_id) DO UPDATE SET full_name=excluded.full_name,
                    representative_pseudonym_id=excluded.representative_pseudonym_id,
                    pii_retention_expires_at=CASE WHEN student_pii_vault.pii_purged_at IS NULL
                        THEN student_pii_vault.pii_retention_expires_at ELSE excluded.pii_retention_expires_at END,
                    pii_purged_at=NULL''', [(*v, v[-1]) for v in vault])
                cur.executemany('INSERT INTO paktai_edu.bronze_rows VALUES(%s,%s,%s,%s,%s)', bronze)
                cur.executemany('INSERT INTO paktai_edu.silver_estudiantes VALUES(%s,%s,%s,%s)',
                                [(tenant, run_id, r['id'], Jsonb(r)) for r in silver_rows])
                cur.executemany('''INSERT INTO paktai_edu.gold_estudiantes
                    (institution_id,id_estudiante,run_id,nivel_riesgo,grado_curso,paralelo,probabilidad,saldo_mora,payload)
                    VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT(institution_id,id_estudiante) DO UPDATE SET
                    run_id=excluded.run_id,nivel_riesgo=excluded.nivel_riesgo,grado_curso=excluded.grado_curso,
                    paralelo=excluded.paralelo,probabilidad=excluded.probabilidad,saldo_mora=excluded.saldo_mora,
                    payload=excluded.payload,activo=true,updated_at=now()''',
                                [(tenant, r['id'], run_id, r['riskLabel'], r['course'], r['parallel'], r['risk'] / 100, r['debt'], Jsonb(r))
                                 for r in gold_rows])
            # Quien ya no viene en esta carga se retiró: queda inactivo (fuera de las listas) sin borrar su historial.
            bajas = c.execute('''UPDATE paktai_edu.gold_estudiantes SET activo=false,updated_at=now()
                WHERE institution_id=%s AND run_id<>%s AND activo''', (tenant, run_id)).rowcount
            # Cada estudiante en alerta queda «Identificado» la primera vez que aparece (la fecha no cambia en cargas siguientes).
            c.execute('''INSERT INTO paktai_edu.seguimiento_etapas(institution_id,id_estudiante)
                SELECT institution_id,id_estudiante FROM paktai_edu.gold_estudiantes WHERE institution_id=%s AND run_id=%s AND nivel_riesgo<>'Bajo'
                ON CONFLICT DO NOTHING''', (tenant, run_id))
            critical = []
            # Con motor, los casos se abren con su semáforo (apply_engine_triage); el modelo propio solo decide sin motor.
            for r in (gold_rows if abrir_casos else []):
                c.execute('''UPDATE paktai_edu.intervenciones_dece SET probabilidad=%s,updated_at=now()
                   WHERE institution_id=%s AND id_estudiante=%s AND estado_caso IN ('ABIERTA','EN_SEGUIMIENTO')''',
                          (r['risk'] / 100, tenant, r['id']))
                if r['riskLabel'] == 'Crítico':
                    case, new = self._case(c, r)
                    if new: critical.append(self.case_payload(r, case['id']))
            if critical:
                self.enqueue(c, 'batch:' + run_id, 'N8N', {'run_id': run_id, 'estudiantes': critical})
            self.audit(c, 'pipeline_committed', {'run_id': run_id, 'counts': gold['summary']['riskCounts'], 'students': len(gold_rows)})
        return {'run_id': run_id, 'replayed': False, 'students': len(gold_rows), 'critical_queued': len(critical), 'bajas': bajas}

    # Semáforo del motor → nivel que usan casos, seguimiento y avisos.
    NIVEL_MOTOR = {'ROJO': 'Crítico', 'NARANJA': 'Moderado', 'AMARILLO': 'Moderado', 'VERDE': 'Bajo'}

    @staticmethod
    def engine_pct(e):
        """Probabilidad de permanencia del motor: la operativa si la envía, si no la de validación (OOF)."""
        for k in ('prob_operativa_permanencia_pct', 'prob_oof_permanencia_auditoria_pct', 'prob_oof_ausentismo_pct'):
            try:
                v = float(e.get(k))
            except (TypeError, ValueError):
                continue
            if v == v: return v   # descarta NaN
        return None

    def apply_engine_triage(self, run_id, triage):
        """El motor manda: su semáforo y probabilidad reemplazan los del modelo propio en Gold, abren los casos
        urgentes (ROJO) y quedan como cifras de la carga."""
        rows = [e for e in (triage or []) if e.get('codigo_estudiante')]
        if not rows: return None
        tenant = self.inst; counts = {'Crítico': 0, 'Moderado': 0, 'Bajo': 0}; probs = []; critical = []
        with self.transaction() as c:
            gold = {r['id_estudiante']: r['payload'] for r in c.execute(
                'SELECT id_estudiante,payload FROM paktai_edu.gold_estudiantes WHERE institution_id=%s AND activo', (tenant,)).fetchall()}
            for e in rows:
                sid = e['codigo_estudiante']
                if sid not in gold: continue
                color = str(e.get('semaforo_docente_color') or 'VERDE').upper(); nivel = self.NIVEL_MOTOR.get(color, 'Bajo')
                pct = self.engine_pct(e); counts[nivel] += 1
                if pct is not None: probs.append(pct)
                extra = {'fuente': 'motor', 'semaforo': color, 'riskLabel': nivel, 'foco': e.get('foco_pedagogico'),
                         **({'risk': round(pct, 1)} if pct is not None else {})}
                c.execute("UPDATE paktai_edu.gold_estudiantes SET nivel_riesgo=%s, probabilidad=coalesce(%s,probabilidad),"
                          " payload=payload||%s, updated_at=now() WHERE institution_id=%s AND id_estudiante=%s",
                          (nivel, None if pct is None else pct / 100, Jsonb(extra), tenant, sid))
                if pct is not None:
                    c.execute("UPDATE paktai_edu.intervenciones_dece SET probabilidad=%s,updated_at=now() WHERE institution_id=%s"
                              " AND id_estudiante=%s AND estado_caso IN ('ABIERTA','EN_SEGUIMIENTO')", (pct / 100, tenant, sid))
                if nivel != 'Bajo':
                    c.execute('INSERT INTO paktai_edu.seguimiento_etapas(institution_id,id_estudiante) VALUES(%s,%s) ON CONFLICT DO NOTHING',
                              (tenant, sid))
                if color == 'ROJO':
                    student = {**gold[sid], **extra, 'id': sid}
                    student.setdefault('risk', 0); student.setdefault('value_risk_usd', 0)
                    case, new = self._case(c, student)
                    if new: critical.append(self.case_payload(student, case['id']))
            if critical:
                self.enqueue(c, 'motor:' + run_id, 'N8N', {'run_id': run_id, 'fuente': 'motor', 'estudiantes': critical})
            resumen = {'fuente': 'motor', 'students': sum(counts.values()), 'critical': counts['Crítico'],
                       'moderate': counts['Moderado'], 'low': counts['Bajo'],
                       'averageRisk': round(sum(probs) / len(probs), 1) if probs else None}
            try:
                with c.transaction():   # requiere sql/13; sin ese permiso las cifras quedan en el resultado del trabajo
                    c.execute('UPDATE paktai_edu.pipeline_runs SET summary=summary||%s WHERE institution_id=%s AND run_id=%s',
                              (Jsonb(resumen), tenant, run_id))
            except pg_errors.InsufficientPrivilege:
                pass
            self.audit(c, 'motor_triage_aplicado', {'run_id': run_id, 'counts': counts, 'casos_nuevos': len(critical)})
        return {**resumen, 'critical_queued': len(critical)}

    NAME_SQL = "coalesce(v.full_name,'" + REDACTED + "')"

    def students(self, course=None, parallel=None):
        with self.transaction() as c:
            rows = [r['payload'] for r in c.execute(f'''SELECT g.payload||jsonb_build_object('name',{self.NAME_SQL}) AS payload
                FROM paktai_edu.gold_estudiantes g LEFT JOIN paktai_edu.student_pii_vault v
                  ON v.institution_id=g.institution_id AND v.student_pseudonym_id=g.id_estudiante
                WHERE g.institution_id=%s AND g.activo
                AND (%s::text IS NULL OR g.paralelo=%s) ORDER BY g.probabilidad DESC''',
                                                    (self.inst, parallel, parallel)).fetchall()]
        if course is not None:
            from .privacy import norm_course
            target = norm_course(course)
            rows = [r for r in rows if norm_course(r.get('course')) == target]
        return rows

    def student(self, student_id):
        """Expediente seudonimizado (sin nombre): es lo que viaja a n8n y al motor."""
        with self.transaction() as c:
            row = c.execute('SELECT payload FROM paktai_edu.gold_estudiantes WHERE institution_id=%s AND id_estudiante=%s',
                            (self.inst, student_id)).fetchone()
            return row['payload'] if row else None

    def latest_model(self):
        """Modelo (coeficientes, intercepto y umbrales) de la última carga procesada del colegio."""
        with self.transaction() as c:
            row = c.execute('SELECT model FROM paktai_edu.pipeline_runs WHERE institution_id=%s ORDER BY created_at DESC LIMIT 1',
                            (self.inst,)).fetchone()
            return row['model'] if row else None

    def latest_run(self):
        with self.transaction() as c:
            return c.execute('''SELECT run_id,created_at,data_mode,summary,source_hashes FROM paktai_edu.pipeline_runs
                WHERE institution_id=%s ORDER BY created_at DESC LIMIT 1''', (self.inst,)).fetchone()

    def runs_history(self, limit=52):
        """Cada carga procesada, de la más nueva a la más vieja, con sus cifras y cuántas filas trajo cada archivo."""
        with self.transaction() as c:
            runs = c.execute('''SELECT run_id, created_at, summary->'students' AS estudiantes, summary->'critical' AS criticos,
                summary->'moderate' AS moderados, summary->'low' AS bajos, summary->'averageRisk' AS riesgo_promedio
                FROM paktai_edu.pipeline_runs WHERE institution_id=%s ORDER BY created_at DESC LIMIT %s''',
                             (self.inst, limit)).fetchall()
            filas = c.execute('''SELECT run_id, source_table, count(*) AS n FROM paktai_edu.bronze_rows
                WHERE institution_id=%s GROUP BY run_id, source_table''', (self.inst,)).fetchall()
        por_run = {}
        for f in filas: por_run.setdefault(f['run_id'], {})[f['source_table']] = f['n']
        return [{**r, 'filas': por_run.get(r['run_id'], {})} for r in runs]

    def run_table(self, run_id, table, limit=50, offset=0, q=''):
        """Filas originales (ya seudonimizadas) de un archivo de una carga, con búsqueda de texto."""
        patron = f'%{q}%' if q else None
        with self.transaction() as c:
            total = c.execute('''SELECT count(*) AS n FROM paktai_edu.bronze_rows WHERE institution_id=%s AND run_id=%s AND source_table=%s
                AND (%s::text IS NULL OR payload::text ILIKE %s)''', (self.inst, run_id, table, patron, patron)).fetchone()['n']
            rows = c.execute('''SELECT payload FROM paktai_edu.bronze_rows WHERE institution_id=%s AND run_id=%s AND source_table=%s
                AND (%s::text IS NULL OR payload::text ILIKE %s) ORDER BY row_number LIMIT %s OFFSET %s''',
                             (self.inst, run_id, table, patron, patron, limit, offset)).fetchall()
        return {'total': total, 'filas': [r['payload'] for r in rows]}

    def delete_run(self, run_id, *, by=None):
        """Borra una carga del historial (archivos, datos limpios y resumen).
        Si es la carga que alimenta las pantallas, borra también sus resultados y el seguimiento de esos
        estudiantes, para que el portal quede vacío hasta la próxima carga.
        Devuelve True, False si no existe, o None si la base aún no da permiso de borrar (falta sql/09_eliminar_cargas.sql)."""
        tenant = self.inst
        try:
            with self.transaction() as c:
                if not c.execute('SELECT 1 FROM paktai_edu.pipeline_runs WHERE institution_id=%s AND run_id=%s',
                                 (tenant, run_id)).fetchone():
                    return False
                ids = [r['id_estudiante'] for r in c.execute(
                    'SELECT id_estudiante FROM paktai_edu.gold_estudiantes WHERE institution_id=%s AND run_id=%s', (tenant, run_id)).fetchall()]
                if ids:
                    for tabla, col in (('intervenciones_dece', 'id_estudiante'), ('seguimiento', 'id_estudiante'),
                                       ('seguimiento_etapas', 'id_estudiante'), ('intervention_outcomes', 'codigo_estudiante')):
                        c.execute(f'DELETE FROM paktai_edu.{tabla} WHERE institution_id=%s AND {col}=ANY(%s)', (tenant, ids))
                    # Solo los envíos pendientes de esta carga o de sus estudiantes: contactos, exámenes y otros quedan intactos.
                    c.execute(
                        "DELETE FROM paktai_edu.outbox o WHERE o.institution_id=%s AND o.state<>'SENT' "
                        "AND o.kind IN ('N8N','EMAIL','WHATSAPP','AVISO_DOCENTE','ENGINE_OUTCOME') AND ("
                        " o.event_key='batch:'||%s"
                        " OR o.payload->>'codigo_estudiante'=ANY(%s) OR o.payload->>'id_estudiante'=ANY(%s)"
                        " OR EXISTS(SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(o.payload->'estudiantes')='array'"
                        "   THEN o.payload->'estudiantes' ELSE '[]'::jsonb END) e WHERE e->>'id'=ANY(%s)))",
                        (tenant, run_id, ids, ids, ids),
                    )
                    c.execute('DELETE FROM paktai_edu.gold_estudiantes WHERE institution_id=%s AND run_id=%s', (tenant, run_id))
                c.execute('DELETE FROM paktai_edu.bronze_rows WHERE institution_id=%s AND run_id=%s', (tenant, run_id))
                c.execute('DELETE FROM paktai_edu.silver_estudiantes WHERE institution_id=%s AND run_id=%s', (tenant, run_id))
                # Sin su trabajo de ingesta, volver a subir los mismos archivos crea una carga nueva en vez de repetir la borrada.
                c.execute("DELETE FROM paktai_edu.ingestion_jobs WHERE institution_id=%s AND result->>'run_id'=%s", (tenant, run_id))
                c.execute('DELETE FROM paktai_edu.pipeline_runs WHERE institution_id=%s AND run_id=%s', (tenant, run_id))
                self.audit(c, 'run_deleted', {'run_id': run_id, 'por': by, 'estudiantes_vaciados': len(ids)})
                return True
        except pg_errors.InsufficientPrivilege:
            return None

    def recent_jobs(self, limit=8):
        with self.transaction() as c:
            return c.execute('''SELECT job_id,source,status,attempts,duration_ms,error_message,result,created_at,updated_at
                FROM paktai_edu.ingestion_jobs ORDER BY created_at DESC LIMIT %s''', (limit,)).fetchall()

    def recent_audit(self, limit=25):
        with self.transaction() as c:
            return c.execute('SELECT created_at,event,details FROM paktai_edu.audit_events ORDER BY id DESC LIMIT %s', (limit,)).fetchall()

    def student_ids(self):
        with self.transaction() as c:
            return {r['id_estudiante'] for r in c.execute('SELECT id_estudiante FROM paktai_edu.gold_estudiantes WHERE institution_id=%s',
                                                          (self.inst,)).fetchall()}

    # ================= Casos e intervenciones =================
    def _case(self, c, student, canal=None):
        canal = canal or ('FINANCIERO' if student.get('driver_principal') == 'FINANCIERO' else 'PEDAGOGICO')
        candidate = uuid4()
        case = c.execute('''INSERT INTO paktai_edu.intervenciones_dece
            (id,institution_id,id_estudiante,probabilidad,value_risk_usd,canal) VALUES(%s,%s,%s,%s,%s,%s)
            ON CONFLICT(institution_id,id_estudiante,canal) WHERE estado_caso IN ('ABIERTA','EN_SEGUIMIENTO')
            DO UPDATE SET probabilidad=excluded.probabilidad,updated_at=now() RETURNING *''',
                         (candidate, self.inst, student['id'], (student.get('risk') or 0) / 100, student.get('value_risk_usd') or 0, canal)).fetchone()
        return case, case['id'] == candidate

    @staticmethod
    def case_payload(student, case_id):
        allowed = ('id', 'driver_principal', 'risk', 'causas_pct', 'materia_critica', 'overdueMonths', 'tiene_nee')
        return {**{k: student.get(k) for k in allowed}, 'intervention_id': str(case_id)}

    def intervene(self, student_id, canal='PEDAGOGICO'):
        """Abre (o devuelve) el caso del canal pedido: PEDAGOGICO (DECE) o FINANCIERO (Colecturía)."""
        student = self.student(student_id)
        if not student: return None
        if canal == 'FINANCIERO': student = {**student, 'driver_principal': 'FINANCIERO'}
        elif student.get('driver_principal') == 'FINANCIERO': student = {**student, 'driver_principal': 'ACADEMICO'}
        with self.transaction() as c:
            case, new = self._case(c, student, canal)
            if new:
                self.enqueue(c, 'case:' + str(case['id']), 'N8N', {'estudiantes': [self.case_payload(student, case['id'])]})
                self._plantilla(c, case['id'], student)
            self.audit(c, 'intervention_requested', {'case_id': str(case['id']), 'created': new})
            return {'id': str(case['id']), 'created': new, 'state': case['estado_caso']}

    PLANTILLAS = {
        'FINANCIERO': ('Colecturía', 'Queremos conversar con usted sobre los pagos pendientes para encontrar juntos una opción que le acomode y que {n} pueda seguir en el colegio sin preocupaciones.',
                       'Contactar a la familia para ofrecer un plan de pagos.',
                       ['Revisar el estado de cuenta de la familia.', 'Llamar a la familia y proponer un plan de pagos.', 'Dar seguimiento al plan en dos semanas.']),
        'ACADEMICO': ('Docente Tutor', 'Queremos acompañar a {n} en sus estudios. Nos gustaría reunirnos con usted para contarle cómo va y acordar juntos cómo apoyarle en las materias donde más lo necesita.',
                      'Organizar refuerzo en las materias con menor nota.',
                      ['Identificar las materias con menor nota.', 'Reunirse con la familia y acordar un plan de refuerzo.', 'Revisar el avance cada semana.']),
        'SOCIOEMOCIONAL_CONDUCTUAL': ('DECE', 'Queremos acompañar a {n} y saber cómo se siente. Nos gustaría conversar con usted para conocer su punto de vista y acordar juntos cómo apoyarle.',
                                      'Programar una conversación con el estudiante y su familia.',
                                      ['Conversar con el estudiante en un espacio tranquilo.', 'Reunirse con la familia para acordar apoyos.', 'Dar seguimiento cada semana durante el mes.']),
    }

    def _plantilla(self, c, case_id, student):
        """Borrador inmediato con texto base, para que el caso nunca quede esperando a la IA.
        Si la IA responde después, su versión lo reemplaza (complete_draft acepta `origen: plantilla`)."""
        resp, msg, accion, pasos = self.PLANTILLAS.get(student.get('driver_principal'), self.PLANTILLAS['ACADEMICO'])
        borrador = {'mensaje_representante': 'Estimada familia: ' + msg.format(n='su representado/a'),
                    'accion_interna_colegio': accion, 'responsable_asignado': resp, 'plan_3_pasos': pasos,
                    'human_review_required': True, 'origen': 'plantilla'}
        c.execute("UPDATE paktai_edu.intervenciones_dece SET agent=%s WHERE id=%s AND agent IS NULL", (Jsonb(borrador), case_id))

    def ensure_draft(self, case):
        """Casos anteriores sin borrador: se les pone el texto base al abrirlos."""
        if case['agent'] or case['estado_caso'] not in ('ABIERTA', 'EN_SEGUIMIENTO'): return case
        student = self.student(case['id_estudiante'])
        if not student: return case
        if case.get('canal') == 'FINANCIERO': student = {**student, 'driver_principal': 'FINANCIERO'}
        elif student.get('driver_principal') == 'FINANCIERO': student = {**student, 'driver_principal': 'ACADEMICO'}
        with self.transaction() as c: self._plantilla(c, case['id'], student)
        return self.case(case['id'])

    def complete_draft(self, case_id, agent, lease_token):
        with self.transaction() as c:
            # El borrador solo se acepta mientras la reserva siga vigente.
            case = c.execute('''UPDATE paktai_edu.intervenciones_dece SET agent=%s,updated_at=now()
                WHERE id=%s AND institution_id=%s AND draft_lease=%s AND draft_lease_until>now()
                AND (agent IS NULL OR agent->>'origen'='plantilla') AND estado_caso IN ('ABIERTA','EN_SEGUIMIENTO') RETURNING id''',
                             (Jsonb(agent), case_id, self.inst, lease_token)).fetchone()
            return bool(case)

    def case(self, case_id):
        with self.transaction() as c:
            return c.execute('''SELECT i.*,EXISTS(SELECT 1 FROM paktai_edu.outbox o WHERE o.institution_id=i.institution_id
                            AND o.event_key='delivery:'||i.id::text) AS entrega_en_cola
                            FROM paktai_edu.intervenciones_dece i WHERE i.id=%s AND i.institution_id=%s''',
                             (case_id, self.inst)).fetchone()

    def list_cases(self):
        """Casos del colegio, del más reciente al más antiguo (para el tablero de intervenciones)."""
        with self.transaction() as c:
            return c.execute(f'''SELECT i.id,i.id_estudiante,{self.NAME_SQL} AS nombre,g.grado_curso AS curso,g.paralelo,
                g.nivel_riesgo,g.payload->>'driver_principal' AS driver,i.canal,i.estado_caso,i.delivery_state,(i.agent IS NOT NULL) AS tiene_borrador,
                i.probabilidad,i.created_at,i.updated_at,
                EXISTS(SELECT 1 FROM paktai_edu.outbox o WHERE o.institution_id=i.institution_id AND o.event_key='delivery:'||i.id::text) AS entrega_en_cola
                FROM paktai_edu.intervenciones_dece i
                JOIN paktai_edu.gold_estudiantes g ON g.institution_id=i.institution_id AND g.id_estudiante=i.id_estudiante
                LEFT JOIN paktai_edu.student_pii_vault v ON v.institution_id=i.institution_id AND v.student_pseudonym_id=i.id_estudiante
                WHERE i.institution_id=%s ORDER BY i.updated_at DESC LIMIT 500''', (self.inst,)).fetchall()

    def asistencia(self, student_id):
        """Asistencia día por día del estudiante, tal como se cargó en el último archivo de asistencia del colegio."""
        with self.transaction() as c:
            run = c.execute('SELECT run_id FROM paktai_edu.pipeline_runs WHERE institution_id=%s ORDER BY created_at DESC LIMIT 1', (self.inst,)).fetchone()
            if not run: return []
            return c.execute("""SELECT payload->>'fecha' AS fecha, payload->>'estado' AS estado, payload->>'motivo' AS motivo FROM paktai_edu.bronze_rows
                WHERE institution_id=%s AND run_id=%s AND source_table='asistencia' AND payload->>'codigo_estudiante'=%s ORDER BY 1""",
                             (self.inst, run['run_id'], student_id)).fetchall()

    def asistencia_paralelo(self, course, parallel):
        """Asistencia del paralelo, día por día, en una sola consulta (antes eran 20 a 40 peticiones, una por estudiante)."""
        with self.transaction() as c:
            run = c.execute('SELECT run_id FROM paktai_edu.pipeline_runs WHERE institution_id=%s ORDER BY created_at DESC LIMIT 1', (self.inst,)).fetchone()
            if not run: return {'por_dia': {}, 'dias_estudiante': 0}
            rows = c.execute("""SELECT b.payload->>'fecha' AS fecha, b.payload->>'estado' AS estado, count(*) AS n
                FROM paktai_edu.bronze_rows b JOIN paktai_edu.gold_estudiantes g
                  ON g.institution_id=b.institution_id AND g.id_estudiante=b.payload->>'codigo_estudiante'
                WHERE b.institution_id=%s AND b.run_id=%s AND b.source_table='asistencia' AND g.activo
                  AND lower(replace(g.grado_curso,' ',''))=lower(replace(%s,' ','')) AND g.paralelo=%s
                GROUP BY 1,2""", (self.inst, run['run_id'], course, parallel)).fetchall()
        clave = {'presente': 'P', 'falta_injustificada': 'I', 'falta_justificada': 'J', 'atraso': 'A'}
        por_dia = {}
        for r in rows:
            d = por_dia.setdefault(r['fecha'], {'P': 0, 'I': 0, 'J': 0, 'A': 0, 'tot': 0})
            d['tot'] += r['n']
            if r['estado'] in clave: d[clave[r['estado']]] += r['n']
        return {'por_dia': dict(sorted(por_dia.items())), 'dias_estudiante': len(por_dia)}

    # ================= Tracking por etapas =================
    ETAPAS = ('IDENTIFICADO', 'DOCENTE_AVISADO', 'REUNION_FAMILIA', 'CERRADO')

    def etapas(self):
        with self.transaction() as c:
            fecha = c.execute('SELECT created_at FROM paktai_edu.pipeline_runs WHERE institution_id=%s ORDER BY created_at DESC LIMIT 1', (self.inst,)).fetchone()
            rows = c.execute('SELECT * FROM paktai_edu.seguimiento_etapas WHERE institution_id=%s', (self.inst,)).fetchall()
            # Tutor de cada paralelo: es el responsable por defecto de sus estudiantes en el seguimiento.
            tutores = c.execute("SELECT display_name AS nombre, CASE WHEN username LIKE '%%@%%' THEN username END AS correo, course AS curso,"
                                " parallel AS paralelo FROM paktai_edu.app_users WHERE institution_id=%s AND role='tutor' AND active"
                                " AND course IS NOT NULL AND parallel IS NOT NULL ORDER BY created_at", (self.inst,)).fetchall()
        return {'fecha_carga': fecha['created_at'] if fecha else None, 'etapas': rows, 'tutores': tutores}

    def set_etapa(self, student_id, etapa, docente_nombre, docente_correo, user, back_ok, informe=None):
        """Mueve al estudiante de etapa. Hacia atrás solo si se permite (administración, DECE, Rectoría). Al avisar al docente se encola el correo."""
        new = self.ETAPAS.index(etapa)
        with self.transaction() as c:
            inst = self.inst
            c.execute('INSERT INTO paktai_edu.seguimiento_etapas(institution_id,id_estudiante) VALUES(%s,%s) ON CONFLICT DO NOTHING', (inst, student_id))
            cur = c.execute('SELECT * FROM paktai_edu.seguimiento_etapas WHERE institution_id=%s AND id_estudiante=%s FOR UPDATE', (inst, student_id)).fetchone()
            old = self.ETAPAS.index(cur['etapa'])
            if new < old and not back_ok: return None, 'Solo Administración, DECE o Rectoría pueden devolver una etapa'
            if new == old and etapa != 'DOCENTE_AVISADO': return cur, None
            if etapa == 'DOCENTE_AVISADO' and not (docente_nombre and docente_correo): return None, 'Para avisar al docente escribe su nombre y su correo'
            stamps = {'DOCENTE_AVISADO': 'docente_avisado_at', 'REUNION_FAMILIA': 'reunion_familia_at', 'CERRADO': 'cerrado_at'}
            sets, vals = ['etapa=%s', 'updated_at=now()', 'actualizado_por=%s'], [etapa, user]
            if new > 0: sets.append(stamps[etapa] + '=now()')
            for later in self.ETAPAS[new + 1:]:   # al devolver una etapa se borran las fechas posteriores
                if later in stamps: sets.append(stamps[later] + '=NULL')
            if etapa == 'DOCENTE_AVISADO': sets += ['docente_nombre=%s', 'docente_correo=%s']; vals += [docente_nombre, docente_correo]
            row = c.execute('UPDATE paktai_edu.seguimiento_etapas SET ' + ','.join(sets) + ' WHERE institution_id=%s AND id_estudiante=%s RETURNING *', (*vals, inst, student_id)).fetchone()
            if etapa == 'DOCENTE_AVISADO':
                st = c.execute('SELECT grado_curso,paralelo,probabilidad,payload FROM paktai_edu.gold_estudiantes WHERE institution_id=%s AND id_estudiante=%s', (inst, student_id)).fetchone() or {}
                pay = st.get('payload') or {}
                driver = pay.get('driver_principal') or ''
                self.enqueue(c, f"docente:{student_id}:{row['docente_avisado_at'].timestamp():.0f}", 'AVISO_DOCENTE',
                             {'id_estudiante': student_id, 'curso': st.get('grado_curso'), 'paralelo': st.get('paralelo'), 'prioridad': round(float(st['probabilidad']) * 100) if st.get('probabilidad') is not None else round(pay.get('risk') or 0),
                              'semaforo': pay.get('semaforo'), 'fuente': pay.get('fuente') or 'respaldo',
                              'foco': 'Seguimiento académico' if 'finan' in driver.lower() or not driver else driver, 'materia': pay.get('materia_critica'),
                              'docente_nombre': docente_nombre, 'recipient': docente_correo, 'enviado_por': user, 'environment': self.settings.environment,
                              **({'informe': informe} if informe else {})})
            self.audit(c, 'etapa_seguimiento', {'estudiante': student_id, 'etapa': etapa, 'por': user})
            return row, None

    # ================= Seguimiento en el tiempo =================
    def add_followup(self, student_id, tipo, nota, user, role):
        with self.transaction() as c:
            row = c.execute('''INSERT INTO paktai_edu.seguimiento(institution_id,id_estudiante,tipo,nota,autor_usuario,autor_rol,retention_expires_at)
                VALUES(%s,%s,%s,%s,%s,%s,now()+make_interval(days=>%s)) RETURNING id,tipo,nota,autor_usuario,autor_rol,created_at''',
                            (self.inst, student_id, tipo, nota, user, role, self.settings.pii_retention_days)).fetchone()
            self.audit(c, 'followup_added', {'estudiante': student_id, 'tipo': tipo, 'por': user, 'rol': role})
            return row

    def timeline(self, student_id):
        """Línea de tiempo del estudiante: notas de acompañamiento, apertura y estado del caso e intervenciones registradas."""
        with self.transaction() as c:
            inst = self.inst
            events = [{'cuando': r['created_at'], 'tipo': r['tipo'], 'texto': r['nota'], 'autor': r['autor_usuario'], 'rol': r['autor_rol'], 'origen': 'nota'}
                      for r in c.execute('SELECT tipo,nota,autor_usuario,autor_rol,created_at FROM paktai_edu.seguimiento WHERE institution_id=%s AND id_estudiante=%s',
                                         (inst, student_id)).fetchall()]
            et = c.execute('SELECT * FROM paktai_edu.seguimiento_etapas WHERE institution_id=%s AND id_estudiante=%s', (inst, student_id)).fetchone()
            if et:
                events.append({'cuando': et['identificado_at'], 'tipo': 'ETAPA', 'texto': 'Etapa: identificado como estudiante a acompañar.', 'origen': 'sistema'})
                if et['docente_avisado_at']: events.append({'cuando': et['docente_avisado_at'], 'tipo': 'ETAPA', 'texto': f"Etapa: se avisó por correo a {et['docente_nombre'] or 'el docente'}.", 'origen': 'sistema'})
                if et['reunion_familia_at']: events.append({'cuando': et['reunion_familia_at'], 'tipo': 'ETAPA', 'texto': 'Etapa: el docente se reunió con la familia.', 'origen': 'sistema'})
                if et['cerrado_at']: events.append({'cuando': et['cerrado_at'], 'tipo': 'ETAPA', 'texto': 'Etapa: seguimiento cerrado.', 'origen': 'sistema'})
            for r in c.execute('SELECT estado_caso,delivery_state,created_at,updated_at,(agent IS NOT NULL) AS borrador,agent->>\'origen\' AS origen_borrador FROM paktai_edu.intervenciones_dece WHERE institution_id=%s AND id_estudiante=%s',
                               (inst, student_id)).fetchall():
                events.append({'cuando': r['created_at'], 'tipo': 'CASO_ABIERTO', 'texto': 'Se abrió el caso de acompañamiento.', 'origen': 'sistema'})
                if r['borrador']:
                    texto = 'Se preparó el borrador base para la familia.' if r['origen_borrador'] == 'plantilla' else 'La IA preparó el borrador para la familia.'
                    events.append({'cuando': r['updated_at'], 'tipo': 'BORRADOR', 'texto': texto, 'origen': 'sistema'})
                if r['delivery_state'] == 'ENVIADA':
                    events.append({'cuando': r['updated_at'], 'tipo': 'MENSAJE_ENVIADO', 'texto': 'Se envió a la familia el mensaje aprobado.', 'origen': 'sistema'})
                if r['estado_caso'] != 'ABIERTA':
                    events.append({'cuando': r['updated_at'], 'tipo': 'ESTADO', 'texto': 'Estado del caso: ' + r['estado_caso'].replace('_', ' ').lower() + '.', 'origen': 'sistema'})
            for r in c.execute('SELECT rol_ejecutor,tipo_intervencion,canal,fecha_ejecucion FROM paktai_edu.intervention_outcomes WHERE institution_id=%s AND codigo_estudiante=%s',
                               (inst, student_id)).fetchall():
                events.append({'cuando': r['fecha_ejecucion'], 'tipo': 'INTERVENCION', 'texto': f"Intervención registrada: {r['tipo_intervencion'].replace('_', ' ').lower()} ({r['canal']}).", 'rol': r['rol_ejecutor'], 'origen': 'motor'})
            return sorted(events, key=lambda e: e['cuando'], reverse=True)

    def recent_followups(self, limit=60):
        with self.transaction() as c:
            return c.execute(f'''SELECT s.id,s.id_estudiante,{self.NAME_SQL} AS nombre,g.grado_curso AS curso,g.paralelo,s.tipo,s.nota,s.autor_usuario,s.autor_rol,s.created_at
                FROM paktai_edu.seguimiento s
                LEFT JOIN paktai_edu.gold_estudiantes g ON g.institution_id=s.institution_id AND g.id_estudiante=s.id_estudiante
                LEFT JOIN paktai_edu.student_pii_vault v ON v.institution_id=s.institution_id AND v.student_pseudonym_id=s.id_estudiante
                WHERE s.institution_id=%s ORDER BY s.created_at DESC LIMIT %s''', (self.inst, limit)).fetchall()

    # ================= Análisis de evaluaciones =================
    def create_evaluacion(self, d, user, origen, imagenes=None):
        eid = uuid4()
        with self.transaction() as c:
            c.execute('''INSERT INTO paktai_edu.evaluaciones(id,institution_id,titulo,materia,curso,paralelo,fecha,origen,n_hojas,creado_por,retention_expires_at)
                VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,now()+make_interval(days=>%s))''',
                      (eid, self.inst, d['titulo'], d['materia'], d['curso'], d['paralelo'], d.get('fecha') or None, origen,
                       len(imagenes or []), user, self.settings.pii_retention_days))
            if imagenes:   # las fotos viajan a n8n por la cola y se borran del registro apenas se entregan
                self.enqueue(c, f'examen:{eid}', 'EXAMEN', {'evaluacion_id': str(eid), 'curso': d['curso'], 'paralelo': d['paralelo'],
                                                           'materia': d['materia'], 'imagenes': imagenes})
            self.audit(c, 'evaluacion_creada', {'id': str(eid), 'origen': origen, 'por': user, 'hojas': len(imagenes or [])})
        return str(eid)

    def evaluacion(self, eid):
        with self.transaction() as c:
            return c.execute('SELECT * FROM paktai_edu.evaluaciones WHERE id=%s AND institution_id=%s', (eid, self.inst)).fetchone()

    def save_resultados(self, eid, hojas, user, aviso=None):
        with self.transaction() as c:
            ev = c.execute('SELECT estado FROM paktai_edu.evaluaciones WHERE id=%s AND institution_id=%s FOR UPDATE', (eid, self.inst)).fetchone()
            if not ev or ev['estado'] == 'CONFIRMADA': return False
            inst = self.inst
            c.execute('DELETE FROM paktai_edu.evaluacion_resultados WHERE evaluacion_id=%s', (eid,))
            nums = set()
            for i, h in enumerate(hojas, 1):
                for r in h['respuestas']:
                    nums.add(r['pregunta'])
                    c.execute('''INSERT INTO paktai_edu.evaluacion_resultados(institution_id,evaluacion_id,hoja,codigo_estudiante,pregunta,correcta,puntaje,puntaje_max)
                        VALUES(%s,%s,%s,%s,%s,%s,%s,%s)''', (inst, eid, i, h.get('codigo'), r['pregunta'], r.get('correcta'), r.get('puntaje'), r.get('puntaje_max')))
            for n in sorted(nums):
                c.execute('INSERT INTO paktai_edu.evaluacion_preguntas(evaluacion_id,institution_id,numero) VALUES(%s,%s,%s) ON CONFLICT DO NOTHING', (eid, inst, n))
            c.execute("UPDATE paktai_edu.evaluaciones SET estado='POR_REVISAR',n_hojas=%s,error=%s,updated_at=now() WHERE id=%s", (len(hojas), (aviso or None) and aviso[:300], eid))
            self.audit(c, 'evaluacion_resultados', {'id': str(eid), 'hojas': len(hojas), 'por': user})
            return True

    def evaluacion_error(self, eid, msg):
        with self.transaction() as c:
            c.execute("UPDATE paktai_edu.evaluaciones SET estado='ERROR',error=%s,updated_at=now() WHERE id=%s AND institution_id=%s AND estado='PROCESANDO'",
                      (msg[:300], eid, self.inst))

    def list_evaluaciones(self, course=None, parallel=None):
        with self.transaction() as c:
            rows = c.execute('''SELECT id,titulo,materia,curso,paralelo,fecha,estado,origen,n_hojas,error,creado_por,created_at FROM paktai_edu.evaluaciones
                WHERE institution_id=%s ORDER BY created_at DESC LIMIT 100''', (self.inst,)).fetchall()
        if course:
            from .privacy import norm_course
            rows = [r for r in rows if norm_course(r['curso']) == norm_course(course) and r['paralelo'] == parallel]
        return rows

    def evaluacion_detalle(self, eid):
        """Resultado por pregunta (% de aciertos), agrupado por tema. Una pregunta cuenta como acierto si 'correcta' es verdadera o si el puntaje llega al 60 % del máximo."""
        with self.transaction() as c:
            ev = c.execute('SELECT * FROM paktai_edu.evaluaciones WHERE id=%s AND institution_id=%s', (eid, self.inst)).fetchone()
            if not ev: return None
            preguntas = c.execute('''SELECT p.numero,p.tema,
                count(r.id) FILTER (WHERE r.correcta IS NOT NULL OR r.puntaje IS NOT NULL) AS total,
                count(r.id) FILTER (WHERE coalesce(r.correcta,(r.puntaje_max>0 AND r.puntaje>=r.puntaje_max*0.6))) AS aciertos
                FROM paktai_edu.evaluacion_preguntas p LEFT JOIN paktai_edu.evaluacion_resultados r ON r.evaluacion_id=p.evaluacion_id AND r.pregunta=p.numero
                WHERE p.evaluacion_id=%s GROUP BY p.numero,p.tema ORDER BY p.numero''', (eid,)).fetchall()
        for p in preguntas: p['pct'] = round(100 * p['aciertos'] / p['total'], 1) if p['total'] else None
        temas = {}
        for p in preguntas:
            if p['total']:
                t = temas.setdefault(p['tema'] or 'Sin tema asignado', {'tema': p['tema'] or 'Sin tema asignado', 'total': 0, 'aciertos': 0, 'preguntas': []})
                t['total'] += p['total']; t['aciertos'] += p['aciertos']; t['preguntas'].append(p['numero'])
        resumen = sorted(({**t, 'pct': round(100 * t['aciertos'] / t['total'], 1)} for t in temas.values()), key=lambda t: t['pct'])
        return {'evaluacion': ev, 'preguntas': preguntas, 'temas': resumen}

    def set_temas(self, eid, temas):
        with self.transaction() as c:
            ev = c.execute('SELECT estado FROM paktai_edu.evaluaciones WHERE id=%s AND institution_id=%s', (eid, self.inst)).fetchone()
            if not ev: return False
            for n, t in temas.items():
                c.execute('UPDATE paktai_edu.evaluacion_preguntas SET tema=%s WHERE evaluacion_id=%s AND numero=%s', (t or None, eid, int(n)))
            c.execute('UPDATE paktai_edu.evaluaciones SET updated_at=now() WHERE id=%s', (eid,))
            return True

    def confirm_evaluacion(self, eid, user):
        with self.transaction() as c:
            row = c.execute("UPDATE paktai_edu.evaluaciones SET estado='CONFIRMADA',updated_at=now() WHERE id=%s AND institution_id=%s AND estado='POR_REVISAR' RETURNING id",
                            (eid, self.inst)).fetchone()
            if row: self.audit(c, 'evaluacion_confirmada', {'id': str(eid), 'por': user})
            return bool(row)

    def edit_draft_message(self, case_id, message, role):
        """Corrección humana del mensaje. No se permite una vez aprobado el envío: el texto ya está en la cola."""
        with self.transaction() as c:
            row = c.execute('''UPDATE paktai_edu.intervenciones_dece i
                SET agent=jsonb_set(i.agent,'{mensaje_representante}',to_jsonb(%s::text)),updated_at=now()
                WHERE i.id=%s AND i.institution_id=%s AND i.agent IS NOT NULL
                AND i.delivery_state='PENDIENTE_REVISION_HUMANA' AND i.estado_caso IN ('ABIERTA','EN_SEGUIMIENTO')
                AND NOT EXISTS(SELECT 1 FROM paktai_edu.outbox o WHERE o.institution_id=i.institution_id AND o.event_key='delivery:'||i.id::text)
                RETURNING i.id''', (message, case_id, self.inst)).fetchone()
            if row: self.audit(c, 'draft_edited', {'case_id': str(case_id), 'role': role})
            return bool(row)

    def update_case(self, case_id, state):
        with self.transaction() as c:
            row = c.execute('''UPDATE paktai_edu.intervenciones_dece SET estado_caso=%s,updated_at=now()
                WHERE id=%s AND institution_id=%s AND estado_caso IN ('ABIERTA','EN_SEGUIMIENTO') RETURNING id''',
                            (state, case_id, self.inst)).fetchone()
            if row: self.audit(c, 'case_status', {'id': str(case_id), 'state': state})
            return bool(row)

    def claim_draft(self, case_id):
        lease = uuid4()
        with self.transaction() as c:
            case = c.execute("""UPDATE paktai_edu.intervenciones_dece SET draft_lease=%s,draft_lease_until=now()+interval '5 minutes'
                WHERE id=%s AND institution_id=%s AND (agent IS NULL OR agent->>'origen'='plantilla') AND estado_caso IN ('ABIERTA','EN_SEGUIMIENTO')
                AND (draft_lease_until IS NULL OR draft_lease_until<now()) RETURNING id_estudiante""",
                             (lease, case_id, self.inst)).fetchone()
            if not case: return {'claimed': False}
            student = c.execute('SELECT payload FROM paktai_edu.gold_estudiantes WHERE id_estudiante=%s', (case['id_estudiante'],)).fetchone()
        return {'claimed': True, 'lease_token': str(lease), **self.case_payload(student['payload'], case_id)}

    def log_outcome(self, o, role):
        with self.transaction() as c:
            row = c.execute('''INSERT INTO paktai_edu.intervention_outcomes(institution_id,codigo_estudiante,rol_ejecutor,
                tipo_intervencion,canal,aplicada,fecha_ejecucion,compromiso) VALUES(%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id''',
                            (self.inst, o.codigo_estudiante, o.rol_ejecutor, o.tipo_intervencion, o.canal_n8n,
                             bool(o.intervencion_aplicada), o.fecha_ejecucion, o.compromiso_representante)).fetchone()
            moved = c.execute('''UPDATE paktai_edu.intervenciones_dece SET estado_caso='EN_SEGUIMIENTO',updated_at=now()
                WHERE institution_id=%s AND id_estudiante=%s AND estado_caso='ABIERTA' AND %s RETURNING id''',
                              (self.inst, o.codigo_estudiante, bool(o.intervencion_aplicada))).fetchone()
            # Retroalimentación al motor (candado MLOps), asíncrona y solo con el seudónimo.
            self.enqueue(c, f"outcome:{row['id']}", 'ENGINE_OUTCOME', {**o.model_dump(mode='json'), 'compromiso_representante': None})
            self.audit(c, 'intervention_outcome', {'id': row['id'], 'estudiante': o.codigo_estudiante, 'tipo': o.tipo_intervencion, 'role': role})
            return {'registrado': True, 'id': row['id'], 'caso_en_seguimiento': bool(moved)}

    # ================= Ingesta asíncrona (EP-02 / EP-02B) =================
    def create_job(self, key, source, tables, hashes):
        with self.transaction() as c:
            row = c.execute('''INSERT INTO paktai_edu.ingestion_jobs(job_id,institution_id,idempotency_key,source,status,payload,hashes,max_attempts)
                VALUES(%s,%s,%s,%s,'QUEUED',%s,%s,%s) ON CONFLICT(institution_id,idempotency_key) DO UPDATE
                SET status='QUEUED',attempts=0,payload=excluded.payload,hashes=excluded.hashes,error_message=NULL,
                    next_retry_at=NULL,updated_at=now()
                WHERE ingestion_jobs.status='DEAD_LETTER' RETURNING job_id''',
                            ('JOB-' + uuid4().hex[:12].upper(), self.inst, key, source, Jsonb(tables), Jsonb(hashes),
                             self.settings.worker_max_attempts)).fetchone()
            if row:
                self.audit(c, 'ingestion_queued', {'job_id': row['job_id'], 'source': source})
                return row['job_id'], True
            return c.execute('SELECT job_id FROM paktai_edu.ingestion_jobs WHERE institution_id=%s AND idempotency_key=%s',
                             (self.inst, key)).fetchone()['job_id'], False

    def run_pushed(self, run_id):
        """¿Esta misma carga ya llegó al motor en un trabajo completado? Así no se reenvía, pero tampoco se pierde si falló."""
        with self.transaction() as c:
            return bool(c.execute('''SELECT 1 FROM paktai_edu.ingestion_jobs WHERE institution_id=%s AND status='COMPLETED'
                AND result->>'run_id'=%s AND jsonb_typeof(result->'motor')='object' LIMIT 1''', (self.inst, run_id)).fetchone())

    def job(self, job_id):
        with self.transaction() as c:
            return c.execute('''SELECT job_id,source,status,attempts,max_attempts,next_retry_at,duration_ms,error_message,result,
                created_at,updated_at FROM paktai_edu.ingestion_jobs WHERE job_id=%s''', (job_id,)).fetchone()

    def contar_intento(self, clave):
        """Ventana fija de 60 s compartida entre todas las instancias (inicio de sesión y formulario de contacto)."""
        with self.pool.connection() as c, c.transaction():
            c.execute('SET LOCAL ROLE paktai_service')
            return c.execute('''INSERT INTO paktai_edu.limites_intentos(clave,ventana,n) VALUES(%s,now(),1)
                ON CONFLICT(clave) DO UPDATE SET
                  n=CASE WHEN limites_intentos.ventana<now()-interval '60 seconds' THEN 1 ELSE limites_intentos.n+1 END,
                  ventana=CASE WHEN limites_intentos.ventana<now()-interval '60 seconds' THEN now() ELSE limites_intentos.ventana END
                RETURNING n''', (clave[:120],)).fetchone()['n']

    def colegio_ids(self):
        """Colegios activos, empezando por el del servidor. El worker los recorre todos (cada uno con su RLS)."""
        base = self.settings.institution
        try:
            with self.transaction(base) as c:
                otros = [r['id'] for r in c.execute('SELECT id FROM paktai_edu.colegios WHERE activo ORDER BY id').fetchall()]
        except pg_errors.Error:
            otros = []
        return [base] + [i for i in otros if i != base]

    def colegio_motor(self):
        """Código del colegio en el motor (X-School-Id). Sin código propio se usa el del servidor."""
        try:
            with self.transaction() as c:
                row = c.execute('SELECT school_id_motor FROM paktai_edu.colegios WHERE id=%s', (self.inst,)).fetchone()
        except pg_errors.UndefinedColumn:   # antes de sql/13
            return None
        return (row or {}).get('school_id_motor') or None

    def claim_job(self):
        """Toma el próximo trabajo de cualquier colegio y deja la petición en ese colegio."""
        for colegio in self.colegio_ids():
            with self.transaction(colegio) as c:
                job = self._claim(c)
            if job:
                self.use_institution(colegio)
                return job
        return None

    def _claim(self, c):
            return c.execute('''UPDATE paktai_edu.ingestion_jobs SET status='PROCESSING',attempts=attempts+1,updated_at=now()
                WHERE job_id=(SELECT job_id FROM paktai_edu.ingestion_jobs
                  WHERE status='QUEUED' OR (status='FAILED_RETRYABLE' AND next_retry_at<=now())
                     OR (status='PROCESSING' AND updated_at<now()-interval '10 minutes')
                  ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING *''').fetchone()

    def finish_job(self, job_id, status, *, result=None, error=None, retry_in_s=None, duration_ms=None):
        with self.transaction() as c:
            # Al completar, se borran los datos crudos del trabajo (minimización); quedan en Bronze, ya seudonimizados.
            c.execute('''UPDATE paktai_edu.ingestion_jobs SET status=%s,result=%s,error_message=%s,duration_ms=%s,updated_at=now(),
                next_retry_at=CASE WHEN %s::float IS NULL THEN NULL ELSE now()+make_interval(secs=>%s::float) END,
                payload=CASE WHEN %s='COMPLETED' THEN NULL ELSE payload END WHERE job_id=%s''',
                      (status, Jsonb(result) if result is not None else None, error, duration_ms, retry_in_s, retry_in_s, status, job_id))
            self.audit(c, 'ingestion_' + status.lower(), {'job_id': job_id, 'error': error})

    def retry_job(self, job_id, role):
        with self.transaction() as c:
            row = c.execute('''UPDATE paktai_edu.ingestion_jobs SET status='QUEUED',attempts=0,next_retry_at=NULL,error_message=NULL,
                updated_at=now() WHERE job_id=%s AND status IN ('DEAD_LETTER','FAILED_RETRYABLE') AND payload IS NOT NULL
                RETURNING job_id''', (job_id,)).fetchone()
            if row: self.audit(c, 'ingestion_retry', {'job_id': job_id, 'role': role})
            return bool(row)

    # ================= Usuarios con contraseña =================
    USER_COLS = 'username,role,display_name,course,parallel,active,must_change_password,created_by,created_at,last_login_at'

    def get_user(self, username, colegio=None):
        try:
            with self.transaction(colegio) as c:
                return c.execute('SELECT username,password_hash,role,display_name,course,parallel,active,must_change_password '
                                 'FROM paktai_edu.app_users WHERE institution_id=%s AND username=%s',
                                 (colegio or self.inst, username)).fetchone()
        except pg_errors.UndefinedTable:   # base sin migrar: solo existen los usuarios del servidor
            return None

    # ================= Colegios (administración de E-Pakty) =================
    def _ids_colegios(self, solo_activos=True):
        try:
            with self.transaction() as c:
                return [r['id'] for r in c.execute('SELECT id FROM paktai_edu.colegios' + (' WHERE activo' if solo_activos else '') + ' ORDER BY id').fetchall()]
        except pg_errors.UndefinedTable:
            return []

    def asegurar_colegio_base(self):
        """El colegio con el que ya trabaja el servidor aparece siempre en la lista."""
        try:
            with self.transaction() as c:
                c.execute("INSERT INTO paktai_edu.colegios(id,nombre,provincia,plan,created_by) VALUES(%s,%s,%s,%s,'sistema') ON CONFLICT DO NOTHING",
                          (self.settings.institution, self.settings.engine_school_name or self.settings.institution, None, 'PILOTO'))
        except pg_errors.UndefinedTable:
            pass

    def get_colegio(self, colegio_id):
        try:
            with self.transaction() as c:
                return c.execute('SELECT * FROM paktai_edu.colegios WHERE id=%s', (colegio_id,)).fetchone()
        except pg_errors.UndefinedTable:
            return None

    def modo_datos(self):
        """Qué datos sube el colegio en curso: sintéticos o reales (piloto autorizado / producción) y su autorización."""
        row = self.get_colegio(self.inst) or {}
        return {'modo': row.get('modo_datos') or 'synthetic_official', 'autorizacion': row.get('autorizacion_ref'),
                'autorizado_at': row.get('autorizado_at')}

    def list_colegios(self):
        self.asegurar_colegio_base()
        with self.transaction() as c:
            rows = c.execute('SELECT * FROM paktai_edu.colegios ORDER BY nombre').fetchall()
        for r in rows:
            with self.transaction(r['id']) as c:
                r['usuarios'] = c.execute('SELECT count(*) n FROM paktai_edu.app_users WHERE institution_id=%s', (r['id'],)).fetchone()['n']
                r['estudiantes'] = c.execute('SELECT count(*) n FROM paktai_edu.gold_estudiantes WHERE institution_id=%s AND activo', (r['id'],)).fetchone()['n']
        return rows

    def create_colegio(self, data, by):
        with self.transaction() as c:
            row = c.execute('''INSERT INTO paktai_edu.colegios(id,nombre,provincia,plan,grupo,logo_url,created_by)
                VALUES(%s,%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING RETURNING id''',
                            (data['id'], data['nombre'], data.get('provincia'), data.get('plan') or 'PILOTO', data.get('grupo'), data.get('logo_url'), by)).fetchone()
            if row: self.audit(c, 'colegio_created', {'colegio': data['id'], 'por': by})
            return bool(row)

    def update_colegio(self, colegio_id, campos, by):
        sets = [k for k in ('nombre', 'provincia', 'plan', 'grupo', 'logo_url', 'activo', 'modo_datos', 'autorizacion_ref', 'school_id_motor') if k in campos]
        if 'modo_datos' in campos:   # quién autorizó los datos reales y cuándo queda registrado
            campos = {**campos, 'autorizado_por': by if campos['modo_datos'] != 'synthetic_official' else None}
            campos['autorizado_at'] = 'now' if campos['modo_datos'] != 'synthetic_official' else None
            sets += ['autorizado_por', 'autorizado_at']
        if not sets: return False
        with self.transaction() as c:
            row = c.execute('UPDATE paktai_edu.colegios SET ' + ','.join(f'{k}=%s' for k in sets) + ',updated_at=now() WHERE id=%s RETURNING id',
                            [campos[k] for k in sets] + [colegio_id]).fetchone()
            if row: self.audit(c, 'colegio_updated', {'colegio': colegio_id, 'campos': sets, 'por': by})
            return bool(row)

    def all_users(self):
        """Cuentas de todos los colegios, con el nombre del colegio al que pertenecen."""
        out = []
        nombres = {r['id']: r['nombre'] for r in self.list_colegios()}
        for cid in nombres:
            with self.transaction(cid) as c:
                for u in c.execute(f'SELECT {self.USER_COLS} FROM paktai_edu.app_users WHERE institution_id=%s ORDER BY created_at', (cid,)).fetchall():
                    out.append({**u, 'colegio': cid, 'colegio_nombre': nombres[cid]})
        return out

    def locate_user(self, username):
        """Busca la cuenta en el colegio del servidor y, si no está, en los demás (el usuario es único en toda la plataforma)."""
        u = self.get_user(username)
        if u: return {**u, 'colegio': self.inst}
        for cid in self._ids_colegios():
            if cid == self.inst: continue
            u = self.get_user(username, cid)
            if u: return {**u, 'colegio': cid}
        return None

    # ================= Redacción del informe con IA (asíncrona) =================
    def crear_redaccion(self, student_id, entrada, user):
        rid = uuid4()
        with self.transaction() as c:
            c.execute("DELETE FROM paktai_edu.informes_ia WHERE institution_id=%s AND created_at<now()-interval '7 days'", (self.inst,))
            c.execute('INSERT INTO paktai_edu.informes_ia(id,institution_id,id_estudiante,entrada,solicitado_por) VALUES(%s,%s,%s,%s,%s)',
                      (rid, self.inst, student_id, Jsonb(entrada), user))
        return str(rid)

    def redaccion(self, rid):
        with self.transaction() as c:
            return c.execute('SELECT id,id_estudiante,estado,entrada,texto,error,created_at FROM paktai_edu.informes_ia WHERE id=%s AND institution_id=%s',
                             (rid, self.inst)).fetchone()

    def cerrar_redaccion(self, rid, texto=None, error=None):
        with self.transaction() as c:
            return bool(c.execute('''UPDATE paktai_edu.informes_ia SET estado=%s,texto=%s,error=%s,updated_at=now()
                WHERE id=%s AND institution_id=%s AND estado='PENDIENTE' RETURNING id''',
                                  ('LISTA' if texto else 'ERROR', Jsonb(texto) if texto else None, error, rid, self.inst)).fetchone())

    def locate_redaccion(self, rid):
        for cid in [self.inst] + [i for i in self._ids_colegios() if i != self.inst]:
            with self.transaction(cid) as c:
                if c.execute('SELECT 1 FROM paktai_edu.informes_ia WHERE id=%s AND institution_id=%s', (rid, cid)).fetchone(): return cid
        return None

    def locate_case(self, case_id):
        """Colegio dueño de un caso (para las respuestas de n8n, que no traen sesión de colegio)."""
        for cid in [self.inst] + [i for i in self._ids_colegios() if i != self.inst]:
            with self.transaction(cid) as c:
                if c.execute('SELECT 1 FROM paktai_edu.intervenciones_dece WHERE id=%s AND institution_id=%s', (case_id, cid)).fetchone(): return cid
        return None

    def list_users(self):
        try:
            with self.transaction() as c:
                return c.execute(f'SELECT {self.USER_COLS} FROM paktai_edu.app_users WHERE institution_id=%s ORDER BY created_at',
                                 (self.inst,)).fetchall()
        except pg_errors.UndefinedTable:
            return []

    def create_user(self, username, password_hash, role, name, course, parallel, created_by, must_change=True, colegio=None):
        with self.transaction(colegio) as c:
            row = c.execute('''INSERT INTO paktai_edu.app_users(institution_id,username,password_hash,role,display_name,course,parallel,
                created_by,must_change_password) VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING RETURNING username''',
                            (colegio or self.inst, username, password_hash, role, name, course, parallel, created_by, must_change)).fetchone()
            if row: self.audit(c, 'user_created', {'usuario': username, 'rol': role, 'por': created_by})
            return bool(row)

    def update_user(self, username, *, active=None, password_hash=None, must_change=None, by=None, colegio=None):
        with self.transaction(colegio) as c:
            row = c.execute('''UPDATE paktai_edu.app_users SET active=coalesce(%s,active),password_hash=coalesce(%s,password_hash),
                must_change_password=coalesce(%s,must_change_password),updated_at=now()
                WHERE institution_id=%s AND username=%s RETURNING username''',
                            (active, password_hash, must_change, colegio or self.inst, username)).fetchone()
            if row: self.audit(c, 'user_updated', {'usuario': username, 'activo': active, 'clave_cambiada': password_hash is not None, 'por': by})
            return bool(row)

    def delete_user(self, username, *, by=None, colegio=None):
        """None si la base aún no da permiso de borrar (falta sql/08_eliminar_usuarios.sql)."""
        try:
            with self.transaction(colegio) as c:
                row = c.execute('DELETE FROM paktai_edu.app_users WHERE institution_id=%s AND username=%s RETURNING username',
                                (colegio or self.inst, username)).fetchone()
                if row: self.audit(c, 'user_deleted', {'usuario': username, 'por': by})
                return bool(row)
        except pg_errors.InsufficientPrivilege:
            return None

    def touch_login(self, username):
        try:
            with self.transaction() as c:
                c.execute('UPDATE paktai_edu.app_users SET last_login_at=now() WHERE institution_id=%s AND username=%s',
                          (self.inst, username))
        except pg_errors.UndefinedTable:
            pass

    def user_state(self, username, colegio=None):
        """{'active','must_change'} si el usuario está en la base; None si no está (borrado o definido solo en el servidor)."""
        try:
            with self.transaction(colegio) as c:
                row = c.execute('SELECT active, must_change_password FROM paktai_edu.app_users WHERE institution_id=%s AND username=%s',
                                (colegio or self.inst, username)).fetchone()
                return None if row is None else {'active': row['active'], 'must_change': row['must_change_password']}
        except pg_errors.UndefinedTable:
            return None

    def user_active(self, username, colegio=None):
        state = self.user_state(username, colegio)
        return None if state is None else state['active']

    # ================= LOPDP: retención y contacto =================
    def purge_expired_pii(self):
        with self.transaction() as c:
            return c.execute('SELECT paktai_edu.epakti_purge_expired_pii() n').fetchone()['n']

    def contact_lead(self, lead):
        with self.transaction() as c:
            row = c.execute('''INSERT INTO paktai_edu.public_contact_leads(nombre_contacto,institucion,ciudad,correo,whatsapp_e164,
                n_estudiantes_aprox,erp_actual,mensaje,retention_expires_at)
                VALUES(%s,%s,%s,%s,%s,%s,%s,%s,now()+make_interval(days=>%s)) RETURNING id''',
                            (lead.nombre_contacto, lead.institucion, lead.ciudad, lead.correo, lead.whatsapp_e164,
                             lead.n_estudiantes_aprox, lead.erp_actual, lead.mensaje, self.settings.pii_retention_days)).fetchone()
            self.enqueue(c, f"lead:{row['id']}", 'LEAD', {'lead_id': str(row['id']), **lead.model_dump(exclude={'sitio_web'})})
            self.audit(c, 'contact_lead', {'lead_id': str(row['id'])})
            return str(row['id'])

    def retry_outbox(self, event_id, role):
        with self.transaction() as c:
            row = c.execute('''UPDATE paktai_edu.outbox SET state='PENDING',attempts=0,available_at=now()
                WHERE id=%s AND state='FAILED' RETURNING id''', (event_id,)).fetchone()
            if row: self.audit(c, 'outbox_retry', {'event_id': str(event_id), 'role': role})
            return bool(row)

    # ================= Observabilidad del backend (se suma a la del motor en EP-18) =================
    def outbox_stats(self):
        with self.transaction() as c:
            return {'por_tipo_y_estado': c.execute('SELECT kind,state,count(*) n FROM paktai_edu.outbox GROUP BY 1,2 ORDER BY 1,2').fetchall(),
                    'ultimos_intentos': c.execute('''SELECT created_at,details FROM paktai_edu.audit_events WHERE event='outbox_attempt'
                        ORDER BY id DESC LIMIT 20''').fetchall(),
                    'requieren_revision': c.execute('''SELECT id,kind,state,attempts,last_status,created_at FROM paktai_edu.outbox
                        WHERE state='FAILED' ORDER BY created_at DESC LIMIT 20''').fetchall(),
                    'trabajos_ingesta': c.execute('SELECT status,count(*) n FROM paktai_edu.ingestion_jobs GROUP BY 1').fetchall()}
