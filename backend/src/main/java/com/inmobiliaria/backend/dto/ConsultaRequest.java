package com.inmobiliaria.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Lo que manda un cliente al consultar por una propiedad desde la web pública.
 * Las reglas están declaradas acá y se aplican con @Valid en el controlador; si alguna falla,
 * GlobalExceptionHandler responde 400 con el mensaje de la regla.
 * Los textos se limpian (espacios de los costados) antes de validarse.
 */
public record ConsultaRequest(
    @NotBlank(message = "Escribí tu consulta")
    @Size(max = 1000, message = "La consulta es demasiado larga (máximo 1000 caracteres)")
    String mensaje,

    @Size(max = 100, message = "El horario es demasiado largo (máximo 100 caracteres)")
    String horarioPreferido,

    @Pattern(regexp = "^[0-9+()\\-\\s.]{0,30}$", message = "El teléfono solo puede tener números, espacios y + ( ) - .")
    String telefono,

    Integer idPropiedad
) {
    public ConsultaRequest {
        mensaje = limpiar(mensaje);
        horarioPreferido = vacioANulo(limpiar(horarioPreferido));
        telefono = vacioANulo(limpiar(telefono));
    }

    private static String limpiar(String s) {
        return s == null ? null : s.trim();
    }

    private static String vacioANulo(String s) {
        return s == null || s.isEmpty() ? null : s;
    }
}
