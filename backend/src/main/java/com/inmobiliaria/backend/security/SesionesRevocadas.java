package com.inmobiliaria.backend.security;

import com.inmobiliaria.backend.model.TokenRevocado;
import com.inmobiliaria.backend.repository.TokenRevocadoRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

/**
 * Cierre de sesión real. Un JWT es sin estado: borrar la cookie no lo invalida, y si alguien lo copió seguiría
 * valiendo hasta que venza. Al cerrar sesión se anota el identificador (jti) del token y el filtro de seguridad
 * rechaza los tokens anotados. Cerrar sesión en un dispositivo no afecta a las sesiones de los otros.
 */
@Component
public class SesionesRevocadas {

    private static final Logger log = LoggerFactory.getLogger(SesionesRevocadas.class);

    @Autowired private TokenRevocadoRepository repo;
    @Autowired private JwtProvider jwt;

    /** Anota el token como cerrado. Si no es un JWT propio válido (o es anterior a los identificadores) no hace nada. */
    @Transactional
    public void revocar(String token) {
        if (token == null || !jwt.validateToken(token)) return;
        String jti = jwt.getIdFromToken(token);
        if (jti == null || jti.isBlank()) return;
        repo.save(new TokenRevocado(jti, jwt.getExpirationFromToken(token).toInstant()));
    }

    public boolean estaRevocado(String jti) {
        return jti != null && repo.existsById(jti);
    }

    /** Todos los días a las 03:30 se olvidan los tokens revocados que ya vencieron. */
    @Scheduled(cron = "0 30 3 * * *")
    @Transactional
    public void limpiarVencidos() {
        try {
            int n = repo.borrarVencidos(Instant.now());
            if (n > 0) log.info("Tokens revocados vencidos eliminados: {}", n);
        } catch (RuntimeException e) {
            log.warn("No se pudo limpiar los tokens revocados vencidos: {}", e.getMessage());
        }
    }
}
