-- 12 · Colegios reales (pilotos autorizados), bajas de estudiantes y purga LOPDP completa. Idempotente.

-- 1) Tipo de datos por carga: sintéticos, piloto autorizado o producción.
ALTER TABLE paktai_edu.pipeline_runs DROP CONSTRAINT IF EXISTS pipeline_runs_data_mode_check;
ALTER TABLE paktai_edu.pipeline_runs ADD CONSTRAINT pipeline_runs_data_mode_check
 CHECK (data_mode IN ('synthetic_official','pilot_authorized','production'));

-- 2) Cada colegio declara qué datos sube y, si son reales, con qué autorización institucional.
ALTER TABLE paktai_edu.colegios ADD COLUMN IF NOT EXISTS modo_datos text NOT NULL DEFAULT 'synthetic_official';
ALTER TABLE paktai_edu.colegios DROP CONSTRAINT IF EXISTS colegios_modo_datos_check;
ALTER TABLE paktai_edu.colegios ADD CONSTRAINT colegios_modo_datos_check
 CHECK (modo_datos IN ('synthetic_official','pilot_authorized','production'));
ALTER TABLE paktai_edu.colegios ADD COLUMN IF NOT EXISTS autorizacion_ref text CHECK (autorizacion_ref IS NULL OR char_length(autorizacion_ref) BETWEEN 3 AND 200);
ALTER TABLE paktai_edu.colegios ADD COLUMN IF NOT EXISTS autorizado_por text;
ALTER TABLE paktai_edu.colegios ADD COLUMN IF NOT EXISTS autorizado_at timestamptz;
-- Datos reales sin autorización registrada no se aceptan.
ALTER TABLE paktai_edu.colegios DROP CONSTRAINT IF EXISTS colegios_autorizacion_check;
ALTER TABLE paktai_edu.colegios ADD CONSTRAINT colegios_autorizacion_check
 CHECK (modo_datos = 'synthetic_official' OR (autorizacion_ref IS NOT NULL AND autorizado_at IS NOT NULL));

-- 3) Estudiantes que ya no vienen en la carga nueva quedan inactivos (no desaparecen del historial).
ALTER TABLE paktai_edu.gold_estudiantes ADD COLUMN IF NOT EXISTS activo boolean NOT NULL DEFAULT true;
CREATE INDEX IF NOT EXISTS idx_gold_activo ON paktai_edu.gold_estudiantes(institution_id, activo);

-- 4) Purga LOPDP: nombres, contactos, notas y mensajes vencidos. La analítica seudonimizada se conserva.
GRANT DELETE ON paktai_edu.seguimiento, paktai_edu.evaluaciones TO paktai_service;
GRANT UPDATE (compromiso) ON paktai_edu.intervention_outcomes TO paktai_service;
GRANT UPDATE (payload) ON paktai_edu.outbox TO paktai_service;
GRANT UPDATE (docente_nombre, docente_correo) ON paktai_edu.seguimiento_etapas TO paktai_service;

CREATE OR REPLACE FUNCTION paktai_edu.epakti_purge_expired_pii() RETURNS integer
 LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, paktai_edu AS $fn$
DECLARE total integer := 0; n integer;
BEGIN
 UPDATE paktai_edu.student_pii_vault SET full_name=NULL,representative_email=NULL,representative_whatsapp_e164=NULL,pii_purged_at=now()
  WHERE pii_purged_at IS NULL AND pii_retention_expires_at<=now();
 GET DIAGNOSTICS n = ROW_COUNT; total := total + n;
 DELETE FROM paktai_edu.public_contact_leads WHERE retention_expires_at<=now();
 GET DIAGNOSTICS n = ROW_COUNT; total := total + n;
 -- Notas de acompañamiento y evaluaciones vencidas.
 DELETE FROM paktai_edu.seguimiento WHERE retention_expires_at<=now();
 GET DIAGNOSTICS n = ROW_COUNT; total := total + n;
 DELETE FROM paktai_edu.evaluaciones WHERE retention_expires_at<=now();
 GET DIAGNOSTICS n = ROW_COUNT; total := total + n;
 -- Nombre y correo del docente avisado: un año después del último cambio, o cuando se purgó el estudiante.
 UPDATE paktai_edu.seguimiento_etapas e SET docente_nombre=NULL, docente_correo=NULL
  WHERE (e.docente_nombre IS NOT NULL OR e.docente_correo IS NOT NULL)
    AND (e.updated_at < now()-interval '365 days'
         OR EXISTS(SELECT 1 FROM paktai_edu.student_pii_vault v WHERE v.institution_id=e.institution_id
                   AND v.student_pseudonym_id=e.id_estudiante AND v.pii_purged_at IS NOT NULL));
 GET DIAGNOSTICS n = ROW_COUNT; total := total + n;
 -- Mensajes ya enviados o descartados: destinatario y texto se borran a los 90 días.
 UPDATE paktai_edu.outbox SET payload=jsonb_build_object('purgado', true)
  WHERE state IN ('SENT','FAILED') AND created_at < now()-interval '90 days' AND NOT (payload ? 'purgado');
 GET DIAGNOSTICS n = ROW_COUNT; total := total + n;
 -- Compromisos escritos por las familias.
 UPDATE paktai_edu.intervention_outcomes SET compromiso=NULL
  WHERE compromiso IS NOT NULL AND created_at < now()-interval '365 days';
 GET DIAGNOSTICS n = ROW_COUNT; total := total + n;
 -- Datos crudos de trabajos fallidos que nadie reintentó en 30 días.
 UPDATE paktai_edu.ingestion_jobs SET payload=NULL WHERE payload IS NOT NULL AND status='DEAD_LETTER' AND updated_at<now()-interval '30 days';
 RETURN total;
END $fn$;
REVOKE ALL ON FUNCTION paktai_edu.epakti_purge_expired_pii() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION paktai_edu.epakti_purge_expired_pii() TO paktai_service;

-- 5) La purga corre todos los días en la base (pg_cron), sin depender de ningún proceso externo.
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name='pg_cron') THEN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname='epakti-purga-lopdp';
  PERFORM cron.schedule('epakti-purga-lopdp', '15 8 * * *', 'SELECT paktai_edu.epakti_purge_expired_pii()');
 ELSE
  RAISE NOTICE 'pg_cron no está disponible: la purga sigue en manos del worker';
 END IF;
EXCEPTION WHEN insufficient_privilege THEN
 RAISE NOTICE 'Sin permiso para pg_cron: actívalo en Supabase (Database → Extensions) y vuelve a correr este archivo';
END $$;
