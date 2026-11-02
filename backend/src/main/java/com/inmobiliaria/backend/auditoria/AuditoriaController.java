package com.inmobiliaria.backend.auditoria;

import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/auditoria")
@PreAuthorize("hasRole('ADMIN')")
public class AuditoriaController {

    private static final ZoneId ZONA = ZoneId.of("America/Argentina/Cordoba");
    private static final Set<String> ENTIDADES = Set.of("Contrato", "Cobro", "Rendicion", "Movimiento", "Usuario", "Consulta", "Reporte");

    private final AuditoriaConsultaService consultas;

    public AuditoriaController(AuditoriaConsultaService consultas) {
        this.consultas = consultas;
    }

    @GetMapping("/recientes")
    public List<EventoAuditoriaDTO> recientes() {
        return consultas.recientes();
    }

    @GetMapping("/resumen")
    public List<ResumenAuditoria> resumen(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        LocalDate fin = hasta != null ? hasta : LocalDate.now(ZONA);
        LocalDate inicio = desde != null ? desde : fin.minusDays(30);
        validarRango(inicio, fin);
        return consultas.resumen(inicioDelDia(inicio), inicioDelDia(fin.plusDays(1)));
    }

    @GetMapping("/accion/{accion}")
    public List<EventoAuditoriaDTO> porAccion(
            @PathVariable String accion,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        validarRango(desde, hasta);
        return consultas.porAccion(accion.trim().toUpperCase(), inicioDelDia(desde), inicioDelDia(hasta.plusDays(1)));
    }

    @GetMapping("/usuario/{usuario}")
    public Map<String, Object> porUsuario(@PathVariable String usuario,
                                          @RequestParam(defaultValue = "0") int pagina) {
        return consultas.porUsuario(usuario, pagina);
    }

    @GetMapping("/{entidad}/{id}")
    public List<EventoAuditoriaDTO> historial(@PathVariable String entidad, @PathVariable Integer id) {
        if (!ENTIDADES.contains(entidad)) {
            throw new IllegalArgumentException("Entidad inválida. Opciones: " + String.join(", ", ENTIDADES));
        }
        return consultas.historial(entidad, id);
    }

    @ExceptionHandler(DataAccessResourceFailureException.class)
    public ResponseEntity<Map<String, String>> mongoNoDisponible(DataAccessResourceFailureException e) {
        return ResponseEntity.status(503).body(Map.of("error",
                "La auditoría no está disponible: MongoDB no responde. Levantalo con «docker compose up -d mongo»."));
    }

    private static Instant inicioDelDia(LocalDate dia) {
        return dia.atStartOfDay(ZONA).toInstant();
    }

    private static void validarRango(LocalDate desde, LocalDate hasta) {
        if (desde.isAfter(hasta)) {
            throw new IllegalArgumentException("La fecha «desde» no puede ser posterior a «hasta».");
        }
        if (desde.plusDays(366).isBefore(hasta)) {
            throw new IllegalArgumentException("El rango no puede superar un año.");
        }
    }
}
