package com.inmobiliaria.backend.service;

import com.inmobiliaria.backend.model.*;
import com.inmobiliaria.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.Objects;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;

@Service
public class ContratoService {

    @Autowired private ContratoRepository contratoRepo;
    @Autowired private PropiedadRepository propiedadRepo;
    @Autowired private LiquidacionRepository liquidacionRepo;
    @Autowired private AuditoriaService auditoria;
    @Autowired @org.springframework.context.annotation.Lazy private ContratoService self;

    private static final java.util.Set<String> PREPARATORIOS = java.util.Set.of(
        "Borrador", "En preparación", "Documentación pendiente", "Lista para contrato", "Contrato generado", "Pendiente de firma");

    private static final java.util.Set<String> ESTADOS_OPERACION_VALIDOS;
    static {
        java.util.Set<String> s = new java.util.LinkedHashSet<>(PREPARATORIOS);
        s.add("Firmada");
        s.add("Vigente");
        ESTADOS_OPERACION_VALIDOS = java.util.Collections.unmodifiableSet(s);
    }

    private static void validarEstadoOperacion(ContratoOperacion c) {
        String e = c.getEstadoOperacion();
        if (e == null || e.isBlank()) return;
        c.setEstadoOperacion(e.trim());
        if (!ESTADOS_OPERACION_VALIDOS.contains(c.getEstadoOperacion()))
            throw new IllegalArgumentException("Estado de la operación inválido: \"" + e + "\". Opciones: "
                + String.join(", ", ESTADOS_OPERACION_VALIDOS) + ".");
    }

    private static boolean esPreparatorio(ContratoOperacion c) {
        return c.getEstadoOperacion() != null && PREPARATORIOS.contains(c.getEstadoOperacion().trim());
    }

    private static boolean esTemporario(ContratoOperacion c) {
        return c.getTipoContrato() == ContratoOperacion.TipoContrato.Locacion && c.getTempCheckIn() != null;
    }

    private static void validarLargosDeTexto(ContratoOperacion c) {
        for (java.lang.reflect.Field f : ContratoOperacion.class.getDeclaredFields()) {
            if (f.getType() != String.class || java.lang.reflect.Modifier.isStatic(f.getModifiers())) continue;
            jakarta.persistence.Column col = f.getAnnotation(jakarta.persistence.Column.class);
            if (col == null || !col.columnDefinition().isEmpty()) continue;
            try {
                f.setAccessible(true);
                Object v = f.get(c);
                if (v instanceof String t && t.length() > col.length())
                    throw new IllegalArgumentException("El campo «" + com.inmobiliaria.backend.config.MensajesBaseDatos.legible(col.name())
                        + "» es demasiado largo (máximo " + col.length() + " caracteres; tiene " + t.length() + ").");
            } catch (IllegalAccessException ignored) { }
        }
    }

    private static void noNegativo(BigDecimal v, String campo) {
        if (v != null && v.signum() < 0) throw new IllegalArgumentException("El campo \"" + campo + "\" no puede ser negativo.");
    }

    private void validarCondiciones(ContratoOperacion c) {
        validarLargosDeTexto(c);
        sincronizarAlquilerAnual(c);
        validarGarantes(c);
        if (c.getFechaInicio() == null) throw new IllegalArgumentException("La fecha de inicio es obligatoria.");
        if (c.getFechaFin() != null && !c.getFechaFin().isAfter(c.getFechaInicio()))
            throw new IllegalArgumentException("La fecha de fin debe ser posterior a la de inicio.");
        noNegativo(c.getMontoTotalOperacion(), "monto total");
        noNegativo(c.getVenPrecio(), "precio de venta");
        noNegativo(c.getVenAnticipo(), "anticipo");
        noNegativo(c.getVenMontoCuota(), "monto de la cuota");
        noNegativo(c.getVenMontoReserva(), "reserva / seña");
        noNegativo(c.getPerDiferenciaMonto(), "diferencia de la permuta");
        noNegativo(c.getAlqCanonMonto(), "canon mensual");
        noNegativo(c.getAlqMontoDeposito(), "depósito");
        noNegativo(c.getTempPrecioNoche(), "precio por noche");
        noNegativo(c.getTempPrecioTotal(), "precio total");
        noNegativo(c.getHonMontoTotal(), "honorarios totales");
        noNegativo(c.getHonParteAMonto(), "honorarios del vendedor / locador");
        noNegativo(c.getHonParteBMonto(), "honorarios del comprador / locatario");
        validarHonorarios(c);
        if (c.getInterestMoraDiario() != null
                && (c.getInterestMoraDiario().signum() < 0 || c.getInterestMoraDiario().compareTo(BigDecimal.ONE) > 0))
            throw new IllegalArgumentException("El interés diario por mora debe estar entre 0 y 1 (0.0005 = 0,05 % por día).");
        validarPermuta(c);
        validarSinSuperposicion(c);
        boolean requierePrecio = c.getTipoContrato() != ContratoOperacion.TipoContrato.Permuta;
        if (requierePrecio && (c.getMontoTotalOperacion() == null || c.getMontoTotalOperacion().signum() <= 0))
            throw new IllegalArgumentException(c.getTipoContrato() == ContratoOperacion.TipoContrato.Compraventa
                ? "Indicá el precio de la venta (mayor a cero)."
                : (esTemporario(c) ? "Indicá el precio total de la estadía (mayor a cero)." : "Indicá el canon mensual (mayor a cero)."));
        if (c.getTipoContrato() == ContratoOperacion.TipoContrato.Locacion && c.getFechaFin() == null)
            throw new IllegalArgumentException("La fecha de fin es obligatoria en los alquileres.");

        boolean esLocacion = c.getTipoContrato() == ContratoOperacion.TipoContrato.Locacion;
        boolean esUsd      = c.getMonedaOperacion() != null && c.getMonedaOperacion() != ContratoOperacion.Moneda.ARS;
        if (!esLocacion || esTemporario(c) || esUsd || c.getIndiceAjuste() == null
                || c.getIndiceAjuste() == ContratoOperacion.IndiceAjuste.Ninguno) {
            c.setIndiceAjuste(ContratoOperacion.IndiceAjuste.Ninguno);
            c.setFrecuenciaAjusteMeses(null);
        } else {
            if (c.getFrecuenciaAjusteMeses() == null || c.getFrecuenciaAjusteMeses() <= 0)
                throw new IllegalStateException("Elegiste ajustar el canon por " + c.getIndiceAjuste() + ": indicá cada cuántos meses se ajusta (frecuencia de ajuste).");
            if (c.getFrecuenciaAjusteMeses() > 12)
                throw new IllegalStateException("La frecuencia de ajuste no puede superar los 12 meses.");
        }
    }

