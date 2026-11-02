package com.inmobiliaria.backend.service;

import com.inmobiliaria.backend.model.*;
import com.inmobiliaria.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Month;
import java.util.*;

@Service
public class FacturadorService {

    @Autowired private FacturaServicioRepository facturaRepo;
    @Autowired private RendicionPropietarioRepository rendicionRepo;
    @Autowired private PropiedadRepository propiedadRepo;
    @Autowired private PersonaRepository personaRepo;

    public List<FacturaServicio> getFacturasPorPropiedad(Integer idPropiedad) {
        return facturaRepo.findByPropiedadIdPropiedadOrderByFechaVencimientoDesc(idPropiedad);
    }

    public List<FacturaServicio> getFacturasPorAgente(Integer idAgente) {
        return facturaRepo.findByAgenteCargaIdPersonaOrderByFechaVencimientoDesc(idAgente);
    }

    public List<FacturaServicio> getFacturasPorTipoServicio(Integer idPropiedad, FacturaServicio.TipoServicio tipo) {
        return facturaRepo.findByTipoServicioAndPropiedadIdPropiedad(tipo, idPropiedad);
    }

    public Optional<FacturaServicio> getFacturaById(Integer idFactura) {
        return facturaRepo.findById(idFactura);
    }

    public List<FacturaServicio> getAllFacturas() {
        return facturaRepo.findAll();
    }

    public FacturaServicio getEstadoPago(Integer idFactura) {
        return facturaRepo.findById(idFactura)
            .orElseThrow(() -> new RuntimeException("Factura no encontrada: " + idFactura));
    }

    @Transactional
    public FacturaServicio marcarPagada(Integer idFactura) {
        FacturaServicio f = facturaRepo.findById(idFactura)
            .orElseThrow(() -> new RuntimeException("Factura no encontrada: " + idFactura));
        f.setEstadoPago(FacturaServicio.EstadoPago.PagadoPorInmobiliaria);
        return facturaRepo.save(f);
    }

    @Transactional
    public FacturaServicio marcarPagadaPorPropietario(Integer idFactura) {
        FacturaServicio f = facturaRepo.findById(idFactura)
            .orElseThrow(() -> new RuntimeException("Factura no encontrada: " + idFactura));
        f.setEstadoPago(FacturaServicio.EstadoPago.PagadoPorPropietario);
        return facturaRepo.save(f);
    }

    @Transactional
    public FacturaServicio desmarcarPago(Integer idFactura) {
        FacturaServicio f = facturaRepo.findById(idFactura)
            .orElseThrow(() -> new RuntimeException("Factura no encontrada: " + idFactura));
        f.setEstadoPago(FacturaServicio.EstadoPago.Pendiente);
        return facturaRepo.save(f);
    }

    public BigDecimal getSaldoInmobiliaria(Integer idInmobiliaria) {
        BigDecimal ingresos   = BigDecimal.ZERO;
        BigDecimal gastos     = BigDecimal.ZERO;
        BigDecimal prestamos  = BigDecimal.ZERO;
        BigDecimal comisiones = BigDecimal.ZERO;

        return ingresos.subtract(gastos).subtract(prestamos).add(comisiones);
    }

    public Map<String, Object> getMovimientosParaBalance() {
        return new HashMap<>();
    }

    public BigDecimal getTotalFacturasPendientes(Integer idInmobiliaria) {
        return BigDecimal.ZERO;
    }

    public List<FacturaServicio> getFacturasPendientes() {
        return facturaRepo.findPendientesOrdenDesc();
    }

    public Map<Integer, List<FacturaServicio>> getPendientesPorPropiedad() {
        List<FacturaServicio> todas = getFacturasPendientes();
        Map<Integer, List<FacturaServicio>> agrupadas = new LinkedHashMap<>();
        for (FacturaServicio f : todas) {
            Integer idProp = f.getPropiedad().getIdPropiedad();
            agrupadas.computeIfAbsent(idProp, k -> new ArrayList<>()).add(f);
        }
        return agrupadas;
    }

    public List<FacturaServicio> getFacturasVencidasHOlargo() {
        LocalDate hoy = LocalDate.now();
        return facturaRepo.findVencidasHoyOHoy(hoy);
    }

    public List<FacturaServicio> getFacturasDeServicio(Integer idPropiedad, String nombreServicio) {
        try {
            FacturaServicio.TipoServicio tipo = FacturaServicio.TipoServicio.valueOf(nombreServicio);
            return getFacturasPorTipoServicio(idPropiedad, tipo);
        } catch (IllegalArgumentException e) {
            return Collections.emptyList();
        }
    }

    public Optional<FacturaServicio> getFacturaDeServicioById(Integer idFactura) {
        return getFacturaById(idFactura);
    }
}
