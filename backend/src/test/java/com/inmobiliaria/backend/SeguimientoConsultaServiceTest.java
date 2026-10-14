package com.inmobiliaria.backend;

import com.inmobiliaria.backend.model.AgendaConsulta;
import com.inmobiliaria.backend.model.Consulta;
import com.inmobiliaria.backend.model.SeguimientoConsulta;
import com.inmobiliaria.backend.repository.AgendaConsultaRepository;
import com.inmobiliaria.backend.repository.ConsultaRepository;
import com.inmobiliaria.backend.repository.SeguimientoConsultaRepository;
import com.inmobiliaria.backend.service.SeguimientoConsultaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Seguimiento comercial de las consultas: historial, visitas y recordatorios. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SeguimientoConsultaServiceTest {

    @Mock private ConsultaRepository consultaRepo;
    @Mock private SeguimientoConsultaRepository seguimientoRepo;
    @Mock private AgendaConsultaRepository agendaRepo;
    @InjectMocks private SeguimientoConsultaService service;

    private Consulta consulta;

    @BeforeEach
    void preparar() {
        consulta = new Consulta();
        consulta.setIdConsulta(5);
        consulta.setNombre("Ana");
        consulta.setEstado("Nueva");
        when(consultaRepo.findById(5)).thenReturn(Optional.of(consulta));
        when(seguimientoRepo.save(any())).thenAnswer(i -> i.getArgument(0));
        when(agendaRepo.save(any())).thenAnswer(i -> { AgendaConsulta a = i.getArgument(0); a.setIdAgenda(9); return a; });
    }

    @Test
    void las_etapas_incluyen_visita_negociacion_y_cierres() {
        assertTrue(Consulta.ESTADOS.containsAll(List.of("Nueva", "Contactada", "Visita agendada", "En negociación", "Ganada", "Descartada")));
    }

    @Test
    void agregar_una_llamada_queda_en_el_historial_con_el_agente() {
        Map<String, Object> r = service.agregarSeguimiento(5, "Llamada", "  Atendió y pidió ver el depto  ");
        assertEquals("Llamada", r.get("tipo"));
        assertEquals("Atendió y pidió ver el depto", r.get("detalle"));
        assertEquals("sistema", r.get("agente"));   // sin usuario autenticado en el test
    }

    @Test
    void tipo_invalido_vacio_o_cambio_de_estado_manual_se_rechaza() {
        assertThrows(IllegalArgumentException.class, () -> service.agregarSeguimiento(5, "Telepatía", "x"));
        assertThrows(IllegalArgumentException.class, () -> service.agregarSeguimiento(5, "Cambio de estado", "x"));
        assertThrows(IllegalArgumentException.class, () -> service.agregarSeguimiento(5, "Nota", "   "));
    }

    @Test
    void consulta_inexistente_da_no_encontrado() {
        assertThrows(NoSuchElementException.class, () -> service.historial(99));
        assertThrows(NoSuchElementException.class, () -> service.agendar(99, "Visita", LocalDateTime.now().plusDays(1), null));
    }

    @Test
    void agendar_una_visita_pasa_la_consulta_a_visita_agendada_y_lo_anota() {
        service.agendar(5, "Visita", LocalDateTime.now().plusDays(2), "Llevar las llaves");

        assertEquals("Visita agendada", consulta.getEstado());
        verify(consultaRepo).save(consulta);
        // una línea por la visita y otra por el cambio de estado
        verify(seguimientoRepo, times(2)).save(any(SeguimientoConsulta.class));
    }

    @Test
    void un_recordatorio_no_cambia_la_etapa() {
        service.agendar(5, "Recordatorio", LocalDateTime.now().plusDays(1), "Llamar el viernes");
        assertEquals("Nueva", consulta.getEstado());
        verify(consultaRepo, never()).save(any());
    }

    @Test
    void no_se_agenda_en_el_pasado_ni_en_una_consulta_cerrada_ni_con_tipo_invalido() {
        assertThrows(IllegalArgumentException.class, () -> service.agendar(5, "Visita", LocalDateTime.now().minusDays(2), null));
        assertThrows(IllegalArgumentException.class, () -> service.agendar(5, "Reunión", LocalDateTime.now().plusDays(1), null));
        consulta.setEstado("Descartada");
        assertThrows(IllegalStateException.class, () -> service.agendar(5, "Visita", LocalDateTime.now().plusDays(1), null));
    }

    @Test
    void completar_una_visita_la_marca_y_deja_rastro_en_el_historial() {
        AgendaConsulta a = new AgendaConsulta();
        a.setIdAgenda(9);
        a.setIdConsulta(5);
        a.setTipo("Visita");
        a.setFechaHora(LocalDateTime.now().plusDays(1));
        when(agendaRepo.findById(9)).thenReturn(Optional.of(a));

        Map<String, Object> r = service.completar(9, true);

        assertEquals(true, r.get("completada"));
        assertNotNull(a.getFechaCompletada());
        verify(seguimientoRepo).save(any(SeguimientoConsulta.class));
    }

    @Test
    void los_pendientes_marcan_los_vencidos_y_saltean_las_consultas_cerradas() {
        AgendaConsulta vencida = new AgendaConsulta();
        vencida.setIdAgenda(1); vencida.setIdConsulta(5); vencida.setTipo("Recordatorio");
        vencida.setFechaHora(LocalDateTime.now().minusDays(1));
        AgendaConsulta deCerrada = new AgendaConsulta();
        deCerrada.setIdAgenda(2); deCerrada.setIdConsulta(6); deCerrada.setTipo("Visita");
        deCerrada.setFechaHora(LocalDateTime.now().plusDays(1));
        Consulta cerrada = new Consulta();
        cerrada.setIdConsulta(6);
        cerrada.setEstado("Ganada");
        when(consultaRepo.findById(6)).thenReturn(Optional.of(cerrada));
        when(agendaRepo.findByCompletadaFalseOrderByFechaHoraAsc()).thenReturn(List.of(vencida, deCerrada));

        List<Map<String, Object>> p = service.pendientes();

        assertEquals(1, p.size());
        assertEquals(true, p.get(0).get("vencida"));
        assertEquals("Ana", p.get(0).get("nombre"));
    }

    @Test
    void el_cambio_de_estado_se_anota_solo_si_cambio() {
        service.registrarCambioEstado(5, "Nueva", "Contactada");
        service.registrarCambioEstado(5, "Contactada", "Contactada");
        verify(seguimientoRepo, times(1)).save(any(SeguimientoConsulta.class));
    }
}
