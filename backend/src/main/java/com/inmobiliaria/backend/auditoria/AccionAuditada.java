package com.inmobiliaria.backend.auditoria;

import java.time.Instant;

public record AccionAuditada(
        Instant fecha,
        String usuario,
        String accion,
        String entidad,
        Integer entidadId,
        String descripcion,
        String ip,
        String navegador
) {
}
