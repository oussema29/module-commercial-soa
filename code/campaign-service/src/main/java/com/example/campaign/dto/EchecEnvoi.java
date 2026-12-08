package com.example.campaign.dto;

import java.util.UUID;

public record EchecEnvoi(UUID clientId, String nom, String email, String cause) {
}
