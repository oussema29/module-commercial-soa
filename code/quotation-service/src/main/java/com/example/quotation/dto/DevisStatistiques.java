package com.example.quotation.dto;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Chiffres des devis pour les tableaux de bord, calculés par la base.
 * tauxAcceptation = acceptés / (acceptés + refusés + expirés), sous forme de ratio (0.750 = 75 %),
 * null tant qu'aucun devis n'a reçu de réponse.
 */
public record DevisStatistiques(long total, Map<String, Long> parStatut, BigDecimal montantHTAccepte,
                                BigDecimal montantTTCAccepte, BigDecimal montantTTCEnAttente,
                                BigDecimal tauxAcceptation) {
}
