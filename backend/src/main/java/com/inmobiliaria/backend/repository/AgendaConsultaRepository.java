package com.inmobiliaria.backend.repository;

import com.inmobiliaria.backend.model.AgendaConsulta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgendaConsultaRepository extends JpaRepository<AgendaConsulta, Integer> {
    List<AgendaConsulta> findByIdConsultaOrderByFechaHoraAsc(Integer idConsulta);

    /** Visitas y recordatorios sin completar de todas las consultas, los más próximos (o vencidos) primero. */
    List<AgendaConsulta> findByCompletadaFalseOrderByFechaHoraAsc();
}
