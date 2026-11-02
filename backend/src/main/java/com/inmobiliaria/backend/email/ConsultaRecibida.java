package com.inmobiliaria.backend.email;

import java.time.LocalDateTime;

public record ConsultaRecibida(
        Integer idConsulta,
        String nombre,
        String email,
        String telefono,
        String propiedad,
        String mensaje,
        String horarioPreferido,
        LocalDateTime fecha
) {
}
