package com.inmobiliaria.backend.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Agenda de una consulta (lead): una visita a la propiedad o un recordatorio ("llamar el viernes").
 * Mientras no esté completada aparece entre los pendientes del panel de Leads web.
 */
@Getter
@Setter
@Entity
@Table(name = "agenda_consulta", indexes = {
    @Index(name = "ix_agenda_consulta_consulta", columnList = "id_consulta"),
    @Index(name = "ix_agenda_consulta_pendientes", columnList = "completada, fecha_hora")
})
public class AgendaConsulta {

    public static final java.util.Set<String> TIPOS = java.util.Set.of("Visita", "Recordatorio");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_agenda")
    private Integer idAgenda;

    @Column(name = "id_consulta", nullable = false)
    private Integer idConsulta;

    /** Visita | Recordatorio */
    @Column(name = "tipo", length = 20, nullable = false)
    private String tipo;

    @Column(name = "fecha_hora", nullable = false)
    private LocalDateTime fechaHora;

    @Column(name = "nota", length = 300)
    private String nota;

    @Column(name = "completada", nullable = false)
    private Boolean completada = false;

    @Column(name = "fecha_completada")
    private LocalDateTime fechaCompletada;

    @Column(name = "creada_por", length = 80)
    private String creadaPor;
}
