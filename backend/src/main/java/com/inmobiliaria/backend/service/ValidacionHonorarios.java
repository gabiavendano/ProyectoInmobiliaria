package com.inmobiliaria.backend.service;

import com.inmobiliaria.backend.model.ContratoOperacion;

import java.math.BigDecimal;
import java.math.RoundingMode;

import static com.inmobiliaria.backend.service.ValidacionContrato.cero;
import static com.inmobiliaria.backend.service.ValidacionContrato.noNegativo;
import static com.inmobiliaria.backend.service.ValidacionContrato.porcentaje;

/** Reglas de los honorarios de una operación: estados, formas de pago y coherencia entre montos y lo cobrado. */
final class ValidacionHonorarios {

    private ValidacionHonorarios() { }

    private static final java.util.Set<String> ESTADOS_HON = java.util.Set.of(
        "Pendiente", "Pactado", "Facturado", "Parcialmente abonado", "Abonado", "Anulado");
    private static final java.util.Set<String> FORMAS_PAGO_HON = java.util.Set.of("Efectivo", "Transferencia", "Cheque", "A convenir");
    /**
     * Honorarios de una parte: controla que el estado sea coherente con los montos y devuelve lo que cuenta
     * para el total (una parte anulada no suma).
     */
    private static BigDecimal validarParte(String parte, BigDecimal monto, BigDecimal cobrado, String estado, String forma,
                                              String comprobante, java.time.LocalDate fechaCobro) {
        if (estado != null && !ESTADOS_HON.contains(estado)) throw new IllegalArgumentException("Estado de honorarios inválido (" + parte + ").");
        if (forma != null && !FORMAS_PAGO_HON.contains(forma)) throw new IllegalArgumentException("Forma de pago de honorarios inválida (" + parte + ").");
        String est = estado == null ? "Pendiente" : estado;
        if ("Anulado".equals(est)) return BigDecimal.ZERO;
        BigDecimal m = cero(monto);
        BigDecimal c = cero(cobrado);
        if (c.compareTo(m) > 0)
            throw new IllegalArgumentException("Honorarios " + parte + ": lo cobrado no puede superar el monto pactado.");
        switch (est) {
            case "Facturado" -> {
                if (m.signum() <= 0) throw new IllegalArgumentException("Honorarios " + parte + ": no se puede marcar Facturado sin un monto.");
                if (comprobante == null || comprobante.isBlank())
                    throw new IllegalArgumentException("Honorarios " + parte + ": indicá el N° de comprobante de la factura.");
            }
            case "Parcialmente abonado" -> {
                if (c.signum() <= 0 || c.compareTo(m) >= 0)
                    throw new IllegalArgumentException("Honorarios " + parte + ": \"Parcialmente abonado\" necesita un monto cobrado mayor a cero y menor al total.");
            }
            case "Abonado" -> {
                if (m.signum() <= 0) throw new IllegalArgumentException("Honorarios " + parte + ": no se puede marcar Abonado sin un monto.");
                if (c.compareTo(m) != 0)
                    throw new IllegalArgumentException("Honorarios " + parte + ": \"Abonado\" exige que lo cobrado sea igual al monto total.");
            }
            default -> { /* Pendiente / Pactado: puede no haber cobrado nada o algo a cuenta */ }
        }
        return m;
    }

    /** Coherencia de todos los honorarios; el total lo calcula el servidor (suma de las partes no anuladas). */
    static void validar(ContratoOperacion c) {
        porcentaje(c.getHonParteAPorcentaje(), "la parte vendedora / locadora");
        porcentaje(c.getHonParteBPorcentaje(), "la parte compradora / locataria");
        porcentaje(c.getHonColegaPorcentaje(), "la inmobiliaria colega");
        noNegativo(c.getHonBaseCalculo(), "base de cálculo de honorarios");
        noNegativo(c.getHonParteACobrado(), "honorarios cobrados (vendedor / locador)");
        noNegativo(c.getHonParteBCobrado(), "honorarios cobrados (comprador / locatario)");
        for (String[] t : new String[][]{{c.getHonParteAComprobante(), "comprobante del vendedor / locador"}, {c.getHonParteBComprobante(), "comprobante del comprador / locatario"}})
            if (t[0] != null && t[0].length() > 50) throw new IllegalArgumentException("El " + t[1] + " es demasiado largo (máximo 50 caracteres).");
        if (c.getHonEscala() != null && c.getHonEscala().length() > 200) c.setHonEscala(c.getHonEscala().substring(0, 200));

        // "Abonado" sin indicar lo cobrado = se cobró todo (contratos cargados antes de existir este campo)
        if ("Abonado".equals(c.getHonParteAEstado()) && c.getHonParteACobrado() == null && c.getHonParteAMonto() != null) c.setHonParteACobrado(c.getHonParteAMonto());
        if ("Abonado".equals(c.getHonParteBEstado()) && c.getHonParteBCobrado() == null && c.getHonParteBMonto() != null) c.setHonParteBCobrado(c.getHonParteBMonto());

        BigDecimal a = validarParte("del vendedor / locador", c.getHonParteAMonto(), c.getHonParteACobrado(),
            c.getHonParteAEstado(), c.getHonParteAFormaPago(), c.getHonParteAComprobante(), c.getHonParteAFechaCobro());
        BigDecimal b = validarParte("del comprador / locatario", c.getHonParteBMonto(), c.getHonParteBCobrado(),
            c.getHonParteBEstado(), c.getHonParteBFormaPago(), c.getHonParteBComprobante(), c.getHonParteBFechaCobro());
        if (c.getHonParteAMonto() != null || c.getHonParteBMonto() != null || c.getHonMontoTotal() != null)
            c.setHonMontoTotal(a.add(b).setScale(2, RoundingMode.HALF_UP));
        if (!Boolean.TRUE.equals(c.getEsCoCorretaje())) c.setHonColegaPorcentaje(null);
    }
}
