package com.inmobiliaria.backend;

import com.inmobiliaria.backend.dto.ConsultaRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class ConsultaRequestTest {

    private static Validator validador;

    @BeforeAll
    static void preparar() {
        validador = Validation.buildDefaultValidatorFactory().getValidator();
    }

    private static Set<ConstraintViolation<ConsultaRequest>> validar(String mensaje, String horario, String tel) {
        return validador.validate(new ConsultaRequest(mensaje, horario, tel, null));
    }

    private static String primerMensaje(Set<ConstraintViolation<ConsultaRequest>> v) {
        return v.iterator().next().getMessage();
    }

    @Test
    void consulta_correcta_es_valida() {
        assertTrue(validar("Quiero visitar la casa", "Tardes", "+54 3541 12-3456").isEmpty());
    }

    @Test
    void mensaje_vacio_o_solo_espacios_se_rechaza() {
        assertEquals("Escribí tu consulta", primerMensaje(validar("   ", null, null)));
        assertEquals("Escribí tu consulta", primerMensaje(validar(null, null, null)));
    }

    @Test
    void mensaje_de_mas_de_1000_caracteres_se_rechaza() {
        assertTrue(validar("a".repeat(1000), null, null).isEmpty());
        assertEquals("La consulta es demasiado larga (máximo 1000 caracteres)", primerMensaje(validar("a".repeat(1001), null, null)));
    }

    @Test
    void horario_de_mas_de_100_caracteres_se_rechaza() {
        assertTrue(validar("Hola", "h".repeat(100), null).isEmpty());
        assertFalse(validar("Hola", "h".repeat(101), null).isEmpty());
    }

    @Test
    void telefono_con_letras_o_demasiado_largo_se_rechaza() {
        assertFalse(validar("Hola", null, "llamame").isEmpty());
        assertFalse(validar("Hola", null, "1".repeat(31)).isEmpty());
        assertTrue(validar("Hola", null, "(0351) 555-1234").isEmpty());
    }

    @Test
    void los_textos_se_limpian_y_los_vacios_pasan_a_nulo() {
        ConsultaRequest r = new ConsultaRequest("  Hola  ", "   ", "  ", 7);
        assertEquals("Hola", r.mensaje());
        assertNull(r.horarioPreferido());
        assertNull(r.telefono());
        assertEquals(7, r.idPropiedad());
    }
}
