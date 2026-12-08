package com.example.quotation.client;

import java.util.UUID;

/** Ce que Quotation lit d'une campagne chez Campaign (les autres champs de la réponse sont ignorés). */
public record CampagneCampaign(UUID id, String nom, String statut) {
}
