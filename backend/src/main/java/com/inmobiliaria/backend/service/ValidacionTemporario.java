package com.inmobiliaria.backend.service;

import com.inmobiliaria.backend.model.ContratoOperacion;

import java.math.BigDecimal;
import java.math.RoundingMode;

import static com.inmobiliaria.backend.service.ValidacionContrato.noNegativo;

/** Reglas de datos de los alquileres temporarios (estadías): fechas, precio, huéspedes, seña y registro de cobros. */
final class ValidacionTemporario {

    private ValidacionTemporario() { }

    /** Alquiler temporario: precio total, moneda y fechas siempre coinciden con los campos generales; controles de huéspedes, seña y depósito. */
    static void sincronizar(ContratoOperacion c) {
        if (c.getTempCheckOut() != null) c.setFechaFin(c.getTempCheckOut());
        if (c.getTempCheckIn() != null) c.setFechaInicio(c.getTempCheckIn());
        // Precio total: el que se cargó; si falta, noches × precio por noche
        if (c.getTempPrecioTotal() == null && c.getTempPrecioNoche() != null && c.getTempCheckOut() != null
                && c.getTempCheckOut().isAfter(c.getTempCheckIn())) {
            long noches = java.time.temporal.ChronoUnit.DAYS.between(c.getTempCheckIn(), c.getTempCheckOut());
            c.setTempPrecioTotal(c.getTempPrecioNoche().multiply(java.math.BigDecimal.valueOf(noches)).setScale(2, RoundingMode.HALF_UP));
        }
        if (c.getTempPrecioTotal() != null) c.setMontoTotalOperacion(c.getTempPrecioTotal());
        if (c.getTempMoneda() != null) c.setMonedaOperacion(c.getTempMoneda());
        if (c.getTempHuespedes() == null || c.getTempHuespedes() < 1 || c.getTempHuespedes() > 100)
            throw new IllegalArgumentException("La cantidad de huéspedes debe estar entre 1 y 100.");
        // Seña / reserva: se carga como porcentaje (0 a 100) del precio total y el monto se calcula solo.
        if (c.getTempSeniaPorcentaje() != null) {
            BigDecimal pct = c.getTempSeniaPorcentaje();
            if (pct.signum() < 0 || pct.compareTo(new BigDecimal("100")) > 0)
                throw new IllegalArgumentException("La seña debe estar entre 0 y 100 % del precio total de la estadía.");
            if (c.getTempPrecioTotal() != null)
                c.setTempSenia(c.getTempPrecioTotal().multiply(pct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP));
        } else if (c.getTempSenia() != null && c.getTempPrecioTotal() != null && c.getTempPrecioTotal().signum() > 0) {
            // Operaciones cargadas antes con la seña en dinero: se deriva el porcentaje
            c.setTempSeniaPorcentaje(c.getTempSenia().multiply(new BigDecimal("100"))
                .divide(c.getTempPrecioTotal(), 2, RoundingMode.HALF_UP));
        }
        noNegativo(c.getTempSenia(), "seña");
        noNegativo(c.getTempDeposito(), "depósito");
        if (c.getTempSenia() != null && c.getTempPrecioTotal() != null && c.getTempSenia().compareTo(c.getTempPrecioTotal()) > 0)
            throw new IllegalArgumentException("La seña no puede ser mayor al precio total de la estadía.");
        // Registro de cobros: fechas reales (no futuras) y en orden lógico
        java.time.LocalDate hoy = java.time.LocalDate.now();
        java.time.LocalDate fs = c.getTempSeniaCobradaFecha(), fl = c.getTempSaldoCobradoFecha();
        if (fs != null) {
            if (c.getTempSenia() == null || c.getTempSenia().signum() <= 0)
                throw new IllegalArgumentException("No hay seña pactada: cargá primero el porcentaje para poder registrar su cobro.");
            if (fs.isAfter(hoy)) throw new IllegalArgumentException("La fecha de cobro de la seña no puede ser futura.");
        }
        if (fl != null) {
            if (fl.isAfter(hoy)) throw new IllegalArgumentException("La fecha de cobro del saldo no puede ser futura.");
            if (fs != null && fl.isBefore(fs)) throw new IllegalArgumentException("El saldo no puede cobrarse antes que la seña.");
        }
    }
}
