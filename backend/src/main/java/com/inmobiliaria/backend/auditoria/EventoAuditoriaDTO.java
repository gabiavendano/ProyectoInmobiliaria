package com.inmobiliaria.backend.auditoria;

import java.time.Instant;

public record EventoAuditoriaDTO(
        String id,
        Instant fecha,
        String usuario,
        String accion,
        String entidad,
        Integer entidadId,
        String descripcion,
        String ip
) {

    public static EventoAuditoriaDTO desde(EventoAuditoria e) {
        return new EventoAuditoriaDTO(e.getId(), e.getFecha(), e.getUsuario(), e.getAccion(), e.getEntidad(),
                e.getEntidadId(), e.getDescripcion(), e.getOrigen() == null ? null : e.getOrigen().getIp());
    }
}
