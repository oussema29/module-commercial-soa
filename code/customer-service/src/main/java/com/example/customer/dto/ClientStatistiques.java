package com.example.customer.dto;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Chiffres des fiches clients pour les tableaux de bord, calculés par la base (aucune page à parcourir).
 * Chaque valeur d'énumération est présente, même à 0. venusDeCampagnes compte les fiches réellement créées
 * à partir d'un formulaire de campagne (champ campagneSourceId rempli).
 */
public record ClientStatistiques(long total, Map<String, Long> parStatut, Map<String, Long> parType,
                                 List<ParCategorie> parCategorie, long sansCategorie,
                                 long venusDeCampagnes, List<ParCampagne> parCampagneSource) {

    public record ParCategorie(UUID categorieId, String nom, long total) {
    }

    public record ParCampagne(UUID campagneId, long total) {
    }
}
