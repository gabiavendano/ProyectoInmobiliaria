package com.inmobiliaria.backend.repository;

import com.inmobiliaria.backend.model.ContadorNumeracion;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ContadorNumeracionRepository extends JpaRepository<ContadorNumeracion, String> {

    /** Trae el contador bloqueándolo hasta que termine la transacción (SELECT ... FOR UPDATE). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ContadorNumeracion c where c.serie = :serie")
    Optional<ContadorNumeracion> bloquear(@Param("serie") String serie);
}