    private void sincronizarAlquilerAnual(ContratoOperacion c) {
        if (esTemporario(c)) { sincronizarTemporario(c); return; }
        if (c.getTipoContrato() != ContratoOperacion.TipoContrato.Locacion) return;
        if (c.getAlqCanonMonto() != null) c.setMontoTotalOperacion(c.getAlqCanonMonto()); else c.setAlqCanonMonto(c.getMontoTotalOperacion());
        if (c.getAlqCanonMoneda() != null) c.setMonedaOperacion(c.getAlqCanonMoneda()); else c.setAlqCanonMoneda(c.getMonedaOperacion());
        if (c.getAlqFechaInicio() != null) c.setFechaInicio(c.getAlqFechaInicio()); else c.setAlqFechaInicio(c.getFechaInicio());
        if (c.getAlqFechaFin() != null) c.setFechaFin(c.getAlqFechaFin()); else c.setAlqFechaFin(c.getFechaFin());
        if (c.getAlqDiaVencimiento() == null) c.setAlqDiaVencimiento(10);
        if (c.getAlqDiaVencimiento() < 1 || c.getAlqDiaVencimiento() > 28)
            throw new IllegalArgumentException("El día de vencimiento del alquiler debe estar entre 1 y 28.");
        if (c.getAlqPorcentajeAdministracion() == null) c.setAlqPorcentajeAdministracion(new BigDecimal("10.00"));
        if (c.getAlqPorcentajeAdministracion().signum() < 0 || c.getAlqPorcentajeAdministracion().compareTo(new BigDecimal("100")) > 0)
            throw new IllegalArgumentException("Los honorarios de administración deben estar entre 0 y 100 %.");
    }

    private void sincronizarTemporario(ContratoOperacion c) {
        if (c.getTempCheckOut() != null) c.setFechaFin(c.getTempCheckOut());
        if (c.getTempCheckIn() != null) c.setFechaInicio(c.getTempCheckIn());
        if (c.getTempPrecioTotal() == null && c.getTempPrecioNoche() != null && c.getTempCheckOut() != null
                && c.getTempCheckOut().isAfter(c.getTempCheckIn())) {
            long noches = java.time.temporal.ChronoUnit.DAYS.between(c.getTempCheckIn(), c.getTempCheckOut());
            c.setTempPrecioTotal(c.getTempPrecioNoche().multiply(java.math.BigDecimal.valueOf(noches)).setScale(2, RoundingMode.HALF_UP));
        }
        if (c.getTempPrecioTotal() != null) c.setMontoTotalOperacion(c.getTempPrecioTotal());
        if (c.getTempMoneda() != null) c.setMonedaOperacion(c.getTempMoneda());
        if (c.getTempHuespedes() == null || c.getTempHuespedes() < 1 || c.getTempHuespedes() > 100)
            throw new IllegalArgumentException("La cantidad de huéspedes debe estar entre 1 y 100.");
        if (c.getTempSeniaPorcentaje() != null) {
            BigDecimal pct = c.getTempSeniaPorcentaje();
            if (pct.signum() < 0 || pct.compareTo(new BigDecimal("100")) > 0)
                throw new IllegalArgumentException("La seña debe estar entre 0 y 100 % del precio total de la estadía.");
            if (c.getTempPrecioTotal() != null)
                c.setTempSenia(c.getTempPrecioTotal().multiply(pct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP));
        } else if (c.getTempSenia() != null && c.getTempPrecioTotal() != null && c.getTempPrecioTotal().signum() > 0) {
            c.setTempSeniaPorcentaje(c.getTempSenia().multiply(new BigDecimal("100"))
                .divide(c.getTempPrecioTotal(), 2, RoundingMode.HALF_UP));
        }
        noNegativo(c.getTempSenia(), "seña");
        noNegativo(c.getTempDeposito(), "depósito");
        if (c.getTempSenia() != null && c.getTempPrecioTotal() != null && c.getTempSenia().compareTo(c.getTempPrecioTotal()) > 0)
            throw new IllegalArgumentException("La seña no puede ser mayor al precio total de la estadía.");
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

    private void validarSinSuperposicion(ContratoOperacion c) {
        if (!esTemporario(c) || c.getTempCheckIn() == null || c.getTempCheckOut() == null || c.getPropiedad() == null) return;
        for (ContratoOperacion o : contratoRepo.findByPropiedadIdPropiedad(c.getPropiedad().getIdPropiedad())) {
            if (o == c || (o.getIdOperacion() != null && o.getIdOperacion().equals(c.getIdOperacion()))) continue;
            if (!esTemporario(o) || o.getEstadoContrato() != ContratoOperacion.EstadoContrato.Vigente) continue;
            if (c.getTempCheckIn().isBefore(o.getTempCheckOut()) && o.getTempCheckIn().isBefore(c.getTempCheckOut()))
                throw new IllegalStateException("Esas fechas se superponen con otra estadía confirmada de esta propiedad (del "
                    + o.getTempCheckIn() + " al " + o.getTempCheckOut() + ", operación #" + o.getIdOperacion() + ").");
        }
    }

    private void validarSinEstadiasPendientes(ContratoOperacion c, Propiedad prop) {
        if (esTemporario(c)) return;
        java.time.LocalDate hoy = java.time.LocalDate.now();
        for (ContratoOperacion o : contratoRepo.findByPropiedadIdPropiedad(prop.getIdPropiedad())) {
            if (o == c) continue;
            if (esTemporario(o) && o.getEstadoContrato() == ContratoOperacion.EstadoContrato.Vigente
                    && o.getTempCheckOut() != null && !o.getTempCheckOut().isBefore(hoy))
                throw new IllegalStateException("'" + prop.getTitulo() + "' tiene una estadía temporaria confirmada hasta el "
                    + o.getTempCheckOut() + " (operación #" + o.getIdOperacion() + "). Finalizala o rescindila antes.");
        }
    }

    private void validarGarantes(ContratoOperacion c) {
        if (c.getGarantesAdicionales() == null || c.getGarantesAdicionales().isEmpty()) return;
        if (c.getTipoContrato() != ContratoOperacion.TipoContrato.Locacion || esTemporario(c)) {
            c.setGarantesAdicionales(new java.util.ArrayList<>());
            return;
        }
        java.util.List<Integer> ids = new java.util.ArrayList<>(new java.util.LinkedHashSet<>(c.getGarantesAdicionales()));
        c.setGarantesAdicionales(ids);
        Integer inquilino = c.getCompradorInquilino() == null ? null : c.getCompradorInquilino().getIdPersona();
        Integer propietario = c.getVendedorPropietario() == null ? null : c.getVendedorPropietario().getIdPersona();
        for (Integer g : ids) {
            if (g == null) throw new IllegalArgumentException("Hay un garante sin identificar.");
            if (g.equals(inquilino)) throw new IllegalStateException("El locatario no puede ser su propio garante.");
            if (g.equals(propietario)) throw new IllegalStateException("El propietario no puede ser garante del alquiler.");
            auditoria.validarNoInhibido(g);
        }
    }

    private static final java.util.Set<String> ESTADOS_HON = java.util.Set.of(
        "Pendiente", "Pactado", "Facturado", "Parcialmente abonado", "Abonado", "Anulado");
    private static final java.util.Set<String> FORMAS_PAGO_HON = java.util.Set.of("Efectivo", "Transferencia", "Cheque", "A convenir");
    private static final BigDecimal CIEN = new BigDecimal("100");

    private static void porcentaje(BigDecimal v, String campo) {
        if (v != null && (v.signum() < 0 || v.compareTo(CIEN) > 0))
            throw new IllegalArgumentException("El porcentaje de " + campo + " debe estar entre 0 y 100.");
    }

    private static BigDecimal cero(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }

    private BigDecimal validarParteHonorarios(String parte, BigDecimal monto, BigDecimal cobrado, String estado, String forma,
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
            default -> {  }
        }
        return m;
    }

