package com.inmobiliaria.backend.model;

import jakarta.persistence.*;
import lombok.Data;

/**
 * Contador de una numeración correlativa (por ahora, la de los recibos).
 *
 * Una fila por serie. Para tomar el próximo número se bloquea la fila con "SELECT ... FOR UPDATE" dentro de la
 * misma transacción que guarda el cobro: dos cobros simultáneos hacen cola, y si el cobro falla y se deshace,
 * el número también se deshace (no quedan saltos en la numeración).
 */
@Data
@Entity
@Table(name = "contadores_numeracion")
public class ContadorNumeracion {

    public static final String SERIE_RECIBO = "RECIBO";

    @Id
    @Column(name = "serie", length = 30)
    private String serie;

    /** Último número emitido (0 = todavía no se emitió ninguno). */
    @Column(name = "ultimo", nullable = false)
    private Integer ultimo = 0;

    public ContadorNumeracion() { }

    public ContadorNumeracion(String serie, int ultimo) {
        this.serie = serie;
        this.ultimo = ultimo;
    }
}
