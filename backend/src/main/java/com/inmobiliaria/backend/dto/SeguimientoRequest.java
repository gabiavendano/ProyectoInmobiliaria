package com.inmobiliaria.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Una anotación nueva en el historial de una consulta. Las reglas se aplican con @Valid en el controlador. */
public record SeguimientoRequest(
    @NotBlank(message = "Elegí el tipo de seguimiento")
    @Pattern(regexp = "Llamada|WhatsApp|Email|Visita|Nota", message = "Tipo de seguimiento inválido")
    String tipo,

    @NotBlank(message = "Escribí qué pasó")
    @Size(max = 500, message = "El detalle es demasiado largo (máximo 500 caracteres)")
    String detalle
) {
    public SeguimientoRequest {
        tipo = tipo == null ? null : tipo.trim();
        detalle = detalle == null ? null : detalle.trim();
    }
}