    private void validarHonorarios(ContratoOperacion c) {
        porcentaje(c.getHonParteAPorcentaje(), "la parte vendedora / locadora");
        porcentaje(c.getHonParteBPorcentaje(), "la parte compradora / locataria");
        porcentaje(c.getHonColegaPorcentaje(), "la inmobiliaria colega");
        noNegativo(c.getHonBaseCalculo(), "base de cálculo de honorarios");
        noNegativo(c.getHonParteACobrado(), "honorarios cobrados (vendedor / locador)");
        noNegativo(c.getHonParteBCobrado(), "honorarios cobrados (comprador / locatario)");
        for (String[] t : new String[][]{{c.getHonParteAComprobante(), "comprobante del vendedor / locador"}, {c.getHonParteBComprobante(), "comprobante del comprador / locatario"}})
            if (t[0] != null && t[0].length() > 50) throw new IllegalArgumentException("El " + t[1] + " es demasiado largo (máximo 50 caracteres).");
        if (c.getHonEscala() != null && c.getHonEscala().length() > 200) c.setHonEscala(c.getHonEscala().substring(0, 200));

        if ("Abonado".equals(c.getHonParteAEstado()) && c.getHonParteACobrado() == null && c.getHonParteAMonto() != null) c.setHonParteACobrado(c.getHonParteAMonto());
        if ("Abonado".equals(c.getHonParteBEstado()) && c.getHonParteBCobrado() == null && c.getHonParteBMonto() != null) c.setHonParteBCobrado(c.getHonParteBMonto());

        BigDecimal a = validarParteHonorarios("del vendedor / locador", c.getHonParteAMonto(), c.getHonParteACobrado(),
            c.getHonParteAEstado(), c.getHonParteAFormaPago(), c.getHonParteAComprobante(), c.getHonParteAFechaCobro());
        BigDecimal b = validarParteHonorarios("del comprador / locatario", c.getHonParteBMonto(), c.getHonParteBCobrado(),
            c.getHonParteBEstado(), c.getHonParteBFormaPago(), c.getHonParteBComprobante(), c.getHonParteBFechaCobro());
        if (c.getHonParteAMonto() != null || c.getHonParteBMonto() != null || c.getHonMontoTotal() != null)
            c.setHonMontoTotal(a.add(b).setScale(2, RoundingMode.HALF_UP));
        if (!Boolean.TRUE.equals(c.getEsCoCorretaje())) c.setHonColegaPorcentaje(null);
    }

