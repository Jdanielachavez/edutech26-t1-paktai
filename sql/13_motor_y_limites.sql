-- 13 · Cifras del motor en cada carga y límites de intentos compartidos entre servidores. Idempotente.

-- 1) Las cifras de cada carga se reemplazan por las del motor cuando este entrega su semáforo.
GRANT UPDATE (summary) ON paktai_edu.pipeline_runs TO paktai_service;

-- 2) Casos por canal: DECE lleva los pedagógicos y Colecturía los de pagos. Un estudiante puede tener uno abierto de cada canal.
ALTER TABLE paktai_edu.intervenciones_dece ADD COLUMN IF NOT EXISTS canal text NOT NULL DEFAULT 'PEDAGOGICO';
ALTER TABLE paktai_edu.intervenciones_dece DROP CONSTRAINT IF EXISTS intervenciones_dece_canal_check;
ALTER TABLE paktai_edu.intervenciones_dece ADD CONSTRAINT intervenciones_dece_canal_check CHECK (canal IN ('PEDAGOGICO','FINANCIERO'));
UPDATE paktai_edu.intervenciones_dece i SET canal='FINANCIERO'
 WHERE canal='PEDAGOGICO' AND (i.agent->>'responsable_asignado'='Colecturía'
   OR EXISTS (SELECT 1 FROM paktai_edu.gold_estudiantes g WHERE g.institution_id=i.institution_id AND g.id_estudiante=i.id_estudiante
              AND g.payload->>'driver_principal'='FINANCIERO'));
DROP INDEX IF EXISTS paktai_edu.idx_interv_un_caso_abierto;
CREATE UNIQUE INDEX IF NOT EXISTS idx_interv_un_caso_abierto_canal ON paktai_edu.intervenciones_dece(institution_id,id_estudiante,canal)
 WHERE estado_caso IN ('ABIERTA','EN_SEGUIMIENTO');

-- 3) Cada colegio tiene su código en el motor (X-School-Id). Sin código, se usa el del servidor.
ALTER TABLE paktai_edu.colegios ADD COLUMN IF NOT EXISTS school_id_motor text;
ALTER TABLE paktai_edu.colegios DROP CONSTRAINT IF EXISTS colegios_school_id_motor_check;
ALTER TABLE paktai_edu.colegios ADD CONSTRAINT colegios_school_id_motor_check CHECK (school_id_motor IS NULL OR school_id_motor ~ '^[A-Za-z0-9_-]{3,60}$');

-- 4) Límite de intentos (inicio de sesión, formulario de contacto) compartido entre todas las instancias de Vercel.
--    Solo guarda un resumen (hash) de la IP, nunca la IP.
CREATE TABLE IF NOT EXISTS paktai_edu.limites_intentos (clave text PRIMARY KEY, ventana timestamptz NOT NULL, n integer NOT NULL);
GRANT SELECT,INSERT,UPDATE,DELETE ON paktai_edu.limites_intentos TO paktai_service;

-- 5) Redacción del informe con IA, asíncrona: la petición responde al instante y n8n devuelve el texto después.
--    Solo guarda datos pedagógicos sin nombre; se borra a los 7 días.
CREATE TABLE IF NOT EXISTS paktai_edu.informes_ia (
 id uuid PRIMARY KEY, institution_id text NOT NULL, id_estudiante text NOT NULL,
 estado text NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE','LISTA','ERROR')),
 entrada jsonb NOT NULL, texto jsonb, error text, solicitado_por text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE paktai_edu.informes_ia ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='paktai_edu' AND tablename='informes_ia' AND policyname='institution_scope') THEN
  CREATE POLICY institution_scope ON paktai_edu.informes_ia TO paktai_service
   USING (institution_id=current_setting('paktai.institution_id',true)) WITH CHECK (institution_id=current_setting('paktai.institution_id',true));
 END IF;
END $$;
GRANT SELECT,INSERT,UPDATE,DELETE ON paktai_edu.informes_ia TO paktai_service;
