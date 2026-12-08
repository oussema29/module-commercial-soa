package com.example.campaign.dto;

import java.util.Map;

/** Nombre de campagnes par statut (chaque statut présent, même à 0). */
public record CampagneStatistiques(long total, Map<String, Long> parStatut) {
}
