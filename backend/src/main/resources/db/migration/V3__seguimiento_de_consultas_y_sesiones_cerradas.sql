-- V3: (a) seguimiento comercial de las consultas (historial + agenda de visitas y recordatorios)
--     (b) tokens de sesión cerrados (logout real)
-- Idempotente: en desarrollo Hibernate (ddl-auto=update) puede haber creado ya estas tablas.

CREATE TABLE IF NOT EXISTS seguimientos_consulta (
    id_seguimiento SERIAL       PRIMARY KEY,
    id_consulta    INTEGER      NOT NULL,
    fecha          TIMESTAMP    NOT NULL,
    tipo           VARCHAR(30)  NOT NULL,
    detalle        VARCHAR(500) NOT NULL,
    agente         VARCHAR(80)
);
CREATE INDEX IF NOT EXISTS ix_seguimientos_consulta ON seguimientos_consulta (id_consulta);

CREATE TABLE IF NOT EXISTS agenda_consulta (
    id_agenda        SERIAL       PRIMARY KEY,
    id_consulta      INTEGER      NOT NULL,
    tipo             VARCHAR(20)  NOT NULL,
    fecha_hora       TIMESTAMP    NOT NULL,
    nota             VARCHAR(300),
    completada       BOOLEAN      NOT NULL DEFAULT FALSE,
    fecha_completada TIMESTAMP,
    creada_por       VARCHAR(80)
);
CREATE INDEX IF NOT EXISTS ix_agenda_consulta_consulta   ON agenda_consulta (id_consulta);
CREATE INDEX IF NOT EXISTS ix_agenda_consulta_pendientes ON agenda_consulta (completada, fecha_hora);

CREATE TABLE IF NOT EXISTS tokens_revocados (
    jti    VARCHAR(64) PRIMARY KEY,
    expira TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_tokens_revocados_expira ON tokens_revocados (expira);

-- Los estados nuevos ("Visita agendada", "En negociación") no entraban en 20 caracteres con holgura.
DO $$
BEGIN
    IF to_regclass('consultas') IS NOT NULL THEN
        ALTER TABLE consultas ALTER COLUMN estado TYPE VARCHAR(30);
    END IF;
END
$$;
