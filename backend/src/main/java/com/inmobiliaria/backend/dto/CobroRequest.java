package com.inmobiliaria.backend.dto;

import com.inmobiliaria.backend.model.ContratoOperacion;
import com.inmobiliaria.backend.model.LiquidacionMensual;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Lo único que el navegador puede mandar al registrar un cobro de alquiler o de una estadía.
 *
 * Todo lo demás (número de recibo, mora, comisión, neto a rendir, usuario que lo registra, estado de la rendición,
 * si está anulado, ids de movimiento y de rendición) lo calcula y lo decide el servidor: como este objeto no tiene
 * esos campos, no hay forma de que lleguen desde afuera. Las reglas se aplican con @Valid en el controlador.
 */
public record CobroRequest(
    @Pattern(regexp = "^\\d{4}-(0[1-9]|1[0-2])$", message = "El mes debe tener formato AAAA-MM (ej: 2026-09)")
    String mesAnoLiquidado,

    LocalDate fechaVencimiento,

    @NotNull(message = "Indicá la fecha en que el inquilino pagó.")
    LocalDate fechaPagoReal,

    @NotNull(message = "Indicá el importe a cobrar.")
    @DecimalMin(value = "0.01", message = "El importe a cobrar debe ser mayor a cero.")
    @Digits(integer = 10, fraction = 2, message = "El importe es demasiado grande o tiene más de 2 decimales.")
    BigDecimal montoAlquilerBase,

    @DecimalMin(value = "0.01", message = "El alquiler del mes debe ser mayor a cero.")
    @Digits(integer = 10, fraction = 2, message = "El alquiler del mes es demasiado grande o tiene más de 2 decimales.")
    BigDecimal montoAlquilerMes,

    @DecimalMin(value = "0", message = "Los honorarios de administración deben estar entre 0 y 100 %.")
    @DecimalMax(value = "100", message = "Los honorarios de administración deben estar entre 0 y 100 %.")
    BigDecimal porcentajeHonorariosAdministracion,

    @Size(max = 80, message = "El concepto del cobro admite hasta 80 caracteres.")
    String concepto,

    @Size(max = 50, message = "El medio de pago es demasiado largo (máximo 50 caracteres).")
    String medioPago,

    Boolean moraParaInmobiliaria,

    @Size(max = 500, message = "Las observaciones son demasiado largas (máximo 500 caracteres).")
    String observaciones,

    @Size(max = 50, message = "Son demasiados servicios en un solo cobro (máximo 50).")
    List<Integer> cargosIds
) {

    /** Arma el cobro a registrar para el contrato indicado; el servicio completa y calcula el resto. */
    public LiquidacionMensual aLiquidacion(Integer idContrato) {
        LiquidacionMensual liq = new LiquidacionMensual();
        ContratoOperacion contrato = new ContratoOperacion();
        contrato.setIdOperacion(idContrato);
        liq.setContrato(contrato);
        liq.setMesAnoLiquidado(mesAnoLiquidado);
        liq.setFechaVencimiento(fechaVencimiento);
        liq.setFechaPagoReal(fechaPagoReal);
        liq.setMontoAlquilerBase(montoAlquilerBase);
        liq.setMontoAlquilerMes(montoAlquilerMes);
        // Si no viene, queda el 10 % por defecto de la liquidación (el servicio lo reemplaza por el del contrato si corresponde)
        if (porcentajeHonorariosAdministracion != null) liq.setPorcentajeHonorariosAdministracion(porcentajeHonorariosAdministracion);
        liq.setConcepto(concepto);
        liq.setMedioPago(medioPago == null || medioPago.isBlank() ? null : medioPago.trim());
        liq.setMoraParaInmobiliaria(Boolean.TRUE.equals(moraParaInmobiliaria));
        liq.setObservaciones(observaciones == null || observaciones.isBlank() ? null : observaciones.trim());
        liq.setCargosIds(cargosIds);
        return liq;
    }
}
