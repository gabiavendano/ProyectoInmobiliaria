package com.inmobiliaria.backend.email;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.ITemplateEngine;
import org.thymeleaf.context.Context;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class SmtpEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(SmtpEmailService.class);
    private static final Locale ES_AR = Locale.of("es", "AR");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm", ES_AR);

    private final JavaMailSender mailSender;
    private final ITemplateEngine plantillas;
    private final String remitente;
    private final String destinatario;
    private final String urlPanel;

    public SmtpEmailService(JavaMailSender mailSender,
                            ITemplateEngine plantillas,
                            @Value("${app.mail.from}") String remitente,
                            @Value("${app.mail.avisos-a}") String destinatario,
                            @Value("${app.mail.url-panel}") String urlPanel) {
        this.mailSender = mailSender;
        this.plantillas = plantillas;
        this.remitente = remitente;
        this.destinatario = destinatario;
        this.urlPanel = urlPanel;
    }

    @Async("emailExecutor")
    @Override
    public void enviarAvisoConsulta(ConsultaRecibida consulta) {
        try {
            Context contexto = new Context(ES_AR);
            contexto.setVariable("consulta", consulta);
            contexto.setVariable("fecha", consulta.fecha() == null ? "" : consulta.fecha().format(FECHA));
            contexto.setVariable("urlPanel", urlPanel);
            String html = plantillas.process("email/consulta-nueva", contexto);

            MimeMessage mensaje = mailSender.createMimeMessage();
            MimeMessageHelper armado = new MimeMessageHelper(mensaje, true, "UTF-8");
            armado.setFrom(remitente);
            armado.setTo(destinatario);
            armado.setSubject(asunto(consulta));
            armado.setText(textoPlano(consulta), html);
            armado.addInline("logo", new ClassPathResource("email/logo.jpg"));
            mailSender.send(mensaje);

            log.info("Aviso de consulta #{} enviado a {} desde el hilo {}",
                    consulta.idConsulta(), enmascarar(destinatario), Thread.currentThread().getName());
        } catch (MessagingException | MailException e) {
            log.warn("No se pudo enviar el aviso de la consulta #{}: {}", consulta.idConsulta(), e.getMessage());
        }
    }

    private static String asunto(ConsultaRecibida c) {
        String base = c.propiedad() == null || c.propiedad().isBlank()
                ? "Nueva consulta desde el sitio web"
                : "Nueva consulta: " + c.propiedad();
        String limpio = base.replaceAll("[\\r\\n\\p{Cntrl}]", " ").trim();
        return limpio.length() > 150 ? limpio.substring(0, 150) : limpio;
    }

    private String textoPlano(ConsultaRecibida c) {
        return "Nueva consulta desde el sitio web\n\n"
                + "Cliente: " + valor(c.nombre()) + "\n"
                + "Email: " + valor(c.email()) + "\n"
                + "Teléfono: " + valor(c.telefono()) + "\n"
                + "Propiedad: " + valor(c.propiedad()) + "\n"
                + "Horario preferido: " + valor(c.horarioPreferido()) + "\n\n"
                + valor(c.mensaje()) + "\n\n"
                + "Respondela desde el panel: " + urlPanel + "\n";
    }

    private static String valor(String texto) {
        return texto == null || texto.isBlank() ? "-" : texto;
    }

    static String enmascarar(String email) {
        if (email == null) return "-";
        int arroba = email.indexOf('@');
        if (arroba <= 1) return "***" + (arroba >= 0 ? email.substring(arroba) : "");
        return email.charAt(0) + "***" + email.substring(arroba);
    }
}
