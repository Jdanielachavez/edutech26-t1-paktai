-- Colegios administrados desde E-Pakty (nombre, logo, provincia, plan y grupo). Tabla global: no lleva RLS por colegio.
-- Los datos de cada colegio siguen aislados por institution_id (RLS ya existente en las demás tablas).
CREATE TABLE IF NOT EXISTS paktai_edu.colegios (
 id text PRIMARY KEY,
 nombre text NOT NULL,
 provincia text,
 plan text NOT NULL DEFAULT 'PILOTO',
 grupo text,
 logo_url text CHECK (logo_url IS NULL OR logo_url ~ '^https://'),
 activo boolean NOT NULL DEFAULT true,
 created_by text,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE ON paktai_edu.colegios TO paktai_service;
