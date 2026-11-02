package com.inmobiliaria.backend.repository;

import com.inmobiliaria.backend.model.Persona;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PersonaRepository extends JpaRepository<Persona, Integer> {

    Optional<Persona> findByDniCuit(String dniCuit);

    boolean existsByEmail(String email);

    Optional<Persona> findByEmail(String email);

    Optional<Persona> findFirstByEmailIgnoreCaseOrderByIdPersonaAsc(String email);
}