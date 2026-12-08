package com.example.campaign;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.campaign.entity.Campagne;
import com.example.campaign.entity.StatutCampagne;
import com.example.campaign.repository.CampagneRepository;
import com.example.campaign.repository.InvitationRepository;
import com.jayway.jsonpath.JsonPath;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class StatistiquesApiTests {

    @Autowired
    MockMvc mvc;
    @Autowired
    CampagneRepository campagnes;
    @Autowired
    InvitationRepository invitations;

    /** Base vide pour chaque test ; annulé à la fin du test. */
    @BeforeEach
    void baseVide() {
        invitations.deleteAll();
        campagnes.deleteAll();
    }

    /** Crée une campagne (BROUILLON) par l'API, puis la place dans le statut voulu. */
    private String campagne(String nom, int debutDansJours, StatutCampagne statut) throws Exception {
        LocalDate debut = LocalDate.now().plusDays(debutDansJours);
        String json = mvc.perform(post("/campagnes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\":\"" + nom + "\",\"objectif\":\"VENTES\",\"dateDebut\":\"" + debut
                                + "\",\"dateFin\":\"" + debut.plusDays(60) + "\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(json, "$.id");
        Campagne c = campagnes.findById(UUID.fromString(id)).orElseThrow();
        c.setStatut(statut);
        return id;
    }

    private void budgetEtMesures(String id, String prevu, String depense, long clics) throws Exception {
        if (prevu != null) {
            mvc.perform(put("/campagnes/" + id + "/budget").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"montantPrevu\":" + prevu + "}")).andExpect(status().isOk());
        }
        mvc.perform(put("/campagnes/" + id + "/mesures").contentType(MediaType.APPLICATION_JSON)
                .content("{\"impressions\":" + clics * 40 + ",\"clics\":" + clics + ",\"montantDepense\":" + depense + "}"))
                .andExpect(status().isOk());
    }

    @Test
    void sansCampagneToutVautZero() throws Exception {
        mvc.perform(get("/campagnes/statistiques"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.parStatut.ACTIVE").value(0))
                .andExpect(jsonPath("$.parStatut.TERMINEE").value(0));
        mvc.perform(get("/campagnes/performances"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contenu.length()").value(0))
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.totaux.montantDepense").value(0))
                .andExpect(jsonPath("$.totaux.cpc").doesNotExist())
                .andExpect(jsonPath("$.totaux.roi").doesNotExist());
    }

    @Test
    void compteParStatut() throws Exception {
        campagne("A", 0, StatutCampagne.ACTIVE);
        campagne("B", 1, StatutCampagne.ACTIVE);
        campagne("C", 2, StatutCampagne.BROUILLON);
        campagne("D", 3, StatutCampagne.TERMINEE);
        mvc.perform(get("/campagnes/statistiques"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.parStatut.ACTIVE").value(2))
                .andExpect(jsonPath("$.parStatut.BROUILLON").value(1))
                .andExpect(jsonPath("$.parStatut.SUSPENDUE").value(0))
                .andExpect(jsonPath("$.parStatut.TERMINEE").value(1));
    }

    @Test
    void uneLigneParCampagneEtDesTotauxSurToutesLesCampagnes() throws Exception {
        String hiver = campagne("Hiver", 10, StatutCampagne.ACTIVE);
        String fidelite = campagne("Fidélité", 0, StatutCampagne.TERMINEE);
        campagne("Salon", 20, StatutCampagne.BROUILLON);   // budget non défini, rien dépensé
        budgetEtMesures(hiver, "6000", "2400", 1200);
        budgetEtMesures(fidelite, "4000", "3800", 950);
        var perf = campagnes.findById(UUID.fromString(fidelite)).orElseThrow().getPerformance();
        perf.setDevisAcceptes(2);
        perf.setChiffreAffairesAttribue(new BigDecimal("22370"));

        // Triées comme GET /campagnes : la plus récente d'abord ; taille 2 : la page n'a que 2 lignes
        mvc.perform(get("/campagnes/performances").param("taille", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.contenu.length()").value(2))
                .andExpect(jsonPath("$.contenu[0].nom").value("Salon"))
                .andExpect(jsonPath("$.contenu[0].statut").value("BROUILLON"))
                .andExpect(jsonPath("$.contenu[0].montantPrevu").doesNotExist())
                .andExpect(jsonPath("$.contenu[0].cpc").doesNotExist())
                .andExpect(jsonPath("$.contenu[1].nom").value("Hiver"))
                .andExpect(jsonPath("$.contenu[1].cpc").value(2.0))
                .andExpect(jsonPath("$.contenu[1].roi").value(-1.0))
                // les totaux couvrent les 3 campagnes, pas seulement la page
                .andExpect(jsonPath("$.totaux.montantPrevu").value(10000))
                .andExpect(jsonPath("$.totaux.montantDepense").value(6200))
                .andExpect(jsonPath("$.totaux.clics").value(2150))
                .andExpect(jsonPath("$.totaux.devisAcceptes").value(2))
                .andExpect(jsonPath("$.totaux.chiffreAffairesAttribue").value(22370))
                .andExpect(jsonPath("$.totaux.cpc").value(2.884))
                .andExpect(jsonPath("$.totaux.roi").value(2.608));
    }
}
