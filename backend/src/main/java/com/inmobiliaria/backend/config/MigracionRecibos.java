package com.inmobiliaria.backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Garantiza en la base que no existan dos recibos con el mismo número.
 *
 * El número de recibo correlativo sale de un contador bloqueado en la base (ContadorNumeracion), dentro de la
 * transacción del cobro. Esta restricción única es la red de seguridad final: aunque algo fallara, la base
 * rechaza un recibo repetido en lugar de guardarlo. En producción la crea la migración V2 de Flyway; esta clase
 * solo corre en desarrollo (perfil distinto de prod).
 *
 * "ddl-auto=update" no siempre agrega restricciones únicas a una tabla que ya existía, así que al arrancar
 * se revisa si la columna numero_recibo ya tiene un índice único y, si no, se crea. Si ya hay números
 * repetidos en los datos no se toca nada: se avisa en el log con la lista para corregirlos a mano.
 * Es seguro correrla muchas veces. Si algo falla no detiene el arranque.
 */
@Component
@Profile("!prod")   // en producción el esquema lo maneja Flyway (db/migration); esto es solo para desarrollo con ddl-auto=update
@Order(3)
public class MigracionRecibos implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(MigracionRecibos.class);

    static final String TABLA = "liquidaciones_mensuales";
    static final String COLUMNA = "numero_recibo";
    static final String INDICE = "ux_liquidaciones_numero_recibo";

    @Autowired
    private JdbcTemplate jdbc;

    @Override
    public void run(String... args) {
        try {
            Integer existentes = jdbc.queryForObject(
                "SELECT count(*) FROM pg_indexes WHERE lower(tablename) = ? "
              + "AND indexdef ILIKE 'CREATE UNIQUE INDEX%' AND indexdef ILIKE '%(' || ? || ')%'",
                Integer.class, TABLA, COLUMNA);
            if (existentes != null && existentes > 0) return;   // ya está garantizado

            List<String> repetidos = jdbc.queryForList(
                "SELECT \"" + COLUMNA + "\" FROM \"" + TABLA + "\" WHERE \"" + COLUMNA + "\" IS NOT NULL "
              + "GROUP BY \"" + COLUMNA + "\" HAVING count(*) > 1", String.class);
            if (!repetidos.isEmpty()) {
                log.warn("No se pudo garantizar la unicidad de los recibos: hay números repetidos {}. "
                       + "Corregilos a mano y reiniciá el sistema.", repetidos);
                return;
            }
            jdbc.execute("CREATE UNIQUE INDEX IF NOT EXISTS " + INDICE
                       + " ON \"" + TABLA + "\" (\"" + COLUMNA + "\")");
            log.info("Índice único de números de recibo creado.");
        } catch (Exception e) {
            log.warn("Verificación de unicidad de recibos omitida: {}", e.getMessage());
        }
    }
}
