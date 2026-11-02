package com.inmobiliaria.backend.auditoria;

import org.bson.Document;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Map;

@Service
public class AuditoriaConsultaService {

    private static final String COLECCION = "auditoria";

    private final MongoTemplate mongo;
    private final EventoAuditoriaRepository repositorio;

    public AuditoriaConsultaService(MongoTemplate mongo, EventoAuditoriaRepository repositorio) {
        this.mongo = mongo;
        this.repositorio = repositorio;
    }

    public List<EventoAuditoriaDTO> recientes() {
        return repositorio.findTop50ByOrderByFechaDesc().stream().map(EventoAuditoriaDTO::desde).toList();
    }

    public List<EventoAuditoriaDTO> historial(String entidad, Integer entidadId) {
        return repositorio.findByEntidadAndEntidadIdOrderByFechaDesc(entidad, entidadId).stream()
                .map(EventoAuditoriaDTO::desde).toList();
    }

    public Map<String, Object> porUsuario(String usuario, int pagina) {
        var resultado = repositorio.findByUsuarioOrderByFechaDesc(usuario, PageRequest.of(Math.max(pagina, 0), 25));
        return Map.of(
                "eventos", resultado.getContent().stream().map(EventoAuditoriaDTO::desde).toList(),
                "pagina", resultado.getNumber(),
                "totalPaginas", resultado.getTotalPages(),
                "total", resultado.getTotalElements());
    }

    public List<EventoAuditoriaDTO> porAccion(String accion, Instant desde, Instant hasta) {
        return repositorio.buscarPorAccionEntre(accion, desde, hasta, Sort.by(Sort.Direction.DESC, "fecha")).stream()
                .map(EventoAuditoriaDTO::desde).toList();
    }

    public List<ResumenAuditoria> resumen(Instant desde, Instant hasta) {
        Aggregation pipeline = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("fecha").gte(Date.from(desde)).lt(Date.from(hasta))),
                Aggregation.group("usuario", "accion").count().as("cantidad").max("fecha").as("ultima"),
                Aggregation.sort(Sort.Direction.DESC, "cantidad"),
                Aggregation.limit(100));

        List<ResumenAuditoria> salida = new ArrayList<>();
        for (Document fila : mongo.aggregate(pipeline, COLECCION, Document.class).getMappedResults()) {
            Document clave = fila.get("_id", Document.class);
            Object cantidad = fila.get("cantidad");
            Date ultima = fila.getDate("ultima");
            salida.add(new ResumenAuditoria(
                    clave == null ? null : clave.getString("usuario"),
                    clave == null ? null : clave.getString("accion"),
                    cantidad instanceof Number n ? n.longValue() : 0L,
                    ultima == null ? null : ultima.toInstant()));
        }
        return salida;
    }
}
