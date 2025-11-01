package com.headev.userapi.service;

import com.headev.userapi.dto.*;
import com.headev.userapi.model.User;
import com.headev.userapi.repository.UserRepository;
import com.headev.userapi.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {
    
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    
    // Login with async validation - CONCURRENCIA
    @Async
    public CompletableFuture<LoginResponse> authenticateUser(LoginRequest request) {
        return CompletableFuture.supplyAsync(() -> {
            System.out.println("🔍 Buscando usuario: " + request.getEmail());
             System.out.println("🧵 Ejecutando en hilo: " + Thread.currentThread().getName());
            // Buscar usuario
            User user = userRepository.findByEmail(request.getEmail())
                    .orElseThrow(() -> {
                        System.err.println("❌ Usuario no encontrado: " + request.getEmail());
                        return new RuntimeException("Credenciales inválidas");
                    });
            
            System.out.println("✅ Usuario encontrado: " + user.getName());
            System.out.println("🔑 Validando contraseña...");
            
            // Validar contraseña
            if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
                System.err.println("❌ Contraseña incorrecta para: " + request.getEmail());
                throw new RuntimeException("Credenciales inválidas");
            }
            
            System.out.println("✅ Contraseña correcta");
            System.out.println("🎫 Generando token JWT...");
            
            // Generar token
            String token = jwtUtil.generateToken(user.getEmail());
            
            System.out.println("✅ Token generado exitosamente");
            
            return new LoginResponse(token, user.getId(), user.getName(), user.getEmail());
        }).exceptionally(ex -> {
            // Manejar la excepción sin imprimir stacktrace completo
            String message = ex.getCause() != null ? ex.getCause().getMessage() : ex.getMessage();
            System.err.println("❌ Error en autenticación: " + message);
            throw new RuntimeException(message);
        });
    }
    
    // Get all users asynchronously - CONCURRENCIA
    @Async
    public CompletableFuture<List<UserResponse>> getAllUsers() {
        return CompletableFuture.supplyAsync(() -> {
            System.out.println("📋 Obteniendo todos los usuarios...");
            List<UserResponse> users = userRepository.findAll().stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
            System.out.println("✅ Usuarios obtenidos: " + users.size());
            return users;
        });
    }
    
    // Create user
    @Transactional
    public UserResponse createUser(UserRequest request) {
        System.out.println("➕ Creando usuario: " + request.getEmail());
        
        if (userRepository.existsByEmail(request.getEmail())) {
            System.err.println("❌ Email ya existe: " + request.getEmail());
            throw new RuntimeException("El email ya está registrado");
        }
        
        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setImageUrl(request.getImageUrl());
        
        User savedUser = userRepository.save(user);
        System.out.println("✅ Usuario creado con ID: " + savedUser.getId());
        
        return convertToResponse(savedUser);
    }
    
    // Update user
    @Transactional
    public UserResponse updateUser(Long id, UserRequest request) {
        System.out.println("✏️ Actualizando usuario ID: " + id);
        
        User user = userRepository.findById(id)
                .orElseThrow(() -> {
                    System.err.println("❌ Usuario no encontrado: " + id);
                    return new RuntimeException("Usuario no encontrado");
                });
        
        user.setName(request.getName());
        user.setImageUrl(request.getImageUrl());
        
        if (!user.getEmail().equals(request.getEmail())) {
            if (userRepository.existsByEmail(request.getEmail())) {
                System.err.println("❌ Email ya existe: " + request.getEmail());
                throw new RuntimeException("El email ya está registrado");
            }
            user.setEmail(request.getEmail());
        }
        
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        
        User updatedUser = userRepository.save(user);
        System.out.println("✅ Usuario actualizado: " + updatedUser.getId());
        
        return convertToResponse(updatedUser);
    }
    
    // Delete user
    @Transactional
    public void deleteUser(Long id) {
        System.out.println("🗑️ Eliminando usuario ID: " + id);
        
        if (!userRepository.existsById(id)) {
            System.err.println("❌ Usuario no encontrado: " + id);
            throw new RuntimeException("Usuario no encontrado");
        }
        
        userRepository.deleteById(id);
        System.out.println("✅ Usuario eliminado: " + id);
    }
    
    // Get user by id
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
        return convertToResponse(user);
    }
    
    private UserResponse convertToResponse(User user) {
        UserResponse response = new UserResponse();
        response.setId(user.getId());
        response.setName(user.getName());
        response.setEmail(user.getEmail());
        response.setImageUrl(user.getImageUrl());
        response.setCreatedAt(user.getCreatedAt() != null ? user.getCreatedAt().toString() : null);
        response.setUpdatedAt(user.getUpdatedAt() != null ? user.getUpdatedAt().toString() : null);
        return response;
    }
}