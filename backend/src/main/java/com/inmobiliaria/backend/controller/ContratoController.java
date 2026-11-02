package com.inmobiliaria.backend.controller;

import com.inmobiliaria.backend.model.ContratoOperacion;
import com.inmobiliaria.backend.model.LiquidacionMensual;
import com.inmobiliaria.backend.service.ContratoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/contratos")
public class ContratoController {

    @Autowired
    private ContratoService service;

    @Autowired
    private com.inmobiliaria.backend.service.CobranzaService cobranzaService;

    @Autowired
    private com.inmobiliaria.backend.auditoria.Auditoria auditoria;

    @GetMapping
    public List<ContratoOperacion> listarTodos() { return service.listarTodos(); }

    @GetMapping("/ocupacion/{idPropiedad}")
    public List<Map<String, Object>> ocupacion(@PathVariable Integer idPropiedad,
                                               @RequestParam(required = false) Integer excluir) {
        return service.ocupacionTemporaria(idPropiedad, true, excluir);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ContratoOperacion> buscarPorId(@PathVariable Integer id) {
        return service.buscarPorId(id).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> crear(@RequestBody ContratoOperacion contrato,
                                   org.springframework.security.core.Authentication auth) {
        try {
            contrato.setUsuarioResponsable(com.inmobiliaria.backend.config.UsuarioActual.nombre());
            return ResponseEntity.ok(auditoria.registrar("CREAR", "Contrato", service.crearContrato(contrato),
                ContratoOperacion::getIdOperacion, c -> "Alta de " + c.getTipoContrato() + " en estado " + c.getEstadoContrato()));
        } catch (IllegalStateException | IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", com.inmobiliaria.backend.config.Errores.msg(e)));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Integer id, @RequestBody ContratoOperacion contrato) {
        try {
            return ResponseEntity.ok(auditoria.registrar("MODIFICAR", "Contrato", service.actualizarContrato(id, contrato),
                ContratoOperacion::getIdOperacion, c -> "Datos de la operación actualizados"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", com.inmobiliaria.backend.config.Errores.msg(e)));
        }
    }

    @PatchMapping("/{id}/activar")
    public ResponseEntity<?> activar(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(auditoria.registrar("ACTIVAR", "Contrato", service.activarContrato(id),
                ContratoOperacion::getIdOperacion, c -> "Operación activada"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", com.inmobiliaria.backend.config.Errores.msg(e)));
        }
    }

    @PatchMapping("/{id}/finalizar")
    public ResponseEntity<?> finalizar(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(auditoria.registrar("FINALIZAR", "Contrato", service.finalizarContrato(id),
                ContratoOperacion::getIdOperacion, c -> "Operación finalizada"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", com.inmobiliaria.backend.config.Errores.msg(e)));
        }
    }

    @PatchMapping("/{id}/rescindir")
    public ResponseEntity<?> rescindir(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(auditoria.registrar("RESCINDIR", "Contrato", service.rescindirContrato(id),
                ContratoOperacion::getIdOperacion, c -> "Contrato rescindido; la propiedad vuelve a Disponible"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", com.inmobiliaria.backend.config.Errores.msg(e)));
        }
    }

    @PatchMapping("/{id}/cerrar-venta")
    public ResponseEntity<?> cerrarVenta(@PathVariable Integer id) {
        try {
            service.cerrarVenta(id);
            auditoria.registrar("CERRAR_VENTA", "Contrato", id, "Venta cerrada y propiedad transferida");
            return ResponseEntity.ok(Map.of("mensaje", "Venta cerrada. Propiedad transferida."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", com.inmobiliaria.backend.config.Errores.msg(e)));
        }
    }

    @PatchMapping("/{id}/cerrar-permuta")
    public ResponseEntity<?> cerrarPermuta(@PathVariable Integer id) {
        try {
            service.cerrarPermuta(id);
            auditoria.registrar("CERRAR_PERMUTA", "Contrato", id, "Permuta cerrada y propiedades transferidas");
            return ResponseEntity.ok(Map.of("mensaje", "Permuta cerrada. Propiedades transferidas."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", com.inmobiliaria.backend.config.Errores.msg(e)));
        }
    }

    @PostMapping("/{id}/liquidaciones")
    public ResponseEntity<?> registrarLiquidacion(@PathVariable Integer id,
                                                   @RequestBody LiquidacionMensual liq) {
        try {
            if (liq.getContrato() == null) {
                liq.setContrato(new ContratoOperacion());
            }
            liq.getContrato().setIdOperacion(id);
            return ResponseEntity.ok(auditoria.registrar("COBRAR", "Cobro", cobranzaService.registrarCobro(liq),
                LiquidacionMensual::getIdLiquidacion, l -> "Recibo " + l.getNumeroRecibo() + " por " + l.getMoneda() + " " + l.getTotalAbonadoInquilino()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", com.inmobiliaria.backend.config.Errores.msg(e)));
        }
    }

    @GetMapping("/{id}/liquidaciones")
    public List<LiquidacionMensual> listarLiquidaciones(@PathVariable Integer id) {
        return service.listarLiquidaciones(id);
    }
}