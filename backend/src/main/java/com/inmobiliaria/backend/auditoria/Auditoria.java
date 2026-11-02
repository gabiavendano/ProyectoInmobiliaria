package com.inmobiliaria.backend.auditoria;

import com.inmobiliaria.backend.config.UsuarioActual;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.Instant;
import java.util.function.Function;

@Component
public class Auditoria {

    private static final int MAX_TEXTO = 300;

    private final ApplicationEventPublisher eventos;

    public Auditoria(ApplicationEventPublisher eventos) {
        this.eventos = eventos;
    }

    public void registrar(String accion, String entidad, Integer entidadId, String descripcion) {
        registrarComo(UsuarioActual.nombre(), accion, entidad, entidadId, descripcion);
    }

    public <T> T registrar(String accion, String entidad, T resultado,
                           Function<T, Integer> id, Function<T, String> descripcion) {
        if (resultado != null) {
            registrar(accion, entidad, id.apply(resultado), descripcion.apply(resultado));
        }
        return resultado;
    }

    public void registrarComo(String usuario, String accion, String entidad, Integer entidadId, String descripcion) {
        String ip = null;
        String navegador = null;
        RequestAttributes atributos = RequestContextHolder.getRequestAttributes();
        if (atributos instanceof ServletRequestAttributes servlet) {
            HttpServletRequest pedido = servlet.getRequest();
            ip = pedido.getRemoteAddr();
            navegador = recortar(pedido.getHeader("User-Agent"));
        }
        eventos.publishEvent(new AccionAuditada(Instant.now(), recortar(usuario), accion, entidad,
                entidadId, recortar(descripcion), ip, navegador));
    }

    private static String recortar(String texto) {
        if (texto == null) return null;
        String limpio = texto.replaceAll("\\p{Cntrl}", " ").trim();
        return limpio.length() > MAX_TEXTO ? limpio.substring(0, MAX_TEXTO) : limpio;
    }
}
