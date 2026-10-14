package com.inmobiliaria.backend.repository;

import com.inmobiliaria.backend.model.SeguimientoConsulta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SeguimientoConsultaRepository extends JpaRepository<SeguimientoConsulta, Integer> {
    List<SeguimientoConsulta> findByIdConsultaOrderByFechaDescIdSeguimientoDesc(Integer idConsulta);
}
