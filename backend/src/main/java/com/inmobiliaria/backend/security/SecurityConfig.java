package com.inmobiliaria.backend.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.config.Customizer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Autowired
    private JwtAuthenticationFilter jwtFilter;

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .headers(h -> h
                .frameOptions(fo -> fo.deny())
                .contentTypeOptions(Customizer.withDefaults())
                .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(true).maxAgeInSeconds(31536000))
                .contentSecurityPolicy(csp -> csp.policyDirectives("frame-ancestors 'none'"))
                .addHeaderWriter(new StaticHeadersWriter("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)"))
            )
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((request, response, authException) -> response.sendError(401, "No autenticado"))
                .accessDeniedHandler((request, response, deniedException) -> response.sendError(403, "No tenés permiso para esta operación")))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/error").permitAll()

                .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/register").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/logout").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/firebase/login").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/firebase/register").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/propiedades/publicas").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/propiedades/publicas/*/ocupacion").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/archivos/fotos/*/*").permitAll()

                .requestMatchers("/api/auth/firebase/usuario/**").hasRole("ADMIN")

                .requestMatchers("/api/auth/me").authenticated()
                .requestMatchers("/api/favoritos/**").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/consultas").authenticated()

                .requestMatchers("/api/personas/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/propiedades/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/contratos/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/finanzas/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/rendiciones/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/inquilinos-contratos/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/consultas/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/leads/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/render-pdf/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/reportes/**").hasAnyRole("AGENTE", "ADMIN")
                .requestMatchers("/api/auditoria/**").hasRole("ADMIN")

                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration corsConfig = new CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        corsConfig.setAllowedOrigins(origins);
        corsConfig.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        corsConfig.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "X-Requested-With"));
        corsConfig.setExposedHeaders(List.of("Content-Disposition"));
        corsConfig.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", corsConfig);
        return source;
    }
}
