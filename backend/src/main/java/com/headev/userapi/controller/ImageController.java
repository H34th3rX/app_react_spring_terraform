package com.headev.userapi.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ImageController {
    
    // Directorio donde se guardarán las imágenes
    private static final String UPLOAD_DIR = "uploads/images/";
    @Value("${app.uploads.base-url}")
    private String uploadsBaseUrl;

    @PostMapping("/upload-image")
    public ResponseEntity<Map<String, String>> uploadImage(@RequestParam("image") MultipartFile file) {
        try {
            System.out.println("📤 Recibiendo imagen: " + file.getOriginalFilename());
            System.out.println("📊 Tamaño: " + file.getSize() + " bytes");
            
            // Validar que el archivo sea una imagen
            String contentType = file.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                System.err.println("❌ Archivo no es una imagen: " + contentType);
                return ResponseEntity.badRequest().body(Map.of("error", "El archivo debe ser una imagen"));
            }
            
            // Validar tamaño (máximo 5MB)
            if (file.getSize() > 5 * 1024 * 1024) {
                System.err.println("❌ Imagen muy grande: " + file.getSize());
                return ResponseEntity.badRequest().body(Map.of("error", "La imagen no puede superar 5MB"));
            }
            
            // Crear directorio si no existe
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
                System.out.println("📁 Directorio creado: " + UPLOAD_DIR);
            }
            
            // Generar nombre único para la imagen
            String originalFilename = file.getOriginalFilename();
            String extension = originalFilename != null ? 
                originalFilename.substring(originalFilename.lastIndexOf(".")) : ".jpg";
            String filename = UUID.randomUUID().toString() + extension;
            
            // Guardar el archivo
            Path filePath = uploadPath.resolve(filename);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);
            
            // URL de la imagen (ajusta según tu servidor)
            String imageUrl = uploadsBaseUrl + "/" + filename;
            
            System.out.println("✅ Imagen guardada: " + filename);
            System.out.println("🔗 URL: " + imageUrl);
            
            Map<String, String> response = new HashMap<>();
            response.put("imageUrl", imageUrl);
            response.put("filename", filename);
            response.put("message", "Imagen subida exitosamente");
            
            return ResponseEntity.ok(response);
            
        } catch (IOException e) {
            System.err.println("❌ Error al guardar imagen: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Error al guardar la imagen"));
        }
    }
    
    @DeleteMapping("/delete-image/{filename}")
    public ResponseEntity<Map<String, String>> deleteImage(@PathVariable String filename) {
        try {
            Path filePath = Paths.get(UPLOAD_DIR).resolve(filename);
            
            if (Files.exists(filePath)) {
                Files.delete(filePath);
                System.out.println("🗑️ Imagen eliminada: " + filename);
                return ResponseEntity.ok(Map.of("message", "Imagen eliminada exitosamente"));
            } else {
                System.err.println("❌ Imagen no encontrada: " + filename);
                return ResponseEntity.notFound().build();
            }
            
        } catch (IOException e) {
            System.err.println("❌ Error al eliminar imagen: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Error al eliminar la imagen"));
        }
    }
}