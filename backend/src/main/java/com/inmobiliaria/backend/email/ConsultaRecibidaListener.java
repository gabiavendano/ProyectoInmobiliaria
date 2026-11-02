package com.inmobiliaria.backend.email;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class ConsultaRecibidaListener {

    private final EmailService emailService;

    public ConsultaRecibidaListener(EmailService emailService) {
        this.emailService = emailService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void avisarAgentes(ConsultaRecibida consulta) {
        emailService.enviarAvisoConsulta(consulta);
    }
}
