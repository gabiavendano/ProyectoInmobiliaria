package com.inmobiliaria.backend.service;

import com.inmobiliaria.backend.config.UsuarioActual;
import com.inmobiliaria.backend.model.AgendaConsulta;
import com.inmobiliaria.backend.model.Consulta;
import com.inmobiliaria.backend.model.SeguimientoConsulta;
import com.inmobiliaria.backend.repository.AgendaConsultaRepository;
import com.inmobiliaria.backend.repository.ConsultaRepository;
import com.inmobiliaria.backend.repository.SeguimientoConsultaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/**
 * Seguimiento comercial de las consultas (leads): historial de contactos, visitas a las propiedades y recordatorios.
 *
 *  - Historial: nunca se edita ni se borra; el cambio de estado también queda anotado.
 *  - Agenda: visitas y recordatorios con fecha y hora; se marcan como completados y dejan su rastro en el historial.
 *  - Agendar una visita pasa la consulta a "Visita agendada" si todavía estaba en Nueva o Contactada.
 */
@Service
public class SeguimientoConsultaService {

    @Autowired private ConsultaRepository consultaRepo;
    @Autowired private SeguimientoConsultaRepository seguimientoRepo;
    @Autowired private AgendaConsultaRepository agendaRepo;

    private Consulta consulta(Integer id) {
        return consultaRepo.findById(id).orElseThrow(() -> new NoSuchElementException("Consulta no encontrada"));
    }

    private SeguimientoConsulta anotar(Integer idConsulta, String tipo, String detalle) {
        SeguimientoConsulta s = new SeguimientoConsulta();
        s.setIdConsulta(idConsulta);
        s.setTipo(tipo);
        s.setDetalle(detalle.length() > 500 ? detalle.substring(0, 500) : detalle);
        s.setAgente(UsuarioActual.nombre());
        s.setFecha(LocalDateTime.now());
        return seguimientoRepo.save(s);
    }

