package com.inmobiliaria.backend.config;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class UsuarioActual {
    private UsuarioActual() {}

    public static String nombre() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getName() == null || auth.getName().isBlank()
            || "anonymousUser".equals(auth.getName())) return "sistema";
        String n = auth.getPrincipal() instanceof com.inmobiliaria.backend.model.UsuarioAutenticacion u && u.getUsername() != null
            ? u.getUsername() : auth.getName();
        return n.length() > 80 ? n.substring(0, 80) : n;
    }
}
