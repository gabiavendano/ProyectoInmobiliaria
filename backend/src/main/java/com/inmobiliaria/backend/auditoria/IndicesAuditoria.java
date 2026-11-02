package com.inmobiliaria.backend.auditoria;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.springframework.data.mongodb.core.index.MongoPersistentEntityIndexResolver;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
public class IndicesAuditoria {

    private static final Logger log = LoggerFactory.getLogger(IndicesAuditoria.class);

    private final MongoTemplate mongo;

    public IndicesAuditoria(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    @Async("auditoriaExecutor")
    @EventListener(ApplicationReadyEvent.class)
    public void crearIndices() {
        try {
            IndexOperations indices = mongo.indexOps(EventoAuditoria.class);
            MongoPersistentEntityIndexResolver resolutor =
                    new MongoPersistentEntityIndexResolver(mongo.getConverter().getMappingContext());
            resolutor.resolveIndexFor(EventoAuditoria.class).forEach(indices::createIndex);
            log.info("MongoDB conectado: índices de la colección 'auditoria' verificados");
        } catch (RuntimeException e) {
            log.warn("MongoDB no está disponible; la API funciona igual pero no se registrará la auditoría hasta que se conecte. Detalle: {}",
                    e.getMessage());
        }
    }
}
