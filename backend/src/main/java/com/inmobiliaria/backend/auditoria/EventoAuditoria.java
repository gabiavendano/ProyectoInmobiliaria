package com.inmobiliaria.backend.auditoria;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@Document(collection = "auditoria")
@CompoundIndexes({
    @CompoundIndex(name = "entidad_id_fecha", def = "{'entidad': 1, 'entidadId': 1, 'fecha': -1}"),
    @CompoundIndex(name = "usuario_fecha", def = "{'usuario': 1, 'fecha': -1}"),
    @CompoundIndex(name = "accion_fecha", def = "{'accion': 1, 'fecha': -1}")
})
public class EventoAuditoria {

    @Id
    private String id;

    @Indexed
    private Instant fecha;

    private String usuario;

    private String accion;

    private String entidad;

    private Integer entidadId;

    private String descripcion;

    private Origen origen;

    private int schemaVersion = 1;

    @Getter
    @Setter
    @NoArgsConstructor
    public static class Origen {
        private String ip;
        private String navegador;
    }
}