    private void validarPermuta(ContratoOperacion c) {
        if (c.getTipoContrato() != ContratoOperacion.TipoContrato.Permuta) {
            c.setPerPropiedadBId(null);
            return;
        }
        if (c.getPerBienesA() != null && c.getPerBienesA().isBlank()) c.setPerBienesA(null);
        if (c.getPerBienesB() != null && c.getPerBienesB().isBlank()) c.setPerBienesB(null);
        if (c.getPerBienesB() == null && c.getPerPropiedadBId() == null)
            throw new IllegalArgumentException("Permuta: indicá qué entrega la Parte B (elegí una propiedad cargada o describí el bien).");

        java.math.BigDecimal dif = c.getPerDiferenciaMonto();
        if (dif == null || dif.signum() == 0) {
            c.setPerDiferenciaMonto(java.math.BigDecimal.ZERO);
            c.setPerQuienPagaDiferencia(null);
        } else {
            if (c.getPerDiferenciaMoneda() == null)
                throw new IllegalArgumentException("Permuta: indicá la moneda de la diferencia en efectivo.");
            if (!"Parte A".equals(c.getPerQuienPagaDiferencia()) && !"Parte B".equals(c.getPerQuienPagaDiferencia()))
                throw new IllegalArgumentException("Permuta: indicá quién abona la diferencia (Parte A o Parte B).");
        }
        c.setMontoTotalOperacion(c.getPerDiferenciaMonto());
        if (c.getPerDiferenciaMoneda() != null) c.setMonedaOperacion(c.getPerDiferenciaMoneda());

        if (c.getPerPropiedadBId() != null) {
            Integer idA = c.getPropiedad() == null ? null : c.getPropiedad().getIdPropiedad();
            if (c.getPerPropiedadBId().equals(idA))
                throw new IllegalStateException("Permuta: la propiedad de la Parte B no puede ser la misma que la de la Parte A.");
            Propiedad b = propiedadRepo.findById(c.getPerPropiedadBId())
                .orElseThrow(() -> new IllegalArgumentException("Permuta: no existe la propiedad de la Parte B."));
            if (Boolean.TRUE.equals(b.getEsComplejo()) && propiedadRepo.countByIdComplejo(b.getIdPropiedad()) > 0)
                throw new IllegalStateException("Permuta: '" + b.getTitulo() + "' es un complejo; elegí la unidad puntual.");
            Integer duenioB = b.getPropietarioActual() == null ? null : b.getPropietarioActual().getIdPersona();
            Integer parteB = c.getCompradorInquilino() == null ? null : c.getCompradorInquilino().getIdPersona();
            if (duenioB == null || !duenioB.equals(parteB))
                throw new IllegalStateException("Permuta: '" + b.getTitulo() + "' no figura a nombre de la Parte B. Elegí otra propiedad o describí el bien a mano.");
        }
    }

    private Propiedad propiedadPermutaLibre(ContratoOperacion c) {
        if (c.getTipoContrato() != ContratoOperacion.TipoContrato.Permuta || c.getPerPropiedadBId() == null) return null;
        Propiedad b = propiedadRepo.findById(c.getPerPropiedadBId())
            .orElseThrow(() -> new IllegalArgumentException("Permuta: no existe la propiedad de la Parte B."));
        if (b.getEstadoPropiedad() != null && b.getEstadoPropiedad() != Propiedad.EstadoPropiedad.Disponible)
            throw new IllegalStateException("Permuta: '" + b.getTitulo() + "' no está disponible (estado actual: " + b.getEstadoPropiedad() + ").");
        return b;
    }

    private void validarPartes(ContratoOperacion c, Integer idPropiedad, boolean revisarLegajo) {
        Integer idInquilino = c.getCompradorInquilino().getIdPersona();
        Integer idVendedor = c.getVendedorPropietario().getIdPersona();
        if (idInquilino.equals(idVendedor))
            throw new IllegalStateException("El vendedor/propietario y el comprador/inquilino no pueden ser la misma persona.");
        if (!esTemporario(c)) {
            auditoria.validarEstadoBcra(idInquilino);
            auditoria.validarNoInhibido(idInquilino);
        }
        auditoria.validarNoInhibido(idVendedor);
        if (revisarLegajo && !esTemporario(c)) auditoria.validarLegajosPropiedad(idPropiedad);
        if (revisarLegajo && c.getTipoContrato() == ContratoOperacion.TipoContrato.Permuta && c.getPerPropiedadBId() != null)
            auditoria.validarLegajosPropiedad(c.getPerPropiedadBId());
    }

    private Propiedad propiedadLibre(Integer idPropiedad) {
        Propiedad prop = propiedadRepo.findById(idPropiedad)
            .orElseThrow(() -> new IllegalArgumentException("Propiedad no encontrada: " + idPropiedad));
        if (Boolean.TRUE.equals(prop.getEsComplejo()) && propiedadRepo.countByIdComplejo(idPropiedad) > 0)
            throw new IllegalStateException(
                "'" + prop.getTitulo() + "' es un complejo con unidades. Elegí la unidad puntual que se alquila o vende.");
        if (prop.getEstadoPropiedad() != null && prop.getEstadoPropiedad() != Propiedad.EstadoPropiedad.Disponible)
            throw new IllegalStateException("La propiedad '" + prop.getTitulo()
                + "' no está disponible (estado actual: " + prop.getEstadoPropiedad() + ").");
        return prop;
    }

    private void bloquearOperacion(Propiedad prop, ContratoOperacion c) {
        if (esTemporario(c)) return;
        validarSinEstadiasPendientes(c, prop);
        bloquearPropiedad(prop, c.getTipoContrato());
        bloquearPermutaB(c);
    }

    private void bloquearPermutaB(ContratoOperacion c) {
        Propiedad b = propiedadPermutaLibre(c);
        if (b != null) { b.setEstadoPropiedad(Propiedad.EstadoPropiedad.Permutada); propiedadRepo.save(b); }
    }

