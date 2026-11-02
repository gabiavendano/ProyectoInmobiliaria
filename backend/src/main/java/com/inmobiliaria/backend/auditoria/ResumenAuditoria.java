package com.inmobiliaria.backend.auditoria;

import java.time.Instant;

public record ResumenAuditoria(String usuario, String accion, long cantidad, Instant ultima) {
}
