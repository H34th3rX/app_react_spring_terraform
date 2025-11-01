package com.headev.userapi.config;

import com.headev.userapi.model.User;
import com.headev.userapi.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {
    
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    
    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            // Crear usuarios sin imagen (usarán el icono por defecto)
            createUser("Juan Pérez", "juan@example.com", "123456", null);
            createUser("María García", "maria@example.com", "123456", null);
            createUser("Pedro López", "pedro@example.com", "123456", null);
            createUser("Ana Martínez", "ana@example.com", "123456", null);
            createUser("Carlos Rodríguez", "carlos@example.com", "123456", null);
            
            System.out.println("✅ ====================================");
            System.out.println("✅ Usuarios de prueba creados");
            System.out.println("✅ (Sin imágenes - usarán icono por defecto)");
            System.out.println("✅ ====================================");
            System.out.println("📧 Email: juan@example.com");
            System.out.println("🔑 Password: 123456");
            System.out.println("✅ ====================================");
        }
    }
    
    private void createUser(String name, String email, String password, String imageUrl) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setImageUrl(imageUrl); // Puede ser null
        userRepository.save(user);
    }
}