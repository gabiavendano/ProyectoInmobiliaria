package com.inmobiliaria.backend.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/**
 * Token de sesión (JWT) cerrado antes de tiempo. Se guarda su identificador (jti) hasta que el token vence de
 * todas formas; pasado ese momento ya no hace falta recordarlo y una tarea diaria lo borra.
 */
@Data
@Entity
@Table(name = "tokens_revocados", indexes = @Index(name = "ix_tokens_revocados_expira", columnList = "expira"))
public class TokenRevocado {

    @Id
    @Column(name = "jti", length = 64)
    private String jti;

    @Column(name = "expira", nullable = false)
    private Instant expira;

    public TokenRevocado() { }

    public TokenRevocado(String jti, Instant expira) {
        this.jti = jti;
        this.expira = expira;
    }
}
