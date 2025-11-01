package com.headev.userapi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties
public class UserapiApplication {
    public static void main(String[] args) {
        SpringApplication.run(UserapiApplication.class, args);
        
        System.out.println("\n" +
            "╔══════════════════════════════════════════════════════╗\n" +
            "║                                                      ║\n" +
            "║      🚀 User API Server Started Successfully! 🚀     ║\n" +
            "║                                                      ║\n" +
            "║  📍 API URL: http://localhost:8080                   ║\n" +
            "║  🗄️  H2 Console: http://localhost:8080/h2-console   ║\n" +
            "║                                                      ║\n" +
            "║  📧 Test User: juan@example.com                      ║\n" +
            "║  🔑 Password: 123456                                 ║\n" +
            "║                                                      ║\n" +
            "╚══════════════════════════════════════════════════════╝\n"
        );
    }
}