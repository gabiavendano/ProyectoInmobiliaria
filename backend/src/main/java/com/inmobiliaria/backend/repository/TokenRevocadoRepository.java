package com.inmobiliaria.backend.repository;

import com.inmobiliaria.backend.model.TokenRevocado;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface TokenRevocadoRepository extends JpaRepository<TokenRevocado, String> {

    /** Borra los tokens revocados que ya vencieron solos. Devuelve cuántos borró. */
    @Modifying
    @Query("delete from TokenRevocado t where t.expira < :ahora")
    int borrarVencidos(@Param("ahora") Instant ahora);
}
