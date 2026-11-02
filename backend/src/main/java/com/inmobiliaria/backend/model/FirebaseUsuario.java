package com.inmobiliaria.backend.model;

import lombok.Data;

@Data
public class FirebaseUsuario {

    private String idToken;
    private String uid;
    private String email;
    private String nombre;
    private String telefono;
    private String rol;
    private String iniciales;
    private String id;
    private boolean existeEnPostgreSQL;
}
