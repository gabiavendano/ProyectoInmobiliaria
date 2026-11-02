package com.inmobiliaria.backend.reportes;

import com.inmobiliaria.backend.model.MovimientoFinanciero;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;

@Getter
@AllArgsConstructor
public class MovimientoReporte {

    private final LocalDate fecha;
    private final String tipo;
    private final String concepto;
    private final String propiedad;
    private final String persona;
    private final String moneda;
    private final String estado;
    private final BigDecimal montoConSigno;

    public Date getFechaDate() {
        return fecha == null ? null : Date.from(fecha.atStartOfDay(ZoneId.systemDefault()).toInstant());
    }

    public static MovimientoReporte desde(MovimientoFinanciero m) {
        BigDecimal monto = m.getMonto() == null ? BigDecimal.ZERO : m.getMonto();
        BigDecimal conSigno = "Ingreso".equals(m.getTipo()) ? monto : monto.negate();
        String concepto = primeroConTexto(m.getConceptoIngreso(), m.getConceptoEgreso(), m.getObservaciones());
        return new MovimientoReporte(
                m.getFecha(),
                m.getTipo(),
                concepto,
                m.getPropiedad() == null ? "" : texto(m.getPropiedad().getTitulo()),
                m.getPersona() == null ? "" : texto(m.getPersona().getNombreCompleto()),
                m.getMoneda() == null ? "ARS" : m.getMoneda().name(),
                m.getEstado(),
                conSigno);
    }

    private static String primeroConTexto(String... opciones) {
        for (String o : opciones) {
            if (o != null && !o.isBlank()) return o.trim();
        }
        return "";
    }

    private static String texto(String valor) {
        return valor == null ? "" : valor;
    }
}
