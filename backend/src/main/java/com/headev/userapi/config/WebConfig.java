package com.headev.userapi.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    
    @Override
    public void addResourceHandlers(@NonNull ResourceHandlerRegistry registry) {
        // Servir imágenes desde el directorio uploads
        registry.addResourceHandler("/uploads/images/**")
                .addResourceLocations("file:uploads/images/");
        
        System.out.println("✅ Configuración de recursos estáticos aplicada");
        System.out.println("📁 Sirviendo imágenes desde: uploads/images/");
    }
}