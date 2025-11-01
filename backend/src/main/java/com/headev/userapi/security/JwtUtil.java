package com.headev.userapi.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import com.headev.userapi.config.JwtConfig;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
@RequiredArgsConstructor
public class JwtUtil {
    
    private final JwtConfig jwtConfig;
    
    // Secret hardcodeado temporalmente (al menos 256 bits / 32 caracteres)
    private static final String HARDCODED_SECRET = "ThisIsAVeryLongAndSecureSecretKeyForJWTTokenGenerationAndValidation123456789012345678901234567890";
    
    private SecretKey getSigningKey() {
        System.out.println("🔑 Usando secret hardcodeado de " + HARDCODED_SECRET.length() + " caracteres");
        return Keys.hmacShaKeyFor(HARDCODED_SECRET.getBytes());
    }
    
    public String generateToken(String email) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + jwtConfig.getExpiration());
        
        System.out.println("🎫 Generando token para: " + email);
        String token = Jwts.builder()
                .subject(email)
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(getSigningKey())
                .compact();
        
        System.out.println("✅ Token generado (primeros 50 chars): " + token.substring(0, Math.min(50, token.length())) + "...");
        return token;
    }
    
    public String getEmailFromToken(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }
    
    public boolean validateToken(String token) {
        try {
            Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            System.err.println("❌ Token inválido: " + e.getMessage());
            return false;
        }
    }
}