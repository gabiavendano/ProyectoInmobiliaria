package com.inmobiliaria.backend.controller;

import com.inmobiliaria.backend.dto.AgendaRequest;
import com.inmobiliaria.backend.dto.SeguimientoRequest;
import com.inmobiliaria.backend.service.SeguimientoConsultaService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Seguimiento comercial de las consultas (leads): historial, visitas y recordatorios.
 * Solo AGENTE o ADMIN: la regla de /api/consultas/** está en SecurityConfig.
 */
@RestController
@RequestMapping("/api/consultas")
public class SeguimientoConsultaController {

    @Autowired private SeguimientoConsultaService service;

    @GetMapping("/{id}/seguimiento")
    public List<Map<String, Object>> historial(@PathVariable Integer id) { return service.historial(id); }

    @PostMapping("/{id}/seguimiento")
    public Map<String, Object> agregar(@PathVariable Integer id, @Valid @RequestBody SeguimientoRequest body) {
        return service.agregarSeguimiento(id, body.tipo(), body.detalle());
    }

    @GetMapping("/{id}/agenda")
    public List<Map<String, Object>> agenda(@PathVariable Integer id) { return service.agenda(id); }

    @PostMapping("/{id}/agenda")
    public Map<String, Object> agendar(@PathVariable Integer id, @Valid @RequestBody AgendaRequest body) {
        return service.agendar(id, body.tipo(), body.fechaHora(), body.nota());
    }

    /** Pendientes de todas las consultas abiertas (para el aviso del panel). */
    @GetMapping("/agenda/pendientes")
    public List<Map<String, Object>> pendientes() { return service.pendientes(); }

    @PatchMapping("/agenda/{idAgenda}")
    public Map<String, Object> completar(@PathVariable Integer idAgenda, @RequestBody Map<String, Object> body) {
        boolean completada = !Boolean.FALSE.equals(body.get("completada"));
        return service.completar(idAgenda, completada);
    }
}
