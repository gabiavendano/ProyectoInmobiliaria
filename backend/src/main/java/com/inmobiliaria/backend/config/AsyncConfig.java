package com.inmobiliaria.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
@EnableAsync
public class AsyncConfig {

    @Bean(name = "emailExecutor")
    public ThreadPoolTaskExecutor emailExecutor() {
        return ejecutor("email-", 2, 4, 100);
    }

    @Bean(name = "auditoriaExecutor")
    public ThreadPoolTaskExecutor auditoriaExecutor() {
        return ejecutor("auditoria-", 1, 2, 500);
    }

    private static ThreadPoolTaskExecutor ejecutor(String prefijo, int base, int maximo, int cola) {
        ThreadPoolTaskExecutor ejecutor = new ThreadPoolTaskExecutor();
        ejecutor.setCorePoolSize(base);
        ejecutor.setMaxPoolSize(maximo);
        ejecutor.setQueueCapacity(cola);
        ejecutor.setThreadNamePrefix(prefijo);
        ejecutor.setWaitForTasksToCompleteOnShutdown(true);
        ejecutor.setAwaitTerminationSeconds(10);
        return ejecutor;
    }
}
