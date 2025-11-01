package com.headev.bff.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class EmailRequest {
    @NotBlank(message = "El campo 'to' es requerido")
    @Email(message = "El campo 'to' debe ser un email válido")
    private String to;
    
    @NotBlank(message = "El campo 'subject' es requerido")
    private String subject;
    
    @NotBlank(message = "El campo 'body' es requerido")
    private String body;
}