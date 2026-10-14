-- V2: numeración correlativa de recibos sin duplicados.
-- El número ya no se calcula "máximo + 1" en el sistema: se toma de este contador, bloqueado (FOR UPDATE)
-- dentro de la transacción del cobro. Es idempotente y tolera una base vacía (Hibernate crea el resto de las tablas).

CREATE TABLE IF NOT EXISTS contadores_numeracion (
    serie  VARCHAR(30) PRIMARY KEY,
    ultimo INTEGER     NOT NULL DEFAULT 0
);

-- Se siembra con el mayor recibo ya emitido (formato 0001-00000023) para continuar la numeración.
DO $$
DECLARE
    maximo INTEGER := 0;
BEGIN
    IF to_regclass('liquidaciones_mensuales') IS NOT NULL THEN
        EXECUTE 'SELECT COALESCE(MAX(CAST(SUBSTRING(numero_recibo FROM 6) AS INTEGER)), 0) '
             || 'FROM liquidaciones_mensuales WHERE numero_recibo ~ ''^[0-9]{4}-[0-9]{8}$'''
        INTO maximo;
    END IF;
    INSERT INTO contadores_numeracion (serie, ultimo) VALUES ('RECIBO', maximo)
    ON CONFLICT (serie) DO NOTHING;
END
$$;

-- Red de seguridad final: la base rechaza dos recibos con el mismo número.
DO $$
BEGIN
    IF to_regclass('liquidaciones_mensuales') IS NOT NULL THEN
        BEGIN
            CREATE UNIQUE INDEX IF NOT EXISTS ux_liquidaciones_numero_recibo
                ON liquidaciones_mensuales (numero_recibo);
        EXCEPTION WHEN unique_violation THEN
            RAISE WARNING 'Hay recibos con número repetido: corregilos a mano y creá el índice ux_liquidaciones_numero_recibo.';
        END;
    END IF;
END
$$;
