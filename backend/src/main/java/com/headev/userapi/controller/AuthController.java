package com.headev.userapi.controller;

import com.headev.userapi.dto.*;
import com.headev.userapi.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthController {
    
    private final UserService userService;
    
    @PostMapping("/login")
    public CompletableFuture<ResponseEntity<LoginResponse>> login(@Valid @RequestBody LoginRequest request) {
        System.out.println("🔐 Login request received");
        System.out.println("📧 Email: " + request.getEmail());
        System.out.println("🔑 Password length: " + (request.getPassword() != null ? request.getPassword().length() : 0));
        
        return userService.authenticateUser(request)
                .thenApply(response -> {
                    System.out.println("✅ Login successful for: " + request.getEmail());
                    return ResponseEntity.ok(response);
                })
                .exceptionally(ex -> {
                    String errorMessage = ex.getCause() != null ? ex.getCause().getMessage() : ex.getMessage();
                    System.err.println("❌ Login failed for " + request.getEmail() + ": " + errorMessage);
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
                });
    }
    
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody UserRequest request) {
        try {
            System.out.println("📝 Register request received for: " + request.getEmail());
            UserResponse user = userService.createUser(request);
            System.out.println("✅ Registration successful for: " + request.getEmail());
            return ResponseEntity.ok(user);
        } catch (Exception e) {
            System.err.println("❌ Registration failed: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        }
    }
    
    // Manejo global de errores de validación
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach((error) -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
            System.err.println("❌ Validation error - " + fieldName + ": " + errorMessage);
        });
        return errors;
    }
}