    // ── Historial ─────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<Map<String, Object>> historial(Integer idConsulta) {
        consulta(idConsulta);
        List<Map<String, Object>> out = new ArrayList<>();
        for (SeguimientoConsulta s : seguimientoRepo.findByIdConsultaOrderByFechaDescIdSeguimientoDesc(idConsulta)) out.add(dto(s));
        return out;
    }

    @Transactional
    public Map<String, Object> agregarSeguimiento(Integer idConsulta, String tipo, String detalle) {
        consulta(idConsulta);
        if (tipo == null || !SeguimientoConsulta.TIPOS.contains(tipo) || "Cambio de estado".equals(tipo))
            throw new IllegalArgumentException("Tipo de seguimiento inválido.");
        if (detalle == null || detalle.isBlank()) throw new IllegalArgumentException("Escribí qué pasó.");
        return dto(anotar(idConsulta, tipo, detalle.trim()));
    }

    /** Lo llama el cambio de estado de la consulta: deja anotado "Nueva → Contactada". No hace nada si el estado no cambió. */
    @Transactional
    public void registrarCambioEstado(Integer idConsulta, String anterior, String nuevo) {
        if (nuevo == null || nuevo.equals(anterior)) return;
        anotar(idConsulta, "Cambio de estado", (anterior == null ? "—" : anterior) + " → " + nuevo);
    }

    // ── Agenda ────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<Map<String, Object>> agenda(Integer idConsulta) {
        consulta(idConsulta);
        List<Map<String, Object>> out = new ArrayList<>();
        for (AgendaConsulta a : agendaRepo.findByIdConsultaOrderByFechaHoraAsc(idConsulta)) out.add(dto(a, null));
        return out;
    }

    @Transactional
    public Map<String, Object> agendar(Integer idConsulta, String tipo, LocalDateTime fechaHora, String nota) {
        Consulta c = consulta(idConsulta);
        if (tipo == null || !AgendaConsulta.TIPOS.contains(tipo))
            throw new IllegalArgumentException("El tipo debe ser Visita o Recordatorio.");
        if (fechaHora == null) throw new IllegalArgumentException("Indicá la fecha y la hora.");
        if (fechaHora.toLocalDate().isBefore(LocalDate.now()))
            throw new IllegalArgumentException("La fecha no puede ser anterior a hoy.");
        if ("Ganada".equals(c.getEstado()) || "Descartada".equals(c.getEstado()))
            throw new IllegalStateException("La consulta está cerrada (" + c.getEstado() + "): reabrila antes de agendar algo nuevo.");

        AgendaConsulta a = new AgendaConsulta();
        a.setIdConsulta(idConsulta);
        a.setTipo(tipo);
        a.setFechaHora(fechaHora);
        a.setNota(nota);
        a.setCompletada(false);
        a.setCreadaPor(UsuarioActual.nombre());
        AgendaConsulta guardada = agendaRepo.save(a);

        anotar(idConsulta, "Visita".equals(tipo) ? "Visita" : "Nota",
            ("Visita".equals(tipo) ? "Visita agendada para el " : "Recordatorio para el ") + formato(fechaHora)
                + (nota == null ? "" : ": " + nota));

        if ("Visita".equals(tipo) && ("Nueva".equals(c.getEstado()) || "Contactada".equals(c.getEstado()))) {
            String anterior = c.getEstado();
            c.setEstado("Visita agendada");
            consultaRepo.save(c);
            registrarCambioEstado(idConsulta, anterior, c.getEstado());
        }
        return dto(guardada, c);
    }

    @Transactional
    public Map<String, Object> completar(Integer idAgenda, boolean completada) {
        AgendaConsulta a = agendaRepo.findById(idAgenda).orElseThrow(() -> new NoSuchElementException("Agenda no encontrada"));
        if (Boolean.TRUE.equals(a.getCompletada()) == completada) return dto(a, null);
        a.setCompletada(completada);
        a.setFechaCompletada(completada ? LocalDateTime.now() : null);
        agendaRepo.save(a);
        if (completada) {
            anotar(a.getIdConsulta(), "Visita".equals(a.getTipo()) ? "Visita" : "Nota",
                ("Visita".equals(a.getTipo()) ? "Visita realizada (estaba para el " : "Recordatorio cumplido (era para el ")
                    + formato(a.getFechaHora()) + ")");
        }
        return dto(a, null);
    }

    /** Visitas y recordatorios sin completar de todas las consultas abiertas; los vencidos van marcados. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> pendientes() {
        List<Map<String, Object>> out = new ArrayList<>();
        Map<Integer, Consulta> cache = new LinkedHashMap<>();
        for (AgendaConsulta a : agendaRepo.findByCompletadaFalseOrderByFechaHoraAsc()) {
            Consulta c = cache.computeIfAbsent(a.getIdConsulta(), id -> consultaRepo.findById(id).orElse(null));
            if (c == null || "Ganada".equals(c.getEstado()) || "Descartada".equals(c.getEstado())) continue;
            out.add(dto(a, c));
        }
        return out;
    }

    // ── Presentación ──────────────────────────────────────────────────

    private static String formato(LocalDateTime f) {
        return f.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));
    }

    private static Map<String, Object> dto(SeguimientoConsulta s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("idSeguimiento", s.getIdSeguimiento());
        m.put("idConsulta", s.getIdConsulta());
        m.put("fecha", s.getFecha());
        m.put("tipo", s.getTipo());
        m.put("detalle", s.getDetalle());
        m.put("agente", s.getAgente());
        return m;
    }

    private static Map<String, Object> dto(AgendaConsulta a, Consulta c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("idAgenda", a.getIdAgenda());
        m.put("idConsulta", a.getIdConsulta());
        m.put("tipo", a.getTipo());
        m.put("fechaHora", a.getFechaHora());
        m.put("nota", a.getNota());
        m.put("completada", a.getCompletada());
        m.put("fechaCompletada", a.getFechaCompletada());
        m.put("creadaPor", a.getCreadaPor());
        m.put("vencida", !Boolean.TRUE.equals(a.getCompletada()) && a.getFechaHora() != null && a.getFechaHora().isBefore(LocalDateTime.now()));
        if (c != null) {
            m.put("nombre", c.getNombre());
            m.put("telefono", c.getTelefono());
            m.put("propiedadTitulo", c.getPropiedadTitulo());
            m.put("estadoConsulta", c.getEstado());
        }
        return m;
    }
}
