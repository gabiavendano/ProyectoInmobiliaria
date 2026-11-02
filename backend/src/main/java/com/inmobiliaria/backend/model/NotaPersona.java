package com.inmobiliaria.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;
import java.time.LocalDate;

@Getter
@Setter
@ToString(exclude = "persona")
@Entity
@Table(name = "Notas_Persona")
public class NotaPersona {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_nota")
    private Integer idNota;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_persona", nullable = false)
    private Persona persona;

    @Column(name = "fecha", nullable = false)
    private LocalDate fecha;

    @Column(name = "texto", columnDefinition = "TEXT", nullable = false)
    private String texto;
}