    private void bloquearPropiedad(Propiedad prop, ContratoOperacion.TipoContrato tipo) {
        switch (tipo) {
            case Locacion    -> prop.setEstadoPropiedad(Propiedad.EstadoPropiedad.Alquilada);
            case Compraventa -> prop.setEstadoPropiedad(Propiedad.EstadoPropiedad.Reservada);
            case Permuta     -> prop.setEstadoPropiedad(Propiedad.EstadoPropiedad.Permutada);
        }
        propiedadRepo.save(prop);
    }

    @Transactional
    public ContratoOperacion crearContrato(ContratoOperacion contrato) {

        if (contrato.getCompradorInquilino() == null)
            throw new IllegalArgumentException("El contrato debe tener un comprador/inquilino asociado.");
        if (contrato.getPropiedad() == null)
            throw new IllegalArgumentException("El contrato debe tener una propiedad asociada.");
        if (contrato.getTipoContrato() == null)
            throw new IllegalArgumentException("El contrato debe indicar el tipo (Locación, Compraventa o Permuta).");
        if (contrato.getCompradorInquilino().getIdPersona() == null || contrato.getPropiedad().getIdPropiedad() == null)
            throw new IllegalArgumentException("Propiedad y comprador/inquilino deben existir (falta el id).");

        Integer idPropiedad = contrato.getPropiedad().getIdPropiedad();
        Propiedad prop = propiedadLibre(idPropiedad);

        if (prop.getPropietarioActual() == null)
            throw new IllegalStateException("La propiedad '" + prop.getTitulo() + "' no tiene propietario cargado.");
        contrato.setVendedorPropietario(prop.getPropietarioActual());

        contrato.setIdOperacion(null);
        contrato.setDocumentos(new java.util.ArrayList<>());
        if (contrato.getFechaAlta() == null) contrato.setFechaAlta(java.time.LocalDate.now());
        validarEstadoOperacion(contrato);
        boolean borrador = esPreparatorio(contrato);
        contrato.setEstadoContrato(borrador ? ContratoOperacion.EstadoContrato.Borrador : ContratoOperacion.EstadoContrato.Vigente);
        if (contrato.getEstadoOperacion() == null || contrato.getEstadoOperacion().isBlank())
            contrato.setEstadoOperacion(borrador ? "Borrador" : "Vigente");

        validarPartes(contrato, idPropiedad, true);
        validarCondiciones(contrato);

        ContratoOperacion guardado = contratoRepo.save(contrato);
        if (!borrador) bloquearOperacion(prop, contrato);
        return guardado;
    }

    @Transactional
    public ContratoOperacion activarContrato(Integer id) {
        ContratoOperacion c = contratoRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Contrato no encontrado."));
        if (c.getEstadoContrato() != ContratoOperacion.EstadoContrato.Borrador)
            throw new IllegalStateException("Solo se puede activar una operación en borrador (estado actual: " + c.getEstadoContrato() + ").");
        Propiedad prop = propiedadLibre(c.getPropiedad().getIdPropiedad());
        validarPartes(c, prop.getIdPropiedad(), true);
        validarCondiciones(c);
        c.setEstadoContrato(ContratoOperacion.EstadoContrato.Vigente);
        if (esPreparatorio(c)) c.setEstadoOperacion("Vigente");
        bloquearOperacion(prop, c);
        return contratoRepo.save(c);
    }

    @Transactional
    public ContratoOperacion actualizarContrato(Integer id, ContratoOperacion datos) {
        ContratoOperacion c = contratoRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Contrato no encontrado."));
        if (c.getEstadoContrato() != ContratoOperacion.EstadoContrato.Borrador
                && c.getEstadoContrato() != ContratoOperacion.EstadoContrato.Vigente)
            throw new IllegalStateException("Una operación " + (c.getEstadoContrato() == ContratoOperacion.EstadoContrato.Rescindido ? "rescindida" : "finalizada") + " ya no se puede editar.");
        if (datos.getCompradorInquilino() == null || datos.getCompradorInquilino().getIdPersona() == null)
            throw new IllegalArgumentException("El contrato debe tener un comprador/inquilino asociado.");

        validarEstadoOperacion(datos);
        Integer compradorAnterior = c.getCompradorInquilino().getIdPersona();
        java.time.LocalDate inicioAnterior = c.getFechaInicio();
        boolean conCobros = c.getIdOperacion() != null && liquidacionRepo.findByContratoIdOperacion(c.getIdOperacion()).stream()
            .anyMatch(l -> !Boolean.TRUE.equals(l.getAnulada()));
        if (conCobros) {
            if (!datos.getCompradorInquilino().getIdPersona().equals(compradorAnterior))
                throw new IllegalStateException("Este contrato ya tiene cobros registrados: no se puede cambiar el inquilino. Rescindilo y creá uno nuevo.");
            java.time.LocalDate inicioNuevo = datos.getAlqFechaInicio() != null ? datos.getAlqFechaInicio() : datos.getFechaInicio();
            if (inicioAnterior != null && inicioNuevo != null && !inicioAnterior.equals(inicioNuevo))
                throw new IllegalStateException("Este contrato ya tiene cobros registrados: no se puede cambiar la fecha de inicio.");
        }
        Integer permutaBAnterior = c.getPerPropiedadBId();
        String estadoOpAnterior = c.getEstadoOperacion();
        boolean eraBorrador = c.getEstadoContrato() == ContratoOperacion.EstadoContrato.Borrador;

        org.springframework.beans.BeanUtils.copyProperties(datos, c,
            "idOperacion", "propiedad", "vendedorPropietario", "tipoContrato", "estadoContrato", "documentos", "usuarioResponsable");

        if (!eraBorrador) c.setPerPropiedadBId(permutaBAnterior);
        if (datos.getEstadoOperacion() == null || datos.getEstadoOperacion().isBlank()) c.setEstadoOperacion(estadoOpAnterior);
        if (!eraBorrador && esPreparatorio(c)) c.setEstadoOperacion(estadoOpAnterior);

        boolean cambioComprador = !c.getCompradorInquilino().getIdPersona().equals(compradorAnterior);
        if (cambioComprador) {
            validarPartes(c, c.getPropiedad().getIdPropiedad(), false);
        } else if (c.getCompradorInquilino().getIdPersona().equals(c.getVendedorPropietario().getIdPersona())) {
            throw new IllegalStateException("El vendedor/propietario y el comprador/inquilino no pueden ser la misma persona.");
        }
        validarCondiciones(c);

        if (eraBorrador && !esPreparatorio(c)) {
            Propiedad prop = propiedadLibre(c.getPropiedad().getIdPropiedad());
            validarPartes(c, prop.getIdPropiedad(), true);
            c.setEstadoContrato(ContratoOperacion.EstadoContrato.Vigente);
            bloquearOperacion(prop, c);
        }
        return contratoRepo.save(c);
    }

