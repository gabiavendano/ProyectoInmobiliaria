package com.inmobiliaria.backend.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Una línea del historial de seguimiento de una consulta (lead): una llamada, un WhatsApp, una nota o un cambio de
 * estado. Nunca se edita ni se borra: es el registro de lo que hizo la inmobiliaria con ese cliente.
 */
@Getter
@Setter
@Entity
@Table(name = "seguimientos_consulta", indexes = @Index(name = "ix_seguimientos_consulta", columnList = "id_consulta"))
public class SeguimientoConsulta {

    public static final java.util.Set<String> TIPOS = java.util.Set.of("Llamada", "WhatsApp", "Email", "Visita", "Nota", "Cambio de estado");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_seguimiento")
    private Integer idSeguimiento;

    @Column(name = "id_consulta", nullable = false)
    private Integer idConsulta;

    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha = LocalDateTime.now();

    @Column(name = "tipo", length = 30, nullable = false)
    private String tipo;

    @Column(name = "detalle", length = 500, nullable = false)
    private String detalle;

    /** Agente que lo registró (lo pone el servidor, nunca el navegador). */
    @Column(name = "agente", length = 80)
    private String agente;
}
