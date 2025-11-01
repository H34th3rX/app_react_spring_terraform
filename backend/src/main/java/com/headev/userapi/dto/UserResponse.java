package com.headev.userapi.dto;

import lombok.Data;

@Data
public class UserResponse {
    private Long id;
    private String name;
    private String email;
    private String imageUrl;
    private String createdAt;
    private String updatedAt;
}