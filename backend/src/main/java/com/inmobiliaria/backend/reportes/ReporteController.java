package com.inmobiliaria.backend.reportes;

import com.inmobiliaria.backend.auditoria.Auditoria;
import com.inmobiliaria.backend.config.UsuarioActual;
import com.inmobiliaria.backend.repository.MovimientoFinancieroRepository;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final ReporteService reportes;
    private final MovimientoFinancieroRepository movimientos;
    private final Auditoria auditoria;

    public ReporteController(ReporteService reportes, MovimientoFinancieroRepository movimientos, Auditoria auditoria) {
        this.reportes = reportes;
        this.movimientos = movimientos;
        this.auditoria = auditoria;
    }

    @GetMapping("/movimientos.pdf")
    @PreAuthorize("hasAnyRole('AGENTE','ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> movimientosPdf(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        List<MovimientoReporte> filas = datos(desde, hasta);
        byte[] pdf = reportes.movimientosPdf(filas, periodo(desde, hasta), UsuarioActual.nombre());
        auditoria.registrar("EXPORTAR", "Reporte", null, "Movimientos PDF " + periodo(desde, hasta) + " (" + filas.size() + " filas)");
        return archivo(pdf, MediaType.APPLICATION_PDF, nombre(desde, hasta, "pdf"));
    }

    @GetMapping("/movimientos.xlsx")
    @PreAuthorize("hasAnyRole('AGENTE','ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> movimientosExcel(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        List<MovimientoReporte> filas = datos(desde, hasta);
        byte[] excel = reportes.movimientosExcel(filas, periodo(desde, hasta));
        auditoria.registrar("EXPORTAR", "Reporte", null, "Movimientos Excel " + periodo(desde, hasta) + " (" + filas.size() + " filas)");
        return archivo(excel, XLSX, nombre(desde, hasta, "xlsx"));
    }

    private List<MovimientoReporte> datos(LocalDate desde, LocalDate hasta) {
        if (desde.isAfter(hasta)) {
            throw new IllegalArgumentException("La fecha «desde» no puede ser posterior a «hasta».");
        }
        if (desde.plusDays(366).isBefore(hasta)) {
            throw new IllegalArgumentException("El reporte puede abarcar como máximo un año.");
        }
        return movimientos.findByFechaBetweenOrderByFechaDesc(desde, hasta).stream()
                .filter(m -> !"Anulado".equals(m.getEstado()))
                .map(MovimientoReporte::desde)
                .sorted(Comparator.comparing(MovimientoReporte::getMoneda)
                        .thenComparing(MovimientoReporte::getFecha, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }

    private static String periodo(LocalDate desde, LocalDate hasta) {
        return desde.format(DIA) + " al " + hasta.format(DIA);
    }

    private static String nombre(LocalDate desde, LocalDate hasta, String extension) {
        return "movimientos_" + desde + "_a_" + hasta + "." + extension;
    }

    private static ResponseEntity<byte[]> archivo(byte[] contenido, MediaType tipo, String nombre) {
        return ResponseEntity.ok()
                .contentType(tipo)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(nombre).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore())
                .contentLength(contenido.length)
                .body(contenido);
    }
}
