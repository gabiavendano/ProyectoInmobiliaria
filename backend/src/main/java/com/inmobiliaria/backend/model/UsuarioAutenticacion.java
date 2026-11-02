package com.inmobiliaria.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.ToString;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "Usuarios_Autenticacion")
public class UsuarioAutenticacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_usuario")
    private Integer idUsuario;

    @Column(name = "username", nullable = false, unique = true, length = 50)
    private String username;

    @ToString.Exclude
    @Column(name = "password", nullable = false, length = 255)
    private String password;

    @Column(name = "nombre_completo", nullable = false, length = 100)
    private String nombreCompleto;

    @Column(name = "iniciales", length = 10)
    private String iniciales;

    @Column(name = "apellido", length = 100)
    private String apellido;

    @Column(name = "telefono", length = 30)
    private String telefono;

    @ToString.Exclude
    @Column(name = "foto_perfil", columnDefinition = "TEXT")
    private String fotoPerfil;

    @Enumerated(EnumType.STRING)
    @Column(name = "rol", nullable = false, length = 20)
    private Rol rol = Rol.CLIENTE;

    @Column(name = "activo")
    private Boolean activo = true;

    @Column(name = "fecha_ultimo_login")
    private LocalDate fechaUltimoLogin;

    public enum Rol { ADMIN, AGENTE, CLIENTE }
}
