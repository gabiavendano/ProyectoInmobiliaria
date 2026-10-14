package com.inmobiliaria.backend;

import com.inmobiliaria.backend.model.TokenRevocado;
import com.inmobiliaria.backend.repository.TokenRevocadoRepository;
import com.inmobiliaria.backend.security.JwtProvider;
import com.inmobiliaria.backend.security.SesionesRevocadas;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Cierre de sesión real: el token cerrado deja de servir aunque siga firmado y sin vencer. */
class SesionesRevocadasTest {

    private static final String SECRETO = "una-clave-de-prueba-bien-larga-de-mas-de-32-caracteres";

    private JwtProvider jwt;
    private TokenRevocadoRepository repo;
    private SesionesRevocadas sesiones;

    @BeforeEach
    void preparar() {
        jwt = new JwtProvider();
        ReflectionTestUtils.setField(jwt, "secret", SECRETO);
        ReflectionTestUtils.setField(jwt, "expirationMs", 60_000L);
        repo = mock(TokenRevocadoRepository.class);
        sesiones = new SesionesRevocadas();
        ReflectionTestUtils.setField(sesiones, "repo", repo);
        ReflectionTestUtils.setField(sesiones, "jwt", jwt);
    }

    @Test
    void cada_token_tiene_su_propio_identificador() {
        String a = jwt.generateToken("gabi");
        String b = jwt.generateToken("gabi");
        assertNotNull(jwt.getIdFromToken(a));
        assertNotEquals(jwt.getIdFromToken(a), jwt.getIdFromToken(b));
    }

    @Test
    void al_cerrar_sesion_se_anota_el_identificador_con_su_vencimiento() {
        String token = jwt.generateToken("gabi");
        sesiones.revocar(token);

        ArgumentCaptor<TokenRevocado> c = ArgumentCaptor.forClass(TokenRevocado.class);
        verify(repo).save(c.capture());
        assertEquals(jwt.getIdFromToken(token), c.getValue().getJti());
        assertTrue(c.getValue().getExpira().isAfter(Instant.now()));
    }

    @Test
    void un_token_invalido_o_nulo_no_se_anota() {
        sesiones.revocar(null);
        sesiones.revocar("basura");
        verify(repo, never()).save(any());
    }

    @Test
    void esta_revocado_consulta_la_base() {
        when(repo.existsById("abc")).thenReturn(true);
        assertTrue(sesiones.estaRevocado("abc"));
        assertFalse(sesiones.estaRevocado("otro"));
        assertFalse(sesiones.estaRevocado(null));   // tokens anteriores sin identificador
    }

    @Test
    void la_limpieza_diaria_borra_los_vencidos() {
        when(repo.borrarVencidos(any())).thenReturn(3);
        sesiones.limpiarVencidos();
        verify(repo).borrarVencidos(any());
    }
}
