package com.example.campaign.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Performance de toutes les campagnes en un appel : une page de lignes, plus les totaux de TOUTES les campagnes
 * (pas seulement de la page). cpc et roi sont calculés à la lecture, null quand le calcul est impossible.
 */
public record PerformancesCampagnes(List<Ligne> contenu, int page, int taille, long total, Totaux totaux) {

    /** montantPrevu reste null tant que le budget n'est pas défini. */
    public record Ligne(UUID campagneId, String nom, String statut, BigDecimal montantPrevu, BigDecimal montantDepense,
                        long impressions, long clics, long prospectsGeneres, long clientsInteresses, long devisAcceptes,
                        BigDecimal chiffreAffairesAttribue, BigDecimal cpc, BigDecimal roi) {
    }

    /** Un budget non défini compte pour 0 dans montantPrevu. */
    public record Totaux(BigDecimal montantPrevu, BigDecimal montantDepense, long impressions, long clics,
                         long prospectsGeneres, long clientsInteresses, long devisAcceptes,
                         BigDecimal chiffreAffairesAttribue, BigDecimal cpc, BigDecimal roi) {
    }
}
