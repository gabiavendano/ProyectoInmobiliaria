package com.inmobiliaria.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/** Una visita o un recordatorio nuevo en la agenda de una consulta. */
public record AgendaRequest(
    @NotBlank(message = "Elegí si es una visita o un recordatorio")
    @Pattern(regexp = "Visita|Recordatorio", message = "El tipo debe ser Visita o Recordatorio")
    String tipo,

    @NotNull(message = "Indicá la fecha y la hora")
    LocalDateTime fechaHora,

    @Size(max = 300, message = "La nota es demasiado larga (máximo 300 caracteres)")
    String nota
) {
    public AgendaRequest {
        tipo = tipo == null ? null : tipo.trim();
        nota = nota == null || nota.isBlank() ? null : nota.trim();
    }
}
