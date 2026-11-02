package com.inmobiliaria.backend.auditoria;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.time.Instant;
import java.util.List;

public interface EventoAuditoriaRepository extends MongoRepository<EventoAuditoria, String> {

    List<EventoAuditoria> findByEntidadAndEntidadIdOrderByFechaDesc(String entidad, Integer entidadId);

    Page<EventoAuditoria> findByUsuarioOrderByFechaDesc(String usuario, Pageable pagina);

    List<EventoAuditoria> findTop50ByOrderByFechaDesc();

    @Query("{ 'accion': ?0, 'fecha': { $gte: ?1, $lt: ?2 } }")
    List<EventoAuditoria> buscarPorAccionEntre(String accion, Instant desde, Instant hasta, Sort orden);
}
