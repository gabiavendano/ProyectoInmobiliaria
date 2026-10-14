package com.inmobiliaria.backend.service;

import com.inmobiliaria.backend.model.ContratoOperacion;

import java.math.BigDecimal;

/** Validaciones de datos de un contrato que no dependen de la base ni de otros servicios (montos, porcentajes, largos de texto). */
final class ValidacionContrato {

    private ValidacionContrato() { }

    static final BigDecimal CIEN = new BigDecimal("100");

    /** Ningún texto puede superar el largo de su columna: se avisa cuál es, en vez de fallar al guardar. */
    static void validarLargosDeTexto(ContratoOperacion c) {
        for (java.lang.reflect.Field f : ContratoOperacion.class.getDeclaredFields()) {
            if (f.getType() != String.class || java.lang.reflect.Modifier.isStatic(f.getModifiers())) continue;
            jakarta.persistence.Column col = f.getAnnotation(jakarta.persistence.Column.class);
            if (col == null || !col.columnDefinition().isEmpty()) continue;   // los TEXT no tienen tope
            try {
                f.setAccessible(true);
                Object v = f.get(c);
                if (v instanceof String t && t.length() > col.length())
                    throw new IllegalArgumentException("El campo «" + com.inmobiliaria.backend.config.MensajesBaseDatos.legible(col.name())
                        + "» es demasiado largo (máximo " + col.length() + " caracteres; tiene " + t.length() + ").");
            } catch (IllegalAccessException ignored) { }
        }
    }

    static void noNegativo(BigDecimal v, String campo) {
        if (v != null && v.signum() < 0) throw new IllegalArgumentException("El campo \"" + campo + "\" no puede ser negativo.");
    }

    static void porcentaje(BigDecimal v, String campo) {
        if (v != null && (v.signum() < 0 || v.compareTo(CIEN) > 0))
            throw new IllegalArgumentException("El porcentaje de " + campo + " debe estar entre 0 y 100.");
    }

    static BigDecimal cero(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
}
