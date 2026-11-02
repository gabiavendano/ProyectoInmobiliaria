package com.inmobiliaria.backend.service;

import com.inmobiliaria.backend.model.MovimientoFinanciero;

import java.util.Set;

public final class Monedas {

    private Monedas() { }

    public static final Set<String> VALIDAS = Set.of("ARS", "USD", "EUR");

    public static String normalizar(Object valor) {
        if (valor == null) return "ARS";
        String v = valor.toString().trim().toUpperCase();
        return VALIDAS.contains(v) ? v : "ARS";
    }

    public static MovimientoFinanciero.Moneda aMovimiento(String codigo) {
        return MovimientoFinanciero.Moneda.valueOf(normalizar(codigo));
    }

    public static boolean esExtranjera(String codigo) {
        return !"ARS".equals(normalizar(codigo));
    }

    public static String simbolo(String codigo) {
        switch (normalizar(codigo)) {
            case "USD": return "U$S";
            case "EUR": return "€";
            default:    return "$";
        }
    }
}
