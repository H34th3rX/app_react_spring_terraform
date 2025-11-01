package com.headev.bff.controller;

import com.headev.bff.dto.EmailRequest;
import com.headev.bff.service.SnsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/notify")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class EmailController {

    private final SnsService snsService;

    @PostMapping("/email")
    public ResponseEntity<Map<String, String>> sendEmail(@Valid @RequestBody EmailRequest request) {
        log.info("📨 Recibida solicitud de envío de correo");
        log.info("➡️ Para: {}", request.getTo());
        log.info("📝 Asunto: {}", request.getSubject());
        log.info("📄 Mensaje: {}", request.getBody());

        try {
            // Crear el mensaje JSON para SNS
            String message = String.format(
            "{\"to\": \"%s\", \"subject\": \"%s\", \"body\": \"%s\"}",
            request.getTo(), 
            request.getSubject().replace("\"", "\\\""),  // Escapar comillas
            request.getBody().replace("\"", "\\\"").replace("\n", "\\n")  // Escapar comillas y saltos de línea
        );

            // Publicar en SNS
            String messageId = snsService.publishEmailMessage(message);

            Map<String, String> response = new HashMap<>();
            response.put("status", "success");
            response.put("message", "Correo enviado a la cola de procesamiento");
            response.put("messageId", messageId);

            log.info("✅ Solicitud procesada exitosamente");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("❌ Error procesando solicitud de correo: {}", e.getMessage(), e);
            
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("status", "error");
            errorResponse.put("message", "Error al procesar el correo: " + e.getMessage());
            
            return ResponseEntity.internalServerError().body(errorResponse);
        }
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> healthCheck() {
        Map<String, String> response = new HashMap<>();
        response.put("status", "healthy");
        response.put("service", "BFF Email Service");
        return ResponseEntity.ok(response);
    }
}