    @Transactional
    public ContratoOperacion finalizarContrato(Integer id) {
        ContratoOperacion c = contratoRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Contrato no encontrado."));
        if (c.getTipoContrato() != ContratoOperacion.TipoContrato.Locacion)
            throw new IllegalStateException("Solo los alquileres se finalizan así (las ventas se cierran con \"Cerrar venta\").");
        if (c.getEstadoContrato() != ContratoOperacion.EstadoContrato.Vigente)
            throw new IllegalStateException("Solo se puede finalizar un contrato vigente (estado actual: " + c.getEstadoContrato() + ").");
        return finalizarYLiberar(c);
    }

    private ContratoOperacion finalizarYLiberar(ContratoOperacion c) {
        c.setEstadoContrato(ContratoOperacion.EstadoContrato.Finalizado);
        Propiedad prop = c.getPropiedad();
        if (!esTemporario(c) && prop.getEstadoPropiedad() == Propiedad.EstadoPropiedad.Alquilada) {
            prop.setEstadoPropiedad(Propiedad.EstadoPropiedad.Disponible);
            propiedadRepo.save(prop);
        }
        return contratoRepo.save(c);
    }

    @Transactional
    public int finalizarTemporariosVencidos() {
        java.time.LocalDate hoy = java.time.LocalDate.now();
        int n = 0;
        for (ContratoOperacion c : contratoRepo.findAll()) {
            if (c.getEstadoContrato() == ContratoOperacion.EstadoContrato.Vigente && esTemporario(c)
                    && c.getFechaFin() != null && c.getFechaFin().isBefore(hoy)) {
                finalizarYLiberar(c);
                n++;
            }
        }
        return n;
    }

    @Transactional
    public LiquidacionMensual registrarLiquidacion(LiquidacionMensual liq) {

        if (liq.getContrato() == null || liq.getContrato().getIdOperacion() == null) {
            throw new IllegalArgumentException("La liquidación debe indicar el contrato.");
        }
        ContratoOperacion contrato = contratoRepo
            .findById(liq.getContrato().getIdOperacion())
            .orElseThrow(() -> new IllegalArgumentException("Contrato no encontrado."));

        if (contrato.getTipoContrato() != ContratoOperacion.TipoContrato.Locacion) {
            throw new IllegalStateException("Solo los contratos de Locación generan liquidaciones mensuales.");
        }
        boolean cobroEstadiaTardio = esTemporario(contrato) && contrato.getEstadoContrato() == ContratoOperacion.EstadoContrato.Finalizado
            && liq.getConcepto() != null && ("Seña de estadía".equals(liq.getConcepto().trim()) || "Saldo de estadía".equals(liq.getConcepto().trim()));
        if (contrato.getEstadoContrato() != ContratoOperacion.EstadoContrato.Vigente && !cobroEstadiaTardio) {
            throw new IllegalStateException("El contrato no está vigente (estado: " + contrato.getEstadoContrato() + ").");
        }
        if (liq.getFechaVencimiento() == null) {
            throw new IllegalArgumentException("La fecha de vencimiento es obligatoria.");
        }
        if (liq.getMesAnoLiquidado() == null || liq.getMesAnoLiquidado().isBlank()) {
            throw new IllegalArgumentException("El mes liquidado es obligatorio (ej: 2026-09).");
        }
        if (liq.getMontoAlquilerBase() == null || liq.getMontoAlquilerBase().signum() <= 0) {
            throw new IllegalArgumentException("El monto base del alquiler debe ser mayor a cero.");
        }
        String concepto = liq.getConcepto() == null || liq.getConcepto().isBlank() ? "Alquiler" : liq.getConcepto().trim();
        if (concepto.length() > 80) throw new IllegalArgumentException("El concepto del cobro admite hasta 80 caracteres.");
        boolean esAlquiler = "Alquiler".equals(concepto);
        liq.setConcepto(concepto);
        if (!esAlquiler) {
            if (liq.getFechaPagoReal() == null) throw new IllegalArgumentException("Indicá la fecha de pago.");
            liq.setFechaVencimiento(liq.getFechaPagoReal());
        }

        List<LiquidacionMensual> previas = liquidacionRepo.findByContratoIdOperacion(contrato.getIdOperacion()).stream()
            .filter(l -> !Boolean.TRUE.equals(l.getAnulada())).toList();
        boolean repetido = previas.stream().anyMatch(l ->
            concepto.equals(l.getConcepto() == null ? "Alquiler" : l.getConcepto())
            && liq.getMesAnoLiquidado().equals(l.getMesAnoLiquidado())
            && l.getMontoAlquilerBase() != null && l.getMontoAlquilerBase().compareTo(liq.getMontoAlquilerBase()) == 0
            && Objects.equals(l.getFechaPagoReal(), liq.getFechaPagoReal()));
        if (repetido) {
            throw new IllegalStateException("Ya existe un cobro idéntico (" + concepto + ", " + liq.getMesAnoLiquidado() + ") para este contrato.");
        }
        if (esAlquiler) {
            BigDecimal esperado = liq.getMontoAlquilerMes() != null ? liq.getMontoAlquilerMes() : liq.getMontoAlquilerBase();
            BigDecimal yaCobrado = previas.stream()
                .filter(l -> l.getConcepto() == null || "Alquiler".equals(l.getConcepto()))
                .filter(l -> liq.getMesAnoLiquidado().equals(l.getMesAnoLiquidado()))
                .map(l -> l.getMontoAlquilerBase() == null ? BigDecimal.ZERO : l.getMontoAlquilerBase())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            if (yaCobrado.compareTo(esperado) >= 0)
                throw new IllegalStateException("El alquiler de " + liq.getMesAnoLiquidado() + " ya está cobrado por completo para este contrato.");
            BigDecimal saldo = esperado.subtract(yaCobrado).subtract(liq.getMontoAlquilerBase());
            if (saldo.signum() < 0)
                throw new IllegalStateException("El importe supera lo que falta cobrar del alquiler de " + liq.getMesAnoLiquidado()
                    + " (pendiente: " + esperado.subtract(yaCobrado).toPlainString() + ").");
            liq.setMontoAlquilerMes(esperado);
            liq.setSaldoAlquilerPendiente(saldo);
            liq.setPagoParcial(liq.getMontoAlquilerBase().compareTo(esperado) < 0);
        } else {
            liq.setMontoAlquilerMes(null);
            liq.setSaldoAlquilerPendiente(null);
            liq.setPagoParcial(false);
        }

        liq.setContrato(contrato);
        if (liq.getPorcentajeHonorariosAdministracion() == null)
            liq.setPorcentajeHonorariosAdministracion(contrato.getAlqPorcentajeAdministracion() != null ? contrato.getAlqPorcentajeAdministracion() : new BigDecimal("10.00"));
        BigDecimal pct = liq.getPorcentajeHonorariosAdministracion();
        if (pct.signum() < 0 || pct.compareTo(new BigDecimal("100")) > 0)
            throw new IllegalArgumentException("El porcentaje de honorarios de administración debe estar entre 0 y 100.");
        if (liq.getFechaPagoReal() != null && liq.getFechaPagoReal().isAfter(java.time.LocalDate.now().plusDays(1)))
            throw new IllegalArgumentException("La fecha de pago no puede ser futura.");
        liq.setMoneda(monedaDe(contrato));
        liq.setAnulada(false);
        calcularMontos(liq, contrato);

        return liquidacionRepo.save(liq);
    }

