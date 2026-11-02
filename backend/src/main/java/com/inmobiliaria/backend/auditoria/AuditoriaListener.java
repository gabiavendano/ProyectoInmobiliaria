package com.inmobiliaria.backend.auditoria;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class AuditoriaListener {

    private static final Logger log = LoggerFactory.getLogger(AuditoriaListener.class);

    private final EventoAuditoriaRepository repositorio;

    public AuditoriaListener(EventoAuditoriaRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Async("auditoriaExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void guardar(AccionAuditada accion) {
        try {
            EventoAuditoria evento = new EventoAuditoria();
            evento.setFecha(accion.fecha());
            evento.setUsuario(accion.usuario());
            evento.setAccion(accion.accion());
            evento.setEntidad(accion.entidad());
            evento.setEntidadId(accion.entidadId());
            evento.setDescripcion(accion.descripcion());
            if (accion.ip() != null || accion.navegador() != null) {
                EventoAuditoria.Origen origen = new EventoAuditoria.Origen();
                origen.setIp(accion.ip());
                origen.setNavegador(accion.navegador());
                evento.setOrigen(origen);
            }
            repositorio.save(evento);
        } catch (RuntimeException e) {
            log.warn("No se pudo registrar la auditoría en MongoDB ({} {}): {}",
                    accion.accion(), accion.entidad(), e.getMessage());
        }
    }
}
