package com.inmobiliaria.backend;

import com.inmobiliaria.backend.dto.CobroRequest;
import com.inmobiliaria.backend.model.LiquidacionMensual;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

/** El cobro que llega del navegador: solo los campos permitidos y con sus reglas. */
class CobroRequestTest {

    private static Validator validador;

    @BeforeAll
    static void preparar() {
        validador = Validation.buildDefaultValidatorFactory().getValidator();
    }

    private static CobroRequest cobro(String mes, LocalDate pago, String importe, String pct, String concepto) {
        return new CobroRequest(mes, LocalDate.of(2026, 9, 10), pago,
            importe == null ? null : new BigDecimal(importe), null,
            pct == null ? null : new BigDecimal(pct), concepto, "Efectivo", false, null, null);
    }

    private static String primerMensaje(Set<ConstraintViolation<CobroRequest>> v) {
        return v.iterator().next().getMessage();
    }

    @Test
    void cobro_correcto_es_valido() {
        assertTrue(validador.validate(cobro("2026-09", LocalDate.of(2026, 9, 10), "100000.00", "10", "Alquiler")).isEmpty());
    }

    @Test
    void sin_fecha_de_pago_o_sin_importe_se_rechaza() {
        assertFalse(validador.validate(cobro("2026-09", null, "100000", "10", "Alquiler")).isEmpty());
        assertFalse(validador.validate(cobro("2026-09", LocalDate.of(2026, 9, 10), null, "10", "Alquiler")).isEmpty());
    }

    @Test
    void importe_cero_o_negativo_o_con_muchos_decimales_se_rechaza() {
        assertEquals("El importe a cobrar debe ser mayor a cero.",
            primerMensaje(validador.validate(cobro("2026-09", LocalDate.of(2026, 9, 10), "0", "10", "Alquiler"))));
        assertFalse(validador.validate(cobro("2026-09", LocalDate.of(2026, 9, 10), "-5", "10", "Alquiler")).isEmpty());
        assertFalse(validador.validate(cobro("2026-09", LocalDate.of(2026, 9, 10), "10.123", "10", "Alquiler")).isEmpty());
    }

    @Test
    void mes_con_formato_invalido_o_porcentaje_fuera_de_rango_se_rechaza() {
        assertFalse(validador.validate(cobro("septiembre", LocalDate.of(2026, 9, 10), "100", "10", "Alquiler")).isEmpty());
        assertFalse(validador.validate(cobro("2026-13", LocalDate.of(2026, 9, 10), "100", "10", "Alquiler")).isEmpty());
        assertFalse(validador.validate(cobro("2026-09", LocalDate.of(2026, 9, 10), "100", "150", "Alquiler")).isEmpty());
        assertFalse(validador.validate(cobro("2026-09", LocalDate.of(2026, 9, 10), "100", "-1", "Alquiler")).isEmpty());
    }

    @Test
    void concepto_demasiado_largo_se_rechaza() {
        assertFalse(validador.validate(cobro("2026-09", LocalDate.of(2026, 9, 10), "100", "10", "x".repeat(81))).isEmpty());
    }

    @Test
    void el_cobro_solo_lleva_lo_permitido_y_nada_de_lo_que_decide_el_servidor() {
        CobroRequest r = new CobroRequest("2026-09", LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 12),
            new BigDecimal("100000"), new BigDecimal("100000"), new BigDecimal("8"), "Alquiler", " Transferencia ", true, "  ", List.of(1, 2));

        LiquidacionMensual l = r.aLiquidacion(10);

        assertEquals(10, l.getContrato().getIdOperacion());
        assertEquals(new BigDecimal("100000"), l.getMontoAlquilerBase());
        assertEquals(new BigDecimal("8"), l.getPorcentajeHonorariosAdministracion());
        assertEquals("Transferencia", l.getMedioPago());
        assertNull(l.getObservaciones());
        assertEquals(List.of(1, 2), l.getCargosIds());
        // nada de lo que calcula o decide el servidor viene de afuera
        assertNull(l.getIdLiquidacion());
        assertNull(l.getNumeroRecibo());
        assertNull(l.getIdMovimiento());
        assertNull(l.getIdRendicion());
        assertNull(l.getRegistradoPor());
        assertEquals(Boolean.FALSE, l.getAnulada());
    }

    @Test
    void sin_porcentaje_queda_el_10_por_ciento_por_defecto() {
        LiquidacionMensual l = cobro("2026-09", LocalDate.of(2026, 9, 10), "100", null, "Alquiler").aLiquidacion(1);
        assertEquals(0, new BigDecimal("10.00").compareTo(l.getPorcentajeHonorariosAdministracion()));
    }
}