    private String monedaDe(ContratoOperacion c) {
        if (esTemporario(c) && c.getTempMoneda() != null) return c.getTempMoneda().name();
        ContratoOperacion.Moneda m = c.getAlqCanonMoneda() != null ? c.getAlqCanonMoneda() : c.getMonedaOperacion();
        return m == null ? "ARS" : m.name();
    }

    public void calcularMontos(LiquidacionMensual liq, ContratoOperacion contrato) {
        BigDecimal tasaMora = contrato.getInterestMoraDiario() != null ? contrato.getInterestMoraDiario() : BigDecimal.ZERO;
        BigDecimal mora = BigDecimal.ZERO;
        int diasAtraso = 0;
        if (liq.getFechaPagoReal() != null && liq.getFechaPagoReal().isAfter(liq.getFechaVencimiento())) {
            diasAtraso = (int) java.time.temporal.ChronoUnit.DAYS.between(liq.getFechaVencimiento(), liq.getFechaPagoReal());
            mora = new BigDecimal(diasAtraso).multiply(tasaMora).multiply(liq.getMontoAlquilerBase()).setScale(2, RoundingMode.HALF_UP);
        }
        liq.setDiasAtraso(diasAtraso);
        liq.setMontoMoraCalculado(mora);
        BigDecimal servicios = liq.getMontoServicios() != null ? liq.getMontoServicios() : BigDecimal.ZERO;
        liq.setMontoServicios(servicios);
        BigDecimal total = liq.getMontoAlquilerBase().add(mora);
        liq.setTotalAbonadoInquilino(total.add(servicios));

        boolean esCoCorretaje = Boolean.TRUE.equals(contrato.getEsCoCorretaje());
        liq.setEsCoCorretajeMensual(esCoCorretaje);
        BigDecimal comision = liq.getMontoAlquilerBase().multiply(liq.getPorcentajeHonorariosAdministracion())
            .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal comisionRetenida = esCoCorretaje ? comision.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP) : comision;
        if (Boolean.TRUE.equals(liq.getMoraParaInmobiliaria())) comisionRetenida = comisionRetenida.add(mora);
        liq.setMontoComisionInmobiliaria(comisionRetenida);
        liq.setMontoNetoARendir(total.subtract(comisionRetenida));
    }

    @Transactional
    public void cerrarVenta(Integer idOperacion) {
        ContratoOperacion contrato = contratoRepo.findById(idOperacion)
            .orElseThrow(() -> new IllegalArgumentException("Contrato no encontrado."));
        if (contrato.getTipoContrato() != ContratoOperacion.TipoContrato.Compraventa) {
            throw new IllegalStateException("El contrato no es una Compraventa.");
        }
        if (contrato.getEstadoContrato() != ContratoOperacion.EstadoContrato.Vigente) {
            throw new IllegalStateException("Solo se puede cerrar una venta vigente (estado actual: "
                + contrato.getEstadoContrato() + ").");
        }
        Propiedad prop = contrato.getPropiedad();
        prop.setIdPropietarioActualId(contrato.getCompradorInquilino().getIdPersona());
        prop.setEstadoPropiedad(Propiedad.EstadoPropiedad.Vendida);
        propiedadRepo.save(prop);
        contrato.setEstadoContrato(ContratoOperacion.EstadoContrato.Finalizado);
        contratoRepo.save(contrato);
    }

    private void liberarPermutaB(ContratoOperacion c) {
        if (c.getTipoContrato() != ContratoOperacion.TipoContrato.Permuta || c.getPerPropiedadBId() == null) return;
        propiedadRepo.findById(c.getPerPropiedadBId()).ifPresent(b -> {
            if (b.getEstadoPropiedad() == Propiedad.EstadoPropiedad.Permutada) {
                b.setEstadoPropiedad(Propiedad.EstadoPropiedad.Disponible);
                propiedadRepo.save(b);
            }
        });
    }

    @Transactional
    public void cerrarPermuta(Integer idOperacion) {
        ContratoOperacion c = contratoRepo.findById(idOperacion)
            .orElseThrow(() -> new IllegalArgumentException("Contrato no encontrado."));
        if (c.getTipoContrato() != ContratoOperacion.TipoContrato.Permuta)
            throw new IllegalStateException("El contrato no es una Permuta.");
        if (c.getEstadoContrato() != ContratoOperacion.EstadoContrato.Vigente)
            throw new IllegalStateException("Solo se puede cerrar una permuta vigente (estado actual: " + c.getEstadoContrato() + ").");
        Integer parteA = c.getVendedorPropietario().getIdPersona();
        Integer parteB = c.getCompradorInquilino().getIdPersona();
        Propiedad a = c.getPropiedad();
        a.setIdPropietarioActualId(parteB);
        a.setEstadoPropiedad(Propiedad.EstadoPropiedad.Permutada);
        propiedadRepo.save(a);
        if (c.getPerPropiedadBId() != null) {
            Propiedad b = propiedadRepo.findById(c.getPerPropiedadBId())
                .orElseThrow(() -> new IllegalArgumentException("Permuta: no existe la propiedad de la Parte B."));
            b.setIdPropietarioActualId(parteA);
            b.setEstadoPropiedad(Propiedad.EstadoPropiedad.Permutada);
            propiedadRepo.save(b);
        }
        c.setEstadoContrato(ContratoOperacion.EstadoContrato.Finalizado);
        contratoRepo.save(c);
    }

    @Transactional
    public ContratoOperacion rescindirContrato(Integer idOperacion) {
        ContratoOperacion contrato = contratoRepo.findById(idOperacion)
            .orElseThrow(() -> new IllegalArgumentException("Contrato no encontrado."));
        boolean eraBorrador = contrato.getEstadoContrato() == ContratoOperacion.EstadoContrato.Borrador;
        if (!eraBorrador && contrato.getEstadoContrato() != ContratoOperacion.EstadoContrato.Vigente) {
            throw new IllegalStateException("Solo se puede rescindir un contrato vigente o en borrador (estado actual: "
                + contrato.getEstadoContrato() + ").");
        }
        contrato.setEstadoContrato(ContratoOperacion.EstadoContrato.Rescindido);
        if (!eraBorrador && !esTemporario(contrato)) {
            Propiedad prop = contrato.getPropiedad();
            prop.setEstadoPropiedad(Propiedad.EstadoPropiedad.Disponible);
            propiedadRepo.save(prop);
            liberarPermutaB(contrato);
        }
        return contratoRepo.save(contrato);
    }

    public List<java.util.Map<String, Object>> ocupacionTemporaria(Integer idPropiedad, boolean incluirBorradores, Integer excluirOperacion) {
        java.time.LocalDate hoy = java.time.LocalDate.now();
        List<java.util.Map<String, Object>> out = new java.util.ArrayList<>();
        contratoRepo.findByPropiedadIdPropiedad(idPropiedad).stream()
            .filter(ContratoService::esTemporario)
            .filter(c -> c.getTempCheckIn() != null && c.getTempCheckOut() != null && !c.getTempCheckOut().isBefore(hoy))
            .filter(c -> excluirOperacion == null || !excluirOperacion.equals(c.getIdOperacion()))
            .filter(c -> c.getEstadoContrato() == ContratoOperacion.EstadoContrato.Vigente
                      || (incluirBorradores && c.getEstadoContrato() == ContratoOperacion.EstadoContrato.Borrador))
            .sorted(java.util.Comparator.comparing(ContratoOperacion::getTempCheckIn))
            .forEach(c -> {
                java.util.Map<String, Object> m = new java.util.LinkedHashMap<>();
                m.put("desde", c.getTempCheckIn().toString());
                m.put("hasta", c.getTempCheckOut().toString());
                m.put("estado", c.getEstadoContrato() == ContratoOperacion.EstadoContrato.Vigente ? "Confirmada" : "Borrador");
                if (incluirBorradores) m.put("idOperacion", c.getIdOperacion());
                out.add(m);
            });
        return out;
    }

    @Transactional(readOnly = true)
    public List<ContratoOperacion> listarTodos() {
        return contratoRepo.findAll();
    }

    @org.springframework.scheduling.annotation.Scheduled(cron = "0 10 0 * * *")
    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void tareaDiaria() {
        try { self.finalizarTemporariosVencidos(); }
        catch (RuntimeException e) { org.slf4j.LoggerFactory.getLogger(ContratoService.class).warn("No se pudo cerrar temporarios vencidos: {}", e.getMessage()); }
    }
    public Optional<ContratoOperacion> buscarPorId(Integer id) { return contratoRepo.findById(id); }
    public List<LiquidacionMensual> listarLiquidaciones(Integer id) {
        return liquidacionRepo.findByContratoIdOperacion(id);
    }
}